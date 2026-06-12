export type AchievementType =
  | 'first_correct'
  | 'consecutive_5'
  | 'consecutive_10'
  | 'consecutive_20'
  | 'consecutive_50'
  | 'total_10'
  | 'total_50'
  | 'total_100'
  | 'total_500'
  | 'total_1000'
  | 'radical_shui'
  | 'radical_mu'
  | 'radical_huo'
  | 'radical_tu'
  | 'radical_jin'
  | 'night_owl'
  | 'early_bird'
  | 'collector_10'
  | 'collector_50'
  | 'collector_100'
  | 'collector_200'
  | 'room_creator'
  | 'first_place'
  | 'chatty'
  | 'daily_master'
  | 'hint_master'
  | 'perfect_round'
  | 'speed_demon';

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface AchievementConfig {
  id: AchievementType;
  name: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  title?: string;
  target?: number;
  category: 'answer' | 'consecutive' | 'radical' | 'time' | 'collection' | 'social' | 'challenge';
}

export interface PlayerAchievementProgress {
  achievementId: AchievementType;
  current: number;
  target: number;
  completed: boolean;
  completedAt?: number;
}

export interface AchievementUnlockedEvent {
  achievementId: AchievementType;
  name: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  title?: string;
  unlockedAt: number;
}

export const ACHIEVEMENT_CONFIGS: AchievementConfig[] = [
  { id: 'first_correct', name: '初出茅庐', description: '首次答对成语', icon: '🌱', rarity: 'common', title: '初学者', category: 'answer' },
  { id: 'consecutive_5', name: '小试牛刀', description: '连续答对5次', icon: '⚔️', rarity: 'common', title: '连胜新星', target: 5, category: 'consecutive' },
  { id: 'consecutive_10', name: '渐入佳境', description: '连续答对10次', icon: '🔥', rarity: 'rare', title: '连胜达人', target: 10, category: 'consecutive' },
  { id: 'consecutive_20', name: '势如破竹', description: '连续答对20次', icon: '💥', rarity: 'epic', title: '连胜大师', target: 20, category: 'consecutive' },
  { id: 'consecutive_50', name: '独孤求败', description: '连续答对50次', icon: '👑', rarity: 'legendary', title: '连胜之神', target: 50, category: 'consecutive' },
  { id: 'total_10', name: '学有所成', description: '累计答对10次', icon: '📚', rarity: 'common', target: 10, category: 'answer' },
  { id: 'total_50', name: '博学多才', description: '累计答对50次', icon: '🎓', rarity: 'rare', title: '成语学士', target: 50, category: 'answer' },
  { id: 'total_100', name: '出口成章', description: '累计答对100次', icon: '✨', rarity: 'epic', title: '成语硕士', target: 100, category: 'answer' },
  { id: 'total_500', name: '学富五车', description: '累计答对500次', icon: '🏆', rarity: 'legendary', title: '成语博士', target: 500, category: 'answer' },
  { id: 'total_1000', name: '才高八斗', description: '累计答对1000次', icon: '🌟', rarity: 'legendary', title: '成语泰斗', target: 1000, category: 'answer' },
  { id: 'radical_shui', name: '上善若水', description: '答对10个含「氵」偏旁的成语', icon: '💧', rarity: 'rare', title: '水之智者', target: 10, category: 'radical' },
  { id: 'radical_mu', name: '绿树成荫', description: '答对10个含「木」偏旁的成语', icon: '🌳', rarity: 'rare', title: '木之仁者', target: 10, category: 'radical' },
  { id: 'radical_huo', name: '星火燎原', description: '答对10个含「火」偏旁的成语', icon: '🔥', rarity: 'rare', title: '火之勇者', target: 10, category: 'radical' },
  { id: 'radical_tu', name: '厚德载物', description: '答对10个含「土」偏旁的成语', icon: '🏔️', rarity: 'rare', title: '土之贤者', target: 10, category: 'radical' },
  { id: 'radical_jin', name: '百炼成钢', description: '答对10个含「钅」偏旁的成语', icon: '⚙️', rarity: 'rare', title: '金之强者', target: 10, category: 'radical' },
  { id: 'night_owl', name: '夜猫子', description: '在23:00-05:00期间进行游戏', icon: '🦉', rarity: 'common', title: '夜游神', category: 'time' },
  { id: 'early_bird', name: '早起的鸟儿', description: '在05:00-08:00期间进行游戏', icon: '🐦', rarity: 'common', title: '晨曦使者', category: 'time' },
  { id: 'collector_10', name: '初入收藏', description: '收集10个成语图鉴', icon: '📖', rarity: 'common', target: 10, category: 'collection' },
  { id: 'collector_50', name: '小有收藏', description: '收集50个成语图鉴', icon: '📕', rarity: 'rare', title: '收藏爱好者', target: 50, category: 'collection' },
  { id: 'collector_100', name: '成语收藏家', description: '收集100个成语图鉴', icon: '📗', rarity: 'epic', title: '成语收藏家', target: 100, category: 'collection' },
  { id: 'collector_200', name: '成语博物馆', description: '收集200个成语图鉴', icon: '📘', rarity: 'legendary', title: '成语博物馆馆长', target: 200, category: 'collection' },
  { id: 'room_creator', name: '开山鼻祖', description: '首次创建房间', icon: '🏠', rarity: 'common', title: '房主大人', category: 'social' },
  { id: 'first_place', name: '独占鳌头', description: '单局游戏获得第一名', icon: '🥇', rarity: 'rare', title: '冠军选手', category: 'social' },
  { id: 'chatty', name: '话痨', description: '发送50条聊天消息', icon: '💬', rarity: 'common', title: '聊天室主', target: 50, category: 'social' },
  { id: 'daily_master', name: '每日达人', description: '完成每日挑战10次', icon: '📅', rarity: 'epic', title: '每日之星', target: 10, category: 'challenge' },
  { id: 'hint_master', name: '善假于物', description: '使用提示道具20次', icon: '💡', rarity: 'common', title: '机智玩家', target: 20, category: 'challenge' },
  { id: 'perfect_round', name: '完美一轮', description: '单局游戏答对20次不中断', icon: '💯', rarity: 'epic', title: '完美玩家', target: 20, category: 'consecutive' },
  { id: 'speed_demon', name: '神速答题', description: '在3秒内答对成语5次', icon: '⚡', rarity: 'rare', title: '闪电侠', target: 5, category: 'challenge' },
];

export const RADICAL_MAP: Record<string, string[]> = {
  '氵': ['氵', '水'],
  '木': ['木'],
  '火': ['火', '灬'],
  '土': ['土'],
  '钅': ['钅', '金'],
};

export const ACHIEVEMENT_CONFIG_MAP: Record<AchievementType, AchievementConfig> = ACHIEVEMENT_CONFIGS.reduce(
  (acc, config) => {
    acc[config.id] = config;
    return acc;
  },
  {} as Record<AchievementType, AchievementConfig>
);
