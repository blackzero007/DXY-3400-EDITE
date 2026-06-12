import { io, Socket } from 'socket.io-client';
import type { GameState, AnswerResult, ChatMessage, Player, Room, RoomInfo, ItemResult, ItemType } from '../types/game';
import type { DailyChallengeInfo, DailyChallengeResult, DailyChallengeFinalResult, DailyChallengeStarted } from '../types/dailyChallenge';
import { useGameStore } from '../store/useGameStore';
import { useCollectionStore } from '../store/useCollectionStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let socket: Socket | null = null;
let isSetup = false;

function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}

function setupSocketListeners() {
  if (isSetup) return;
  isSetup = true;

  const sock = getSocket();

  sock.on('connect', () => {
    console.log('Connected to game server');
    sock.emit('get_room_list');
  });

  sock.on('disconnect', () => {
    console.log('Disconnected from game server');
  });

  sock.on('room_list', (rooms: RoomInfo[]) => {
    useGameStore.getState().setRooms(rooms);
  });

  sock.on('room_destroyed', (data: { roomId: string }) => {
    useGameStore.getState().removeRoom(data.roomId);
    const state = useGameStore.getState();
    if (state.currentRoom?.id === data.roomId) {
      state.setCurrentRoom(null);
      state.setView('lobby');
      state.resetGame();
    }
  });

  sock.on('room_closed', (data: { message: string }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(null);
    state.setView('lobby');
    state.resetGame();
    alert(data.message || '房间已关闭');
  });

  sock.on('room_created', (data: { room: Room; playerId: string; nickname: string; score: number }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(data.room);
    state.setCurrentPlayer(data.playerId, data.nickname);
    useCollectionStore.getState().switchPlayer(data.playerId);
    state.setView('game');
    state.resetGame();
    state.addMessage({
      id: Date.now().toString(),
      type: 'system',
      playerId: 'system',
      nickname: '系统',
      message: `已创建房间「${data.room.name}」`,
      timestamp: Date.now(),
    });
  });

  sock.on('joined_room', (data: { room: Room; playerId: string; nickname: string; score: number }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(data.room);
    state.setCurrentPlayer(data.playerId, data.nickname);
    useCollectionStore.getState().switchPlayer(data.playerId);
    state.setView('game');
    state.resetGame();
  });

  sock.on('create_room_error', (data: { message: string }) => {
    alert(data.message);
  });

  sock.on('join_error', (data: { message: string }) => {
    alert(data.message);
  });

  sock.on('left_room', (data: { roomId: string }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(null);
    state.setView('lobby');
    state.resetGame();
    sock.emit('get_room_list');
  });

  sock.on('game_state', (state: GameState) => {
    useGameStore.getState().setGameState(state);
    const toUnlock: string[] = [];
    if (state.currentIdiom) toUnlock.push(state.currentIdiom);
    for (const idiom of state.chain) {
      if (idiom) toUnlock.push(idiom);
    }
    if (toUnlock.length > 0) {
      useCollectionStore.getState().unlockIdioms(toUnlock);
    }
  });

  sock.on('player_joined', (player: Player) => {
    console.log('Player joined:', player.nickname);
  });

  sock.on('player_left', (data: { id: string }) => {
    console.log('Player left:', data.id);
  });

  sock.on('answer_result', (result: AnswerResult) => {
    useGameStore.getState().setLastAnswerResult(result);
  });

  sock.on('answer_success', (data: AnswerResult & { gameState: GameState }) => {
    const state = useGameStore.getState();
    state.setGameState(data.gameState);
    state.setLastAnswerResult(data);
    
    if (data.playerId === state.currentPlayerId) {
      state.triggerScoreAnimation(data.score || 0);
    }

    const currentPlayer = data.gameState.players.find((p: Player) => p.id === state.currentPlayerId);
    if (currentPlayer) {
      state.setCoins(currentPlayer.coins);
    }

    const toUnlock: string[] = [];
    if (data.newIdiom) toUnlock.push(data.newIdiom);
    if (data.gameState.currentIdiom) toUnlock.push(data.gameState.currentIdiom);
    if (toUnlock.length > 0) {
      useCollectionStore.getState().unlockIdioms(toUnlock);
    }
  });

  sock.on('item_result', (result: ItemResult) => {
    const state = useGameStore.getState();
    state.setLastItemResult(result);

    if (result.success && result.coinsRemaining !== undefined) {
      state.setCoins(result.coinsRemaining);
    }

    if (result.success && result.data) {
      if (result.data.suggestions) {
        state.setHintSuggestions(result.data.suggestions);
      }
      if (result.data.eliminated) {
        state.setHintEliminated(result.data.eliminated);
      }
      if (result.data.autofill) {
        state.setAutofillValue(result.data.autofill);
      }
    }
  });

  sock.on('chat_message', (msg: ChatMessage) => {
    useGameStore.getState().addMessage(msg);
  });

  sock.on('daily_challenge_info', (info: DailyChallengeInfo) => {
    useGameStore.getState().setDailyChallengeInfo(info);
  });

  sock.on('daily_challenge_started', (data: DailyChallengeStarted) => {
    useGameStore.getState().setDailyChallengeStarted(data);
    if (data.firstIdiom) {
      useCollectionStore.getState().unlockIdiom(data.firstIdiom);
    }
  });

  sock.on('daily_challenge_result', (result: DailyChallengeResult) => {
    const state = useGameStore.getState();
    state.setDailyChallengeResult(result);

    if (result.isCorrect && result.idiom) {
      state.addDailyChallengeChain(result.idiom);
      state.setDailyChallengeCurrentIdiom(result.idiom);
      useCollectionStore.getState().unlockIdiom(result.idiom);
    } else if (result.correctAnswer) {
      state.addDailyChallengeChain(result.correctAnswer);
      state.setDailyChallengeCurrentIdiom(result.correctAnswer);
      useCollectionStore.getState().unlockIdiom(result.correctAnswer);
    }

    if (result.score !== undefined) {
      state.setDailyChallengeScore(result.score);
    }

    if (result.round !== undefined && !result.isComplete) {
      state.setDailyChallengeRound(result.round);
      state.setDailyChallengeTimeRemaining(15);
    }

    if (result.isComplete) {
      sock.emit('daily_challenge_final_result');
    }
  });

  sock.on('daily_challenge_final', (result: DailyChallengeFinalResult) => {
    useGameStore.getState().setDailyChallengeFinal(result);
    const info = useGameStore.getState().dailyChallengeInfo;
    if (info) {
      useGameStore.getState().setDailyChallengeInfo({
        ...info,
        hasPlayedToday: true,
        todayScore: result.score,
        bestScore: result.bestScore,
      });
    }
  });

  sock.on('daily_challenge_error', (data: { message: string }) => {
    alert(data.message);
  });
}

export function initGameSocket() {
  getSocket();
  setupSocketListeners();
}

export function createRoom(options: { name: string; maxPlayers: number; isPrivate: boolean; password?: string; nickname: string }) {
  getSocket().emit('create_room', options);
}

export function joinRoom(options: { roomId: string; nickname: string; password?: string }) {
  getSocket().emit('join_room', options);
}

export function leaveRoom() {
  getSocket().emit('leave_room');
}

export function getRoomList() {
  getSocket().emit('get_room_list');
}

export function joinGame(nickname: string) {
  const state = useGameStore.getState();
  if (state.rooms.length > 0) {
    joinRoom({ roomId: state.rooms[0].id, nickname });
  } else {
    createRoom({ name: '默认房间', maxPlayers: 10, isPrivate: false, nickname });
  }
}

export function submitAnswer(idiom: string) {
  getSocket().emit('submit_answer', { idiom });
}

export function useItem(itemType: ItemType) {
  getSocket().emit('use_item', { itemType });
}

export function sendChatMessage(message: string) {
  getSocket().emit('chat_message', { message });
}

export function getDailyChallengeInfo() {
  getSocket().emit('daily_challenge_info');
}

export function startDailyChallenge(nickname: string) {
  getSocket().emit('daily_challenge_start', { nickname });
}

export function submitDailyChallengeAnswer(answer: string) {
  getSocket().emit('daily_challenge_answer', { answer });
}

export function skipDailyChallengeRound() {
  getSocket().emit('daily_challenge_skip');
}

export function useGameSocket() {
  initGameSocket();

  const {
    isJoined,
    currentPlayerId,
    currentPlayerNickname,
    currentRoom,
    rooms,
    view,
    coins,
    dailyChallengeInfo,
    dailyChallengeStarted,
    dailyChallengeResult,
    dailyChallengeFinal,
    dailyChallengeCurrentIdiom,
    dailyChallengeChain,
    dailyChallengeScore,
    dailyChallengeRound,
    dailyChallengeTimeRemaining,
  } = useGameStore();

  return {
    createRoom,
    joinRoom,
    leaveRoom,
    getRoomList,
    joinGame,
    submitAnswer,
    useItem,
    sendMessage: sendChatMessage,
    isJoined,
    currentPlayerId,
    currentPlayerNickname,
    currentRoom,
    rooms,
    view,
    coins,
    isConnected: socket?.connected ?? false,
    getDailyChallengeInfo,
    startDailyChallenge,
    submitDailyChallengeAnswer,
    skipDailyChallengeRound,
    dailyChallengeInfo,
    dailyChallengeStarted,
    dailyChallengeResult,
    dailyChallengeFinal,
    dailyChallengeCurrentIdiom,
    dailyChallengeChain,
    dailyChallengeScore,
    dailyChallengeRound,
    dailyChallengeTimeRemaining,
  };
}
