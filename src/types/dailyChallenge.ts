export interface DailyChallengeInfo {
  date: string;
  totalRounds: number;
  hasPlayedToday: boolean;
  todayScore: number;
  bestScore: number;
}

export interface DailyChallengeStarted {
  date: string;
  totalRounds: number;
  currentRound: number;
  firstIdiom: string;
  lastChar: string;
  timeRemaining: number;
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
