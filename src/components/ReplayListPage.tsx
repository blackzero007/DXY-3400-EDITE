import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchReplayList, formatDuration, type ReplayListItem } from '../lib/replayApi';
import { Play, Calendar, Users, Trophy, ArrowLeft, Clock, ListChecks } from 'lucide-react';

interface ReplayListPageProps {
  onBack?: () => void;
}

export function ReplayListPage({ onBack }: ReplayListPageProps) {
  const navigate = useNavigate();
  const [replays, setReplays] = useState<ReplayListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReplays();
  }, []);

  async function loadReplays() {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchReplayList();
      setReplays(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSelectReplay = (replayId: string) => {
    navigate(`/replay/${replayId}`);
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="replay-list-page">
      <div className="replay-list-header">
        <button className="back-btn" onClick={onBack ? onBack : () => navigate('/')}>
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <h1 className="replay-list-title">
          <ListChecks size={24} />
          对局回放
        </h1>
        <button className="refresh-btn" onClick={loadReplays} disabled={isLoading}>
          刷新
        </button>
      </div>

      <div className="replay-list-content">
        {isLoading && (
          <div className="replay-loading">
            <div className="spinner" />
            <span>加载中...</span>
          </div>
        )}

        {error && (
          <div className="replay-error">
            <p>加载失败: {error}</p>
            <button onClick={loadReplays}>重试</button>
          </div>
        )}

        {!isLoading && !error && replays.length === 0 && (
          <div className="replay-empty">
            <div className="empty-icon">🎬</div>
            <p>暂无回放记录</p>
            <p className="empty-hint">完成一局游戏后将自动生成回放</p>
          </div>
        )}

        {!isLoading && !error && replays.length > 0 && (
          <div className="replay-cards">
            {replays.map((replay) => (
              <div key={replay.id} className="replay-card" onClick={() => handleSelectReplay(replay.id)}>
                <div className="replay-card-header">
                  <h3 className="replay-card-title">{replay.roomName}</h3>
                  <button className="play-btn" onClick={(e) => {
                    e.stopPropagation();
                    handleSelectReplay(replay.id);
                  }}>
                    <Play size={16} />
                    播放
                  </button>
                </div>

                <div className="replay-card-meta">
                  <div className="meta-item">
                    <Calendar size={14} />
                    <span>{formatDate(replay.createdAt)}</span>
                  </div>
                  <div className="meta-item">
                    <Clock size={14} />
                    <span>{formatDuration(replay.duration)}</span>
                  </div>
                  <div className="meta-item">
                    <ListChecks size={14} />
                    <span>{replay.totalRounds} 轮</span>
                  </div>
                  <div className="meta-item">
                    <Users size={14} />
                    <span>{replay.playerCount} 人</span>
                  </div>
                </div>

                <div className="replay-card-players">
                  <div className="players-label">
                    <Trophy size={14} />
                    最终排名
                  </div>
                  <div className="players-list">
                    {[...replay.finalPlayers]
                      .sort((a, b) => b.score - a.score)
                      .slice(0, 5)
                      .map((player, idx) => (
                        <div key={player.id} className={`player-rank rank-${idx + 1}`}>
                          <span className="rank-num">{idx + 1}</span>
                          <span className="player-name">{player.nickname}</span>
                          <span className="player-score">{player.score}分</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .replay-list-page {
          min-height: 100vh;
          background: linear-gradient(135deg, #fef7ed 0%, #fde68a30 50%, #fef3c7 100%);
          padding: 24px;
          font-family: "Noto Serif SC", serif;
        }
        .replay-list-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          max-width: 1200px;
          margin: 0 auto 24px;
          padding: 16px 24px;
          background: rgba(255, 255, 255, 0.8);
          border-radius: 16px;
          box-shadow: 0 4px 20px rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.2);
        }
        .back-btn, .refresh-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.7);
          border: 1px solid rgba(212, 175, 55, 0.3);
          border-radius: 8px;
          color: #524738;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .back-btn:hover, .refresh-btn:hover {
          background: rgba(212, 175, 55, 0.1);
          border-color: rgba(212, 175, 55, 0.5);
          transform: translateY(-1px);
        }
        .refresh-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .replay-list-title {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0;
          color: #524738;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.5rem;
        }
        .replay-list-content {
          max-width: 1200px;
          margin: 0 auto;
        }
        .replay-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 80px 0;
          color: #7d6f56;
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid rgba(212, 175, 55, 0.2);
          border-top-color: #d4af37;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .replay-error {
          text-align: center;
          padding: 60px 0;
          color: #d13a33;
        }
        .replay-error button {
          margin-top: 16px;
          padding: 8px 24px;
          background: #d4af37;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-family: "Noto Serif SC", serif;
        }
        .replay-empty {
          text-align: center;
          padding: 80px 0;
          color: #7d6f56;
        }
        .empty-icon {
          font-size: 64px;
          margin-bottom: 16px;
        }
        .empty-hint {
          font-size: 0.9rem;
          opacity: 0.7;
          margin-top: 8px;
        }
        .replay-cards {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: 20px;
        }
        .replay-card {
          background: rgba(255, 255, 255, 0.9);
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.2);
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .replay-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 30px rgba(212, 175, 55, 0.2);
          border-color: rgba(212, 175, 55, 0.4);
        }
        .replay-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .replay-card-title {
          margin: 0;
          color: #524738;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.2rem;
        }
        .play-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: linear-gradient(135deg, #42957d 0%, #3c7a63 100%);
          color: white;
          border: none;
          border-radius: 20px;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(66, 149, 125, 0.3);
        }
        .play-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(66, 149, 125, 0.4);
        }
        .replay-card-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 16px;
          padding-bottom: 16px;
          border-bottom: 1px dashed rgba(212, 175, 55, 0.2);
        }
        .meta-item {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.85rem;
          color: #7d6f56;
        }
        .replay-card-players .players-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.85rem;
          color: #524738;
          font-weight: 600;
          margin-bottom: 10px;
        }
        .players-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .player-rank {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 10px;
          background: rgba(212, 175, 55, 0.05);
          border-radius: 8px;
          font-size: 0.9rem;
        }
        .player-rank.rank-1 { background: linear-gradient(90deg, rgba(255, 215, 0, 0.15), transparent); }
        .player-rank.rank-2 { background: linear-gradient(90deg, rgba(192, 192, 192, 0.15), transparent); }
        .player-rank.rank-3 { background: linear-gradient(90deg, rgba(205, 127, 50, 0.15), transparent); }
        .rank-num {
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #d4af37;
          color: white;
          border-radius: 50%;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .player-rank.rank-1 .rank-num { background: #ffd700; color: #524738; }
        .player-rank.rank-2 .rank-num { background: #c0c0c0; }
        .player-rank.rank-3 .rank-num { background: #cd7f32; }
        .player-name {
          flex: 1;
          color: #524738;
        }
        .player-score {
          color: #d4af37;
          font-weight: 600;
          font-family: "ZCOOL XiaoWei", serif;
        }
      `}</style>
    </div>
  );
}
