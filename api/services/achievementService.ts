import type { Player } from '../types/game.js';
import {
  ACHIEVEMENT_CONFIGS,
  ACHIEVEMENT_CONFIG_MAP,
  RADICAL_MAP,
  type AchievementType,
  type AchievementUnlockedEvent,
  type PlayerAchievementProgress,
} from '../types/achievement.js';

export type { AchievementType, AchievementUnlockedEvent, PlayerAchievementProgress };

function initAchievementProgress(): Record<string, PlayerAchievementProgress> {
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

export function initPlayerAchievements(player: Player): void {
  if (!player.achievements) {
    player.achievements = [];
  }
  if (!player.achievementProgress) {
    player.achievementProgress = initAchievementProgress();
  }
  if (!player.equippedTitle) {
    player.equippedTitle = null;
  }
  if (!player.stats) {
    player.stats = {
      totalCorrect: 0,
      maxConsecutive: 0,
      chatMessages: 0,
      itemsUsed: 0,
      roomsCreated: 0,
      firstPlaceCount: 0,
      dailyChallengeCompleted: 0,
      speedAnswers: 0,
      radicalCounts: {},
      answeredIdioms: new Set(),
      perfectRoundCount: 0,
    };
  }
}

function getPlayerProgress(player: Player, achievementId: AchievementType): PlayerAchievementProgress {
  if (!player.achievementProgress[achievementId]) {
    const config = ACHIEVEMENT_CONFIG_MAP[achievementId];
    player.achievementProgress[achievementId] = {
      achievementId,
      current: 0,
      target: config?.target ?? 1,
      completed: false,
    };
  }
  return player.achievementProgress[achievementId];
}

function checkAndUnlock(
  player: Player,
  achievementId: AchievementType,
  currentValue: number,
  unlocked: AchievementUnlockedEvent[]
): void {
  const config = ACHIEVEMENT_CONFIG_MAP[achievementId];
  if (!config) return;

  const progress = getPlayerProgress(player, achievementId);
  if (progress.completed) return;

  const target = config.target ?? 1;
  progress.current = Math.min(currentValue, target);

  if (progress.current >= target) {
    progress.completed = true;
    progress.completedAt = Date.now();

    if (!player.achievements.includes(achievementId)) {
      player.achievements.push(achievementId);
    }

    unlocked.push({
      achievementId,
      name: config.name,
      description: config.description,
      icon: config.icon,
      rarity: config.rarity,
      title: config.title,
      unlockedAt: Date.now(),
    });
  }
}

function hasRadical(char: string, radicalKey: string): boolean {
  const radicals = RADICAL_MAP[radicalKey];
  if (!radicals) return false;
  return radicals.some((r) => char.includes(r));
}

function getIdiomRadicals(idiom: string): string[] {
  const found: string[] = [];
  for (const char of idiom) {
    for (const key of Object.keys(RADICAL_MAP)) {
      if (hasRadical(char, key) && !found.includes(key)) {
        found.push(key);
      }
    }
  }
  return found;
}

function isNightOwlTime(): boolean {
  const hour = new Date().getHours();
  return hour >= 23 || hour < 5;
}

function isEarlyBirdTime(): boolean {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 8;
}

export function checkAchievementsOnAnswer(
  player: Player,
  idiom: string,
  answerTimeMs: number,
  roundStartTime: number
): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  player.stats.totalCorrect += 1;
  player.stats.maxConsecutive = Math.max(player.stats.maxConsecutive, player.consecutiveCorrect);
  player.stats.answeredIdioms.add(idiom);

  const radicals = getIdiomRadicals(idiom);
  for (const r of radicals) {
    player.stats.radicalCounts[r] = (player.stats.radicalCounts[r] ?? 0) + 1;
  }

  const timeSinceRoundStart = Date.now() - roundStartTime;
  if (timeSinceRoundStart <= 3000) {
    player.stats.speedAnswers += 1;
  }

  checkAndUnlock(player, 'first_correct', 1, unlocked);
  checkAndUnlock(player, 'total_10', player.stats.totalCorrect, unlocked);
  checkAndUnlock(player, 'total_50', player.stats.totalCorrect, unlocked);
  checkAndUnlock(player, 'total_100', player.stats.totalCorrect, unlocked);
  checkAndUnlock(player, 'total_500', player.stats.totalCorrect, unlocked);
  checkAndUnlock(player, 'total_1000', player.stats.totalCorrect, unlocked);

  checkAndUnlock(player, 'consecutive_5', player.consecutiveCorrect, unlocked);
  checkAndUnlock(player, 'consecutive_10', player.consecutiveCorrect, unlocked);
  checkAndUnlock(player, 'consecutive_20', player.consecutiveCorrect, unlocked);
  checkAndUnlock(player, 'consecutive_50', player.consecutiveCorrect, unlocked);

  checkAndUnlock(player, 'radical_shui', player.stats.radicalCounts['氵'] ?? 0, unlocked);
  checkAndUnlock(player, 'radical_mu', player.stats.radicalCounts['木'] ?? 0, unlocked);
  checkAndUnlock(player, 'radical_huo', player.stats.radicalCounts['火'] ?? 0, unlocked);
  checkAndUnlock(player, 'radical_tu', player.stats.radicalCounts['土'] ?? 0, unlocked);
  checkAndUnlock(player, 'radical_jin', player.stats.radicalCounts['钅'] ?? 0, unlocked);

  checkAndUnlock(player, 'speed_demon', player.stats.speedAnswers, unlocked);

  if (isNightOwlTime()) {
    checkAndUnlock(player, 'night_owl', 1, unlocked);
  }
  if (isEarlyBirdTime()) {
    checkAndUnlock(player, 'early_bird', 1, unlocked);
  }

  return unlocked;
}

export function checkAchievementsOnCollection(
  player: Player,
  collectedCount: number
): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  checkAndUnlock(player, 'collector_10', collectedCount, unlocked);
  checkAndUnlock(player, 'collector_50', collectedCount, unlocked);
  checkAndUnlock(player, 'collector_100', collectedCount, unlocked);
  checkAndUnlock(player, 'collector_200', collectedCount, unlocked);

  return unlocked;
}

export function checkAchievementsOnChat(player: Player): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  player.stats.chatMessages += 1;
  checkAndUnlock(player, 'chatty', player.stats.chatMessages, unlocked);

  return unlocked;
}

export function checkAchievementsOnItemUse(player: Player): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  player.stats.itemsUsed += 1;
  checkAndUnlock(player, 'hint_master', player.stats.itemsUsed, unlocked);

  return unlocked;
}

export function checkAchievementsOnCreateRoom(player: Player): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  player.stats.roomsCreated += 1;
  checkAndUnlock(player, 'room_creator', 1, unlocked);

  return unlocked;
}

export function checkAchievementsOnGameEnd(player: Player, isFirst: boolean): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  if (isFirst) {
    player.stats.firstPlaceCount += 1;
    checkAndUnlock(player, 'first_place', 1, unlocked);
  }

  if (player.stats.maxConsecutive >= 20) {
    checkAndUnlock(player, 'perfect_round', 1, unlocked);
  }

  return unlocked;
}

export function checkAchievementsOnDailyChallenge(player: Player): AchievementUnlockedEvent[] {
  initPlayerAchievements(player);
  const unlocked: AchievementUnlockedEvent[] = [];

  player.stats.dailyChallengeCompleted += 1;
  checkAndUnlock(player, 'daily_master', player.stats.dailyChallengeCompleted, unlocked);

  return unlocked;
}

export function equipTitle(player: Player, achievementId: AchievementType | null): boolean {
  initPlayerAchievements(player);

  if (achievementId === null) {
    player.equippedTitle = null;
    return true;
  }

  if (!player.achievements.includes(achievementId)) {
    return false;
  }

  const config = ACHIEVEMENT_CONFIG_MAP[achievementId];
  if (!config || !config.title) {
    return false;
  }

  player.equippedTitle = config.title;
  return true;
}

export function getAvailableTitles(player: Player): Array<{ id: AchievementType; title: string; name: string; icon: string }> {
  initPlayerAchievements(player);
  const titles: Array<{ id: AchievementType; title: string; name: string; icon: string }> = [];

  for (const achievementId of player.achievements) {
    const config = ACHIEVEMENT_CONFIG_MAP[achievementId];
    if (config && config.title) {
      titles.push({
        id: achievementId,
        title: config.title,
        name: config.name,
        icon: config.icon,
      });
    }
  }

  return titles;
}

export function serializePlayerAchievements(player: Player) {
  return {
    achievements: player.achievements,
    achievementProgress: player.achievementProgress,
    equippedTitle: player.equippedTitle,
    stats: {
      ...player.stats,
      answeredIdioms: Array.from(player.stats.answeredIdioms),
    },
  };
}
