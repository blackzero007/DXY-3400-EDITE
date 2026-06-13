import type { IdiomPackListItem } from '../types/game';

const API_BASE = '/api/idiom-packs';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || data.message || '请求失败');
  }
  return data;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: string[];
}

export interface IdiomPackFormInput {
  name: string;
  description?: string;
  author?: string;
  idioms: string[];
}

export async function listIdiomPacks(): Promise<IdiomPackListItem[]> {
  const res = await request<ApiResponse<IdiomPackListItem[]>>(API_BASE);
  return res.data || [];
}

export async function listEnabledIdiomPacks(): Promise<IdiomPackListItem[]> {
  const res = await request<ApiResponse<IdiomPackListItem[]>>(`${API_BASE}/enabled`);
  return res.data || [];
}

export async function getIdiomPack(id: string): Promise<IdiomPackListItem> {
  const res = await request<ApiResponse<IdiomPackListItem>>(`${API_BASE}/${id}`);
  return res.data!;
}

export async function createIdiomPack(input: IdiomPackFormInput): Promise<IdiomPackListItem> {
  const res = await request<ApiResponse<IdiomPackListItem>>(API_BASE, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data!;
}

export async function uploadIdiomPack(params: {
  name: string;
  description?: string;
  author?: string;
  content: unknown;
}): Promise<IdiomPackListItem & { message?: string }> {
  const res = await request<ApiResponse<IdiomPackListItem & { message?: string }>>(`${API_BASE}/upload`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data!;
}

export async function updateIdiomPack(id: string, updates: Partial<IdiomPackFormInput>): Promise<IdiomPackListItem> {
  const res = await request<ApiResponse<IdiomPackListItem>>(`${API_BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  return res.data!;
}

export async function deleteIdiomPack(id: string): Promise<void> {
  await request(`${API_BASE}/${id}`, {
    method: 'DELETE',
  });
}

export async function enableIdiomPack(id: string): Promise<IdiomPackListItem> {
  const res = await request<ApiResponse<IdiomPackListItem>>(`${API_BASE}/${id}/enable`, {
    method: 'PATCH',
  });
  return res.data!;
}

export async function disableIdiomPack(id: string): Promise<IdiomPackListItem> {
  const res = await request<ApiResponse<IdiomPackListItem>>(`${API_BASE}/${id}/disable`, {
    method: 'PATCH',
  });
  return res.data!;
}

export async function validateIdiomPackContent(content: unknown): Promise<{
  valid: boolean;
  errors: string[];
  idiomCount: number;
}> {
  const res = await fetch(`${API_BASE}/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  const data = await res.json();
  return {
    valid: data.valid ?? false,
    errors: data.errors || [],
    idiomCount: data.idiomCount || 0,
  };
}
