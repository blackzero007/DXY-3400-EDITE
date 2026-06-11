import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { gameService } from '../services/gameService.js';
import type { AnswerResult } from '../types/game.js';

export function setupSocketIO(server: HttpServer): SocketIOServer {
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log(`Player connected: ${socket.id}`);

    socket.emit('game_state', gameService.getState());

    socket.on('join_game', (data: { nickname: string }) => {
      const { nickname } = data;
      
      if (!nickname || nickname.trim().length === 0) {
        socket.emit('join_error', { message: '请输入昵称' });
        return;
      }

      const player = gameService.addPlayer(socket.id, nickname.trim());
      
      socket.emit('joined', {
        playerId: socket.id,
        nickname: player.nickname,
        score: player.score,
      });

      io.emit('player_joined', {
        id: socket.id,
        nickname: player.nickname,
        score: player.score,
      });

      io.emit('game_state', gameService.getState());

      const systemMessage = {
        id: Date.now().toString(),
        type: 'system' as const,
        playerId: 'system',
        nickname: '系统',
        message: `${player.nickname} 加入了游戏！`,
        timestamp: Date.now(),
      };
      io.emit('chat_message', systemMessage);
    });

    socket.on('submit_answer', (data: { idiom: string }) => {
      const { idiom } = data;
      
      const result: AnswerResult = gameService.submitAnswer(socket.id, idiom);
      
      socket.emit('answer_result', result);

      if (result.success) {
        io.emit('answer_success', {
          ...result,
          gameState: gameService.getState(),
        });

        const systemMessage = {
          id: Date.now().toString(),
          type: 'system' as const,
          playerId: 'system',
          nickname: '系统',
          message: `🎉 ${result.playerNickname} 答对了「${idiom}」+${result.score}分`,
          timestamp: Date.now(),
        };
        io.emit('chat_message', systemMessage);
      } else {
        socket.emit('answer_result', result);
      }
    });

    socket.on('chat_message', (data: { message: string }) => {
      const player = gameService.getState().players.find(p => p.id === socket.id);
      if (!player) return;

      const chatMessage = {
        id: Date.now().toString(),
        type: 'player' as const,
        playerId: socket.id,
        nickname: player.nickname,
        message: data.message,
        timestamp: Date.now(),
      };

      io.emit('chat_message', chatMessage);
    });

    socket.on('get_state', () => {
      socket.emit('game_state', gameService.getState());
    });

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.id}`);
      const state = gameService.getState();
      const player = state.players.find(p => p.id === socket.id);
      
      gameService.removePlayer(socket.id);
      
      io.emit('player_left', { id: socket.id });
      io.emit('game_state', gameService.getState());

      if (player) {
        const systemMessage = {
          id: Date.now().toString(),
          type: 'system' as const,
          playerId: 'system',
          nickname: '系统',
          message: `${player.nickname} 离开了游戏`,
          timestamp: Date.now(),
        };
        io.emit('chat_message', systemMessage);
      }
    });
  });

  return io;
}
