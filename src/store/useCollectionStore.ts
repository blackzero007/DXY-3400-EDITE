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

interface CollectionState {
  collected: Map<string, CollectedIdiom>;
}

interface CollectionActions {
  unlockIdiom: (idiom: string) => void;
  unlockIdioms: (idioms: string[]) => void;
  getCollectedList: (sortBy: SortBy, keyword: string) => CollectedIdiom[];
  getCollectedCount: () => number;
  getRarityStats: () => { common: number; uncommon: number; rare: number };
}

const STORAGE_KEY = 'idiom_collection';

function computeRarity(encounterCount: number): Rarity {
  if (encounterCount >= 3) return 'common';
  if (encounterCount === 2) return 'uncommon';
  return 'rare';
}

function loadFromStorage(): Map<string, CollectedIdiom> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as [string, CollectedIdiom][];
      return new Map(arr);
    }
  } catch {
    // ignore
  }
  return new Map();
}

function saveToStorage(map: Map<string, CollectedIdiom>) {
  try {
    const arr = Array.from(map.entries());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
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
  collected: loadFromStorage(),

  unlockIdiom: (idiom: string) => {
    const { collected } = get();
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
    saveToStorage(newMap);
    set({ collected: newMap });
  },

  unlockIdioms: (idioms: string[]) => {
    const { collected } = get();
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
    saveToStorage(newMap);
    set({ collected: newMap });
  },

  getCollectedList: (sortBy: SortBy, keyword: string) => {
    const { collected } = get();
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
    return get().collected.size;
  },

  getRarityStats: () => {
    const { collected } = get();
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
