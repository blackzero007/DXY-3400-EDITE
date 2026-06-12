import { create } from 'zustand';
import {
  ACHIEVEMENT_CONFIGS,
  ACHIEVEMENT_CONFIG_MAP,
  type AchievementType,
  type AchievementConfig,
  type AchievementUnlockedEvent,
  type PlayerAchievementProgress,
} from '../types/achievement';

export interface AvailableTitle {
  id: AchievementType;
  title: string;
  name: string;
  icon: string;
}

export interface PlayerStats {
  totalCorrect: number;
  maxConsecutive: number;
  chatMessages: number;
  itemsUsed: number;
  roomsCreated: number;
  firstPlaceCount: number;
  dailyChallengeCompleted: number;
  speedAnswers: number;
  radicalCounts: Record<string, number>;
  answeredIdioms: string[];
  perfectRoundCount: number;
}

interface AchievementState {
  unlockedAchievements: AchievementType[];
  achievementProgress: Record<string, PlayerAchievementProgress>;
  equippedTitle: string | null;
  availableTitles: AvailableTitle[];
  unlockedNotifications: AchievementUnlockedEvent[];
  showAchievementPanel: boolean;
  stats: PlayerStats;

  setAchievementData: (data: {
    achievements: AchievementType[];
    achievementProgress: Record<string, PlayerAchievementProgress>;
    equippedTitle: string | null;
    stats?: PlayerStats;
  }) => void;
  setAvailableTitles: (titles: AvailableTitle[]) => void;
  addUnlockedAchievement: (achievement: AchievementUnlockedEvent) => void;
  dismissNotification: (achievementId: AchievementType) => void;
  clearAllNotifications: () => void;
  setEquippedTitle: (title: string | null) => void;
  setShowAchievementPanel: (show: boolean) => void;
  getUnlockedCount: () => number;
  getTotalCount: () => number;
  getAchievementConfig: (id: AchievementType) => AchievementConfig | undefined;
  isUnlocked: (id: AchievementType) => boolean;
  getProgress: (id: AchievementType) => PlayerAchievementProgress | null;
  getAchievementsByCategory: (category: AchievementConfig['category']) => AchievementConfig[];
  reset: () => void;
}

const initialStats: PlayerStats = {
  totalCorrect: 0,
  maxConsecutive: 0,
  chatMessages: 0,
  itemsUsed: 0,
  roomsCreated: 0,
  firstPlaceCount: 0,
  dailyChallengeCompleted: 0,
  speedAnswers: 0,
  radicalCounts: {},
  answeredIdioms: [],
  perfectRoundCount: 0,
};

function initProgress(): Record<string, PlayerAchievementProgress> {
  const progress: Record<string, PlayerAchievementProgress> = {};
  for (const config of ACHIEVEMENT_CONFIGS) {
    progress[config.id] = {
      achievementId: config.id,
      current: 0,
      target: config.target ?? 1,
      completed: false,
    };
  }
  return progress;
}

export const useAchievementStore = create<AchievementState>((set, get) => ({
  unlockedAchievements: [],
  achievementProgress: initProgress(),
  equippedTitle: null,
  availableTitles: [],
  unlockedNotifications: [],
  showAchievementPanel: false,
  stats: initialStats,

  setAchievementData: (data) => set({
    unlockedAchievements: data.achievements,
    achievementProgress: data.achievementProgress,
    equippedTitle: data.equippedTitle,
    stats: data.stats ?? initialStats,
  }),

  setAvailableTitles: (titles) => set({ availableTitles: titles }),

  addUnlockedAchievement: (achievement) => set((state) => {
    const existing = state.unlockedAchievements.includes(achievement.achievementId);
    const newUnlocked = existing
      ? state.unlockedAchievements
      : [...state.unlockedAchievements, achievement.achievementId];

    const newProgress = { ...state.achievementProgress };
    const config = ACHIEVEMENT_CONFIG_MAP[achievement.achievementId];
    if (config) {
      newProgress[achievement.achievementId] = {
        achievementId: achievement.achievementId,
        current: config.target ?? 1,
        target: config.target ?? 1,
        completed: true,
        completedAt: achievement.unlockedAt,
      };
    }

    const existingTitle = state.availableTitles.find((t) => t.id === achievement.achievementId);
    let newTitles = state.availableTitles;
    if (!existingTitle && config && config.title) {
      newTitles = [
        ...state.availableTitles,
        {
          id: achievement.achievementId,
          title: config.title,
          name: config.name,
          icon: config.icon,
        },
      ];
    }

    return {
      unlockedAchievements: newUnlocked,
      achievementProgress: newProgress,
      availableTitles: newTitles,
      unlockedNotifications: [...state.unlockedNotifications, achievement],
    };
  }),

  dismissNotification: (achievementId) => set((state) => ({
    unlockedNotifications: state.unlockedNotifications.filter(
      (n) => n.achievementId !== achievementId
    ),
  })),

  clearAllNotifications: () => set({ unlockedNotifications: [] }),

  setEquippedTitle: (title) => set({ equippedTitle: title }),

  setShowAchievementPanel: (show) => set({ showAchievementPanel: show }),

  getUnlockedCount: () => get().unlockedAchievements.length,

  getTotalCount: () => ACHIEVEMENT_CONFIGS.length,

  getAchievementConfig: (id) => ACHIEVEMENT_CONFIG_MAP[id],

  isUnlocked: (id) => get().unlockedAchievements.includes(id),

  getProgress: (id) => {
    const progress = get().achievementProgress[id];
    return progress ?? null;
  },

  getAchievementsByCategory: (category) =>
    ACHIEVEMENT_CONFIGS.filter((c) => c.category === category),

  reset: () => set({
    unlockedAchievements: [],
    achievementProgress: initProgress(),
    equippedTitle: null,
    availableTitles: [],
    unlockedNotifications: [],
    showAchievementPanel: false,
    stats: initialStats,
  }),
}));
