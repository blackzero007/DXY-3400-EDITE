import { create } from 'zustand';
import type { GameState, Player, AnswerResult, ChatMessage, Room, RoomInfo } from '../types/game';

interface GameStore extends GameState {
  currentPlayerId: string | null;
  currentPlayerNickname: string | null;
  isJoined: boolean;
  messages: ChatMessage[];
  lastAnswerResult: AnswerResult | null;
  showScoreAnimation: boolean;
  scoreAnimationValue: number;

  currentRoom: Room | null;
  rooms: RoomInfo[];
  view: 'lobby' | 'game';

  setGameState: (state: Partial<GameState>) => void;
  setCurrentPlayer: (id: string, nickname: string) => void;
  addMessage: (msg: ChatMessage) => void;
  setLastAnswerResult: (result: AnswerResult | null) => void;
  triggerScoreAnimation: (score: number) => void;

  setCurrentRoom: (room: Room | null) => void;
  setRooms: (rooms: RoomInfo[]) => void;
  removeRoom: (roomId: string) => void;
  setView: (view: 'lobby' | 'game') => void;

  reset: () => void;
  resetGame: () => void;
}

const initialGameState: GameState = {
  currentIdiom: '',
  chain: [],
  players: [],
  roundStartTime: Date.now(),
  lastAnswerBy: null,
  lastAnswerByNickname: null,
  lastAnswerTime: null,
  gameStatus: 'waiting',
};

export const useGameStore = create<GameStore>((set) => ({
  ...initialGameState,
  currentPlayerId: null,
  currentPlayerNickname: null,
  isJoined: false,
  messages: [],
  lastAnswerResult: null,
  showScoreAnimation: false,
  scoreAnimationValue: 0,

  currentRoom: null,
  rooms: [],
  view: 'lobby',

  setGameState: (state) => set((prev) => ({ ...prev, ...state })),
  
  setCurrentPlayer: (id, nickname) => set({
    currentPlayerId: id,
    currentPlayerNickname: nickname,
    isJoined: true,
  }),

  addMessage: (msg) => set((state) => ({
    messages: [...state.messages.slice(-50), msg],
  })),

  setLastAnswerResult: (result) => set({ lastAnswerResult: result }),

  triggerScoreAnimation: (score) => {
    set({ showScoreAnimation: true, scoreAnimationValue: score });
    setTimeout(() => set({ showScoreAnimation: false }), 2000);
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),

  setRooms: (rooms) => set({ rooms }),

  removeRoom: (roomId) => set((state) => ({
    rooms: state.rooms.filter((r) => r.id !== roomId),
  })),

  setView: (view) => set({ view }),

  resetGame: () => set({
    ...initialGameState,
    messages: [],
    lastAnswerResult: null,
  }),

  reset: () => set({
    ...initialGameState,
    currentPlayerId: null,
    currentPlayerNickname: null,
    isJoined: false,
    messages: [],
    lastAnswerResult: null,
    currentRoom: null,
    view: 'lobby',
  }),
}));
