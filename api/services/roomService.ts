import { GameService } from './gameService.js';
import { Room, RoomInfo } from '../types/game.js';
import { replayService } from './replayService.js';
import { idiomPackService } from './idiomPackService.js';

function generateRoomId(): string {
  return 'room_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

interface CreateRoomOptions {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  password?: string;
  createdBy: string;
  idiomPackId?: string;
}

class RoomService {
  private rooms: Map<string, Room> = new Map();
  private gameServices: Map<string, GameService> = new Map();
  private playerToRoom: Map<string, string> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly ROOM_IDLE_TIMEOUT = 5 * 60 * 1000;

  constructor() {
    this.startCleanupTask();
  }

  private startCleanupTask(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupEmptyRooms();
    }, 30 * 1000);
  }

  private cleanupEmptyRooms(): void {
    const now = Date.now();
    const roomsToDestroy: string[] = [];

    for (const [roomId, room] of this.rooms) {
      const gameService = this.gameServices.get(roomId);
      if (!gameService) {
        roomsToDestroy.push(roomId);
        continue;
      }

      const hasOnlinePlayers = gameService.hasAnyOnlinePlayers();
      const idleForTooLong = (now - room.lastActivityAt) > this.ROOM_IDLE_TIMEOUT;

      if (!hasOnlinePlayers && idleForTooLong) {
        roomsToDestroy.push(roomId);
      }
    }

    roomsToDestroy.forEach(roomId => this.destroyRoom(roomId));
  }

  createRoom(options: CreateRoomOptions): Room {
    const roomId = generateRoomId();
    const now = Date.now();
    const idiomPackId = options.idiomPackId || 'default';

    const room: Room = {
      id: roomId,
      name: options.name.trim() || '未命名房间',
      maxPlayers: Math.max(2, Math.min(100, options.maxPlayers || 10)),
      isPrivate: options.isPrivate,
      password: options.isPrivate ? options.password : undefined,
      createdAt: now,
      createdBy: options.createdBy,
      lastActivityAt: now,
      idiomPackId,
    };

    const gameService = new GameService(roomId, idiomPackId);
    this.rooms.set(roomId, room);
    this.gameServices.set(roomId, gameService);

    const recorder = replayService.createRecorder(roomId, room.name, gameService.getState().currentIdiom);
    gameService.setReplayRecorder(recorder);

    console.log(`Room created: ${room.id} (${room.name}) by ${room.createdBy}, idiomPack: ${idiomPackId}`);
    return room;
  }

  destroyRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const gameService = this.gameServices.get(roomId);
    if (gameService) {
      const players = gameService.getState().players;
      players.forEach(p => {
        if (this.playerToRoom.get(p.id) === roomId) {
          this.playerToRoom.delete(p.id);
        }
      });

      if (gameService.replayRecorder && gameService.getState().chain.length > 1) {
        const replay = gameService.replayRecorder.stopRecording(
          'manual',
          gameService.getState().players,
          gameService.getState().chain
        );
        replayService.saveReplay(replay);
      }

      gameService.destroy();
    }

    this.rooms.delete(roomId);
    this.gameServices.delete(roomId);
    console.log(`Room destroyed: ${roomId}`);
  }

  finalizeGame(roomId: string, endReason: 'max_rounds' | 'no_idioms'): string | null {
    const gameService = this.gameServices.get(roomId);
    if (!gameService || !gameService.replayRecorder) return null;

    const replay = gameService.replayRecorder.stopRecording(
      endReason,
      gameService.getState().players,
      gameService.getState().chain
    );
    replayService.saveReplay(replay);

    const recorder = replayService.createRecorder(
      roomId,
      this.rooms.get(roomId)?.name || roomId,
      gameService.getState().currentIdiom
    );
    gameService.setReplayRecorder(recorder);

    return replay.id;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getGameService(roomId: string): GameService | undefined {
    return this.gameServices.get(roomId);
  }

  getRoomInfo(roomId: string): RoomInfo | undefined {
    const room = this.rooms.get(roomId);
    const gameService = this.gameServices.get(roomId);
    if (!room || !gameService) return undefined;

    const idiomPack = idiomPackService.getPack(room.idiomPackId);

    return {
      id: room.id,
      name: room.name,
      maxPlayers: room.maxPlayers,
      currentPlayers: gameService.getOnlinePlayerCount(),
      isPrivate: room.isPrivate,
      createdAt: room.createdAt,
      createdBy: room.createdBy,
      gameStatus: gameService.getState().gameStatus,
      idiomPackId: room.idiomPackId,
      idiomPackName: idiomPack?.name,
    };
  }

  listPublicRooms(): RoomInfo[] {
    const rooms: RoomInfo[] = [];
    for (const roomId of this.rooms.keys()) {
      const room = this.rooms.get(roomId)!;
      if (room.isPrivate) continue;
      const info = this.getRoomInfo(roomId);
      if (info) rooms.push(info);
    }
    return rooms.sort((a, b) => b.createdAt - a.createdAt);
  }

  listAllRooms(): RoomInfo[] {
    const rooms: RoomInfo[] = [];
    for (const roomId of this.rooms.keys()) {
      const info = this.getRoomInfo(roomId);
      if (info) rooms.push(info);
    }
    return rooms.sort((a, b) => b.createdAt - a.createdAt);
  }

  getPlayerRoomId(playerId: string): string | undefined {
    return this.playerToRoom.get(playerId);
  }

  getPlayerGameService(playerId: string): GameService | undefined {
    const roomId = this.playerToRoom.get(playerId);
    if (!roomId) return undefined;
    return this.gameServices.get(roomId);
  }

  joinRoom(roomId: string, playerId: string, nickname: string, password?: string, isReconnect = false): { success: boolean; message: string; room?: Room; isReconnected?: boolean } {
    const room = this.rooms.get(roomId);
    if (!room) {
      return { success: false, message: '房间不存在' };
    }

    const gameService = this.gameServices.get(roomId)!;
    const existingPlayer = gameService.getPlayer(playerId);

    if (!isReconnect && !existingPlayer && gameService.getOnlinePlayerCount() >= room.maxPlayers) {
      return { success: false, message: '房间已满' };
    }

    if (room.isPrivate && room.password !== password) {
      return { success: false, message: '房间密码错误' };
    }

    const currentRoomId = this.playerToRoom.get(playerId);
    if (currentRoomId && currentRoomId !== roomId) {
      const currentGameService = this.gameServices.get(currentRoomId);
      if (currentGameService) {
        currentGameService.removePlayer(playerId);
      }
    }

    this.playerToRoom.set(playerId, roomId);
    const player = gameService.addPlayer(playerId, nickname, isReconnect);
    room.lastActivityAt = Date.now();

    return { 
      success: true, 
      message: isReconnect ? '重连成功' : '加入房间成功', 
      room, 
      isReconnected: isReconnect || !!existingPlayer 
    };
  }

  leaveRoom(playerId: string): { success: boolean; roomId?: string; shouldDestroy?: boolean } {
    const roomId = this.playerToRoom.get(playerId);
    if (!roomId) {
      return { success: false };
    }

    const gameService = this.gameServices.get(roomId);
    if (gameService) {
      gameService.removePlayer(playerId);
    }

    const room = this.rooms.get(roomId);
    if (room) {
      room.lastActivityAt = Date.now();
    }

    this.playerToRoom.delete(playerId);

    let shouldDestroy = false;
    if (gameService && !gameService.hasAnyOnlinePlayers()) {
      setTimeout(() => {
        const gs = this.gameServices.get(roomId);
        if (gs && !gs.hasAnyOnlinePlayers()) {
          this.destroyRoom(roomId);
        }
      }, 10000);
      shouldDestroy = true;
    }

    return { success: true, roomId, shouldDestroy };
  }

  verifyPassword(roomId: string, password: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || !room.isPrivate) return true;
    return room.password === password;
  }

  touchRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.lastActivityAt = Date.now();
    }
  }

  getRoomCount(): number {
    return this.rooms.size;
  }

  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

export const roomService = new RoomService();
