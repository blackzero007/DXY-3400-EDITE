import { io, Socket } from 'socket.io-client';
import type { GameState, AnswerResult, ChatMessage, Player } from '../types/game';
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
  const store = useGameStore.getState();

  sock.on('connect', () => {
    console.log('Connected to game server');
    sock.emit('get_state');
  });

  sock.on('disconnect', () => {
    console.log('Disconnected from game server');
  });

  sock.on('game_state', (state: GameState) => {
    useGameStore.getState().setGameState(state);
  });

  sock.on('joined', (data: { playerId: string; nickname: string; score: number }) => {
    useGameStore.getState().setCurrentPlayer(data.playerId, data.nickname);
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

export function joinGame(nickname: string) {
  getSocket().emit('join_game', { nickname });
}

export function submitAnswer(idiom: string) {
  getSocket().emit('submit_answer', { idiom });
}

export function sendChatMessage(message: string) {
  getSocket().emit('chat_message', { message });
}

export function useGameSocket() {
  initGameSocket();

  const { isJoined, currentPlayerId, currentPlayerNickname } = useGameStore();

  return {
    joinGame,
    submitAnswer,
    sendMessage: sendChatMessage,
    isJoined,
    currentPlayerId,
    currentPlayerNickname,
    isConnected: socket?.connected ?? false,
  };
}
