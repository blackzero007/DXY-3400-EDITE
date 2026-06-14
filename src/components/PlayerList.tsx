import { useGameStore } from '../store/useGameStore';
import { Users, Circle, Eye, Brain, Coffee, Wifi, WifiOff } from 'lucide-react';
import { TitleBadge } from './TitleBadge';
import type { Player, PlayerStatus } from '../types/game';

function StatusIndicator({ status, isOnline }: { status: PlayerStatus; isOnline: boolean }) {
  if (!isOnline) {
    return <Circle className="online-indicator offline" size={10} />;
  }

  switch (status) {
    case 'answering':
      return (
        <div className="thinking-indicator-wrapper">
          <Brain className="thinking-icon" size={12} />
          <Circle className="online-indicator answering" size={10} fill="currentColor" />
        </div>
      );
    case 'away':
      return (
        <div className="status-indicator-wrapper">
          <Coffee className="away-icon" size={12} />
          <Circle className="online-indicator away" size={10} fill="currentColor" />
        </div>
      );
    case 'online':
    default:
      return <Circle className="online-indicator online" size={10} fill="currentColor" />;
  }
}

function getStatusBadge(status: PlayerStatus, isOnline: boolean) {
  if (!isOnline) return null;
  switch (status) {
    case 'answering':
      return <span className="status-badge status-answering"><Brain size={10} />思考中</span>;
    case 'away':
      return <span className="status-badge status-away"><Coffee size={10} />离开</span>;
    default:
      return null;
  }
}

export function PlayerList() {
  const { players, currentPlayerId, isConnected, isReconnecting, reconnectAttempt, maxReconnectAttempts, connectionError } = useGameStore();

  const onlinePlayers = players.filter(p => p.isOnline && !p.isSpectator);
  const spectatorPlayers = players.filter(p => p.isOnline && p.isSpectator);
  const offlinePlayers = players.filter(p => !p.isOnline && p.score > 0);

  const totalActive = onlinePlayers.length + spectatorPlayers.length;

  return (
    <div className="player-list">
      <div className="player-list-header">
        <Users className="header-icon" size={20} />
        <h3>在线玩家</h3>
        <span className="player-count">{totalActive}</span>
        {isConnected ? (
          <span className="connection-status connected" title="已连接">
            <Wifi size={14} />
          </span>
        ) : (
          <span className="connection-status disconnected" title="已断开">
            <WifiOff size={14} />
          </span>
        )}
      </div>

      {isReconnecting && (
        <div className="reconnecting-banner">
          <div className="reconnecting-spinner" />
          <span>正在重连... ({reconnectAttempt}/{maxReconnectAttempts})</span>
        </div>
      )}

      {connectionError && (
        <div className="connection-error-banner">
          <WifiOff size={14} />
          <span>{connectionError}</span>
        </div>
      )}
      
      <div className="player-list-content">
        {onlinePlayers.length === 0 && spectatorPlayers.length === 0 ? (
          <div className="empty-players">
            暂无在线玩家
          </div>
        ) : (
          <>
            {onlinePlayers.map((player) => (
              <PlayerRow
                key={player.id}
                player={player}
                isCurrentPlayer={player.id === currentPlayerId}
              />
            ))}

            {spectatorPlayers.length > 0 && (
              <>
                <div className="player-divider">
                  <Eye size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  旁观者
                </div>
                {spectatorPlayers.map((player) => (
                  <PlayerRow
                    key={player.id}
                    player={player}
                    isCurrentPlayer={player.id === currentPlayerId}
                    isSpectator
                  />
                ))}
              </>
            )}
          </>
        )}
        
        {offlinePlayers.length > 0 && (
          <>
            <div className="player-divider">离线玩家</div>
            {offlinePlayers.map((player) => (
              <PlayerRow
                key={player.id}
                player={player}
                isCurrentPlayer={player.id === currentPlayerId}
                isOffline
              />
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

        .connection-status {
          margin-left: auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 3px;
          border-radius: 50%;
        }
        .connection-status.connected {
          color: #22c55e;
        }
        .connection-status.disconnected {
          color: #ef4444;
          animation: pulse-disconnected 1s infinite;
        }
        @keyframes pulse-disconnected {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .reconnecting-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          margin: 8px 12px;
          background: rgba(251, 191, 36, 0.1);
          border: 1px solid rgba(251, 191, 36, 0.3);
          border-radius: 8px;
          color: #f59e0b;
          font-size: 0.85rem;
          font-weight: 500;
        }
        .reconnecting-spinner {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(251, 191, 36, 0.3);
          border-top-color: #f59e0b;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .connection-error-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          margin: 8px 12px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 8px;
          color: #ef4444;
          font-size: 0.85rem;
          font-weight: 500;
        }

        .player-row {
          position: relative;
        }

        .status-indicator-wrapper,
        .thinking-indicator-wrapper {
          position: relative;
          width: 32px;
          height: 32px;
        }

        .online-indicator {
          position: absolute;
          bottom: -2px;
          right: -2px;
          border: 2px solid var(--card-bg, #1a1a2e);
        }
        .online-indicator.online {
          color: #22c55e;
        }
        .online-indicator.answering {
          color: #8b5cf6;
        }
        .online-indicator.away {
          color: #f59e0b;
        }
        .online-indicator.offline {
          color: #6b7280;
          opacity: 0.5;
        }

        .away-icon,
        .thinking-icon {
          position: absolute;
          top: -4px;
          right: -4px;
          z-index: 2;
        }
        .away-icon {
          color: #f59e0b;
        }
        .thinking-icon {
          color: #8b5cf6;
          animation: thinking-bounce 0.8s ease-in-out infinite;
        }
        @keyframes thinking-bounce {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          25% { transform: translateY(-2px) rotate(5deg); }
          50% { transform: translateY(0) rotate(-5deg); }
          75% { transform: translateY(-2px) rotate(5deg); }
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 1px 6px;
          border-radius: 10px;
          font-size: 0.65rem;
          font-weight: 600;
          line-height: 1.5;
          animation: badge-pulse 2s ease-in-out infinite;
        }
        .status-badge.status-answering {
          background: rgba(139, 92, 246, 0.15);
          border: 1px solid rgba(139, 92, 246, 0.4);
          color: #a78bfa;
          animation: answering-glow 1.2s ease-in-out infinite alternate;
        }
        .status-badge.status-away {
          background: rgba(245, 158, 11, 0.15);
          border: 1px solid rgba(245, 158, 11, 0.4);
          color: #fbbf24;
        }
        @keyframes badge-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
        @keyframes answering-glow {
          0% {
            box-shadow: 0 0 0 0 rgba(139, 92, 246, 0);
            opacity: 0.9;
          }
          100% {
            box-shadow: 0 0 8px 2px rgba(139, 92, 246, 0.3);
            opacity: 1;
          }
        }

        .player-row.status-answering .player-info::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 60%;
          background: linear-gradient(to bottom, #8b5cf6, #6366f1);
          border-radius: 2px;
          animation: thinking-line 1s ease-in-out infinite alternate;
        }
        @keyframes thinking-line {
          0% { opacity: 0.5; height: 40%; }
          100% { opacity: 1; height: 70%; }
        }

        .player-row.status-away .player-info::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 50%;
          background: linear-gradient(to bottom, #f59e0b, #d97706);
          border-radius: 2px;
          opacity: 0.7;
        }
      `}</style>
    </div>
  );
}

function PlayerRow({
  player,
  isCurrentPlayer,
  isSpectator = false,
  isOffline = false,
}: {
  player: Player;
  isCurrentPlayer: boolean;
  isSpectator?: boolean;
  isOffline?: boolean;
}) {
  const rowClass = `player-row ${isCurrentPlayer ? 'is-me' : ''} ${isSpectator ? 'spectator' : ''} ${isOffline ? 'offline' : ''} status-${player.status}`;

  return (
    <div key={player.id} className={rowClass}>
      <div className="player-avatar">
        <div className={`avatar-initials ${isSpectator ? 'spectator-initials' : ''}`}>
          {player.nickname.charAt(0)}
        </div>
        <StatusIndicator status={player.status} isOnline={player.isOnline} />
      </div>
      <div className="player-info">
        <span className="player-name" style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          {player.nickname}
          {player.equippedTitle && (
            <TitleBadge title={player.equippedTitle} size="sm" />
          )}
          {getStatusBadge(player.status, player.isOnline)}
          {isSpectator && (
            <span className="spectator-badge">
              <Eye size={10} />
              旁观
            </span>
          )}
          {isCurrentPlayer && <span className="me-badge">我</span>}
        </span>
        <span className={`player-score ${isSpectator ? 'spectator-score' : ''}`}>
          {isSpectator ? '旁观中' : `${player.score} 分`}
        </span>
      </div>
    </div>
  );
}
