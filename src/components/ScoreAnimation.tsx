import { useGameStore } from '../store/useGameStore';
import { Sparkles } from 'lucide-react';

export function ScoreAnimation() {
  const { showScoreAnimation, scoreAnimationValue } = useGameStore();

  if (!showScoreAnimation) return null;

  return (
    <div className="score-animation-overlay">
      <div className="score-animation-content">
        <Sparkles className="sparkle-icon left" size={32} />
        <div className="score-text">
          <span className="plus">+</span>
          <span className="score-value">{scoreAnimationValue}</span>
          <span className="score-label">分</span>
        </div>
        <Sparkles className="sparkle-icon right" size={32} />
      </div>
    </div>
  );
}
