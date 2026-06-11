export interface Player {
  id: string;
  nickname: string;
  score: number;
  isOnline: boolean;
  joinedAt: number;
}

export interface GameState {
  currentIdiom: string;
  chain: string[];
  players: Player[];
  roundStartTime: number;
  lastAnswerBy: string | null;
  lastAnswerByNickname: string | null;
  lastAnswerTime: number | null;
  gameStatus: 'waiting' | 'playing' | 'paused';
  usedIdioms: Set<string>;
}

export interface AnswerResult {
  success: boolean;
  message: string;
  playerId?: string;
  playerNickname?: string;
  score?: number;
  newIdiom?: string;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  message: string;
  timestamp: number;
  type: 'system' | 'player';
}
