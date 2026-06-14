import { GameState, Player, AnswerResult, ItemResult, ItemType, ITEM_CONFIGS, ScoreBreakdown, PlayerStatus } from '../types/game.js';
import {
  isValidIdiom,
  getLastChar,
  getFirstChar,
  getRandomIdiom,
  getValidNextIdioms,
  createIdiomContext,
  getIdiomDetail,
  validateAnswer,
  type IdiomContext,
} from '../data/idioms.js';
import {
  initPlayerAchievements,
  checkAchievementsOnAnswer,
  checkAchievementsOnItemUse,
} from './achievementService.js';
import { ReplayRecorder } from './replayService.js';
import { idiomPackService } from './idiomPackService.js';

export const MAX_ROUNDS = 50;
export const AWAY_TIMEOUT = 3 * 60 * 1000;
const STATUS_CHECK_INTERVAL = 30 * 1000;

export class GameService {
  private state: GameState;
  public roomId: string;
  public replayRecorder: ReplayRecorder | null = null;
  private idiomCtx: IdiomContext;
  public idiomPackId: string;
  public idiomPackName: string;
  private statusCheckInterval: NodeJS.Timeout | null = null;

  constructor(roomId: string, idiomPackId?: string) {
    this.roomId = roomId;
    this.idiomPackId = idiomPackId || 'default';

    const pack = idiomPackService.getPack(this.idiomPackId);
    if (pack && pack.enabled) {
      this.idiomCtx = createIdiomContext(pack.idioms);
      this.idiomPackName = pack.name;
    } else {
      this.idiomCtx = createIdiomContext();
      this.idiomPackName = '默认成语包';
      this.idiomPackId = 'default';
    }

    const startIdiom = this.getStartIdiom();
    this.state = {
      currentIdiom: startIdiom,
      currentIdiomDetail: getIdiomDetail(startIdiom),
      chain: [startIdiom],
      players: [],
      roundStartTime: Date.now(),
      lastAnswerBy: null,
      lastAnswerByNickname: null,
      lastAnswerTime: null,
      gameStatus: 'waiting',
      usedIdioms: new Set([startIdiom]),
    };

    this.startStatusCheck();
  }

  private startStatusCheck(): void {
    this.statusCheckInterval = setInterval(() => {
      this.checkPlayerActivity();
    }, STATUS_CHECK_INTERVAL);
  }

  public stopStatusCheck(): void {
    if (this.statusCheckInterval) {
      clearInterval(this.statusCheckInterval);
      this.statusCheckInterval = null;
    }
  }

  private checkPlayerActivity(): void {
    const now = Date.now();
    let changed = false;

    for (const player of this.state.players) {
      if (!player.isOnline || player.isSpectator) continue;
      if (player.status === 'answering') continue;

      const timeSinceActive = now - player.lastActiveAt;
      if (timeSinceActive >= AWAY_TIMEOUT && player.status === 'online') {
        player.status = 'away';
        changed = true;
      }
    }
  }

  public touchPlayer(playerId: string): void {
    const player = this.state.players.find(p => p.id === playerId);
    if (player) {
      player.lastActiveAt = Date.now();
      if (player.status === 'away') {
        player.status = 'online';
      }
    }
  }

  public setPlayerAnswering(playerId: string, isAnswering: boolean): void {
    const player = this.state.players.find(p => p.id === playerId);
    if (player && player.isOnline && !player.isSpectator) {
      if (isAnswering) {
        player.status = 'answering';
        player.lastActiveAt = Date.now();
      } else {
        player.status = 'online';
      }
    }
  }

  setReplayRecorder(recorder: ReplayRecorder): void {
    this.replayRecorder = recorder;
  }

  private getStartIdiom(): string {
    for (let i = 0; i < 100; i++) {
      const idiom = getRandomIdiom(this.idiomCtx);
      if (getValidNextIdioms(idiom, this.idiomCtx).length > 5) {
        return idiom;
      }
    }
    return this.idiomCtx.idiomList[0] || '一心一意';
  }

  getState(): Omit<GameState, 'usedIdioms'> {
    const { usedIdioms, ...rest } = this.state;
    return rest;
  }

  getIdiomPackInfo(): { id: string; name: string } {
    return { id: this.idiomPackId, name: this.idiomPackName };
  }

  addPlayer(playerId: string, nickname: string, isReconnect = false): Player {
    const existingPlayer = this.state.players.find(p => p.id === playerId);
    if (existingPlayer) {
      existingPlayer.isOnline = true;
      existingPlayer.roomId = this.roomId;
      existingPlayer.lastActiveAt = Date.now();
      existingPlayer.status = isReconnect ? (existingPlayer.status === 'answering' ? 'answering' : 'online') : 'online';
      if (!isReconnect) {
        initPlayerAchievements(existingPlayer);
      }
      return existingPlayer;
    }

    const now = Date.now();
    const player: Player = {
      id: playerId,
      nickname,
      score: 0,
      historicalHighScore: 0,
      isOnline: true,
      status: 'online',
      lastActiveAt: now,
      joinedAt: now,
      roomId: this.roomId,
      coins: 0,
      consecutiveCorrect: 0,
      achievements: [],
      achievementProgress: {},
      equippedTitle: null,
      isSpectator: false,
      stats: {
        totalCorrect: 0,
        maxConsecutive: 0,
        chatMessages: 0,
        itemsUsed: 0,
        roomsCreated: 0,
        firstPlaceCount: 0,
        dailyChallengeCompleted: 0,
        speedAnswers: 0,
        radicalCounts: {},
        answeredIdioms: new Set(),
        perfectRoundCount: 0,
      },
    };
    initPlayerAchievements(player);

    this.state.players.push(player);
    
    if (this.state.gameStatus === 'waiting' && this.state.players.filter(p => !p.isSpectator).length >= 1) {
      this.state.gameStatus = 'playing';
    }

    if (this.replayRecorder) {
      this.replayRecorder.recordPlayerJoin(player);
    }

    return player;
  }

  removePlayer(playerId: string): void {
    const player = this.state.players.find(p => p.id === playerId);
    if (player) {
      player.isOnline = false;
      player.status = 'away';
      if (this.replayRecorder) {
        this.replayRecorder.recordPlayerLeave(playerId, player.nickname);
      }
    }
  }

  permanentlyRemovePlayer(playerId: string): void {
    const idx = this.state.players.findIndex(p => p.id === playerId);
    if (idx !== -1) {
      this.state.players.splice(idx, 1);
    }
  }

  getPlayer(playerId: string): Player | undefined {
    return this.state.players.find(p => p.id === playerId);
  }

  getOnlinePlayerCount(): number {
    return this.state.players.filter(p => p.isOnline && !p.isSpectator).length;
  }

  getPlayerCount(): number {
    return this.state.players.length;
  }

  hasAnyOnlinePlayers(): boolean {
    return this.state.players.some(p => p.isOnline);
  }

  submitAnswer(playerId: string, answer: string): AnswerResult & { gameEnded?: boolean; endReason?: 'max_rounds' | 'no_idioms' } {
    const player = this.state.players.find(p => p.id === playerId);
    
    if (!player) {
      const result = { success: false, message: '玩家不存在，请先加入游戏' };
      if (this.replayRecorder) {
        this.replayRecorder.recordPlayerAnswer(playerId, 'unknown', answer, false, result.message);
      }
      return result;
    }

    if (!player.isOnline) {
      const result = { success: false, message: '玩家已离线' };
      if (this.replayRecorder) {
        this.replayRecorder.recordPlayerAnswer(playerId, player.nickname, answer, false, result.message);
      }
      return result;
    }

    this.touchPlayer(playerId);
    player.status = 'online';

    const validation = validateAnswer(answer, this.state.currentIdiom, this.state.usedIdioms, this.idiomCtx);

    if (!validation.valid) {
      let message = '';
      if (validation.errorType === 'not_idiom') {
        message = validation.resolvedIdiom
          ? `"${validation.resolvedIdiom}" 不是合法成语`
          : `"${answer.trim()}" 不是合法成语`;
      } else if (validation.errorType === 'first_char_mismatch') {
        const displayIdiom = validation.resolvedIdiom || answer.trim();
        const actualFirst = validation.resolvedIdiom ? getFirstChar(validation.resolvedIdiom) : '?';
        message = `首字不匹配！需要以「${validation.expectedFirstChar}」开头，你输入的「${displayIdiom}」以「${actualFirst}」开头`;
      } else if (validation.errorType === 'already_used') {
        message = `"${validation.resolvedIdiom || answer.trim()}" 已经用过了`;
      }

      const result: AnswerResult = {
        success: false,
        message,
        errorType: validation.errorType,
        suggestion: validation.suggestion,
      };
      if (this.replayRecorder) {
        this.replayRecorder.recordPlayerAnswer(playerId, player.nickname, answer, false, message);
      }
      if (validation.errorType === 'first_char_mismatch' || validation.errorType === 'already_used') {
        player.consecutiveCorrect = 0;
      }
      return result;
    }

    const trimmedAnswer = validation.resolvedIdiom!;

    const answerTime = Date.now();
    const scoreBreakdown = this.calculateScore(player.consecutiveCorrect, answerTime);
    const scoreEarned = scoreBreakdown.totalScore;
    player.score += scoreEarned;
    if (player.score > player.historicalHighScore) {
      player.historicalHighScore = player.score;
    }

    player.consecutiveCorrect += 1;
    if (player.consecutiveCorrect > player.stats.maxConsecutive) {
      player.stats.maxConsecutive = player.consecutiveCorrect;
    }

    const elapsedSeconds = (answerTime - this.state.roundStartTime) / 1000;
    if (elapsedSeconds <= 5) {
      player.stats.speedAnswers += 1;
    }
    const coinEarned = this.calculateCoinReward(player.consecutiveCorrect);
    if (coinEarned > 0) {
      player.coins += coinEarned;
    }

    this.state.currentIdiom = trimmedAnswer;
    this.state.currentIdiomDetail = getIdiomDetail(trimmedAnswer);
    this.state.chain.push(trimmedAnswer);
    this.state.usedIdioms.add(trimmedAnswer);
    this.state.lastAnswerBy = playerId;
    this.state.lastAnswerByNickname = player.nickname;
    this.state.lastAnswerTime = Date.now();
    this.state.roundStartTime = Date.now();

    this.sortPlayers();

    const achievements = checkAchievementsOnAnswer(player, trimmedAnswer, 0, this.state.roundStartTime);

    if (this.replayRecorder) {
      this.replayRecorder.recordPlayerAnswer(playerId, player.nickname, trimmedAnswer, true, '答对了', scoreEarned);
      this.replayRecorder.recordIdiomChange(trimmedAnswer, playerId, player.nickname);
      this.replayRecorder.recordScoreUpdate(playerId, player.nickname, scoreEarned, player.score);
    }

    let gameEnded = false;
    let endReason: 'max_rounds' | 'no_idioms' | undefined;

    if (this.state.chain.length >= MAX_ROUNDS) {
      gameEnded = true;
      endReason = 'max_rounds';
    } else {
      const validNext = getValidNextIdioms(trimmedAnswer, this.idiomCtx).filter(
        (idiom) => !this.state.usedIdioms.has(idiom)
      );
      if (validNext.length === 0) {
        gameEnded = true;
        endReason = 'no_idioms';
      }
    }

    return {
      success: true,
      message: coinEarned > 0 ? `答对了！+${scoreEarned}分，+${coinEarned}金币` : `答对了！+${scoreEarned}分`,
      playerId,
      playerNickname: player.nickname,
      score: scoreEarned,
      scoreBreakdown,
      consecutiveCorrect: player.consecutiveCorrect,
      newIdiom: trimmedAnswer,
      achievements: achievements.length > 0 ? achievements : undefined,
      gameEnded,
      endReason,
    };
  }

  private calculateScore(currentConsecutiveCorrect: number, answerTime: number): ScoreBreakdown {
    const baseScore = 10;

    const comboBonus = currentConsecutiveCorrect * 2;

    const elapsedMs = answerTime - this.state.roundStartTime;
    const elapsedSeconds = elapsedMs / 1000;
    let timeBonus = 0;
    if (elapsedSeconds <= 3) {
      timeBonus = 5;
    } else if (elapsedSeconds <= 5) {
      timeBonus = 3;
    }

    const totalScore = baseScore + comboBonus + timeBonus;

    return {
      baseScore,
      comboBonus,
      timeBonus,
      totalScore,
    };
  }

  private calculateCoinReward(consecutiveCorrect: number): number {
    if (consecutiveCorrect < 2) return 0;
    if (consecutiveCorrect === 2) return 3;
    if (consecutiveCorrect === 3) return 5;
    return 5 + (consecutiveCorrect - 3) * 2;
  }

  useItem(playerId: string, itemType: ItemType): ItemResult {
    const player = this.state.players.find(p => p.id === playerId);

    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    if (!player.isOnline) {
      return { success: false, message: '玩家已离线' };
    }

    this.touchPlayer(playerId);

    const config = ITEM_CONFIGS.find(c => c.type === itemType);
    if (!config) {
      return { success: false, message: '无效的道具类型' };
    }

    if (player.coins < config.cost) {
      return { success: false, message: `金币不足！需要${config.cost}金币，当前${player.coins}金币`, coinsRemaining: player.coins };
    }

    const lastChar = getLastChar(this.state.currentIdiom);
    const allIdioms = this.idiomCtx.idiomSet;

    switch (itemType) {
      case 'hint_suggest': {
        const validNext = getValidNextIdioms(this.state.currentIdiom, this.idiomCtx)
          .filter(idiom => !this.state.usedIdioms.has(idiom));

        if (validNext.length === 0) {
          return { success: false, message: '当前没有可用的成语提示', coinsRemaining: player.coins };
        }

        const shuffled = [...validNext].sort(() => Math.random() - 0.5);
        const suggestions = shuffled.slice(0, Math.min(3, shuffled.length));

        player.coins -= config.cost;
        const achievements = checkAchievementsOnItemUse(player);
        return {
          success: true,
          message: `消耗${config.cost}金币，获得灵感提示！`,
          itemType,
          data: { suggestions },
          coinsRemaining: player.coins,
          achievements: achievements.length > 0 ? achievements : undefined,
        };
      }

      case 'hint_eliminate': {
        const usedMatchingIdioms = Array.from(this.state.usedIdioms)
          .filter(idiom => idiom.startsWith(lastChar));

        if (usedMatchingIdioms.length > 0) {
          const eliminated = usedMatchingIdioms[Math.floor(Math.random() * usedMatchingIdioms.length)];
          player.coins -= config.cost;
          const achievements = checkAchievementsOnItemUse(player);
          return {
            success: true,
            message: `消耗${config.cost}金币，「${eliminated}」已被使用，不可再用！`,
            itemType,
            data: { eliminated },
            coinsRemaining: player.coins,
            achievements: achievements.length > 0 ? achievements : undefined,
          };
        }

        const wrongIdioms = Array.from(allIdioms)
          .filter(idiom => !idiom.startsWith(lastChar) && !this.state.usedIdioms.has(idiom));

        if (wrongIdioms.length === 0) {
          return { success: false, message: '当前没有可排除的选项', coinsRemaining: player.coins };
        }

        const eliminated = wrongIdioms[Math.floor(Math.random() * wrongIdioms.length)];
        player.coins -= config.cost;
        const achievements = checkAchievementsOnItemUse(player);
        return {
          success: true,
          message: `消耗${config.cost}金币，「${eliminated}」首字不匹配，不是正确答案！`,
          itemType,
          data: { eliminated },
          coinsRemaining: player.coins,
          achievements: achievements.length > 0 ? achievements : undefined,
        };
      }

      case 'hint_autofill': {
        const validNext = getValidNextIdioms(this.state.currentIdiom, this.idiomCtx)
          .filter(idiom => !this.state.usedIdioms.has(idiom));

        if (validNext.length === 0) {
          return { success: false, message: '当前没有可自动填充的成语', coinsRemaining: player.coins };
        }

        const autofill = validNext[Math.floor(Math.random() * validNext.length)];
        player.coins -= config.cost;
        const achievements = checkAchievementsOnItemUse(player);
        return {
          success: true,
          message: `消耗${config.cost}金币，自动填充！`,
          itemType,
          data: { autofill },
          coinsRemaining: player.coins,
          achievements: achievements.length > 0 ? achievements : undefined,
        };
      }

      default:
        return { success: false, message: '未知道具类型' };
    }
  }

  private sortPlayers(): void {
    this.state.players.sort((a, b) => b.score - a.score);
  }

  resetGame(): void {
    const startIdiom = this.getStartIdiom();
    this.state.currentIdiom = startIdiom;
    this.state.currentIdiomDetail = getIdiomDetail(startIdiom);
    this.state.chain = [startIdiom];
    this.state.usedIdioms = new Set([startIdiom]);
    this.state.roundStartTime = Date.now();
    this.state.lastAnswerBy = null;
    this.state.lastAnswerByNickname = null;
    this.state.lastAnswerTime = null;
    
    this.state.players.forEach(p => {
      p.score = 0;
      p.coins = 0;
      p.consecutiveCorrect = 0;
    });
  }

  getPlayerRank(playerId: string): number {
    const sortedPlayers = [...this.state.players].sort((a, b) => b.score - a.score);
    return sortedPlayers.findIndex(p => p.id === playerId) + 1;
  }

  getOnlinePlayers(): Player[] {
    return this.state.players.filter(p => p.isOnline);
  }

  getLeaderboard(page: number = 1, pageSize: number = 10): {
    players: Player[];
    totalPages: number;
    totalPlayers: number;
    currentPage: number;
    pageSize: number;
  } {
    const filteredPlayers = [...this.state.players]
      .filter(p => (p.isOnline || p.score > 0) && !p.isSpectator)
      .sort((a, b) => b.score - a.score);

    const totalPlayers = filteredPlayers.length;
    const totalPages = Math.ceil(totalPlayers / pageSize);
    const currentPage = Math.max(1, Math.min(page, totalPages || 1));
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const players = filteredPlayers.slice(startIndex, endIndex);

    return {
      players,
      totalPages,
      totalPlayers,
      currentPage,
      pageSize,
    };
  }

  destroy(): void {
    this.stopStatusCheck();
  }
}
