import { useState, useEffect } from 'react';
import { IdiomDisplay } from '../components/IdiomDisplay';
import { AnswerInput } from '../components/AnswerInput';
import { Leaderboard } from '../components/Leaderboard';
import { PlayerList } from '../components/PlayerList';
import { IdiomChain } from '../components/IdiomChain';
import { ChatPanel } from '../components/ChatPanel';
import { JoinModal } from '../components/JoinModal';
import { ScoreAnimation } from '../components/ScoreAnimation';
import { useGameSocket } from '../hooks/useGameSocket';
import { useGameStore } from '../store/useGameStore';
import { UserPlus, RotateCcw } from 'lucide-react';

export function Home() {
  const [showJoinModal, setShowJoinModal] = useState(false);
  useGameSocket();
  const { isJoined, currentPlayerNickname } = useGameStore();

  useEffect(() => {
    if (!isJoined) {
      const timer = setTimeout(() => {
        setShowJoinModal(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isJoined]);

  return (
    <div className="game-container">
      <ScoreAnimation />
      <JoinModal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} />
      
      <header className="game-header">
        <div className="header-left">
          <h1 className="game-title">成语接龙大乱斗</h1>
          <p className="game-subtitle">比拼词汇量，看谁接得快！</p>
        </div>
        <div className="header-right">
          {isJoined ? (
            <div className="player-info">
              <span className="player-label">玩家：</span>
              <span className="player-name-display">{currentPlayerNickname}</span>
            </div>
          ) : (
            <button
              className="join-game-btn"
              onClick={() => setShowJoinModal(true)}
            >
              <UserPlus size={18} />
              <span>加入游戏</span>
            </button>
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
            </ul>
          </div>
        </aside>
      </main>

      <footer className="game-footer">
        <p>成语接龙大乱斗 · 传承中华文化</p>
      </footer>
    </div>
  );
}
