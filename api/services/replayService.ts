import type { GameReplay, ReplayEvent } from '../types/replay.js';
import type { Player, ChatMessage } from '../types/game.js';

function generateReplayId(): string {
  return 'replay_' + Math.random().toString(36).substring(2, 12) + Date.now().toString(36);
}

class ReplayRecorder {
  private events: ReplayEvent[] = [];
  private roomId: string;
  private roomName: string;
  private startedAt: number;
  private isRecording: boolean = true;

  constructor(roomId: string, roomName: string, initialIdiom: string) {
    this.roomId = roomId;
    this.roomName = roomName;
    this.startedAt = Date.now();
    this.recordEvent({
      type: 'game_start',
      timestamp: this.startedAt,
      initialIdiom,
    });
  }

  recordEvent<T extends ReplayEvent>(event: T): void {
    if (!this.isRecording) return;
    this.events.push(event);
  }

  recordPlayerJoin(player: Player): void {
    // Strip non-serializable fields
    const serializablePlayer = {
      ...player,
      stats: {
        ...player.stats,
        answeredIdioms: Array.from(player.stats.answeredIdioms || []),
      },
    } as unknown as Player;
    this.recordEvent({
      type: 'player_join',
      timestamp: Date.now(),
      player: serializablePlayer,
    });
  }

  recordPlayerLeave(playerId: string, playerNickname: string): void {
    this.recordEvent({
      type: 'player_leave',
      timestamp: Date.now(),
      playerId,
      playerNickname,
    });
  }

  recordIdiomChange(newIdiom: string, playerId: string, playerNickname: string): void {
    this.recordEvent({
      type: 'idiom_change',
      timestamp: Date.now(),
      newIdiom,
      playerId,
      playerNickname,
    });
  }

  recordPlayerAnswer(
    playerId: string,
    playerNickname: string,
    answer: string,
    success: boolean,
    message: string,
    score?: number
  ): void {
    this.recordEvent({
      type: 'player_answer',
      timestamp: Date.now(),
      playerId,
      playerNickname,
      answer,
      success,
      message,
      score,
    });
  }

  recordChatMessage(message: ChatMessage): void {
    this.recordEvent({
      type: 'chat_message',
      timestamp: Date.now(),
      message,
    });
  }

  recordScoreUpdate(
    playerId: string,
    playerNickname: string,
    scoreDelta: number,
    newScore: number
  ): void {
    this.recordEvent({
      type: 'score_update',
      timestamp: Date.now(),
      playerId,
      playerNickname,
      scoreDelta,
      newScore,
    });
  }

  stopRecording(endReason: 'max_rounds' | 'no_idioms' | 'manual', finalPlayers: Player[], finalChain: string[]): GameReplay {
    const endedAt = Date.now();
    const serializablePlayers = finalPlayers.map((p) => ({
      ...p,
      stats: {
        ...p.stats,
        answeredIdioms: Array.from(p.stats.answeredIdioms || []),
      },
    })) as unknown as Player[];

    this.recordEvent({
      type: 'game_end',
      timestamp: endedAt,
      endReason,
      finalPlayers: serializablePlayers,
      finalChain,
    });

    this.isRecording = false;

    return {
      id: generateReplayId(),
      roomId: this.roomId,
      roomName: this.roomName,
      createdAt: Date.now(),
      startedAt: this.startedAt,
      endedAt,
      duration: endedAt - this.startedAt,
      totalRounds: finalChain.length,
      chain: finalChain,
      events: this.events,
      finalPlayers: serializablePlayers,
    };
  }

  getEvents(): ReplayEvent[] {
    return this.events;
  }
}

class ReplayService {
  private replays: Map<string, GameReplay> = new Map();
  private roomIdToReplayId: Map<string, string> = new Map();
  private readonly MAX_REPLAYS = 100;

  createRecorder(roomId: string, roomName: string, initialIdiom: string): ReplayRecorder {
    return new ReplayRecorder(roomId, roomName, initialIdiom);
  }

  saveReplay(replay: GameReplay): void {
    this.replays.set(replay.id, replay);
    this.roomIdToReplayId.set(replay.roomId, replay.id);

    while (this.replays.size > this.MAX_REPLAYS) {
      const oldestId = this.replays.keys().next().value;
      if (oldestId) {
        const oldest = this.replays.get(oldestId);
        if (oldest) {
          this.roomIdToReplayId.delete(oldest.roomId);
        }
        this.replays.delete(oldestId);
      }
    }
    console.log(`Replay saved: ${replay.id} (${replay.roomName}, ${replay.totalRounds} rounds)`);
  }

  getReplay(replayId: string): GameReplay | undefined {
    return this.replays.get(replayId);
  }

  getReplayByRoomId(roomId: string): GameReplay | undefined {
    const replayId = this.roomIdToReplayId.get(roomId);
    return replayId ? this.replays.get(replayId) : undefined;
  }

  listReplays(): GameReplay[] {
    return Array.from(this.replays.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  listReplaysForRoom(roomId: string): GameReplay[] {
    return this.listReplays().filter((r) => r.roomId === roomId);
  }

  deleteReplay(replayId: string): boolean {
    const replay = this.replays.get(replayId);
    if (replay) {
      this.roomIdToReplayId.delete(replay.roomId);
    }
    return this.replays.delete(replayId);
  }

  clearAll(): void {
    this.replays.clear();
    this.roomIdToReplayId.clear();
  }
}

export const replayService = new ReplayService();
export { ReplayRecorder };
