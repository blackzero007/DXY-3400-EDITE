import { useGameStore } from '../store/useGameStore';
import { Users, Circle } from 'lucide-react';
import { TitleBadge } from './TitleBadge';

export function PlayerList() {
  const { players, currentPlayerId } = useGameStore();

  const onlinePlayers = players.filter(p => p.isOnline);
  const offlinePlayers = players.filter(p => !p.isOnline && p.score > 0);

  return (
    <div className="player-list">
      <div className="player-list-header">
        <Users className="header-icon" size={20} />
        <h3>在线玩家</h3>
        <span className="player-count">{onlinePlayers.length}</span>
      </div>
      
      <div className="player-list-content">
        {onlinePlayers.length === 0 ? (
          <div className="empty-players">
            暂无在线玩家
          </div>
        ) : (
          onlinePlayers.map((player) => (
            <div
              key={player.id}
              className={`player-row ${player.id === currentPlayerId ? 'is-me' : ''}`}
            >
              <div className="player-avatar">
                <div className="avatar-initials">
                  {player.nickname.charAt(0)}
                </div>
                <Circle className="online-indicator" size={10} fill="currentColor" />
              </div>
              <div className="player-info">
                <span className="player-name" style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                  {player.nickname}
                  {player.equippedTitle && (
                    <TitleBadge title={player.equippedTitle} size="sm" />
                  )}
                  {player.id === currentPlayerId && <span className="me-badge">我</span>}
                </span>
                <span className="player-score">{player.score} 分</span>
              </div>
            </div>
          ))
        )}
        
        {offlinePlayers.length > 0 && (
          <>
            <div className="player-divider">离线玩家</div>
            {offlinePlayers.map((player) => (
              <div
                key={player.id}
                className="player-row offline"
              >
                <div className="player-avatar">
                  <div className="avatar-initials">
                    {player.nickname.charAt(0)}
                  </div>
                </div>
                <div className="player-info">
                  <span className="player-name">{player.nickname}</span>
                  <span className="player-score">{player.score} 分</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
