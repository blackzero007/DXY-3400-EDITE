import type { Report, PlayerMuteInfo, PlayerReportStats } from '../types/report';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const data = await res.json();

  if (!res.ok || !data.success) {
    throw new Error(data.error || data.message || '请求失败');
  }

  return data.data || data;
}

export async function getReports(filters?: {
  status?: 'pending' | 'resolved' | 'rejected';
  roomId?: string;
  reportedPlayerId?: string;
  reporterId?: string;
}): Promise<Report[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.roomId) params.set('roomId', filters.roomId);
  if (filters?.reportedPlayerId) params.set('reportedPlayerId', filters.reportedPlayerId);
  if (filters?.reporterId) params.set('reporterId', filters.reporterId);

  const queryString = params.toString();
  return request<Report[]>(`/moderation/reports${queryString ? `?${queryString}` : ''}`);
}

export async function getReportById(id: string): Promise<Report> {
  return request<Report>(`/moderation/reports/${id}`);
}

export async function handleReport(
  id: string,
  action: 'resolve' | 'reject',
  options?: {
    note?: string;
    punishment?: 'none' | 'warning' | 'mute' | 'ban';
    muteDuration?: number;
    handler?: string;
  }
): Promise<Report> {
  return request<Report>(`/moderation/reports/${id}/handle`, {
    method: 'POST',
    body: JSON.stringify({
      action,
      note: options?.note,
      punishment: options?.punishment,
      muteDuration: options?.muteDuration,
      handler: options?.handler,
    }),
  });
}

export async function getMutedPlayers(): Promise<PlayerMuteInfo[]> {
  return request<PlayerMuteInfo[]>('/moderation/muted-players');
}

export async function mutePlayer(data: {
  playerId: string;
  nickname: string;
  reason?: string;
  durationMs?: number;
  handler?: string;
}): Promise<PlayerMuteInfo> {
  return request<PlayerMuteInfo>('/moderation/mute', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function unmutePlayer(playerId: string): Promise<void> {
  return request<void>(`/moderation/unmute/${playerId}`, {
    method: 'POST',
  });
}

export async function getPlayerReportStats(playerId: string): Promise<PlayerReportStats> {
  return request<PlayerReportStats>(`/moderation/player-stats/${playerId}`);
}

export async function getSensitiveWords(): Promise<string[]> {
  return request<string[]>('/moderation/sensitive-words');
}

export async function addSensitiveWord(word: string): Promise<void> {
  return request<void>('/moderation/sensitive-words', {
    method: 'POST',
    body: JSON.stringify({ word }),
  });
}

export async function deleteSensitiveWord(word: string): Promise<void> {
  return request<void>(`/moderation/sensitive-words/${encodeURIComponent(word)}`, {
    method: 'DELETE',
  });
}

export async function checkSensitiveWords(message: string): Promise<{
  passed: boolean;
  matchedWords: string[];
  filteredMessage: string;
}> {
  return request<{
    passed: boolean;
    matchedWords: string[];
    filteredMessage: string;
  }>('/moderation/sensitive-words/check', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function getModerationConfig(): Promise<{
  muteThreshold: number;
  muteDurationMs: number;
  totalSensitiveWords: number;
}> {
  return request<{
    muteThreshold: number;
    muteDurationMs: number;
    totalSensitiveWords: number;
  }>('/moderation/config');
}

export default {
  getReports,
  getReportById,
  handleReport,
  getMutedPlayers,
  mutePlayer,
  unmutePlayer,
  getPlayerReportStats,
  getSensitiveWords,
  addSensitiveWord,
  deleteSensitiveWord,
  checkSensitiveWords,
  getModerationConfig,
};
