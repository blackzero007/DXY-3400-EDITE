import { Router, type Request, type Response } from 'express';
import { reportService } from '../services/reportService.js';
import { sensitiveWordFilter } from '../services/sensitiveWordService.js';
import type { Report } from '../types/report.js';

const router = Router();

router.get('/reports', (req: Request, res: Response) => {
  try {
    const { status, roomId, reportedPlayerId, reporterId } = req.query;

    const filters: {
      status?: 'pending' | 'resolved' | 'rejected';
      roomId?: string;
      reportedPlayerId?: string;
      reporterId?: string;
    } = {};

    if (status && typeof status === 'string') {
      filters.status = status as 'pending' | 'resolved' | 'rejected';
    }
    if (roomId && typeof roomId === 'string') {
      filters.roomId = roomId;
    }
    if (reportedPlayerId && typeof reportedPlayerId === 'string') {
      filters.reportedPlayerId = reportedPlayerId;
    }
    if (reporterId && typeof reporterId === 'string') {
      filters.reporterId = reporterId;
    }

    const reports = reportService.getReports(filters);

    res.json({
      success: true,
      data: reports,
      total: reports.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取举报列表失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/reports/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const report = reportService.getReportById(id);

    if (!report) {
      res.status(404).json({ success: false, error: '举报不存在' });
      return;
    }

    res.json({ success: true, data: report });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取举报详情失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/reports/:id/handle', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { action, note, punishment, muteDuration, handler } = req.body;

    if (!action || !['resolve', 'reject'].includes(action)) {
      res.status(400).json({ success: false, error: '无效的操作类型' });
      return;
    }

    const report = reportService.handleReport(
      id,
      handler || 'admin',
      action as 'resolve' | 'reject',
      note,
      punishment,
      muteDuration
    );

    if (!report) {
      res.status(404).json({ success: false, error: '举报不存在' });
      return;
    }

    res.json({ success: true, data: report });
  } catch (err) {
    const message = err instanceof Error ? err.message : '处理举报失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/muted-players', (req: Request, res: Response) => {
  try {
    const mutedPlayers = reportService.getAllMutedPlayers();

    res.json({
      success: true,
      data: mutedPlayers,
      total: mutedPlayers.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取禁言列表失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/mute', (req: Request, res: Response) => {
  try {
    const { playerId, nickname, reason, durationMs, handler } = req.body;

    if (!playerId || !nickname) {
      res.status(400).json({ success: false, error: '玩家ID和昵称为必填' });
      return;
    }

    const muteInfo = reportService.mutePlayer({
      playerId,
      nickname,
      reason: reason || '管理员禁言',
      mutedBy: handler || 'admin',
      durationMs: durationMs || 5 * 60 * 1000,
    });

    res.json({ success: true, data: muteInfo });
  } catch (err) {
    const message = err instanceof Error ? err.message : '禁言失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/unmute/:playerId', (req: Request, res: Response) => {
  try {
    const { playerId } = req.params;
    const success = reportService.unmutePlayer(playerId);

    if (!success) {
      res.status(404).json({ success: false, error: '玩家未被禁言' });
      return;
    }

    res.json({ success: true, message: '已解除禁言' });
  } catch (err) {
    const message = err instanceof Error ? err.message : '解除禁言失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/player-stats/:playerId', (req: Request, res: Response) => {
  try {
    const { playerId } = req.params;
    const stats = reportService.getPlayerReportStats(playerId);

    res.json({ success: true, data: stats });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取玩家统计失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/sensitive-words', (req: Request, res: Response) => {
  try {
    const words = sensitiveWordFilter.getWords();

    res.json({
      success: true,
      data: words,
      total: words.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取敏感词列表失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/sensitive-words', (req: Request, res: Response) => {
  try {
    const { word } = req.body;

    if (!word || typeof word !== 'string' || word.trim().length === 0) {
      res.status(400).json({ success: false, error: '敏感词不能为空' });
      return;
    }

    sensitiveWordFilter.addWord(word.trim());

    res.json({ success: true, message: '敏感词添加成功' });
  } catch (err) {
    const message = err instanceof Error ? err.message : '添加敏感词失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.delete('/sensitive-words/:word', (req: Request, res: Response) => {
  try {
    const { word } = req.params;
    const success = sensitiveWordFilter.removeWord(decodeURIComponent(word));

    if (!success) {
      res.status(404).json({ success: false, error: '敏感词不存在' });
      return;
    }

    res.json({ success: true, message: '敏感词删除成功' });
  } catch (err) {
    const message = err instanceof Error ? err.message : '删除敏感词失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/sensitive-words/check', (req: Request, res: Response) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ success: false, error: '消息内容不能为空' });
      return;
    }

    const result = sensitiveWordFilter.filter(message);

    res.json({
      success: true,
      data: {
        passed: result.passed,
        matchedWords: result.matchedWords,
        filteredMessage: result.filteredMessage,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '检测敏感词失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/config', (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: {
        muteThreshold: reportService.getMuteThreshold(),
        muteDurationMs: reportService.getMuteDurationMs(),
        totalSensitiveWords: sensitiveWordFilter.getWords().length,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取配置失败';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
