import { useGameStore } from '../store/useGameStore';
import { Trophy, Medal, Award, Flame } from 'lucide-react';
import { TitleBadge } from './TitleBadge';

export function Leaderboard() {
  const { players, currentPlayerId } = useGameStore();

  const sortedPlayers = [...players]
    .filter(p => (p.isOnline || p.score > 0) && !p.isSpectator)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="rank-icon rank-1" size={20} />;
      case 2:
        return <Medal className="rank-icon rank-2" size={20} />;
      case 3:
        return <Award className="rank-icon rank-3" size={20} />;
      default:
        return <span className="rank-number">{rank}</span>;
    }
  };

  return (
    <div className="leaderboard">
      <div className="leaderboard-header">
        <Trophy className="header-icon" size={24} />
        <h3>排行榜</h3>
      </div>
      
      <div className="leaderboard-list">
        {sortedPlayers.length === 0 ? (
          <div className="empty-leaderboard">
            暂无玩家
          </div>
        ) : (
          sortedPlayers.map((player, index) => {
            const rank = index + 1;
            const isCurrentPlayer = player.id === currentPlayerId;
            const hasCombo = player.consecutiveCorrect >= 2;
            
            return (
              <div
                key={player.id}
                className={`player-item rank-${rank} ${isCurrentPlayer ? 'is-me' : ''} ${!player.isOnline ? 'offline' : ''}`}
              >
                <div className="rank-col">
                  {getRankIcon(rank)}
                </div>
                <div className="player-col">
                  <span className="player-name" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {player.nickname}
                    {player.equippedTitle && (
                      <TitleBadge title={player.equippedTitle} size="sm" />
                    )}
                    {isCurrentPlayer && <span className="me-tag">我</span>}
                  </span>
                </div>
                <div className="score-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span className="score-value">{player.score}</span>
                    <span className="score-unit">分</span>
                  </div>
                  {hasCombo && (
                    <div className="combo-badge" title={`连续答对 ${player.consecutiveCorrect} 次`}>
                      <Flame size={12} className="combo-icon" />
                      <span className="combo-count">{player.consecutiveCorrect}</span>
                      <span className="combo-label">连击</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
