import { create } from 'zustand';
import { getIdiomDetail } from '../data/idiomDetails';

export type Rarity = 'common' | 'uncommon' | 'rare';

export interface CollectedIdiom {
  idiom: string;
  unlockedAt: number;
  encounterCount: number;
  rarity: Rarity;
}

export type SortBy = 'pinyin' | 'frequency' | 'unlockTime';

type PlayerCollection = Map<string, CollectedIdiom>;

interface CollectionState {
  currentPlayerId: string | null;
  allCollections: Map<string, PlayerCollection>;
}

interface CollectionActions {
  switchPlayer: (playerId: string) => void;
  unlockIdiom: (idiom: string) => void;
  unlockIdioms: (idioms: string[]) => void;
  getCollectedList: (sortBy: SortBy, keyword: string) => CollectedIdiom[];
  getCollectedCount: () => number;
  getRarityStats: () => { common: number; uncommon: number; rare: number };
  getCurrentPlayerCollection: () => PlayerCollection;
}

const STORAGE_KEY = 'idiom_collection';

function computeRarity(encounterCount: number): Rarity {
  if (encounterCount >= 3) return 'common';
  if (encounterCount === 2) return 'uncommon';
  return 'rare';
}

type SerializedCollections = Record<string, [string, CollectedIdiom][]>;

function loadFromStorage(): Map<string, PlayerCollection> {
  const all = new Map<string, PlayerCollection>();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const legacy = new Map(parsed as [string, CollectedIdiom][]);
        all.set('__legacy__', legacy);
        localStorage.removeItem(STORAGE_KEY);
        saveAllCollections(all);
        return all;
      }
      if (parsed && typeof parsed === 'object') {
        for (const [pid, arr] of Object.entries(parsed as SerializedCollections)) {
          all.set(pid, new Map(arr));
        }
      }
    }
  } catch {
    // ignore
  }

  return all;
}

function saveAllCollections(all: Map<string, PlayerCollection>) {
  try {
    const obj: SerializedCollections = {};
    for (const [pid, col] of all.entries()) {
      obj[pid] = Array.from(col.entries());
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

function pinyinSortKey(idiom: string): string {
  const detail = getIdiomDetail(idiom);
  if (detail) return detail.pinyin;
  return idiom;
}

export const useCollectionStore = create<CollectionState & CollectionActions>((set, get) => ({
  currentPlayerId: null,
  allCollections: loadFromStorage(),

  getCurrentPlayerCollection: (): PlayerCollection => {
    const { currentPlayerId, allCollections } = get();
    if (currentPlayerId) {
      const col = allCollections.get(currentPlayerId);
      return col || new Map();
    }
    const legacy = allCollections.get('__legacy__');
    return legacy || new Map();
  },

  switchPlayer: (playerId: string) => {
    const { allCollections } = get();
    const newAll = new Map(allCollections);
    if (!newAll.has(playerId)) {
      const legacy = newAll.get('__legacy__');
      if (legacy) {
        newAll.set(playerId, new Map(legacy));
      } else {
        newAll.set(playerId, new Map());
      }
      saveAllCollections(newAll);
    }
    set({ currentPlayerId: playerId, allCollections: newAll });
  },

  unlockIdiom: (idiom: string) => {
    const { currentPlayerId, allCollections } = get();
    const targetId = currentPlayerId || '__legacy__';

    const collected = allCollections.get(targetId) || new Map<string, CollectedIdiom>();
    const existing = collected.get(idiom);
    const newCount = existing ? existing.encounterCount + 1 : 1;
    const entry: CollectedIdiom = {
      idiom,
      unlockedAt: existing ? existing.unlockedAt : Date.now(),
      encounterCount: newCount,
      rarity: computeRarity(newCount),
    };
    const newMap = new Map(collected);
    newMap.set(idiom, entry);

    const newAll = new Map(allCollections);
    newAll.set(targetId, newMap);
    saveAllCollections(newAll);
    set({ allCollections: newAll });
  },

  unlockIdioms: (idioms: string[]) => {
    const { currentPlayerId, allCollections } = get();
    const targetId = currentPlayerId || '__legacy__';

    const collected = allCollections.get(targetId) || new Map<string, CollectedIdiom>();
    const newMap = new Map(collected);
    for (const idiom of idioms) {
      const existing = newMap.get(idiom);
      const newCount = existing ? existing.encounterCount + 1 : 1;
      const entry: CollectedIdiom = {
        idiom,
        unlockedAt: existing ? existing.unlockedAt : Date.now(),
        encounterCount: newCount,
        rarity: computeRarity(newCount),
      };
      newMap.set(idiom, entry);
    }

    const newAll = new Map(allCollections);
    newAll.set(targetId, newMap);
    saveAllCollections(newAll);
    set({ allCollections: newAll });
  },

  getCollectedList: (sortBy: SortBy, keyword: string) => {
    const collected = get().getCurrentPlayerCollection();
    let list = Array.from(collected.values());

    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      list = list.filter((item) => {
        if (item.idiom.includes(kw)) return true;
        const detail = getIdiomDetail(item.idiom);
        if (detail) {
          if (detail.pinyin.toLowerCase().includes(kw)) return true;
          if (detail.definition.includes(kw)) return true;
        }
        return false;
      });
    }

    switch (sortBy) {
      case 'pinyin':
        list.sort((a, b) => pinyinSortKey(a.idiom).localeCompare(pinyinSortKey(b.idiom), 'zh'));
        break;
      case 'frequency':
        list.sort((a, b) => b.encounterCount - a.encounterCount);
        break;
      case 'unlockTime':
        list.sort((a, b) => a.unlockedAt - b.unlockedAt);
        break;
    }

    return list;
  },

  getCollectedCount: () => {
    return get().getCurrentPlayerCollection().size;
  },

  getRarityStats: () => {
    const collected = get().getCurrentPlayerCollection();
    let common = 0;
    let uncommon = 0;
    let rare = 0;
    for (const item of collected.values()) {
      switch (item.rarity) {
        case 'common': common++; break;
        case 'uncommon': uncommon++; break;
        case 'rare': rare++; break;
      }
    }
    return { common, uncommon, rare };
  },
}));
