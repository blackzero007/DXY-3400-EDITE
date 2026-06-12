export interface DailyChallengeRound {
  round: number;
  idiom: string;
  lastChar: string;
}

export interface DailyChallengeState {
  date: string;
  totalRounds: number;
  currentRound: number;
  chain: string[];
  timeRemaining: number;
  score: number;
  isComplete: boolean;
  correctCount: number;
}

export interface DailyChallengeResult {
  success: boolean;
  message: string;
  round?: number;
  idiom?: string;
  score?: number;
  isCorrect?: boolean;
  isComplete?: boolean;
  correctAnswer?: string;
}

export interface DailyChallengeFinalResult {
  date: string;
  score: number;
  correctCount: number;
  totalRounds: number;
  bestScore: number;
  rankingPercent: number;
  totalPlayers: number;
  chain: string[];
}

export interface DailyChallengeInfo {
  date: string;
  totalRounds: number;
  hasPlayedToday: boolean;
  todayScore: number;
  bestScore: number;
}

export interface DailyPlayerRecord {
  playerId: string;
  nickname: string;
  score: number;
  correctCount: number;
  completedAt: number;
}
