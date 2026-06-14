import { io, Socket } from 'socket.io-client';
import type { AnswerResult, ChatMessage, Player, Room, RoomInfo, ItemResult, ItemType, IdiomPackInfo, IdiomPackListItem, GameStateWithIdiomPack, PlayerStatus } from '../types/game';
import type { DailyChallengeInfo, DailyChallengeResult, DailyChallengeFinalResult, DailyChallengeStarted } from '../types/dailyChallenge';
import type { AchievementType, AchievementUnlockedEvent, PlayerAchievementProgress } from '../types/achievement';
import type { ReportReason, ChatWarningEvent, ChatMutedEvent, PlayerMutedEvent, ReportSubmittedEvent, MuteStatusEvent } from '../types/report';
import { useGameStore } from '../store/useGameStore';
import { useCollectionStore } from '../store/useCollectionStore';
import { useAchievementStore, type PlayerStats, type AvailableTitle } from '../store/useAchievementStore';
import { soundManager } from '../lib/soundManager';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';
const MAX_RECONNECT_ATTEMPTS = 5;
const BASE_RECONNECT_DELAY = 1000;

let socket: Socket | null = null;
let isSetup = false;
let reconnectTimeout: NodeJS.Timeout | null = null;
let reconnectAttempts = 0;
let isManuallyDisconnected = false;

function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: false,
    });
  }
  return socket;
}

function clearReconnectTimeout(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
}

function getExponentialBackoffDelay(attempt: number): number {
  return BASE_RECONNECT_DELAY * Math.pow(2, attempt);
}

function attemptReconnect(): void {
  const state = useGameStore.getState();
  if (isManuallyDisconnected) return;
  if (!state.playerToken) return;
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    state.setReconnecting(false);
    state.setConnectionError('重连失败，会话已过期，请重新加入游戏');
    state.setPlayerToken(null);
    return;
  }

  reconnectAttempts++;
  state.setReconnectAttempt(reconnectAttempts);
  state.setReconnecting(true);

  const delay = getExponentialBackoffDelay(reconnectAttempts - 1);
  console.log(`Attempting reconnect ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} in ${delay}ms`);

  clearReconnectTimeout();
  reconnectTimeout = setTimeout(() => {
    const sock = getSocket();
    if (!sock.connected) {
      sock.connect();
    } else {
      sendReconnectRequest();
    }
  }, delay);
}

function sendReconnectRequest(): void {
  const state = useGameStore.getState();
  const token = state.playerToken;
  if (token) {
    console.log('Sending reconnect request with token:', token.substring(0, 20) + '...');
    getSocket().emit('player_reconnect', { token });
  }
}

function resetReconnectState(): void {
  clearReconnectTimeout();
  reconnectAttempts = 0;
  const state = useGameStore.getState();
  state.setReconnecting(false);
  state.setReconnectAttempt(0);
  state.setConnectionError(null);
}

function setupSocketListeners() {
  if (isSetup) return;
  isSetup = true;

  const sock = getSocket();

  if (typeof window !== 'undefined') {
    soundManager.loadSettings();
    const unlock = () => {
      soundManager.unlock();
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  sock.on('connect', () => {
    console.log('Connected to game server');
    useGameStore.getState().setConnected(true);
    sock.emit('get_room_list');
    sock.emit('get_idiom_packs');

    const state = useGameStore.getState();
    if (state.playerToken && state.isJoined && state.currentRoom) {
      sendReconnectRequest();
    } else if (state.isReconnecting) {
      resetReconnectState();
    }
  });

  sock.on('disconnect', (reason) => {
    console.log('Disconnected from game server. Reason:', reason);
    useGameStore.getState().setConnected(false);

    if (reason === 'io client disconnect') {
      isManuallyDisconnected = true;
      resetReconnectState();
      return;
    }

    isManuallyDisconnected = false;
    const state = useGameStore.getState();
    if (state.playerToken && state.isJoined && state.currentRoom) {
      attemptReconnect();
    }
  });

  sock.on('connect_error', (error) => {
    console.log('Connection error:', error.message);
    useGameStore.getState().setConnected(false);

    const state = useGameStore.getState();
    if (state.playerToken && state.isJoined) {
      attemptReconnect();
    }
  });

  sock.on('reconnected', (data: { room: Room; playerId: string; nickname: string; score: number; achievements: AchievementType[]; achievementProgress: Record<string, PlayerAchievementProgress>; equippedTitle: string | null; stats?: PlayerStats; availableTitles: AvailableTitle[]; isSpectator?: boolean; idiomPack?: IdiomPackInfo; token: string }) => {
    console.log('Reconnected successfully!');
    resetReconnectState();

    const state = useGameStore.getState();
    state.setCurrentRoom(data.room);
    state.setCurrentPlayer(data.playerId, data.nickname, data.isSpectator ?? false);
    if (data.idiomPack) {
      state.setIdiomPack(data.idiomPack);
    }
    state.setPlayerToken(data.token);
    useCollectionStore.getState().switchPlayer(data.playerId);
    useAchievementStore.getState().setAchievementData({
      achievements: data.achievements,
      achievementProgress: data.achievementProgress,
      equippedTitle: data.equippedTitle,
      stats: data.stats,
    });
    useAchievementStore.getState().setAvailableTitles(data.availableTitles);

    state.addMessage({
      id: Date.now().toString(),
      type: 'system',
      playerId: 'system',
      nickname: '系统',
      message: `🔄 已重新连接到游戏`,
      timestamp: Date.now(),
    });

    sock.emit('get_state');
  });

  sock.on('reconnect_failed', (data: { message: string }) => {
    console.log('Reconnect failed:', data.message);
    const state = useGameStore.getState();

    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      attemptReconnect();
    } else {
      resetReconnectState();
      state.setConnectionError(data.message || '重连失败，请重新加入游戏');
      state.setPlayerToken(null);
      state.setCurrentRoom(null);
      state.setView('lobby');
      state.resetGame();
    }
  });

  sock.on('player_reconnected', (playerInfo: { id: string; nickname: string; score: number }) => {
    const state = useGameStore.getState();
    state.addMessage({
      id: Date.now().toString(),
      type: 'system',
      playerId: 'system',
      nickname: '系统',
      message: `「${playerInfo.nickname}」重新连接了`,
      timestamp: Date.now(),
    });
  });

  sock.on('room_list', (rooms: RoomInfo[]) => {
    useGameStore.getState().setRooms(rooms);
  });

  sock.on('idiom_packs', (packs: IdiomPackListItem[]) => {
    useGameStore.getState().setEnabledIdiomPacks(packs);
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
    resetReconnectState();
    state.setPlayerToken(null);
    alert(data.message || '房间已关闭');
  });

  sock.on('room_created', (data: { room: Room; playerId: string; nickname: string; score: number; achievements: AchievementType[]; achievementProgress: Record<string, PlayerAchievementProgress>; equippedTitle: string | null; stats?: PlayerStats; availableTitles: AvailableTitle[]; isSpectator?: boolean; idiomPack?: IdiomPackInfo; token: string }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(data.room);
    state.setCurrentPlayer(data.playerId, data.nickname, data.isSpectator ?? false);
    if (data.idiomPack) {
      state.setIdiomPack(data.idiomPack);
    }
    state.setPlayerToken(data.token);
    resetReconnectState();
    useCollectionStore.getState().switchPlayer(data.playerId);
    useAchievementStore.getState().setAchievementData({
      achievements: data.achievements,
      achievementProgress: data.achievementProgress,
      equippedTitle: data.equippedTitle,
      stats: data.stats,
    });
    useAchievementStore.getState().setAvailableTitles(data.availableTitles);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('achievement_available_titles', JSON.stringify(data.availableTitles));
      } catch { /* ignore */ }

      const preferredTitle = localStorage.getItem('preferred_title');
      if (preferredTitle) {
        const isValid = data.availableTitles.some((t) => t.id === preferredTitle);
        if (isValid) {
          setTimeout(() => {
            equipTitle(preferredTitle as AchievementType);
          }, 300);
        }
      }
    }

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

  sock.on('joined_room', (data: { room: Room; playerId: string; nickname: string; score: number; achievements: AchievementType[]; achievementProgress: Record<string, PlayerAchievementProgress>; equippedTitle: string | null; stats?: PlayerStats; availableTitles: AvailableTitle[]; isSpectator?: boolean; idiomPack?: IdiomPackInfo; isReconnected?: boolean; token: string }) => {
    const state = useGameStore.getState();
    state.setCurrentRoom(data.room);
    state.setCurrentPlayer(data.playerId, data.nickname, data.isSpectator ?? false);
    if (data.idiomPack) {
      state.setIdiomPack(data.idiomPack);
    }
    state.setPlayerToken(data.token);
    resetReconnectState();
    useCollectionStore.getState().switchPlayer(data.playerId);
    useAchievementStore.getState().setAchievementData({
      achievements: data.achievements,
      achievementProgress: data.achievementProgress,
      equippedTitle: data.equippedTitle,
      stats: data.stats,
    });
    useAchievementStore.getState().setAvailableTitles(data.availableTitles);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('achievement_available_titles', JSON.stringify(data.availableTitles));
      } catch { /* ignore */ }

      const preferredTitle = localStorage.getItem('preferred_title');
      if (preferredTitle) {
        const isValid = data.availableTitles.some((t) => t.id === preferredTitle);
        if (isValid) {
          setTimeout(() => {
            equipTitle(preferredTitle as AchievementType);
          }, 300);
        }
      }
    }

    state.setView('game');
    if (!data.isReconnected) {
      state.resetGame();
    }
  });

  sock.on('create_room_error', (data: { message: string }) => {
    alert(data.message);
  });

  sock.on('join_error', (data: { message: string }) => {
    alert(data.message);
  });

  sock.on('left_room', () => {
    const state = useGameStore.getState();
    state.setCurrentRoom(null);
    state.setView('lobby');
    state.resetGame();
    resetReconnectState();
    state.setPlayerToken(null);
    isManuallyDisconnected = false;
    sock.emit('get_room_list');
  });

  sock.on('game_state', (state: GameStateWithIdiomPack) => {
    const { idiomPack, ...rest } = state;
    const prevState = useGameStore.getState();
    const prevIdiom = prevState.currentIdiom;
    useGameStore.getState().setGameState(rest);
    if (idiomPack) {
      useGameStore.getState().setIdiomPack(idiomPack);
    }
    if (prevIdiom && state.currentIdiom && prevIdiom !== state.currentIdiom && state.gameStatus === 'playing') {
      soundManager.play('round_start');
    }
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
    soundManager.play('player_join');
    const state = useGameStore.getState();
    state.addMessage({
      id: Date.now().toString(),
      type: 'system',
      playerId: 'system',
      nickname: '系统',
      message: `「${player.nickname}」加入了房间`,
      timestamp: Date.now(),
    });
  });

  sock.on('player_left', (data: { id: string; nickname?: string }) => {
    console.log('Player left:', data.id);
    soundManager.play('player_leave');
    const state = useGameStore.getState();
    if (data.nickname) {
      state.addMessage({
        id: Date.now().toString(),
        type: 'system',
        playerId: 'system',
        nickname: '系统',
        message: `「${data.nickname}」离开了房间`,
        timestamp: Date.now(),
      });
    }
  });

  sock.on('answer_result', (result: AnswerResult) => {
    useGameStore.getState().setLastAnswerResult(result);
    if (!result.success) {
      soundManager.play('answer_fail');
    }
  });

  sock.on('answer_success', (data: AnswerResult & { gameState: GameStateWithIdiomPack }) => {
    const state = useGameStore.getState();
    const { idiomPack, ...gameStateRest } = data.gameState;
    state.setGameState(gameStateRest);
    if (idiomPack) {
      state.setIdiomPack(idiomPack);
    }
    state.setLastAnswerResult(data);
    soundManager.play('answer_success');
    
    if (data.playerId === state.currentPlayerId) {
      state.triggerScoreAnimation(data.score || 0, data.scoreBreakdown ?? null);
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
    if (msg.type === 'player') {
      soundManager.play('chat_message');
    }
  });

  sock.on('chat_warning', (data: ChatWarningEvent) => {
    useGameStore.getState().setChatWarning(data);
    setTimeout(() => {
      useGameStore.getState().setChatWarning(null);
    }, 3000);
  });

  sock.on('chat_muted', (data: ChatMutedEvent) => {
    useGameStore.getState().setMuteStatus({
      isMuted: true,
      mutedUntil: data.mutedUntil,
      reason: data.reason,
    });
    alert(data.message);
  });

  sock.on('player_muted', (data: PlayerMutedEvent) => {
    useGameStore.getState().setMuteStatus({
      isMuted: true,
      mutedUntil: data.mutedUntil,
      reason: data.reason,
    });
  });

  sock.on('mute_status', (data: MuteStatusEvent) => {
    useGameStore.getState().setMuteStatus(data);
  });

  sock.on('report_submitted', (data: ReportSubmittedEvent) => {
    alert(data.message);
  });

  sock.on('report_error', (data: { message: string }) => {
    alert(data.message);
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

  sock.on('achievement_unlocked', (event: AchievementUnlockedEvent) => {
    useAchievementStore.getState().addUnlockedAchievement(event);
    if (typeof window !== 'undefined') {
      const titles = useAchievementStore.getState().availableTitles;
      try {
        localStorage.setItem('achievement_available_titles', JSON.stringify(titles));
      } catch { /* ignore */ }
    }
  });

  sock.on('title_equipped', (data: { achievementId: AchievementType | null; equippedTitle: string | null }) => {
    useAchievementStore.getState().setEquippedTitle(data.achievementId);
  });

  sock.on('player_title_updated', (data: { playerId: string; equippedTitle: string | null }) => {
    const state = useGameStore.getState();
    const updatedPlayers = state.players.map((p: Player) =>
      p.id === data.playerId ? { ...p, equippedTitle: data.equippedTitle } : p
    );
    state.setGameState({ players: updatedPlayers });
  });

  sock.on('spectator_updated', (data: { playerId: string; isSpectator: boolean }) => {
    const state = useGameStore.getState();
    const updatedPlayers = state.players.map((p: Player) =>
      p.id === data.playerId ? { ...p, isSpectator: data.isSpectator } : p
    );
    state.setGameState({ players: updatedPlayers });
    if (data.playerId === state.currentPlayerId) {
      state.setSpectator(data.isSpectator);
    }
  });

  sock.on('game_ended', (data: { endReason: string; replayId: string | null; finalPlayers: Player[]; chain: string[] }) => {
    console.log('Game ended:', data);
    soundManager.play('game_end');
    if (data.replayId && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('last_replay_id');
        if (stored !== data.replayId) {
          localStorage.setItem('last_replay_id', data.replayId);
          setTimeout(() => {
            if (confirm(`🎉 游戏结束！点击确定查看回放。\n结束原因：${data.endReason === 'max_rounds' ? '已达50轮上限' : '已无可用成语'}`)) {
              window.location.href = `/replay/${data.replayId}`;
            }
          }, 1000);
        }
      } catch { /* ignore */ }
    }
  });

  sock.on('available_titles', (titles: AvailableTitle[]) => {
    useAchievementStore.getState().setAvailableTitles(titles);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('achievement_available_titles', JSON.stringify(titles));
      } catch { /* ignore */ }
    }
  });

  sock.on('achievement_progress', (data: { achievements: AchievementType[]; achievementProgress: Record<string, PlayerAchievementProgress>; equippedTitle: string | null; stats?: PlayerStats }) => {
    useAchievementStore.getState().setAchievementData(data);
  });

  sock.on('equip_title_error', (data: { message: string }) => {
    alert(data.message);
  });
}

export function initGameSocket() {
  getSocket();
  setupSocketListeners();
}

export function createRoom(options: { name: string; maxPlayers: number; isPrivate: boolean; password?: string; nickname: string; selectedTitleId?: string | null; isSpectator?: boolean; idiomPackId?: string }) {
  const { selectedTitleId, ...rest } = options;
  if (typeof window !== 'undefined' && selectedTitleId !== undefined) {
    if (selectedTitleId !== null) {
      localStorage.setItem('preferred_title', selectedTitleId);
    }
  }
  isManuallyDisconnected = false;
  getSocket().emit('create_room', rest);
}

export function getIdiomPacks() {
  getSocket().emit('get_idiom_packs');
}

export function joinRoom(options: { roomId: string; nickname: string; password?: string; selectedTitleId?: string | null; isSpectator?: boolean }) {
  const { selectedTitleId, ...rest } = options;
  if (typeof window !== 'undefined' && selectedTitleId !== undefined) {
    if (selectedTitleId !== null) {
      localStorage.setItem('preferred_title', selectedTitleId);
    }
  }
  isManuallyDisconnected = false;
  getSocket().emit('join_room', rest);
}

export function leaveRoom() {
  isManuallyDisconnected = true;
  resetReconnectState();
  getSocket().emit('leave_room');
}

export function getRoomList() {
  getSocket().emit('get_room_list');
}

export function joinGame(nickname: string, isSpectator = false) {
  const state = useGameStore.getState();
  if (state.rooms.length > 0) {
    joinRoom({ roomId: state.rooms[0].id, nickname, isSpectator });
  } else {
    createRoom({ name: '默认房间', maxPlayers: 10, isPrivate: false, nickname, isSpectator });
  }
}

export function switchToPlayer() {
  getSocket().emit('switch_to_player');
}

export function submitAnswer(idiom: string) {
  getSocket().emit('submit_answer', { idiom });
}

export function sendPlayerTyping(isTyping: boolean) {
  getSocket().emit('player_typing', { isTyping });
}

export function useItem(itemType: ItemType) {
  getSocket().emit('use_item', { itemType });
}

export function sendChatMessage(message: string) {
  getSocket().emit('chat_message', { message });
}

export function reportChatMessage(data: {
  messageId: string;
  messageContent: string;
  reportedPlayerId: string;
  reportedPlayerNickname: string;
  reason: ReportReason;
  reasonDetail?: string;
}) {
  getSocket().emit('report_message', data);
}

export function getMuteStatus() {
  getSocket().emit('get_mute_status');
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

export function equipTitle(achievementId: AchievementType | null) {
  getSocket().emit('equip_title', { achievementId });
}

export function getAvailableTitles() {
  getSocket().emit('get_available_titles');
}

export function getAchievementProgress() {
  getSocket().emit('get_achievement_progress');
}

export function checkCollectionAchievements(collectedCount: number) {
  getSocket().emit('check_collection_achievements', { collectedCount });
}

export function useGameSocket() {
  initGameSocket();

  const {
    isJoined,
    isSpectator,
    currentPlayerId,
    currentPlayerNickname,
    currentRoom,
    rooms,
    view,
    coins,
    idiomPack,
    enabledIdiomPacks,
    dailyChallengeInfo,
    dailyChallengeStarted,
    dailyChallengeResult,
    dailyChallengeFinal,
    dailyChallengeCurrentIdiom,
    dailyChallengeChain,
    dailyChallengeScore,
    dailyChallengeRound,
    dailyChallengeTimeRemaining,
    isMuted,
    muteInfo,
    chatWarning,
    isConnected,
    isReconnecting,
    reconnectAttempt,
    maxReconnectAttempts,
    connectionError,
  } = useGameStore();

  const {
    unlockedAchievements,
    achievementProgress,
    equippedTitle,
    availableTitles,
    unlockedNotifications,
    showAchievementPanel,
    stats,
  } = useAchievementStore();

  return {
    createRoom,
    joinRoom,
    leaveRoom,
    getRoomList,
    getIdiomPacks,
    joinGame,
    submitAnswer,
    sendPlayerTyping,
    useItem,
    sendMessage: sendChatMessage,
    isJoined,
    isSpectator,
    switchToPlayer,
    currentPlayerId,
    currentPlayerNickname,
    currentRoom,
    rooms,
    view,
    coins,
    idiomPack,
    enabledIdiomPacks,
    isConnected,
    isReconnecting,
    reconnectAttempt,
    maxReconnectAttempts,
    connectionError,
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
    equipTitle,
    getAvailableTitles,
    getAchievementProgress,
    checkCollectionAchievements,
    unlockedAchievements,
    achievementProgress,
    equippedTitle,
    availableTitles,
    unlockedNotifications,
    showAchievementPanel,
    stats,
    reportMessage: reportChatMessage,
    getMuteStatus,
    isMuted,
    muteInfo,
    chatWarning,
  };
}
