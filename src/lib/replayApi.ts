import type { GameReplay } from '../types/replay';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export interface ReplayListItem {
  id: string;
  roomId: string;
  roomName: string;
  createdAt: number;
  startedAt: number;
  endedAt: number;
  duration: number;
  totalRounds: number;
  chainLength: number;
  playerCount: number;
  finalPlayers: {
    id: string;
    nickname: string;
    score: number;
  }[];
}

export async function fetchReplayList(): Promise<ReplayListItem[]> {
  const response = await fetch(`${API_BASE}/api/replays/list`);
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || '获取回放列表失败');
  }
  return result.data;
}

export async function fetchReplay(replayId: string): Promise<GameReplay> {
  const response = await fetch(`${API_BASE}/api/replays/${replayId}`);
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message || '获取回放数据失败');
  }
  return result.data;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
