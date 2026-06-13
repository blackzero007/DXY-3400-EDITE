export type ReportReason = 'abuse' | 'advertising' | 'spam' | 'other';

export interface Report {
  id: string;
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
  createdAt: number;
  status: 'pending' | 'resolved' | 'rejected';
  handledBy?: string;
  handledAt?: number;
  handleNote?: string;
  punishment?: 'none' | 'warning' | 'mute' | 'ban';
  punishmentDuration?: number;
}

export interface PlayerMuteInfo {
  playerId: string;
  nickname: string;
  mutedAt: number;
  mutedUntil: number;
  reason: string;
  mutedBy: string;
}

export interface PlayerReportStats {
  playerId: string;
  nickname: string;
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  timesMuted: number;
  currentMute?: PlayerMuteInfo;
}

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'abuse', label: '辱骂/人身攻击' },
  { value: 'advertising', label: '广告/推销' },
  { value: 'spam', label: '刷屏/骚扰' },
  { value: 'other', label: '其他违规' },
];

export default Report;
