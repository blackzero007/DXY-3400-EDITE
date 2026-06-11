export interface Player {
  id: string;
  nickname: string;
  score: number;
  isOnline: boolean;
  joinedAt: number;
  roomId: string | null;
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

export interface Room {
  id: string;
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  password?: string;
  createdAt: number;
  createdBy: string;
  lastActivityAt: number;
}

export interface RoomInfo {
  id: string;
  name: string;
  maxPlayers: number;
  currentPlayers: number;
  isPrivate: boolean;
  createdAt: number;
  createdBy: string;
  gameStatus: 'waiting' | 'playing' | 'paused';
}
