import express, { type Request, type Response } from 'express';
import { replayService } from '../services/replayService.js';

const router = express.Router();

router.get('/list', (req: Request, res: Response) => {
  const replays = replayService.listReplays().map((r) => ({
    id: r.id,
    roomId: r.roomId,
    roomName: r.roomName,
    createdAt: r.createdAt,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
    duration: r.duration,
    totalRounds: r.totalRounds,
    chainLength: r.chain.length,
    playerCount: r.finalPlayers.length,
    finalPlayers: r.finalPlayers.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      score: p.score,
    })),
  }));
  res.status(200).json({ success: true, data: replays });
});

router.get('/:replayId', (req: Request, res: Response) => {
  const { replayId } = req.params;
  const replay = replayService.getReplay(replayId);
  if (!replay) {
    res.status(404).json({ success: false, message: '回放不存在' });
    return;
  }
  res.status(200).json({ success: true, data: replay });
});

export default router;
