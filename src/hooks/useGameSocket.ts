import { io, Socket } from 'socket.io-client';
import type { GameState, AnswerResult, ChatMessage, Player, Room, RoomInfo } from '../types/game';
import { useGameStore } from '../store/useGameStore';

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
  });

  sock.on('chat_message', (msg: ChatMessage) => {
    useGameStore.getState().addMessage(msg);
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

export function sendChatMessage(message: string) {
  getSocket().emit('chat_message', { message });
}

export function useGameSocket() {
  initGameSocket();

  const { isJoined, currentPlayerId, currentPlayerNickname, currentRoom, rooms, view } = useGameStore();

  return {
    createRoom,
    joinRoom,
    leaveRoom,
    getRoomList,
    joinGame,
    submitAnswer,
    sendMessage: sendChatMessage,
    isJoined,
    currentPlayerId,
    currentPlayerNickname,
    currentRoom,
    rooms,
    view,
    isConnected: socket?.connected ?? false,
  };
}
