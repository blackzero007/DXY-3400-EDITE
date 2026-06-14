import type { AchievementType, PlayerAchievementProgress } from './achievement';

export type PlayerStatus = 'online' | 'away' | 'answering';

export interface IdiomDetail {
  idiom: string;
  pinyin: string;
  definition: string;
  origin: string;
  example: string;
}

export interface ScoreBreakdown {
  baseScore: number;
  comboBonus: number;
  timeBonus: number;
  totalScore: number;
}

export interface Player {
  id: string;
  nickname: string;
  score: number;
  historicalHighScore: number;
  isOnline: boolean;
  status: PlayerStatus;
  lastActiveAt: number;
  joinedAt: number;
  roomId: string | null;
  coins: number;
  consecutiveCorrect: number;
  achievements: AchievementType[];
  achievementProgress: Record<string, PlayerAchievementProgress>;
  equippedTitle: string | null;
  isSpectator: boolean;
  stats: {
    totalCorrect: number;
    maxConsecutive: number;
    chatMessages: number;
    itemsUsed: number;
    roomsCreated: number;
    firstPlaceCount: number;
    dailyChallengeCompleted: number;
    speedAnswers: number;
    radicalCounts: Record<string, number>;
    answeredIdioms: string[];
    perfectRoundCount: number;
  };
}

export interface GameState {
  currentIdiom: string;
  currentIdiomDetail: IdiomDetail | null;
  chain: string[];
  players: Player[];
  roundStartTime: number;
  lastAnswerBy: string | null;
  lastAnswerByNickname: string | null;
  lastAnswerTime: number | null;
  gameStatus: 'waiting' | 'playing' | 'paused';
}

import type { AchievementUnlockedEvent } from './achievement';

export type AnswerErrorType = 'not_idiom' | 'first_char_mismatch' | 'already_used';

export interface AnswerResult {
  success: boolean;
  message: string;
  errorType?: AnswerErrorType;
  suggestion?: string;
  playerId?: string;
  playerNickname?: string;
  score?: number;
  newIdiom?: string;
  achievements?: AchievementUnlockedEvent[];
  scoreBreakdown?: ScoreBreakdown;
  consecutiveCorrect?: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  message: string;
  timestamp: number;
  type: 'system' | 'player';
  equippedTitle?: string | null;
}

export interface Room {
  id: string;
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  createdAt: number;
  createdBy: string;
  idiomPackId?: string;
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
  idiomPackId?: string;
  idiomPackName?: string;
}

export interface IdiomPackInfo {
  id: string;
  name: string;
}

export interface IdiomPackListItem {
  id: string;
  name: string;
  description: string;
  author: string;
  enabled: boolean;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
  idiomCount: number;
}

export interface GameStateWithIdiomPack extends GameState {
  idiomPack?: IdiomPackInfo;
}

export type ItemType = 'hint_suggest' | 'hint_eliminate' | 'hint_autofill';

export interface ItemConfig {
  type: ItemType;
  name: string;
  cost: number;
  description: string;
  icon: string;
}

export const ITEM_CONFIGS: ItemConfig[] = [
  { type: 'hint_suggest', name: '灵感提示', cost: 10, description: '显示3个可选成语', icon: '💡' },
  { type: 'hint_eliminate', name: '排除干扰', cost: 5, description: '排除一个错误选项', icon: '🚫' },
  { type: 'hint_autofill', name: '自动填充', cost: 20, description: '自动填充正确答案', icon: '✨' },
];

export interface ItemResult {
  success: boolean;
  message: string;
  itemType?: ItemType;
  data?: {
    suggestions?: string[];
    eliminated?: string;
    autofill?: string;
  };
  coinsRemaining?: number;
  achievements?: AchievementUnlockedEvent[];
}
