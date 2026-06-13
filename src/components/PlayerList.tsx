import { useGameStore } from '../store/useGameStore';
import { Users, Circle, Eye } from 'lucide-react';
import { TitleBadge } from './TitleBadge';

export function PlayerList() {
  const { players, currentPlayerId } = useGameStore();

  const onlinePlayers = players.filter(p => p.isOnline && !p.isSpectator);
  const spectatorPlayers = players.filter(p => p.isOnline && p.isSpectator);
  const offlinePlayers = players.filter(p => !p.isOnline && p.score > 0);

  return (
    <div className="player-list">
      <div className="player-list-header">
        <Users className="header-icon" size={20} />
        <h3>在线玩家</h3>
        <span className="player-count">{onlinePlayers.length + spectatorPlayers.length}</span>
      </div>
      
      <div className="player-list-content">
        {onlinePlayers.length === 0 && spectatorPlayers.length === 0 ? (
          <div className="empty-players">
            暂无在线玩家
          </div>
        ) : (
          <>
            {onlinePlayers.map((player) => (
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
            ))}

            {spectatorPlayers.length > 0 && (
              <>
                <div className="player-divider">
                  <Eye size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  旁观者
                </div>
                {spectatorPlayers.map((player) => (
                  <div
                    key={player.id}
                    className={`player-row spectator ${player.id === currentPlayerId ? 'is-me' : ''}`}
                  >
                    <div className="player-avatar">
                      <div className="avatar-initials spectator-initials">
                        {player.nickname.charAt(0)}
                      </div>
                      <Circle className="online-indicator" size={10} fill="currentColor" />
                    </div>
                    <div className="player-info">
                      <span className="player-name" style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                        {player.nickname}
                        <span className="spectator-badge">
                          <Eye size={10} />
                          旁观
                        </span>
                        {player.id === currentPlayerId && <span className="me-badge">我</span>}
                      </span>
                      <span className="player-score spectator-score">旁观中</span>
                    </div>
                  </div>
                ))}
              </>
            )}
          </>
        )}
        
        {offlinePlayers.length > 0 && (
          <>
            <div className="player-divider">离线玩家</div>
            {offlinePlayers.map((player) => (
              <div
                key={player.id}
                className={`player-row offline ${player.isSpectator ? 'spectator' : ''}`}
              >
                <div className="player-avatar">
                  <div className="avatar-initials">
                    {player.nickname.charAt(0)}
                  </div>
                </div>
                <div className="player-info">
                  <span className="player-name">
                    {player.nickname}
                    {player.isSpectator && (
                      <span className="spectator-badge">
                        <Eye size={10} />
                        旁观
                      </span>
                    )}
                  </span>
                  <span className="player-score">{player.score} 分</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      <style>{`
        .spectator-badge {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding: 1px 6px;
          background: rgba(66, 149, 125, 0.12);
          border: 1px solid rgba(66, 149, 125, 0.3);
          border-radius: 8px;
          color: #42957d;
          font-size: 0.7rem;
          font-weight: 500;
          line-height: 1.4;
        }
        .spectator-initials {
          background: rgba(66, 149, 125, 0.15) !important;
          color: #42957d !important;
        }
        .spectator-score {
          color: #42957d !important;
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
