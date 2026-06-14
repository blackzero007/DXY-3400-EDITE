import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { roomService } from '../services/roomService.js';
import { dailyChallengeService } from '../services/dailyChallengeService.js';
import { replayService } from '../services/replayService.js';
import { idiomPackService } from '../services/idiomPackService.js';
import { sensitiveWordFilter } from '../services/sensitiveWordService.js';
import { reportService } from '../services/reportService.js';
import {
  checkAchievementsOnCreateRoom,
  checkAchievementsOnChat,
  equipTitle,
  getAvailableTitles,
  checkAchievementsOnCollection,
  serializePlayerAchievements,
  type AchievementUnlockedEvent,
} from '../services/achievementService.js';
import type { ItemType } from '../types/game.js';
import type { DailyChallengeResult } from '../types/dailyChallenge.js';
import type { AchievementType } from '../types/achievement.js';
import type { ReportReason } from '../types/report.js';

const tokenToPlayer: Map<string, { originalPlayerId: string; currentSocketId: string; roomId: string; nickname: string }> = new Map();
const socketIdToToken: Map<string, string> = new Map();
const DISCONNECT_GRACE_PERIOD = 30 * 1000;
const pendingCleanup: Map<string, NodeJS.Timeout> = new Map();

function generateToken(): string {
  return 'player_' + Math.random().toString(36).substring(2, 18) + Date.now().toString(36);
}

export function setupSocketIO(server: HttpServer): SocketIOServer {
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  function getPlayerRoomId(socket: Socket): string | undefined {
    const token = socketIdToToken.get(socket.id);
    if (token) {
      const info = tokenToPlayer.get(token);
      if (info) return info.roomId || roomService.getPlayerRoomId(info.originalPlayerId);
    }
    return roomService.getPlayerRoomId(socket.id);
  }

  function getEffectivePlayerId(socket: Socket): string {
    const token = socketIdToToken.get(socket.id);
    if (token) {
      const info = tokenToPlayer.get(token);
      if (info) return info.originalPlayerId;
    }
    return socket.id;
  }

  function emitRoomState(roomId: string) {
    const gameService = roomService.getGameService(roomId);
    if (gameService) {
      io.to(roomId).emit('game_state', {
        ...gameService.getState(),
        idiomPack: gameService.getIdiomPackInfo(),
      });
    }
  }

  function emitRoomList() {
    io.emit('room_list', roomService.listAllRooms());
  }

  function broadcastRoomDestroyed(roomId: string) {
    io.emit('room_destroyed', { roomId });
    io.to(roomId).emit('room_closed', { message: '房间已关闭' });
  }

  function broadcastAchievements(socket: Socket, achievements: AchievementUnlockedEvent[]) {
    if (achievements && achievements.length > 0) {
      for (const achievement of achievements) {
        socket.emit('achievement_unlocked', achievement);
      }
    }
  }

  function setupPlayerToken(socket: Socket, nickname: string, roomId: string): string {
    let token = socketIdToToken.get(socket.id);
    if (!token) {
      token = generateToken();
    }
    const existing = tokenToPlayer.get(token);
    if (existing) {
      existing.currentSocketId = socket.id;
      existing.roomId = roomId;
      existing.nickname = nickname;
    } else {
      tokenToPlayer.set(token, {
        originalPlayerId: socket.id,
        currentSocketId: socket.id,
        roomId,
        nickname,
      });
    }
    socketIdToToken.set(socket.id, token);
    return token;
  }

  function scheduleGracefulCleanup(token: string, oldSocketId: string) {
    const existingTimeout = pendingCleanup.get(token);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    const timeout = setTimeout(() => {
      const info = tokenToPlayer.get(token);
      if (info && info.currentSocketId === oldSocketId) {
        const roomId = info.roomId;
        const gameService = roomId ? roomService.getGameService(roomId) : undefined;
        const playerId = info.originalPlayerId;
        const player = gameService?.getPlayer(playerId);

        const result = roomService.leaveRoom(playerId);
        if (result.success && result.roomId) {
          if (player) {
            io.to(result.roomId).emit('player_left', { id: playerId });
            const systemMessage = {
              id: Date.now().toString(),
              type: 'system' as const,
              playerId: 'system',
              nickname: '系统',
              message: `${player.nickname} 断开了连接`,
              timestamp: Date.now(),
            };
            io.to(result.roomId).emit('chat_message', systemMessage);
          }

          emitRoomState(result.roomId);

          if (result.shouldDestroy) {
            setTimeout(() => {
              const gs = roomService.getGameService(result.roomId!);
              if (gs && !gs.hasAnyOnlinePlayers()) {
                roomService.destroyRoom(result.roomId!);
                broadcastRoomDestroyed(result.roomId!);
                emitRoomList();
              }
            }, 10000);
          }
        }

        tokenToPlayer.delete(token);
        socketIdToToken.delete(oldSocketId);
        pendingCleanup.delete(token);
        emitRoomList();
      }
    }, DISCONNECT_GRACE_PERIOD);

    pendingCleanup.set(token, timeout);
  }

  function cancelGracefulCleanup(token: string) {
    const timeout = pendingCleanup.get(token);
    if (timeout) {
      clearTimeout(timeout);
      pendingCleanup.delete(token);
    }
  }

  io.on('connection', (socket: Socket) => {
    console.log(`Player connected: ${socket.id}`);

    socket.emit('room_list', roomService.listAllRooms());

    socket.on('get_room_list', () => {
      socket.emit('room_list', roomService.listAllRooms());
    });

    socket.on('get_idiom_packs', () => {
      socket.emit('idiom_packs', idiomPackService.listEnabledPacks());
    });

    socket.on('player_reconnect', (data: { token: string }) => {
      const { token } = data;
      const storedInfo = tokenToPlayer.get(token);

      if (!storedInfo) {
        socket.emit('reconnect_failed', { message: '会话已过期，请重新加入' });
        return;
      }

      cancelGracefulCleanup(token);

      const originalPlayerId = storedInfo.originalPlayerId;
      const oldSocketId = storedInfo.currentSocketId;
      const roomId = storedInfo.roomId;
      const nickname = storedInfo.nickname;
      const room = roomService.getRoom(roomId);

      if (!room) {
        socket.emit('reconnect_failed', { message: '房间已不存在' });
        tokenToPlayer.delete(token);
        return;
      }

      const gameService = roomService.getGameService(roomId);
      if (!gameService) {
        socket.emit('reconnect_failed', { message: '房间已不存在' });
        tokenToPlayer.delete(token);
        return;
      }

      storedInfo.currentSocketId = socket.id;
      socketIdToToken.set(socket.id, token);
      socketIdToToken.delete(oldSocketId);

      const joinResult = roomService.joinRoom(roomId, originalPlayerId, nickname, undefined, true);
      if (!joinResult.success) {
        socket.emit('reconnect_failed', { message: joinResult.message });
        return;
      }

      socket.join(roomId);
      const player = gameService.getPlayer(originalPlayerId)!;

      const playerInfo = {
        id: originalPlayerId,
        nickname: player.nickname,
        score: player.score,
      };

      socket.emit('reconnected', {
        room: {
          id: room.id,
          name: room.name,
          maxPlayers: room.maxPlayers,
          isPrivate: room.isPrivate,
          createdAt: room.createdAt,
          createdBy: room.createdBy,
          idiomPackId: room.idiomPackId,
        },
        playerId: originalPlayerId,
        nickname: player.nickname,
        score: player.score,
        isSpectator: player.isSpectator,
        idiomPack: gameService.getIdiomPackInfo(),
        achievements: serializePlayerAchievements(player),
        availableTitles: getAvailableTitles(player),
        token,
      });

      io.to(roomId).emit('player_reconnected', playerInfo);
      emitRoomState(roomId);

      const systemMessage = {
        id: Date.now().toString(),
        type: 'system' as const,
        playerId: 'system',
        nickname: '系统',
        message: `${player.nickname} 重新连接了！`,
        timestamp: Date.now(),
      };
      io.to(roomId).emit('chat_message', systemMessage);
    });

    socket.on('create_room', (data: { name: string; maxPlayers: number; isPrivate: boolean; password?: string; nickname: string; idiomPackId?: string }) => {
      const { name, maxPlayers, isPrivate, password, nickname, idiomPackId } = data;

      if (!nickname || nickname.trim().length === 0) {
        socket.emit('create_room_error', { message: '请输入昵称' });
        return;
      }

      if (!name || name.trim().length === 0) {
        socket.emit('create_room_error', { message: '请输入房间名' });
        return;
      }

      if (isPrivate && (!password || password.trim().length === 0)) {
        socket.emit('create_room_error', { message: '私人房间需要设置密码' });
        return;
      }

      const room = roomService.createRoom({
        name,
        maxPlayers,
        isPrivate,
        password,
        createdBy: socket.id,
        idiomPackId,
      });

      const joinResult = roomService.joinRoom(room.id, socket.id, nickname.trim(), password);
      if (!joinResult.success) {
        roomService.destroyRoom(room.id);
        socket.emit('create_room_error', { message: joinResult.message });
        return;
      }

      const token = setupPlayerToken(socket, nickname.trim(), room.id);

      socket.join(room.id);
      const gameService = roomService.getGameService(room.id)!;
      const player = gameService.getPlayer(socket.id)!;

      const createRoomAchievements = checkAchievementsOnCreateRoom(player);

      socket.emit('room_created', {
        room: {
          id: room.id,
          name: room.name,
          maxPlayers: room.maxPlayers,
          isPrivate: room.isPrivate,
          createdAt: room.createdAt,
          createdBy: room.createdBy,
          idiomPackId: room.idiomPackId,
        },
        playerId: socket.id,
        nickname: player.nickname,
        score: player.score,
        idiomPack: gameService.getIdiomPackInfo(),
        achievements: serializePlayerAchievements(player),
        availableTitles: getAvailableTitles(player),
        token,
      });

      broadcastAchievements(socket, createRoomAchievements);

      const playerInfo = {
        id: socket.id,
        nickname: player.nickname,
        score: player.score,
      };
      io.to(room.id).emit('player_joined', playerInfo);
      emitRoomState(room.id);

      const systemMessage = {
        id: Date.now().toString(),
        type: 'system' as const,
        playerId: 'system',
        nickname: '系统',
        message: `${player.nickname} 创建并加入了房间「${room.name}」！使用「${gameService.getIdiomPackInfo().name}」`,
        timestamp: Date.now(),
      };
      io.to(room.id).emit('chat_message', systemMessage);

      emitRoomList();
    });

    socket.on('join_room', (data: { roomId: string; nickname: string; password?: string }) => {
      const { roomId, nickname, password } = data;

      if (!nickname || nickname.trim().length === 0) {
        socket.emit('join_error', { message: '请输入昵称' });
        return;
      }

      const room = roomService.getRoom(roomId);
      if (!room) {
        socket.emit('join_error', { message: '房间不存在' });
        return;
      }

      const joinResult = roomService.joinRoom(roomId, socket.id, nickname.trim(), password);
      if (!joinResult.success) {
        socket.emit('join_error', { message: joinResult.message });
        return;
      }

      const token = setupPlayerToken(socket, nickname.trim(), roomId);

      socket.join(roomId);
      const gameService = roomService.getGameService(roomId)!;
      const player = gameService.getPlayer(socket.id)!;

      socket.emit('joined_room', {
        room: {
          id: room.id,
          name: room.name,
          maxPlayers: room.maxPlayers,
          isPrivate: room.isPrivate,
          createdAt: room.createdAt,
          createdBy: room.createdBy,
          idiomPackId: room.idiomPackId,
        },
        playerId: socket.id,
        nickname: player.nickname,
        score: player.score,
        idiomPack: gameService.getIdiomPackInfo(),
        achievements: serializePlayerAchievements(player),
        availableTitles: getAvailableTitles(player),
        isReconnected: joinResult.isReconnected,
        token,
      });

      const playerInfo = {
        id: socket.id,
        nickname: player.nickname,
        score: player.score,
      };
      io.to(roomId).emit('player_joined', playerInfo);
      emitRoomState(roomId);

      const systemMessage = {
        id: Date.now().toString(),
        type: 'system' as const,
        playerId: 'system',
        nickname: '系统',
        message: `${player.nickname} 加入了房间！`,
        timestamp: Date.now(),
      };
      io.to(roomId).emit('chat_message', systemMessage);

      emitRoomList();
    });

    socket.on('leave_room', () => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      const player = gameService?.getPlayer(effectiveId);

      const result = roomService.leaveRoom(effectiveId);
      if (result.success && result.roomId) {
        socket.leave(result.roomId);

        const token = socketIdToToken.get(socket.id);
        if (token) {
          cancelGracefulCleanup(token);
          tokenToPlayer.delete(token);
          socketIdToToken.delete(socket.id);
        }

        socket.emit('left_room', { roomId: result.roomId });

        if (player) {
          io.to(result.roomId).emit('player_left', { id: effectiveId });
          const systemMessage = {
            id: Date.now().toString(),
            type: 'system' as const,
            playerId: 'system',
            nickname: '系统',
            message: `${player.nickname} 离开了房间`,
            timestamp: Date.now(),
          };
          io.to(result.roomId).emit('chat_message', systemMessage);
        }

        emitRoomState(result.roomId);

        if (result.shouldDestroy) {
          setTimeout(() => {
            const gs = roomService.getGameService(result.roomId!);
            if (gs && !gs.hasAnyOnlinePlayers()) {
              roomService.destroyRoom(result.roomId!);
              broadcastRoomDestroyed(result.roomId!);
              emitRoomList();
            }
          }, 10000);
        }
      }

      emitRoomList();
    });

    socket.on('get_state', () => {
      const roomId = getPlayerRoomId(socket);
      if (roomId) {
        const gameService = roomService.getGameService(roomId);
        if (gameService) {
          socket.emit('game_state', {
            ...gameService.getState(),
            idiomPack: gameService.getIdiomPackInfo(),
          });
        }
      }
    });

    socket.on('player_typing', (data: { isTyping: boolean }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      if (!gameService) return;

      gameService.touchPlayer(effectiveId);
      gameService.setPlayerAnswering(effectiveId, data.isTyping);
      emitRoomState(roomId);
    });

    socket.on('submit_answer', (data: { idiom: string }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) {
        socket.emit('answer_result', { success: false, message: '请先加入房间' });
        return;
      }

      const gameService = roomService.getGameService(roomId);
      if (!gameService) {
        socket.emit('answer_result', { success: false, message: '房间不存在' });
        return;
      }

      const { idiom } = data;
      const result = gameService.submitAnswer(effectiveId, idiom);

      roomService.touchRoom(roomId);
      socket.emit('answer_result', result);

      if (result.achievements) {
        broadcastAchievements(socket, result.achievements);
      }

      if (!result.success) {
        emitRoomState(roomId);
      }

      if (result.success) {
        io.to(roomId).emit('answer_success', {
          ...result,
          gameState: {
            ...gameService.getState(),
            idiomPack: gameService.getIdiomPackInfo(),
          },
        });

        const systemMessage = {
          id: Date.now().toString(),
          type: 'system' as const,
          playerId: 'system',
          nickname: '系统',
          message: `🎉 ${result.playerNickname} 答对了「${idiom}」+${result.score}分`,
          timestamp: Date.now(),
        };
        io.to(roomId).emit('chat_message', systemMessage);

        if (gameService.replayRecorder) {
          gameService.replayRecorder.recordChatMessage(systemMessage);
        }

        if (result.gameEnded && result.endReason) {
          const replayId = roomService.finalizeGame(roomId, result.endReason);
          const endMessage = {
            id: (Date.now() + 1).toString(),
            type: 'system' as const,
            playerId: 'system',
            nickname: '系统',
            message:
              result.endReason === 'max_rounds'
                ? `🏆 游戏结束！已达 ${gameService.getState().chain.length} 轮上限`
                : '🏆 游戏结束！已无可用成语',
            timestamp: Date.now() + 1,
          };
          io.to(roomId).emit('chat_message', endMessage);
          io.to(roomId).emit('game_ended', {
            endReason: result.endReason,
            replayId,
            finalPlayers: gameService.getState().players,
            chain: gameService.getState().chain,
          });
        }
      }
    });

    socket.on('use_item', (data: { itemType: ItemType }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) {
        socket.emit('item_result', { success: false, message: '请先加入房间' });
        return;
      }

      const gameService = roomService.getGameService(roomId);
      if (!gameService) {
        socket.emit('item_result', { success: false, message: '房间不存在' });
        return;
      }

      const result = gameService.useItem(effectiveId, data.itemType);

      roomService.touchRoom(roomId);
      socket.emit('item_result', result);

      if (result.achievements) {
        broadcastAchievements(socket, result.achievements);
      }

      if (result.success) {
        emitRoomState(roomId);
      }
    });

    socket.on('chat_message', (data: { message: string }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      if (!gameService) return;

      const player = gameService.getPlayer(effectiveId);
      if (!player) return;

      gameService.touchPlayer(effectiveId);

      if (reportService.isPlayerMuted(effectiveId)) {
        const muteInfo = reportService.getPlayerMuteInfo(effectiveId);
        const remainingSeconds = Math.ceil((muteInfo!.mutedUntil - Date.now()) / 1000);
        socket.emit('chat_muted', {
          message: `您已被禁言，剩余 ${remainingSeconds} 秒`,
          mutedUntil: muteInfo!.mutedUntil,
          reason: muteInfo!.reason,
        });
        return;
      }

      const filterResult = sensitiveWordFilter.filter(data.message);
      if (!filterResult.passed) {
        socket.emit('chat_warning', {
          message: '您的消息包含敏感词汇，已被拦截，请文明发言。',
          matchedWords: filterResult.matchedWords,
        });
        return;
      }

      roomService.touchRoom(roomId);

      const chatAchievements = checkAchievementsOnChat(player);
      broadcastAchievements(socket, chatAchievements);

      const chatMessage = {
        id: Date.now().toString(),
        type: 'player' as const,
        playerId: effectiveId,
        nickname: player.nickname,
        equippedTitle: player.equippedTitle,
        message: data.message,
        timestamp: Date.now(),
      };

      io.to(roomId).emit('chat_message', chatMessage);

      if (gameService.replayRecorder) {
        gameService.replayRecorder.recordChatMessage(chatMessage);
      }
    });

    socket.on('report_message', (data: {
      messageId: string;
      messageContent: string;
      reportedPlayerId: string;
      reportedPlayerNickname: string;
      reason: ReportReason;
      reasonDetail?: string;
    }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) {
        socket.emit('report_error', { message: '请先加入房间' });
        return;
      }

      const gameService = roomService.getGameService(roomId);
      if (!gameService) {
        socket.emit('report_error', { message: '房间不存在' });
        return;
      }

      const reporter = gameService.getPlayer(effectiveId);
      if (!reporter) {
        socket.emit('report_error', { message: '玩家不存在' });
        return;
      }

      if (data.reportedPlayerId === effectiveId) {
        socket.emit('report_error', { message: '不能举报自己' });
        return;
      }

      const room = roomService.getRoom(roomId);

      const report = reportService.createReport({
        reporterId: effectiveId,
        reporterNickname: reporter.nickname,
        reportedPlayerId: data.reportedPlayerId,
        reportedPlayerNickname: data.reportedPlayerNickname,
        messageId: data.messageId,
        messageContent: data.messageContent,
        reason: data.reason,
        reasonDetail: data.reasonDetail,
        roomId,
        roomName: room?.name || '未知房间',
      });

      socket.emit('report_submitted', {
        success: true,
        reportId: report.id,
        message: '举报已提交，我们会尽快处理',
      });

      const mutedAfter = reportService.isPlayerMuted(data.reportedPlayerId);
      if (mutedAfter) {
        const muteInfo = reportService.getPlayerMuteInfo(data.reportedPlayerId);
        const systemMessage = {
          id: Date.now().toString(),
          type: 'system' as const,
          playerId: 'system',
          nickname: '系统',
          message: `玩家「${data.reportedPlayerNickname}」因被多次举报已被自动禁言5分钟`,
          timestamp: Date.now(),
        };
        io.to(roomId).emit('chat_message', systemMessage);

        io.to(data.reportedPlayerId).emit('player_muted', {
          mutedUntil: muteInfo!.mutedUntil,
          reason: muteInfo!.reason,
        });
      }
    });

    socket.on('get_mute_status', () => {
      const effectiveId = getEffectivePlayerId(socket);
      const muteInfo = reportService.getPlayerMuteInfo(effectiveId);
      if (muteInfo) {
        socket.emit('mute_status', {
          isMuted: true,
          mutedUntil: muteInfo.mutedUntil,
          reason: muteInfo.reason,
          remainingSeconds: Math.ceil((muteInfo.mutedUntil - Date.now()) / 1000),
        });
      } else {
        socket.emit('mute_status', {
          isMuted: false,
        });
      }
    });

    socket.on('daily_challenge_info', () => {
      const info = dailyChallengeService.getInfo(socket.id);
      socket.emit('daily_challenge_info', info);
    });

    socket.on('daily_challenge_start', (data: { nickname: string }) => {
      try {
        const result = dailyChallengeService.startChallenge(socket.id, data.nickname || '');
        socket.emit('daily_challenge_started', result);
      } catch (err) {
        const message = err instanceof Error ? err.message : '开始挑战失败';
        socket.emit('daily_challenge_error', { message });
      }
    });

    socket.on('daily_challenge_answer', (data: { answer: string }) => {
      const result: DailyChallengeResult = dailyChallengeService.submitAnswer(
        socket.id,
        data.answer || ''
      );
      socket.emit('daily_challenge_result', result);

      if (result.isComplete) {
        const finalResult = dailyChallengeService.getFinalResult(socket.id);
        if (finalResult) {
          socket.emit('daily_challenge_final', finalResult);
        }
      }
    });

    socket.on('daily_challenge_skip', () => {
      const result: DailyChallengeResult = dailyChallengeService.skipRound(socket.id);
      socket.emit('daily_challenge_result', result);

      if (result.isComplete) {
        const finalResult = dailyChallengeService.getFinalResult(socket.id);
        if (finalResult) {
          socket.emit('daily_challenge_final', finalResult);
        }
      }
    });

    socket.on('daily_challenge_final_result', () => {
      const finalResult = dailyChallengeService.getFinalResult(socket.id);
      if (finalResult) {
        socket.emit('daily_challenge_final', finalResult);
      } else {
        socket.emit('daily_challenge_error', { message: '暂无结果' });
      }
    });

    socket.on('equip_title', (data: { achievementId: AchievementType | null }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) {
        socket.emit('equip_title_error', { message: '请先加入房间' });
        return;
      }

      const gameService = roomService.getGameService(roomId);
      if (!gameService) {
        socket.emit('equip_title_error', { message: '房间不存在' });
        return;
      }

      const player = gameService.getPlayer(effectiveId);
      if (!player) {
        socket.emit('equip_title_error', { message: '玩家不存在' });
        return;
      }

      const success = equipTitle(player, data.achievementId);
      if (success) {
        socket.emit('title_equipped', {
          achievementId: data.achievementId,
          equippedTitle: player.equippedTitle,
        });
        io.to(roomId).emit('player_title_updated', {
          playerId: effectiveId,
          equippedTitle: player.equippedTitle,
        });
        emitRoomState(roomId);
      } else {
        socket.emit('equip_title_error', { message: '无法装备该称号' });
      }
    });

    socket.on('get_available_titles', () => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      if (!gameService) return;

      const player = gameService.getPlayer(effectiveId);
      if (!player) return;

      socket.emit('available_titles', getAvailableTitles(player));
    });

    socket.on('get_achievement_progress', () => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      if (!gameService) return;

      const player = gameService.getPlayer(effectiveId);
      if (!player) return;

      socket.emit('achievement_progress', serializePlayerAchievements(player));
    });

    socket.on('check_collection_achievements', (data: { collectedCount: number }) => {
      const roomId = getPlayerRoomId(socket);
      const effectiveId = getEffectivePlayerId(socket);
      if (!roomId) return;

      const gameService = roomService.getGameService(roomId);
      if (!gameService) return;

      const player = gameService.getPlayer(effectiveId);
      if (!player) return;

      const achievements = checkAchievementsOnCollection(player, data.collectedCount);
      broadcastAchievements(socket, achievements);
    });

    socket.on('get_replay_list', () => {
      const replays = replayService.listReplays().map((r) => ({
        id: r.id,
        roomId: r.roomId,
        roomName: r.roomName,
        createdAt: r.createdAt,
        startedAt: r.startedAt,
        endedAt: r.endedAt,
        duration: r.duration,
        totalRounds: r.totalRounds,
        finalPlayers: r.finalPlayers.map((p) => ({
          id: p.id,
          nickname: p.nickname,
          score: p.score,
        })),
      }));
      socket.emit('replay_list', replays);
    });

    socket.on('get_replay', (data: { replayId: string }) => {
      const replay = replayService.getReplay(data.replayId);
      if (replay) {
        socket.emit('replay_data', replay);
      } else {
        socket.emit('replay_error', { message: '回放不存在' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.id}`);
      const token = socketIdToToken.get(socket.id);
      if (token) {
        scheduleGracefulCleanup(token, socket.id);
        const storedInfo = tokenToPlayer.get(token);
        if (storedInfo) {
          const roomId = storedInfo.roomId;
          const gameService = roomService.getGameService(roomId);
          if (gameService) {
            gameService.removePlayer(storedInfo.originalPlayerId);
            emitRoomState(roomId);
          }
        }
        return;
      }

      const roomId = getPlayerRoomId(socket);
      if (!roomId) {
        emitRoomList();
        return;
      }

      const gameService = roomService.getGameService(roomId);
      const player = gameService?.getPlayer(socket.id);

      const result = roomService.leaveRoom(socket.id);
      if (result.success && result.roomId) {
        socket.leave(result.roomId);

        if (player) {
          io.to(result.roomId).emit('player_left', { id: socket.id });
          const systemMessage = {
            id: Date.now().toString(),
            type: 'system' as const,
            playerId: 'system',
            nickname: '系统',
            message: `${player.nickname} 断开了连接`,
            timestamp: Date.now(),
          };
          io.to(result.roomId).emit('chat_message', systemMessage);
        }

        emitRoomState(result.roomId);

        if (result.shouldDestroy) {
          setTimeout(() => {
            const gs = roomService.getGameService(result.roomId!);
            if (gs && !gs.hasAnyOnlinePlayers()) {
              roomService.destroyRoom(result.roomId!);
              broadcastRoomDestroyed(result.roomId!);
              emitRoomList();
            }
          }, 10000);
        }
      }

      emitRoomList();
    });
  });

  return io;
}
