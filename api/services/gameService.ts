import { GameState, Player, AnswerResult } from '../types/game.js';
import { isValidIdiom, getLastChar, getFirstChar, getRandomIdiom, getValidNextIdioms } from '../data/idioms.js';

export class GameService {
  private state: GameState;
  public roomId: string;

  constructor(roomId: string) {
    this.roomId = roomId;
    const startIdiom = this.getStartIdiom();
    this.state = {
      currentIdiom: startIdiom,
      chain: [startIdiom],
      players: [],
      roundStartTime: Date.now(),
      lastAnswerBy: null,
      lastAnswerByNickname: null,
      lastAnswerTime: null,
      gameStatus: 'waiting',
      usedIdioms: new Set([startIdiom]),
    };
  }

  private getStartIdiom(): string {
    for (let i = 0; i < 100; i++) {
      const idiom = getRandomIdiom();
      if (getValidNextIdioms(idiom).length > 5) {
        return idiom;
      }
    }
    return '一心一意';
  }

  getState(): Omit<GameState, 'usedIdioms'> {
    const { usedIdioms, ...rest } = this.state;
    return rest;
  }

  addPlayer(playerId: string, nickname: string): Player {
    const existingPlayer = this.state.players.find(p => p.id === playerId);
    if (existingPlayer) {
      existingPlayer.isOnline = true;
      existingPlayer.roomId = this.roomId;
      return existingPlayer;
    }

    const player: Player = {
      id: playerId,
      nickname,
      score: 0,
      isOnline: true,
      joinedAt: Date.now(),
      roomId: this.roomId,
    };

    this.state.players.push(player);
    
    if (this.state.gameStatus === 'waiting' && this.state.players.length >= 1) {
      this.state.gameStatus = 'playing';
    }

    return player;
  }

  removePlayer(playerId: string): void {
    const player = this.state.players.find(p => p.id === playerId);
    if (player) {
      player.isOnline = false;
    }
  }

  getPlayer(playerId: string): Player | undefined {
    return this.state.players.find(p => p.id === playerId);
  }

  getOnlinePlayerCount(): number {
    return this.state.players.filter(p => p.isOnline).length;
  }

  getPlayerCount(): number {
    return this.state.players.length;
  }

  hasAnyOnlinePlayers(): boolean {
    return this.state.players.some(p => p.isOnline);
  }

  submitAnswer(playerId: string, answer: string): AnswerResult {
    const player = this.state.players.find(p => p.id === playerId);
    
    if (!player) {
      return { success: false, message: '玩家不存在，请先加入游戏' };
    }

    if (!player.isOnline) {
      return { success: false, message: '玩家已离线' };
    }

    const trimmedAnswer = answer.trim();
    
    if (!trimmedAnswer) {
      return { success: false, message: '请输入成语' };
    }

    if (trimmedAnswer.length !== 4) {
      return { success: false, message: '必须是四字成语' };
    }

    if (!isValidIdiom(trimmedAnswer)) {
      return { success: false, message: `"${trimmedAnswer}" 不是合法成语` };
    }

    const currentIdiom = this.state.currentIdiom;
    const lastChar = getLastChar(currentIdiom);
    const firstChar = getFirstChar(trimmedAnswer);

    if (lastChar !== firstChar) {
      return { 
        success: false, 
        message: `首字不匹配！需要以「${lastChar}」开头，你输入的是「${firstChar}」` 
      };
    }

    if (this.state.usedIdioms.has(trimmedAnswer)) {
      return { success: false, message: `"${trimmedAnswer}" 已经用过了` };
    }

    const scoreEarned = this.calculateScore();
    player.score += scoreEarned;

    this.state.currentIdiom = trimmedAnswer;
    this.state.chain.push(trimmedAnswer);
    this.state.usedIdioms.add(trimmedAnswer);
    this.state.lastAnswerBy = playerId;
    this.state.lastAnswerByNickname = player.nickname;
    this.state.lastAnswerTime = Date.now();
    this.state.roundStartTime = Date.now();

    this.sortPlayers();

    return {
      success: true,
      message: `答对了！+${scoreEarned}分`,
      playerId,
      playerNickname: player.nickname,
      score: scoreEarned,
      newIdiom: trimmedAnswer,
    };
  }

  private calculateScore(): number {
    const baseScore = 10;
    const chainBonus = Math.floor(this.state.chain.length / 5) * 5;
    return baseScore + chainBonus;
  }

  private sortPlayers(): void {
    this.state.players.sort((a, b) => b.score - a.score);
  }

  resetGame(): void {
    const startIdiom = this.getStartIdiom();
    this.state.currentIdiom = startIdiom;
    this.state.chain = [startIdiom];
    this.state.usedIdioms = new Set([startIdiom]);
    this.state.roundStartTime = Date.now();
    this.state.lastAnswerBy = null;
    this.state.lastAnswerByNickname = null;
    this.state.lastAnswerTime = null;
    
    this.state.players.forEach(p => {
      p.score = 0;
    });
  }

  getPlayerRank(playerId: string): number {
    const sortedPlayers = [...this.state.players].sort((a, b) => b.score - a.score);
    return sortedPlayers.findIndex(p => p.id === playerId) + 1;
  }

  getOnlinePlayers(): Player[] {
    return this.state.players.filter(p => p.isOnline);
  }
}
