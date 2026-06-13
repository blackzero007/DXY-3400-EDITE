import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { IdiomPack, IdiomPackInput, IdiomPackListItem } from '../types/idiomPack.js';
import { idioms as defaultIdioms } from '../data/idioms.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const STORAGE_FILE = path.join(DATA_DIR, 'idiom-packs.json');

const DEFAULT_PACK_ID = 'default';

function generateId(): string {
  return 'pack_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function validateIdioms(idioms: string[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!Array.isArray(idioms)) {
    errors.push('成语数据必须是数组格式');
    return { valid: false, errors };
  }

  if (idioms.length === 0) {
    errors.push('成语列表不能为空');
    return { valid: false, errors };
  }

  const seen = new Set<string>();
  idioms.forEach((idiom, index) => {
    if (typeof idiom !== 'string') {
      errors.push(`第 ${index + 1} 项不是字符串`);
      return;
    }
    const trimmed = idiom.trim();
    if (trimmed.length < 2) {
      errors.push(`「${idiom}」长度过短，至少需要2个字`);
    }
    if (seen.has(trimmed)) {
      errors.push(`「${idiom}」重复出现`);
    }
    seen.add(trimmed);
  });

  return { valid: errors.length === 0, errors };
}

export class IdiomPackService {
  private packs: Map<string, IdiomPack> = new Map();

  constructor() {
    this.initDefaultPack();
    this.loadFromFile();
  }

  private initDefaultPack(): void {
    const now = Date.now();
    const defaultPack: IdiomPack = {
      id: DEFAULT_PACK_ID,
      name: '默认成语包',
      description: '系统内置的经典成语库',
      author: '系统',
      idioms: [...defaultIdioms],
      enabled: true,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
      idiomCount: defaultIdioms.length,
    };
    this.packs.set(DEFAULT_PACK_ID, defaultPack);
  }

  private loadFromFile(): void {
    ensureDataDir();
    try {
      if (fs.existsSync(STORAGE_FILE)) {
        const content = fs.readFileSync(STORAGE_FILE, 'utf-8');
        const data = JSON.parse(content) as IdiomPack[];
        data.forEach((pack) => {
          if (pack.id !== DEFAULT_PACK_ID) {
            this.packs.set(pack.id, pack);
          }
        });
        console.log(`Loaded ${data.length} custom idiom pack(s) from file`);
      }
    } catch (err) {
      console.error('Failed to load idiom packs from file:', err);
    }
  }

  private saveToFile(): void {
    ensureDataDir();
    try {
      const customPacks = Array.from(this.packs.values()).filter((p) => !p.isDefault);
      fs.writeFileSync(STORAGE_FILE, JSON.stringify(customPacks, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save idiom packs to file:', err);
    }
  }

  createPack(input: IdiomPackInput): { success: boolean; pack?: IdiomPack; errors?: string[] } {
    const trimmedIdioms = input.idioms.map((i) => i.trim()).filter((i) => i.length > 0);
    const validation = validateIdioms(trimmedIdioms);
    if (!validation.valid) {
      return { success: false, errors: validation.errors };
    }

    const now = Date.now();
    const pack: IdiomPack = {
      id: generateId(),
      name: input.name.trim() || '未命名成语包',
      description: (input.description || '').trim(),
      author: (input.author || '未知').trim(),
      idioms: trimmedIdioms,
      enabled: true,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
      idiomCount: trimmedIdioms.length,
    };

    this.packs.set(pack.id, pack);
    this.saveToFile();
    return { success: true, pack };
  }

  updatePack(id: string, updates: Partial<IdiomPackInput>): { success: boolean; pack?: IdiomPack; errors?: string[]; message?: string } {
    const pack = this.packs.get(id);
    if (!pack) {
      return { success: false, message: '成语包不存在' };
    }
    if (pack.isDefault) {
      return { success: false, message: '默认成语包不可修改' };
    }

    if (updates.idioms !== undefined) {
      const trimmedIdioms = updates.idioms.map((i) => i.trim()).filter((i) => i.length > 0);
      const validation = validateIdioms(trimmedIdioms);
      if (!validation.valid) {
        return { success: false, errors: validation.errors };
      }
      pack.idioms = trimmedIdioms;
      pack.idiomCount = trimmedIdioms.length;
    }

    if (updates.name !== undefined) {
      pack.name = updates.name.trim() || pack.name;
    }
    if (updates.description !== undefined) {
      pack.description = updates.description.trim();
    }
    if (updates.author !== undefined) {
      pack.author = updates.author.trim() || pack.author;
    }

    pack.updatedAt = Date.now();
    this.saveToFile();
    return { success: true, pack };
  }

  deletePack(id: string): { success: boolean; message?: string } {
    const pack = this.packs.get(id);
    if (!pack) {
      return { success: false, message: '成语包不存在' };
    }
    if (pack.isDefault) {
      return { success: false, message: '默认成语包不可删除' };
    }

    this.packs.delete(id);
    this.saveToFile();
    return { success: true };
  }

  setEnabled(id: string, enabled: boolean): { success: boolean; pack?: IdiomPack; message?: string } {
    const pack = this.packs.get(id);
    if (!pack) {
      return { success: false, message: '成语包不存在' };
    }
    if (pack.isDefault && !enabled) {
      return { success: false, message: '默认成语包不可禁用' };
    }

    pack.enabled = enabled;
    pack.updatedAt = Date.now();
    this.saveToFile();
    return { success: true, pack };
  }

  getPack(id: string): IdiomPack | undefined {
    return this.packs.get(id);
  }

  getPackIdioms(id: string): string[] | undefined {
    const pack = this.packs.get(id);
    if (!pack || !pack.enabled) return undefined;
    return [...pack.idioms];
  }

  listPacks(): IdiomPackListItem[] {
    return Array.from(this.packs.values())
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        author: p.author,
        enabled: p.enabled,
        isDefault: p.isDefault,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        idiomCount: p.idiomCount,
      }))
      .sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return b.createdAt - a.createdAt;
      });
  }

  listEnabledPacks(): IdiomPackListItem[] {
    return this.listPacks().filter((p) => p.enabled);
  }

  validatePackContent(data: unknown): { valid: boolean; errors: string[]; idioms?: string[] } {
    let idiomArray: string[];

    if (Array.isArray(data)) {
      idiomArray = data as string[];
    } else if (typeof data === 'object' && data !== null) {
      const obj = data as Record<string, unknown>;
      if (Array.isArray(obj.idioms)) {
        idiomArray = obj.idioms as string[];
      } else {
        return { valid: false, errors: ['JSON格式不正确：需要包含 idioms 数组或直接是成语数组'] };
      }
    } else {
      return { valid: false, errors: ['JSON格式不正确'] };
    }

    const trimmed = idiomArray.map((i) => (typeof i === 'string' ? i.trim() : '')).filter((i) => i.length > 0);
    const validation = validateIdioms(trimmed);
    if (!validation.valid) {
      return { valid: false, errors: validation.errors };
    }
    return { valid: true, errors: [], idioms: trimmed };
  }
}

export const idiomPackService = new IdiomPackService();
