import type { Report, ReportReason, PlayerMuteInfo, PlayerReportStats } from '../types/report.js';
import { roomService } from './roomService.js';

const MUTE_THRESHOLD = 3;
const MUTE_DURATION_MS = 5 * 60 * 1000;
const REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;

class ReportService {
  private reports: Map<string, Report>;
  private mutedPlayers: Map<string, PlayerMuteInfo>;
  private playerReportCounts: Map<string, { count: number; windowStart: number }>;

  constructor() {
    this.reports = new Map();
    this.mutedPlayers = new Map();
    this.playerReportCounts = new Map();
  }

  createReport(data: {
    reporterId: string;
    reporterNickname: string;
    reportedPlayerId: string;
    reportedPlayerNickname: string;
    messageId: string;
    messageContent: string;
    reason: ReportReason;
    reasonDetail?: string;
    roomId: string;
    roomName: string;
  }): Report {
    const report: Report = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
      ...data,
      createdAt: Date.now(),
      status: 'pending',
    };

    this.reports.set(report.id, report);

    this.incrementReportCount(data.reportedPlayerId);

    const stats = this.getPlayerReportStats(data.reportedPlayerId);
    if (stats.totalReports >= MUTE_THRESHOLD && !stats.currentMute) {
      this.mutePlayer({
        playerId: data.reportedPlayerId,
        nickname: data.reportedPlayerNickname,
        reason: `被举报达到${MUTE_THRESHOLD}次，自动禁言`,
        mutedBy: 'system',
        durationMs: MUTE_DURATION_MS,
      });
    }

    return report;
  }

  getReports(filters: {
    status?: 'pending' | 'resolved' | 'rejected';
    roomId?: string;
    reportedPlayerId?: string;
    reporterId?: string;
  } = {}): Report[] {
    let result = Array.from(this.reports.values());

    if (filters.status) {
      result = result.filter((r) => r.status === filters.status);
    }
    if (filters.roomId) {
      result = result.filter((r) => r.roomId === filters.roomId);
    }
    if (filters.reportedPlayerId) {
      result = result.filter((r) => r.reportedPlayerId === filters.reportedPlayerId);
    }
    if (filters.reporterId) {
      result = result.filter((r) => r.reporterId === filters.reporterId);
    }

    return result.sort((a, b) => b.createdAt - a.createdAt);
  }

  getReportById(id: string): Report | undefined {
    return this.reports.get(id);
  }

  handleReport(id: string, handler: string, action: 'resolve' | 'reject', note?: string, punishment?: 'none' | 'warning' | 'mute' | 'ban', muteDurationMs?: number): Report | null {
    const report = this.reports.get(id);
    if (!report) return null;

    report.status = action === 'resolve' ? 'resolved' : 'rejected';
    report.handledBy = handler;
    report.handledAt = Date.now();
    report.handleNote = note;
    report.punishment = punishment;

    if (punishment === 'mute') {
      const gameService = roomService.getGameService(report.roomId);
      const player = gameService?.getPlayer(report.reportedPlayerId);
      this.mutePlayer({
        playerId: report.reportedPlayerId,
        nickname: player?.nickname || report.reportedPlayerNickname,
        reason: note || '管理员禁言',
        mutedBy: handler,
        durationMs: muteDurationMs || MUTE_DURATION_MS,
      });
    }

    return report;
  }

  private incrementReportCount(playerId: string): void {
    const now = Date.now();
    const existing = this.playerReportCounts.get(playerId);

    if (existing && now - existing.windowStart < REPORT_WINDOW_MS) {
      existing.count++;
    } else {
      this.playerReportCounts.set(playerId, { count: 1, windowStart: now });
    }
  }

  getReportCountInWindow(playerId: string): number {
    const now = Date.now();
    const existing = this.playerReportCounts.get(playerId);
    if (!existing || now - existing.windowStart >= REPORT_WINDOW_MS) {
      return 0;
    }
    return existing.count;
  }

  mutePlayer(data: {
    playerId: string;
    nickname: string;
    reason: string;
    mutedBy: string;
    durationMs?: number;
  }): PlayerMuteInfo {
    const duration = data.durationMs || MUTE_DURATION_MS;
    const muteInfo: PlayerMuteInfo = {
      playerId: data.playerId,
      nickname: data.nickname,
      mutedAt: Date.now(),
      mutedUntil: Date.now() + duration,
      reason: data.reason,
      mutedBy: data.mutedBy,
    };

    this.mutedPlayers.set(data.playerId, muteInfo);
    return muteInfo;
  }

  unmutePlayer(playerId: string): boolean {
    return this.mutedPlayers.delete(playerId);
  }

  isPlayerMuted(playerId: string): boolean {
    const muteInfo = this.mutedPlayers.get(playerId);
    if (!muteInfo) return false;

    if (Date.now() > muteInfo.mutedUntil) {
      this.mutedPlayers.delete(playerId);
      return false;
    }

    return true;
  }

  getPlayerMuteInfo(playerId: string): PlayerMuteInfo | undefined {
    const muteInfo = this.mutedPlayers.get(playerId);
    if (!muteInfo) return undefined;

    if (Date.now() > muteInfo.mutedUntil) {
      this.mutedPlayers.delete(playerId);
      return undefined;
    }

    return muteInfo;
  }

  getPlayerReportStats(playerId: string): PlayerReportStats {
    const playerReports = this.getReports({ reportedPlayerId: playerId });
    const currentMute = this.getPlayerMuteInfo(playerId);

    const stats: PlayerReportStats = {
      playerId,
      nickname: playerReports[0]?.reportedPlayerNickname || '',
      totalReports: playerReports.length,
      pendingReports: playerReports.filter((r) => r.status === 'pending').length,
      resolvedReports: playerReports.filter((r) => r.status === 'resolved').length,
      timesMuted: playerReports.filter((r) => r.punishment === 'mute').length,
      currentMute,
    };

    return stats;
  }

  getAllMutedPlayers(): PlayerMuteInfo[] {
    const now = Date.now();
    const active: PlayerMuteInfo[] = [];

    for (const [playerId, muteInfo] of this.mutedPlayers) {
      if (now <= muteInfo.mutedUntil) {
        active.push(muteInfo);
      } else {
        this.mutedPlayers.delete(playerId);
      }
    }

    return active.sort((a, b) => b.mutedUntil - a.mutedUntil);
  }

  cleanupExpiredMutes(): number {
    const now = Date.now();
    let count = 0;

    for (const [playerId, muteInfo] of this.mutedPlayers) {
      if (now > muteInfo.mutedUntil) {
        this.mutedPlayers.delete(playerId);
        count++;
      }
    }

    return count;
  }

  getMuteThreshold(): number {
    return MUTE_THRESHOLD;
  }

  getMuteDurationMs(): number {
    return MUTE_DURATION_MS;
  }
}

export const reportService = new ReportService();
export default reportService;
