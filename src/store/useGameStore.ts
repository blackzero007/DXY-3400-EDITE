import { create } from 'zustand';
import type { GameState, Player, AnswerResult, ChatMessage } from '../types/game';

interface GameStore extends GameState {
  currentPlayerId: string | null;
  currentPlayerNickname: string | null;
  isJoined: boolean;
  messages: ChatMessage[];
  lastAnswerResult: AnswerResult | null;
  showScoreAnimation: boolean;
  scoreAnimationValue: number;

  setGameState: (state: Partial<GameState>) => void;
  setCurrentPlayer: (id: string, nickname: string) => void;
  addMessage: (msg: ChatMessage) => void;
  setLastAnswerResult: (result: AnswerResult | null) => void;
  triggerScoreAnimation: (score: number) => void;
  reset: () => void;
}

const initialState: GameState = {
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
  ...initialState,
  currentPlayerId: null,
  currentPlayerNickname: null,
  isJoined: false,
  messages: [],
  lastAnswerResult: null,
  showScoreAnimation: false,
  scoreAnimationValue: 0,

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

  reset: () => set({
    ...initialState,
    currentPlayerId: null,
    currentPlayerNickname: null,
    isJoined: false,
    messages: [],
    lastAnswerResult: null,
  }),
}));
