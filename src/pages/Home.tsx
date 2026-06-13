import { IdiomDisplay } from '../components/IdiomDisplay';
import { AnswerInput } from '../components/AnswerInput';
import { Leaderboard } from '../components/Leaderboard';
import { PlayerList } from '../components/PlayerList';
import { IdiomChain } from '../components/IdiomChain';
import { ChatPanel } from '../components/ChatPanel';
import { ScoreAnimation } from '../components/ScoreAnimation';
import { RoomLobby } from '../components/RoomLobby';
import { DailyChallenge } from '../components/DailyChallenge';
import { CollectionPage } from '../components/CollectionPage';
import { AchievementPanel } from '../components/AchievementPanel';
import { AchievementNotification } from '../components/AchievementNotification';
import { TitleBadge } from '../components/TitleBadge';
import { AdminPage } from '../components/AdminPage';
import { ThemeSelector } from '../components/ThemeSelector';
import { useGameSocket } from '../hooks/useGameSocket';
import { useGameStore } from '../store/useGameStore';
import { useAchievementStore } from '../store/useAchievementStore';
import { useCollectionStore } from '../store/useCollectionStore';
import { LogOut, Home as HomeIcon, Users, Lock, Unlock, Coins, Trophy, Eye, UserCheck, BookOpen } from 'lucide-react';

export function Home() {
  useGameSocket();
  const { view, currentRoom, isJoined, isSpectator, currentPlayerNickname, coins, idiomPack } = useGameStore();
  const { showAchievementPanel, setShowAchievementPanel, getUnlockedCount, getTotalCount } = useAchievementStore();
  const { leaveRoom, switchToPlayer, checkCollectionAchievements } = useGameSocket();

  const handleLeaveRoom = () => {
    if (confirm('确定要离开房间吗？')) {
      leaveRoom();
    }
  };

  const toggleAchievementPanel = () => {
    const newShow = !showAchievementPanel;
    setShowAchievementPanel(newShow);
    if (newShow) {
      const collectionCount = useCollectionStore.getState().getCollectedCount();
      if (collectionCount > 0 && isJoined) {
        checkCollectionAchievements(collectionCount);
      }
    }
  };

  if (view === 'lobby') {
    return <RoomLobby />;
  }

  if (view === 'daily_challenge') {
    return <DailyChallenge />;
  }

  if (view === 'collection') {
    return <CollectionPage />;
  }

  if (view === 'admin') {
    return <AdminPage />;
  }

  return (
    <div className="game-container">
      <ScoreAnimation />

      <header className="game-header">
        <div className="header-left">
          <button className="back-to-lobby-btn" onClick={handleLeaveRoom} title="返回大厅">
            <HomeIcon size={18} />
            <span>大厅</span>
          </button>
          <div style={{ marginLeft: '16px' }}>
            <h1 className="game-title">成语接龙大乱斗</h1>
            {currentRoom && (
              <p className="game-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={14} />
                <span>{currentRoom.name}</span>
                {currentRoom.isPrivate ? (
                  <Lock size={12} style={{ color: '#d13a33' }} />
                ) : (
                  <Unlock size={12} style={{ color: '#42957d' }} />
                )}
              </p>
            )}
            {currentRoom && idiomPack && (
              <p className="idiom-pack-info" style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '4px' }}>
                <BookOpen size={12} className="idiom-pack-icon" />
                <span>词库：</span>
                <span className="idiom-pack-name">{idiomPack.name}</span>
              </p>
            )}
          </div>
        </div>
        <div className="header-right">
          {isJoined ? (
            <>
              <ThemeSelector />
              <div className="player-info">
                <span className="player-label">{isSpectator ? '旁观：' : '玩家：'}</span>
                <span className="player-name-display" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {currentPlayerNickname}
                  {isSpectator && (
                    <span className="spectator-tag">
                      <Eye size={12} />
                      旁观
                    </span>
                  )}
                  <TitleBadge size="sm" />
                </span>
              </div>
              {isSpectator && (
                <button
                  className="switch-to-player-btn"
                  onClick={switchToPlayer}
                  title="转为参赛玩家"
                >
                  <UserCheck size={16} />
                  <span>转为参赛</span>
                </button>
              )}
              <button
                className="achievement-btn"
                onClick={toggleAchievementPanel}
                title="成就系统"
              >
                <Trophy size={16} />
                <span className="achievement-count">{getUnlockedCount()}/{getTotalCount()}</span>
              </button>
              <div className="coin-info">
                <Coins size={16} className="coin-icon-lucide" />
                <span className="coin-value">{coins}</span>
              </div>
              <button
                className="leave-room-btn"
                onClick={handleLeaveRoom}
                title="离开房间"
              >
                <LogOut size={16} />
                <span>离开</span>
              </button>
            </>
          ) : (
            <>
              <ThemeSelector />
              <button
                className="join-game-btn"
                onClick={handleLeaveRoom}
              >
                <HomeIcon size={18} />
                <span>返回大厅</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main className="game-main">
        <div className="game-left">
          <div className="game-area">
            <IdiomDisplay />
            <AnswerInput disabled={!isJoined} />
            <IdiomChain />
          </div>
          
          <div className="chat-section">
            <ChatPanel />
          </div>
        </div>
        
        <aside className="game-right">
          <Leaderboard />
          <PlayerList />
          
          <div className="game-rules">
            <h3>游戏规则</h3>
            <ul>
              <li>首字必须与上一成语尾字相同</li>
              <li>必须是合法的四字成语</li>
              <li>同一个成语不能重复使用</li>
              <li>答对得分，接龙越长分越高</li>
              <li>连续答对2题及以上可获得金币</li>
              <li>金币可购买提示道具</li>
            </ul>
          </div>
        </aside>
      </main>

      <footer className="game-footer">
        <p>成语接龙大乱斗 · 传承中华文化</p>
      </footer>

      <AchievementNotification />
      {showAchievementPanel && <AchievementPanel />}

      <style>{`
        .achievement-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: linear-gradient(135deg, rgba(212, 175, 55, 0.2), rgba(255, 215, 0, 0.1));
          border: 1px solid rgba(212, 175, 55, 0.5);
          border-radius: 20px;
          color: #a07d1c;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .achievement-btn:hover {
          background: linear-gradient(135deg, rgba(212, 175, 55, 0.3), rgba(255, 215, 0, 0.2));
          border-color: rgba(212, 175, 55, 0.7);
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(212, 175, 55, 0.2);
        }
        .achievement-count {
          font-weight: 600;
          font-family: "ZCOOL XiaoWei", serif;
        }
        .back-to-lobby-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          background: rgba(255, 255, 255, 0.7);
          border: 1px solid rgba(212, 175, 55, 0.3);
          border-radius: 8px;
          color: #524738;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .back-to-lobby-btn:hover {
          background: rgba(212, 175, 55, 0.1);
          border-color: rgba(212, 175, 55, 0.5);
          transform: translateY(-1px);
        }
        .leave-room-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          background: rgba(151, 139, 112, 0.1);
          border: 1px solid rgba(151, 139, 112, 0.3);
          border-radius: 8px;
          color: #7d6f56;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .leave-room-btn:hover {
          background: rgba(209, 58, 51, 0.1);
          border-color: rgba(209, 58, 51, 0.3);
          color: #d13a33;
          transform: translateY(-1px);
        }
        .coin-info {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(212, 175, 55, 0.05));
          border: 1px solid rgba(212, 175, 55, 0.4);
          border-radius: 20px;
        }
        .coin-icon-lucide {
          color: #d4af37;
        }
        .coin-value {
          color: #c79a23;
          font-weight: 600;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 0.95rem;
        }
        .spectator-tag {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 8px;
          background: rgba(66, 149, 125, 0.12);
          border: 1px solid rgba(66, 149, 125, 0.3);
          border-radius: 10px;
          color: #42957d;
          font-size: 0.75rem;
          font-weight: 500;
        }
        .switch-to-player-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          background: linear-gradient(135deg, #42957d 0%, #3c7a63 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-family: "Noto Serif SC", serif;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 3px 10px rgba(66, 149, 125, 0.3);
        }
        .switch-to-player-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(66, 149, 125, 0.4);
        }
        .switch-to-player-btn:active {
          transform: translateY(0);
        }
        .idiom-pack-info {
          font-family: "Noto Serif SC", serif;
          font-size: 0.8rem;
          color: #7d6f56;
        }
        .idiom-pack-icon {
          color: #d13a33;
          opacity: 0.8;
        }
        .idiom-pack-name {
          padding: 1px 8px;
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.08), rgba(212, 175, 55, 0.08));
          border: 1px solid rgba(209, 58, 51, 0.2);
          border-radius: 10px;
          color: #d13a33;
          font-weight: 500;
          font-family: "ZCOOL XiaoWei", serif;
        }
      `}</style>
    </div>
  );
}
