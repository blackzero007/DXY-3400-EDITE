import { useAchievementStore } from '../store/useAchievementStore';
import {
  Trophy,
  Flame,
  BookOpen,
  Clock,
  Star,
  Users,
  Target,
  Lock,
  Check,
  X,
  Crown,
  Sparkles,
  Award,
} from 'lucide-react';
import type {
  AchievementConfig,
  AchievementRarity,
  AchievementType,
} from '../types/achievement';
import { cn } from '../lib/utils';
import { useGameSocket } from '../hooks/useGameSocket';

const CATEGORY_CONFIG: Record<
  AchievementConfig['category'],
  { label: string; icon: typeof Trophy }
> = {
  answer: { label: '答题成就', icon: BookOpen },
  consecutive: { label: '连胜成就', icon: Flame },
  radical: { label: '偏旁成就', icon: Star },
  time: { label: '时间成就', icon: Clock },
  collection: { label: '收藏成就', icon: Trophy },
  social: { label: '社交成就', icon: Users },
  challenge: { label: '挑战成就', icon: Target },
};

const RARITY_CONFIG: Record<
  AchievementRarity,
  { label: string; bgClass: string; textClass: string; borderClass: string }
> = {
  common: {
    label: '普通',
    bgClass: 'bg-gray-100',
    textClass: 'text-gray-600',
    borderClass: 'border-gray-300',
  },
  rare: {
    label: '稀有',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-600',
    borderClass: 'border-blue-300',
  },
  epic: {
    label: '史诗',
    bgClass: 'bg-purple-50',
    textClass: 'text-purple-600',
    borderClass: 'border-purple-300',
  },
  legendary: {
    label: '传说',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-600',
    borderClass: 'border-amber-400',
  },
};

const categories: AchievementConfig['category'][] = [
  'answer',
  'consecutive',
  'radical',
  'time',
  'collection',
  'social',
  'challenge',
];

function AchievementItem({ config }: { config: AchievementConfig }) {
  const isUnlocked = useAchievementStore((s) => s.isUnlocked(config.id));
  const progress = useAchievementStore((s) => s.getProgress(config.id));
  const rarity = RARITY_CONFIG[config.rarity];

  const progressPercent = progress
    ? Math.min(100, Math.round((progress.current / progress.target) * 100))
    : 0;

  return (
    <div
      className={cn(
        'achievement-item p-4 rounded-xl border-2 transition-all duration-300',
        isUnlocked
          ? `${rarity.bgClass} ${rarity.borderClass} shadow-md`
          : 'bg-gray-50 border-gray-200 opacity-70'
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'achievement-icon w-12 h-12 rounded-lg flex items-center justify-center text-2xl shrink-0',
            isUnlocked
              ? `${rarity.bgClass} ${rarity.borderClass} border shadow-inner`
              : 'bg-gray-200 border border-gray-300'
          )}
        >
          {isUnlocked ? (
            <span>{config.icon}</span>
          ) : (
            <Lock className="text-gray-400" size={20} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4
              className={cn(
                'font-calligraphy text-lg m-0',
                isUnlocked ? rarity.textClass : 'text-gray-500'
              )}
            >
              {config.name}
            </h4>
            <span
              className={cn(
                'text-xs px-2 py-0.5 rounded-full border',
                rarity.bgClass,
                rarity.textClass,
                rarity.borderClass
              )}
            >
              {rarity.label}
            </span>
            {isUnlocked && (
              <Check className="text-green-500" size={16} />
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2 m-0">{config.description}</p>

          {config.target && !isUnlocked && (
            <div className="progress-wrapper">
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="progress-text">
                {progress?.current ?? 0} / {config.target}
              </span>
            </div>
          )}

          {config.title && isUnlocked && (
            <div className="mt-2 flex items-center gap-1">
              <Crown size={14} className="text-amber-500" />
              <span className="text-xs text-amber-700 font-medium">
                解锁称号：「{config.title}」
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AchievementPanel() {
  const {
    showAchievementPanel,
    setShowAchievementPanel,
    getUnlockedCount,
    getTotalCount,
    getAchievementsByCategory,
    availableTitles,
    equippedTitle,
    isUnlocked,
  } = useAchievementStore();
  const { equipTitle } = useGameSocket();

  if (!showAchievementPanel) return null;

  const unlocked = getUnlockedCount();
  const total = getTotalCount();
  const progressPercent = Math.round((unlocked / total) * 100);

  const handleSelectTitle = (titleId: AchievementType | null) => {
    equipTitle(titleId);
  };

  return (
    <div className="modal-overlay" onClick={() => setShowAchievementPanel(false)}>
      <div
        className="achievement-panel-content"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="modal-close"
          onClick={() => setShowAchievementPanel(false)}
        >
          <X size={20} />
        </button>

        <div className="achievement-panel-header text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Trophy className="header-icon" size={28} />
            <h2 className="font-calligraphy text-2xl m-0 text-[#922824]">
              成就殿堂
            </h2>
          </div>
          <p className="text-sm text-[#7d6f56] m-0">
            完成各种挑战，解锁专属称号
          </p>
        </div>

        <div className="achievement-stats mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Award className="text-amber-600" size={20} />
              <span className="font-calligraphy text-amber-800 font-medium">
                成就进度
              </span>
            </div>
            <span className="text-amber-700 font-bold">
              {unlocked} / {total}
            </span>
          </div>
          <div className="progress-wrapper">
            <div className="progress-bar-bg h-3">
              <div
                className="progress-bar-fill bg-gradient-to-r from-amber-400 to-yellow-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="achievement-titles-section mb-6">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[rgba(212,175,55,0.2)]">
            <Crown className="text-[#d4af37]" size={20} />
            <h3 className="font-calligraphy text-lg m-0 text-[#922824]">
              我的称号
            </h3>
          </div>

          {availableTitles.length === 0 ? (
            <div className="text-center py-6 text-[#b5ac97] text-sm">
              <Sparkles size={24} className="mx-auto mb-2 opacity-50" />
              <p>尚未解锁任何称号，继续努力吧！</p>
            </div>
          ) : (
            <div className="titles-list flex flex-wrap gap-2">
              <button
                className={cn(
                  'title-option px-4 py-2 rounded-lg border-2 transition-all duration-200 cursor-pointer flex items-center gap-2',
                  equippedTitle === null
                    ? 'bg-[#d13a33] text-white border-[#d13a33] shadow-md'
                    : 'bg-white text-[#7d6f56] border-gray-200 hover:border-[#d4af37]'
                )}
                onClick={() => handleSelectTitle(null)}
              >
                <X size={14} />
                <span className="font-calligraphy">不佩戴</span>
              </button>

              {availableTitles.map((title) => {
                const isEquipped = equippedTitle === title.id;
                return (
                  <button
                    key={title.id}
                    className={cn(
                      'title-option px-4 py-2 rounded-lg border-2 transition-all duration-200 cursor-pointer flex items-center gap-2',
                      isEquipped
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-white border-amber-400 shadow-md'
                        : 'bg-white text-[#524738] border-gray-200 hover:border-amber-400 hover:bg-amber-50'
                    )}
                    onClick={() => handleSelectTitle(title.id)}
                  >
                    <span>{title.icon}</span>
                    <span className="font-calligraphy">{title.title}</span>
                    {isEquipped && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="achievement-categories max-h-[50vh] overflow-y-auto pr-2 space-y-6">
          {categories.map((cat) => {
            const achievements = getAchievementsByCategory(cat);
            if (achievements.length === 0) return null;

            const catConfig = CATEGORY_CONFIG[cat];
            const CatIcon = catConfig.icon;

            return (
              <div key={cat} className="achievement-category">
                <div className="flex items-center gap-2 mb-3">
                  <CatIcon className="text-[#d4af37]" size={18} />
                  <h4 className="font-calligraphy text-base m-0 text-[#524738]">
                    {catConfig.label}
                  </h4>
                  <span className="text-xs text-[#978b70] ml-1">
                    ({achievements.filter((a) => isUnlocked(a.id)).length}/{achievements.length})
                  </span>
                </div>
                <div className="achievement-grid grid grid-cols-1 md:grid-cols-2 gap-3">
                  {achievements.map((achievement) => (
                    <AchievementItem
                      key={achievement.id}
                      config={achievement}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .achievement-panel-content {
          background: linear-gradient(180deg, #fffdf8 0%, #faf5eb 100%);
          border-radius: 20px;
          padding: 32px;
          width: 90%;
          max-width: 720px;
          max-height: 85vh;
          position: relative;
          box-shadow: 0 20px 60px rgba(32, 28, 22, 0.3);
          border: 1px solid rgba(212, 175, 55, 0.3);
          animation: slideUp 0.4s ease;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .achievement-panel-content::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, #d4af37, #c41e3a, #d4af37);
        }

        .progress-wrapper {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .progress-bar-bg {
          flex: 1;
          height: 6px;
          background: rgba(212, 175, 55, 0.15);
          border-radius: 3px;
          overflow: hidden;
        }

        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #d4af37, #c79a23);
          border-radius: 3px;
          transition: width 0.5s ease;
        }

        .progress-text {
          font-size: 0.75rem;
          color: #7d6f56;
          font-weight: 500;
          min-width: 50px;
          text-align: right;
        }

        .achievement-categories::-webkit-scrollbar {
          width: 6px;
        }

        .achievement-categories::-webkit-scrollbar-track {
          background: rgba(212, 175, 55, 0.1);
          border-radius: 3px;
        }

        .achievement-categories::-webkit-scrollbar-thumb {
          background: rgba(212, 175, 55, 0.4);
          border-radius: 3px;
        }

        @media (max-width: 640px) {
          .achievement-panel-content {
            padding: 20px;
            width: 95%;
          }

          .achievement-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
