import { Crown } from 'lucide-react';
import { useAchievementStore } from '../store/useAchievementStore';
import { cn } from '../lib/utils';
import type { AchievementType } from '../types/achievement';

interface TitleBadgeProps {
  title?: string | null;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    padding: 'px-1.5 py-0.5',
    fontSize: 'text-xs',
    iconSize: 10,
    gap: 'gap-0.5',
  },
  md: {
    padding: 'px-2 py-0.5',
    fontSize: 'text-sm',
    iconSize: 12,
    gap: 'gap-1',
  },
  lg: {
    padding: 'px-2.5 py-1',
    fontSize: 'text-base',
    iconSize: 14,
    gap: 'gap-1',
  },
};

export function TitleBadge({
  title,
  size = 'sm',
  showIcon = true,
  className,
}: TitleBadgeProps) {
  const { availableTitles, equippedTitle, getAchievementConfig } =
    useAchievementStore();

  let displayTitle = title;
  let titleIcon: string | undefined;

  if (!displayTitle && equippedTitle) {
    const titleInfo = availableTitles.find((t) => t.id === equippedTitle);
    if (titleInfo) {
      displayTitle = titleInfo.title;
      titleIcon = titleInfo.icon;
    }
  } else if (displayTitle) {
    const config = getAchievementConfig(displayTitle as AchievementType);
    if (config?.title) {
      displayTitle = config.title;
      titleIcon = config.icon;
    }
  }

  if (!displayTitle) return null;

  const sizeConfig = SIZE_CONFIG[size];

  return (
    <span
      className={cn(
        'title-badge inline-flex items-center',
        sizeConfig.padding,
        sizeConfig.fontSize,
        sizeConfig.gap,
        'rounded-md font-calligraphy',
        'bg-gradient-to-r from-amber-100 to-yellow-100',
        'text-amber-800 border border-amber-300',
        'shadow-sm',
        'transition-all duration-200',
        'hover:shadow-md hover:border-amber-400',
        className
      )}
      title={displayTitle}
    >
      {showIcon && (
        <>
          {titleIcon ? (
            <span className="title-badge-icon leading-none">{titleIcon}</span>
          ) : (
            <Crown size={sizeConfig.iconSize} className="text-amber-600 shrink-0" />
          )}
        </>
      )}
      <span className="title-badge-text whitespace-nowrap font-medium">
        {displayTitle}
      </span>

      <style>{`
        .title-badge {
          line-height: 1.4;
        }

        .title-badge-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
      `}</style>
    </span>
  );
}
