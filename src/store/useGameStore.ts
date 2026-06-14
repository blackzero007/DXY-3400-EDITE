import { create } from 'zustand';
import type { GameState, AnswerResult, ChatMessage, Room, RoomInfo, ItemResult, IdiomPackInfo, IdiomPackListItem, ScoreBreakdown } from '../types/game';
import type { DailyChallengeInfo, DailyChallengeResult, DailyChallengeFinalResult, DailyChallengeStarted } from '../types/dailyChallenge';
import type { MuteStatusEvent, ChatWarningEvent } from '../types/report';

interface GameStore extends GameState {
  currentPlayerId: string | null;
  currentPlayerNickname: string | null;
  isJoined: boolean;
  isSpectator: boolean;
  messages: ChatMessage[];
  lastAnswerResult: AnswerResult | null;
  showScoreAnimation: boolean;
  scoreAnimationValue: number;
  scoreAnimationBreakdown: ScoreBreakdown | null;

  currentRoom: Room | null;
  rooms: RoomInfo[];
  view: 'lobby' | 'game' | 'daily_challenge' | 'collection' | 'admin';

  idiomPack: IdiomPackInfo | null;
  enabledIdiomPacks: IdiomPackListItem[];

  coins: number;
  lastItemResult: ItemResult | null;
  hintSuggestions: string[];
  hintEliminated: string | null;
  autofillValue: string | null;

  isMuted: boolean;
  muteInfo: MuteStatusEvent | null;
  chatWarning: ChatWarningEvent | null;

  playerToken: string | null;
  isReconnecting: boolean;
  reconnectAttempt: number;
  maxReconnectAttempts: number;
  isConnected: boolean;
  connectionError: string | null;

  dailyChallengeInfo: DailyChallengeInfo | null;
  dailyChallengeStarted: DailyChallengeStarted | null;
  dailyChallengeResult: DailyChallengeResult | null;
  dailyChallengeFinal: DailyChallengeFinalResult | null;
  dailyChallengeCurrentIdiom: string;
  dailyChallengeChain: string[];
  dailyChallengeScore: number;
  dailyChallengeRound: number;
  dailyChallengeTimeRemaining: number;

  setGameState: (state: Partial<GameState> & { idiomPack?: IdiomPackInfo }) => void;
  setCurrentPlayer: (id: string, nickname: string, isSpectator?: boolean) => void;
  setSpectator: (isSpectator: boolean) => void;
  addMessage: (msg: ChatMessage) => void;
  setLastAnswerResult: (result: AnswerResult | null) => void;
  triggerScoreAnimation: (score: number, breakdown?: ScoreBreakdown | null) => void;

  setCurrentRoom: (room: Room | null) => void;
  setRooms: (rooms: RoomInfo[]) => void;
  removeRoom: (roomId: string) => void;
  setView: (view: 'lobby' | 'game' | 'daily_challenge' | 'collection' | 'admin') => void;

  setIdiomPack: (pack: IdiomPackInfo | null) => void;
  setEnabledIdiomPacks: (packs: IdiomPackListItem[]) => void;

  setCoins: (coins: number) => void;
  setLastItemResult: (result: ItemResult | null) => void;
  setHintSuggestions: (suggestions: string[]) => void;
  setHintEliminated: (eliminated: string | null) => void;
  setAutofillValue: (value: string | null) => void;
  clearHints: () => void;

  setMuteStatus: (status: MuteStatusEvent) => void;
  setChatWarning: (warning: ChatWarningEvent | null) => void;
  clearMuteStatus: () => void;

  setPlayerToken: (token: string | null) => void;
  setReconnecting: (value: boolean) => void;
  setReconnectAttempt: (attempt: number) => void;
  setConnected: (value: boolean) => void;
  setConnectionError: (error: string | null) => void;

  setDailyChallengeInfo: (info: DailyChallengeInfo) => void;
  setDailyChallengeStarted: (data: DailyChallengeStarted) => void;
  setDailyChallengeResult: (result: DailyChallengeResult) => void;
  setDailyChallengeFinal: (result: DailyChallengeFinalResult) => void;
  setDailyChallengeTimeRemaining: (time: number) => void;
  setDailyChallengeCurrentIdiom: (idiom: string) => void;
  addDailyChallengeChain: (idiom: string) => void;
  setDailyChallengeScore: (score: number) => void;
  setDailyChallengeRound: (round: number) => void;
  resetDailyChallenge: () => void;

  reset: () => void;
  resetGame: () => void;
}

const initialGameState: GameState = {
  currentIdiom: '',
  currentIdiomDetail: null,
  chain: [],
  players: [],
  roundStartTime: Date.now(),
  lastAnswerBy: null,
  lastAnswerByNickname: null,
  lastAnswerTime: null,
  gameStatus: 'waiting',
};

const getInitialToken = (): string | null => {
  if (typeof window !== 'undefined') {
    try {
      return localStorage.getItem('player_token');
    } catch {
      return null;
    }
  }
  return null;
};

export const useGameStore = create<GameStore>((set) => ({
  ...initialGameState,
  currentPlayerId: null,
  currentPlayerNickname: null,
  isJoined: false,
  isSpectator: false,
  messages: [],
  lastAnswerResult: null,
  showScoreAnimation: false,
  scoreAnimationValue: 0,
  scoreAnimationBreakdown: null,

  currentRoom: null,
  rooms: [],
  view: 'lobby',

  idiomPack: null,
  enabledIdiomPacks: [],

  coins: 0,
  lastItemResult: null,
  hintSuggestions: [],
  hintEliminated: null,
  autofillValue: null,

  isMuted: false,
  muteInfo: null,
  chatWarning: null,

  playerToken: getInitialToken(),
  isReconnecting: false,
  reconnectAttempt: 0,
  maxReconnectAttempts: 5,
  isConnected: false,
  connectionError: null,

  dailyChallengeInfo: null,
  dailyChallengeStarted: null,
  dailyChallengeResult: null,
  dailyChallengeFinal: null,
  dailyChallengeCurrentIdiom: '',
  dailyChallengeChain: [],
  dailyChallengeScore: 0,
  dailyChallengeRound: 0,
  dailyChallengeTimeRemaining: 15,

  setGameState: (state) => set((prev) => {
    const { idiomPack, ...rest } = state;
    const update: Partial<GameStore> = { ...prev, ...rest };
    if (idiomPack !== undefined) {
      update.idiomPack = idiomPack;
    }
    return update;
  }),
  
  setCurrentPlayer: (id, nickname, isSpectator = false) => set({
    currentPlayerId: id,
    currentPlayerNickname: nickname,
    isJoined: true,
    isSpectator,
  }),

  setSpectator: (isSpectator) => set({ isSpectator }),

  addMessage: (msg) => set((state) => ({
    messages: [...state.messages.slice(-50), msg],
  })),

  setLastAnswerResult: (result) => set({ lastAnswerResult: result }),

  triggerScoreAnimation: (score, breakdown) => {
    set({ showScoreAnimation: true, scoreAnimationValue: score, scoreAnimationBreakdown: breakdown ?? null });
    setTimeout(() => set({ showScoreAnimation: false, scoreAnimationBreakdown: null }), 2000);
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),

  setRooms: (rooms) => set({ rooms }),

  removeRoom: (roomId) => set((state) => ({
    rooms: state.rooms.filter((r) => r.id !== roomId),
  })),

  setView: (view) => set({ view }),

  setIdiomPack: (pack) => set({ idiomPack: pack }),
  setEnabledIdiomPacks: (packs) => set({ enabledIdiomPacks: packs }),

  setCoins: (coins) => set({ coins }),
  setLastItemResult: (result) => set({ lastItemResult: result }),
  setHintSuggestions: (suggestions) => set({ hintSuggestions: suggestions }),
  setHintEliminated: (eliminated) => set({ hintEliminated: eliminated }),
  setAutofillValue: (value) => set({ autofillValue: value }),
  clearHints: () => set({ hintSuggestions: [], hintEliminated: null, autofillValue: null, lastItemResult: null }),

  setMuteStatus: (status) => set({ isMuted: status.isMuted, muteInfo: status }),
  setChatWarning: (warning) => set({ chatWarning: warning }),
  clearMuteStatus: () => set({ isMuted: false, muteInfo: null }),

  setPlayerToken: (token) => {
    if (typeof window !== 'undefined') {
      try {
        if (token) {
          localStorage.setItem('player_token', token);
        } else {
          localStorage.removeItem('player_token');
        }
      } catch { /* ignore */ }
    }
    set({ playerToken: token });
  },
  setReconnecting: (value) => set({ isReconnecting: value }),
  setReconnectAttempt: (attempt) => set({ reconnectAttempt: attempt }),
  setConnected: (value) => set({ isConnected: value }),
  setConnectionError: (error) => set({ connectionError: error }),

  setDailyChallengeInfo: (info) => set({ dailyChallengeInfo: info }),
  setDailyChallengeStarted: (data) => set({
    dailyChallengeStarted: data,
    dailyChallengeCurrentIdiom: data.firstIdiom,
    dailyChallengeChain: [data.firstIdiom],
    dailyChallengeScore: 0,
    dailyChallengeRound: 1,
    dailyChallengeTimeRemaining: data.timeRemaining,
    dailyChallengeResult: null,
    dailyChallengeFinal: null,
  }),
  setDailyChallengeResult: (result) => set({ dailyChallengeResult: result }),
  setDailyChallengeFinal: (result) => set({ dailyChallengeFinal: result }),
  setDailyChallengeTimeRemaining: (time) => set({ dailyChallengeTimeRemaining: time }),
  setDailyChallengeCurrentIdiom: (idiom) => set({ dailyChallengeCurrentIdiom: idiom }),
  addDailyChallengeChain: (idiom) => set((state) => ({
    dailyChallengeChain: [...state.dailyChallengeChain, idiom],
  })),
  setDailyChallengeScore: (score) => set({ dailyChallengeScore: score }),
  setDailyChallengeRound: (round) => set({ dailyChallengeRound: round }),
  resetDailyChallenge: () => set({
    dailyChallengeStarted: null,
    dailyChallengeResult: null,
    dailyChallengeFinal: null,
    dailyChallengeCurrentIdiom: '',
    dailyChallengeChain: [],
    dailyChallengeScore: 0,
    dailyChallengeRound: 0,
    dailyChallengeTimeRemaining: 15,
  }),

  resetGame: () => set({
    ...initialGameState,
    messages: [],
    lastAnswerResult: null,
    coins: 0,
    lastItemResult: null,
    hintSuggestions: [],
    hintEliminated: null,
    autofillValue: null,
    idiomPack: null,
    isMuted: false,
    muteInfo: null,
    chatWarning: null,
  }),

  reset: () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('player_token');
      } catch { /* ignore */ }
    }
    set({
      ...initialGameState,
      currentPlayerId: null,
      currentPlayerNickname: null,
      isJoined: false,
      isSpectator: false,
      messages: [],
      lastAnswerResult: null,
      currentRoom: null,
      view: 'lobby',
      coins: 0,
      lastItemResult: null,
      hintSuggestions: [],
      hintEliminated: null,
      autofillValue: null,
      idiomPack: null,
      isMuted: false,
      muteInfo: null,
      chatWarning: null,
      playerToken: null,
      isReconnecting: false,
      reconnectAttempt: 0,
      connectionError: null,
    });
  },
}));
