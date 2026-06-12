import { useEffect, useState } from 'react';
import { useAchievementStore } from '../store/useAchievementStore';
import { Trophy, Sparkles, Crown, X } from 'lucide-react';
import type { AchievementRarity, AchievementUnlockedEvent } from '../types/achievement';
import { cn } from '../lib/utils';

const RARITY_GLOW: Record<AchievementRarity, string> = {
  common: 'shadow-gray-300/50',
  rare: 'shadow-blue-400/50',
  epic: 'shadow-purple-400/50',
  legendary: 'shadow-amber-400/60',
};

const RARITY_BG: Record<AchievementRarity, string> = {
  common: 'from-gray-50 to-gray-100',
  rare: 'from-blue-50 to-indigo-50',
  epic: 'from-purple-50 to-fuchsia-50',
  legendary: 'from-amber-50 to-yellow-100',
};

const RARITY_BORDER: Record<AchievementRarity, string> = {
  common: 'border-gray-300',
  rare: 'border-blue-400',
  epic: 'border-purple-400',
  legendary: 'border-amber-400',
};

const RARITY_TEXT: Record<AchievementRarity, string> = {
  common: 'text-gray-600',
  rare: 'text-blue-600',
  epic: 'text-purple-600',
  legendary: 'text-amber-600',
};

const RARITY_LABEL: Record<AchievementRarity, string> = {
  common: '普通成就',
  rare: '稀有成就',
  epic: '史诗成就',
  legendary: '传说成就',
};

interface NotificationItemProps {
  event: AchievementUnlockedEvent;
  onDismiss: () => void;
}

function NotificationItem({ event, onDismiss }: NotificationItemProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setIsVisible(true), 50);
    const dismissTimer = setTimeout(() => {
      setIsLeaving(true);
      setTimeout(onDismiss, 500);
    }, 4000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(dismissTimer);
    };
  }, [onDismiss]);

  const handleManualDismiss = () => {
    setIsLeaving(true);
    setTimeout(onDismiss, 500);
  };

  return (
    <div
      className={cn(
        'achievement-notification relative',
        'transition-all duration-500 ease-out',
        isVisible && !isLeaving
          ? 'opacity-100 translate-x-0'
          : 'opacity-0 translate-x-full'
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border-2',
          'bg-gradient-to-br',
          RARITY_BG[event.rarity],
          RARITY_BORDER[event.rarity],
          'shadow-xl',
          RARITY_GLOW[event.rarity],
          'p-4 w-80'
        )}
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />

        <div className="flex items-start gap-3">
          <div className="achievement-notification-icon relative shrink-0">
            <div
              className={cn(
                'w-14 h-14 rounded-xl flex items-center justify-center text-3xl',
                'bg-white border-2',
                RARITY_BORDER[event.rarity],
                'shadow-inner'
              )}
            >
              <span className="notification-icon-anim">{event.icon}</span>
            </div>
            <Sparkles
              className={cn(
                'absolute -top-1 -right-1',
                RARITY_TEXT[event.rarity],
                'notification-sparkle'
              )}
              size={16}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1">
                <Trophy size={14} className={RARITY_TEXT[event.rarity]} />
                <span
                  className={cn(
                    'text-xs font-bold uppercase tracking-wider',
                    RARITY_TEXT[event.rarity]
                  )}
                >
                  {RARITY_LABEL[event.rarity]}
                </span>
              </div>
              <button
                onClick={handleManualDismiss}
                className="notification-close-btn p-0.5 rounded hover:bg-black/10 transition-colors"
              >
                <X size={14} className="text-gray-500" />
              </button>
            </div>

            <h4
              className={cn(
                'font-calligraphy text-lg m-0 mb-1',
                RARITY_TEXT[event.rarity]
              )}
            >
              {event.name}
            </h4>
            <p className="text-sm text-gray-600 m-0 leading-snug">
              {event.description}
            </p>

            {event.title && (
              <div className="mt-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/60 w-fit">
                <Crown size={12} className="text-amber-500" />
                <span className="text-xs font-medium text-amber-700">
                  解锁称号：「{event.title}」
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="achievement-shimmer absolute inset-0 pointer-events-none" />
      </div>
    </div>
  );
}

export function AchievementNotification() {
  const { unlockedNotifications, dismissNotification } = useAchievementStore();

  const visibleNotifications = unlockedNotifications.slice(-3);

  if (visibleNotifications.length === 0) return null;

  return (
    <div className="achievement-notification-container fixed top-4 right-4 z-[3000] flex flex-col gap-3">
      {visibleNotifications.map((notification) => (
        <NotificationItem
          key={`${notification.achievementId}-${notification.unlockedAt}`}
          event={notification}
          onDismiss={() => dismissNotification(notification.achievementId)}
        />
      ))}

      <style>{`
        .achievement-notification-container {
          pointer-events: none;
        }

        .achievement-notification {
          pointer-events: auto;
        }

        .notification-icon-anim {
          animation: iconBounce 1s ease-out;
        }

        @keyframes iconBounce {
          0% {
            transform: scale(0) rotate(-180deg);
          }
          50% {
            transform: scale(1.2) rotate(10deg);
          }
          70% {
            transform: scale(0.95) rotate(-5deg);
          }
          100% {
            transform: scale(1) rotate(0deg);
          }
        }

        .notification-sparkle {
          animation: sparkleRotate 2s linear infinite;
        }

        @keyframes sparkleRotate {
          from {
            transform: rotate(0deg) scale(1);
          }
          50% {
            transform: rotate(180deg) scale(1.2);
          }
          to {
            transform: rotate(360deg) scale(1);
          }
        }

        .achievement-shimmer {
          background: linear-gradient(
            110deg,
            transparent 30%,
            rgba(255, 255, 255, 0.4) 50%,
            transparent 70%
          );
          transform: translateX(-100%);
          animation: shimmer 2s ease-in-out infinite;
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          50%,
          100% {
            transform: translateX(100%);
          }
        }

        .notification-close-btn {
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .achievement-notification:hover .notification-close-btn {
          opacity: 1;
        }

        @media (max-width: 640px) {
          .achievement-notification-container {
            top: 12px;
            right: 12px;
            left: 12px;
          }

          .achievement-notification > div {
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
