import { useGameStore } from '../store/useGameStore';
import { Sparkles, Zap, Flame } from 'lucide-react';

export function ScoreAnimation() {
  const { showScoreAnimation, scoreAnimationValue, scoreAnimationBreakdown } = useGameStore();

  if (!showScoreAnimation) return null;

  const hasBreakdown = scoreAnimationBreakdown !== null;
  const hasComboBonus = hasBreakdown && scoreAnimationBreakdown!.comboBonus > 0;
  const hasTimeBonus = hasBreakdown && scoreAnimationBreakdown!.timeBonus > 0;

  return (
    <div className="score-animation-overlay">
      <div className="score-animation-content">
        <Sparkles className="sparkle-icon left" size={32} />
        <div className="score-text">
          {hasBreakdown ? (
            <div className="score-breakdown">
              <div className="score-total-row">
                <span className="plus">+</span>
                <span className="score-value">{scoreAnimationValue}</span>
                <span className="score-label">分</span>
              </div>
              <div className="score-details">
                <div className="score-detail base-score">
                  <span className="detail-icon-wrapper">
                    <Sparkles size={14} />
                  </span>
                  <span className="detail-label">基础</span>
                  <span className="detail-value">+{scoreAnimationBreakdown!.baseScore}</span>
                </div>
                {hasComboBonus && (
                  <div className="score-detail combo-bonus">
                    <span className="detail-icon-wrapper flame">
                      <Flame size={14} />
                    </span>
                    <span className="detail-label">连击</span>
                    <span className="detail-value">+{scoreAnimationBreakdown!.comboBonus}</span>
                  </div>
                )}
                {hasTimeBonus && (
                  <div className="score-detail time-bonus">
                    <span className="detail-icon-wrapper zap">
                      <Zap size={14} />
                    </span>
                    <span className="detail-label">速度</span>
                    <span className="detail-value">+{scoreAnimationBreakdown!.timeBonus}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="score-simple">
              <span className="plus">+</span>
              <span className="score-value">{scoreAnimationValue}</span>
              <span className="score-label">分</span>
            </div>
          )}
        </div>
        <Sparkles className="sparkle-icon right" size={32} />
      </div>
    </div>
  );
}
