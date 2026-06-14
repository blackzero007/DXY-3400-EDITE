import { idioms, getFirstChar, getLastChar, getValidNextIdioms, resolveIdiom, normalizeInput } from '../data/idioms.js';
import type {
  DailyChallengeResult,
  DailyChallengeFinalResult,
  DailyChallengeInfo,
  DailyPlayerRecord,
} from '../types/dailyChallenge.js';

const TOTAL_ROUNDS = 10;
const ROUND_TIME = 15;
const BASE_SCORE = 10;

interface PlayerSession {
  currentRound: number;
  chain: string[];
  score: number;
  correctCount: number;
  startTime: number;
  roundStartTime: number;
  isComplete: boolean;
  nickname: string;
}

class DailyChallengeService {
  private dailyChain: string[] = [];
  private currentDate: string = '';
  private playerSessions: Map<string, PlayerSession> = new Map();
  private dailyRecords: Map<string, DailyPlayerRecord> = new Map();
  private bestScores: Map<string, number> = new Map();

  constructor() {
    this.generateDailyChain();
    setInterval(() => this.checkDateReset(), 60000);
  }

  private getDateString(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  private seededRandom(seed: number): () => number {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  private getDateSeed(): number {
    const date = this.getDateString();
    let seed = 0;
    for (let i = 0; i < date.length; i++) {
      seed = (seed * 31 + date.charCodeAt(i)) % 100000;
    }
    return seed;
  }

  private generateDailyChain(): void {
    const dateStr = this.getDateString();
    if (this.currentDate === dateStr && this.dailyChain.length > 0) {
      return;
    }

    this.currentDate = dateStr;
    const seed = this.getDateSeed();
    const random = this.seededRandom(seed);

    const chain: string[] = [];
    const usedIdioms = new Set<string>();

    let startIndex = Math.floor(random() * idioms.length);
    let startIdiom = idioms[startIndex];

    let attempts = 0;
    while (getValidNextIdioms(startIdiom).length < 3 && attempts < 200) {
      startIndex = Math.floor(random() * idioms.length);
      startIdiom = idioms[startIndex];
      attempts++;
    }

    chain.push(startIdiom);
    usedIdioms.add(startIdiom);

    for (let i = 1; i <= TOTAL_ROUNDS; i++) {
      const lastChar = getLastChar(chain[i - 1]);
      const validNext = idioms.filter(
        (idiom) => getFirstChar(idiom) === lastChar && !usedIdioms.has(idiom)
      );

      if (validNext.length === 0) {
        break;
      }

      const nextIndex = Math.floor(random() * validNext.length);
      const nextIdiom = validNext[nextIndex];
      chain.push(nextIdiom);
      usedIdioms.add(nextIdiom);
    }

    while (chain.length <= TOTAL_ROUNDS) {
      chain.push(chain[chain.length - 1]);
    }

    this.dailyChain = chain;
    this.dailyRecords.clear();
    this.playerSessions.clear();
  }

  private checkDateReset(): void {
    const newDate = this.getDateString();
    if (newDate !== this.currentDate) {
      this.generateDailyChain();
    }
  }

  getDailyChain(): string[] {
    this.generateDailyChain();
    return this.dailyChain;
  }

  getCurrentDate(): string {
    this.generateDailyChain();
    return this.currentDate;
  }

  getInfo(playerId: string): DailyChallengeInfo {
    this.generateDailyChain();
    const record = this.dailyRecords.get(playerId);
    const bestScore = this.bestScores.get(playerId) || 0;

    return {
      date: this.currentDate,
      totalRounds: TOTAL_ROUNDS,
      hasPlayedToday: !!record,
      todayScore: record?.score || 0,
      bestScore,
    };
  }

  startChallenge(playerId: string, nickname: string): {
    date: string;
    totalRounds: number;
    currentRound: number;
    firstIdiom: string;
    lastChar: string;
    timeRemaining: number;
  } {
    this.generateDailyChain();

    const existingRecord = this.dailyRecords.get(playerId);
    if (existingRecord) {
      throw new Error('今天已经完成过挑战了，明天再来吧！');
    }

    const session: PlayerSession = {
      currentRound: 1,
      chain: [this.dailyChain[0]],
      score: 0,
      correctCount: 0,
      startTime: Date.now(),
      roundStartTime: Date.now(),
      isComplete: false,
      nickname: nickname.trim(),
    };

    this.playerSessions.set(playerId, session);

    return {
      date: this.currentDate,
      totalRounds: TOTAL_ROUNDS,
      currentRound: 1,
      firstIdiom: this.dailyChain[0],
      lastChar: getLastChar(this.dailyChain[0]),
      timeRemaining: ROUND_TIME,
    };
  }

  submitAnswer(playerId: string, answer: string): DailyChallengeResult {
    this.generateDailyChain();

    const session = this.playerSessions.get(playerId);
    if (!session) {
      return { success: false, message: '请先开始挑战' };
    }

    if (session.isComplete) {
      return { success: false, message: '挑战已结束' };
    }

    const elapsed = (Date.now() - session.roundStartTime) / 1000;

    const normalizedAnswer = normalizeInput(answer);
    const resolvedAnswer = resolveIdiom(normalizedAnswer) || normalizedAnswer;
    const expectedIdiom = this.dailyChain[session.currentRound];
    const lastChar = getLastChar(this.dailyChain[session.currentRound - 1]);
    const firstChar = getFirstChar(resolvedAnswer);

    let isCorrect = false;

    if (elapsed > ROUND_TIME) {
      isCorrect = false;
    } else if (resolvedAnswer.length < 4) {
      isCorrect = false;
    } else if (firstChar !== lastChar) {
      isCorrect = false;
    } else if (resolvedAnswer === expectedIdiom) {
      isCorrect = true;
    } else {
      const validNext = getValidNextIdioms(this.dailyChain[session.currentRound - 1]);
      isCorrect = validNext.includes(resolvedAnswer) && !session.chain.includes(resolvedAnswer);
    }

    if (isCorrect) {
      const chainBonus = Math.floor(session.currentRound / 3) * 5;
      const scoreEarned = BASE_SCORE + chainBonus;
      session.score += scoreEarned;
      session.correctCount += 1;
      session.chain.push(resolvedAnswer);
    } else {
      session.chain.push(expectedIdiom);
    }

    session.currentRound += 1;

    if (session.currentRound > TOTAL_ROUNDS) {
      session.isComplete = true;
      this.dailyRecords.set(playerId, {
        playerId,
        nickname: session.nickname,
        score: session.score,
        correctCount: session.correctCount,
        completedAt: Date.now(),
      });

      const currentBest = this.bestScores.get(playerId) || 0;
      if (session.score > currentBest) {
        this.bestScores.set(playerId, session.score);
      }

      return {
        success: true,
        message: isCorrect ? '答对了！挑战完成！' : '答错了！挑战完成！',
        round: session.currentRound - 1,
        idiom: isCorrect ? resolvedAnswer : expectedIdiom,
        score: session.score,
        isCorrect,
        isComplete: true,
        correctAnswer: expectedIdiom,
      };
    }

    session.roundStartTime = Date.now();

    return {
      success: true,
      message: isCorrect ? '答对了！' : '答错了，继续加油！',
      round: session.currentRound,
      idiom: this.dailyChain[session.currentRound - 1],
      score: session.score,
      isCorrect,
      isComplete: false,
      correctAnswer: isCorrect ? undefined : expectedIdiom,
    };
  }

  skipRound(playerId: string): DailyChallengeResult {
    this.generateDailyChain();

    const session = this.playerSessions.get(playerId);
    if (!session) {
      return { success: false, message: '请先开始挑战' };
    }

    if (session.isComplete) {
      return { success: false, message: '挑战已结束' };
    }

    const expectedIdiom = this.dailyChain[session.currentRound];
    session.chain.push(expectedIdiom);
    session.currentRound += 1;

    if (session.currentRound > TOTAL_ROUNDS) {
      session.isComplete = true;
      this.dailyRecords.set(playerId, {
        playerId,
        nickname: session.nickname,
        score: session.score,
        correctCount: session.correctCount,
        completedAt: Date.now(),
      });

      const currentBest = this.bestScores.get(playerId) || 0;
      if (session.score > currentBest) {
        this.bestScores.set(playerId, session.score);
      }

      return {
        success: true,
        message: '时间到！挑战完成！',
        round: session.currentRound - 1,
        idiom: expectedIdiom,
        score: session.score,
        isCorrect: false,
        isComplete: true,
        correctAnswer: expectedIdiom,
      };
    }

    session.roundStartTime = Date.now();

    return {
      success: true,
      message: '时间到，下一题！',
      round: session.currentRound,
      idiom: this.dailyChain[session.currentRound - 1],
      score: session.score,
      isCorrect: false,
      isComplete: false,
      correctAnswer: expectedIdiom,
    };
  }

  getFinalResult(playerId: string): DailyChallengeFinalResult | null {
    this.generateDailyChain();

    const record = this.dailyRecords.get(playerId);
    const session = this.playerSessions.get(playerId);

    if (!record && !session?.isComplete) {
      return null;
    }

    const score = record?.score || session?.score || 0;
    const correctCount = record?.correctCount || session?.correctCount || 0;
    const chain = session?.chain || this.dailyChain;
    const bestScore = this.bestScores.get(playerId) || 0;

    const allScores = Array.from(this.dailyRecords.values()).map((r) => r.score);
    const totalPlayers = allScores.length;

    let rankingPercent = 50;
    if (totalPlayers > 0) {
      const playersBelow = allScores.filter((s) => s < score).length;
      rankingPercent = Math.round((playersBelow / totalPlayers) * 100);
    }

    return {
      date: this.currentDate,
      score,
      correctCount,
      totalRounds: TOTAL_ROUNDS,
      bestScore: Math.max(bestScore, score),
      rankingPercent,
      totalPlayers,
      chain,
    };
  }

  getSession(playerId: string): PlayerSession | undefined {
    return this.playerSessions.get(playerId);
  }
}

export const dailyChallengeService = new DailyChallengeService();
