import { useState, useEffect, useRef, useCallback, KeyboardEvent } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useGameSocket } from '../hooks/useGameSocket';
import { soundManager } from '../lib/soundManager';
import { ThemeSelector } from './ThemeSelector';
import {
  Home as HomeIcon,
  Trophy,
  Clock,
  Star,
  Target,
  Zap,
  Award,
  TrendingUp,
  Play,
  ChevronRight,
  Calendar,
} from 'lucide-react';

export function DailyChallenge() {
  const {
    dailyChallengeInfo,
    dailyChallengeStarted,
    dailyChallengeResult,
    dailyChallengeFinal,
    dailyChallengeCurrentIdiom,
    dailyChallengeChain,
    dailyChallengeScore,
    dailyChallengeRound,
    dailyChallengeTimeRemaining,
    setDailyChallengeTimeRemaining,
    setView,
    resetDailyChallenge,
  } = useGameStore();

  const {
    getDailyChallengeInfo,
    startDailyChallenge,
    submitDailyChallengeAnswer,
    skipDailyChallengeRound,
  } = useGameSocket();

  const [nickname, setNickname] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const warnedTimesRef = useRef<Set<number>>(new Set());

  const startTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    setDailyChallengeTimeRemaining(15);
    warnedTimesRef.current.clear();

    timerRef.current = window.setInterval(() => {
      const current = useGameStore.getState().dailyChallengeTimeRemaining;
      if (current <= 3 && current >= 1 && !warnedTimesRef.current.has(current)) {
        warnedTimesRef.current.add(current);
        soundManager.play('countdown_warning');
      }
      if (current <= 1) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        skipDailyChallengeRound();
      } else {
        setDailyChallengeTimeRemaining(current - 1);
      }
    }, 1000);
  }, [setDailyChallengeTimeRemaining, skipDailyChallengeRound]);

  useEffect(() => {
    getDailyChallengeInfo();
  }, [getDailyChallengeInfo]);

  useEffect(() => {
    if (dailyChallengeStarted && !dailyChallengeFinal) {
      startTimer();
      soundManager.play('round_start');
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [dailyChallengeStarted, dailyChallengeRound, dailyChallengeFinal, startTimer]);

  useEffect(() => {
    if (dailyChallengeStarted && inputRef.current) {
      inputRef.current.focus();
    }
  }, [dailyChallengeStarted, dailyChallengeRound]);

  useEffect(() => {
    if (dailyChallengeResult && !dailyChallengeResult.isCorrect) {
      setError(dailyChallengeResult.message);
      soundManager.play('answer_fail');
    } else if (dailyChallengeResult?.isCorrect) {
      setError('');
      setAnswer('');
      soundManager.play('answer_success');
    }
  }, [dailyChallengeResult]);

  useEffect(() => {
    if (dailyChallengeFinal) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [dailyChallengeFinal]);

  const handleStart = () => {
    if (!nickname.trim()) {
      setError('请输入昵称');
      return;
    }
    setError('');
    startDailyChallenge(nickname.trim());
    setShowNicknameModal(false);
  };

  const handleSubmit = () => {
    if (!answer.trim()) {
      setError('请输入成语');
      return;
    }
    if (dailyChallengeFinal) return;

    submitDailyChallengeAnswer(answer.trim());
    setAnswer('');
    setError('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleBackToLobby = () => {
    resetDailyChallenge();
    setView('lobby');
  };

  const getTimerColor = () => {
    if (dailyChallengeTimeRemaining <= 3) return 'timer-danger';
    if (dailyChallengeTimeRemaining <= 7) return 'timer-warning';
    return 'timer-normal';
  };

  const lastChar = dailyChallengeCurrentIdiom
    ? dailyChallengeCurrentIdiom.slice(-1)
    : '';
  const firstPart = dailyChallengeCurrentIdiom
    ? dailyChallengeCurrentIdiom.slice(0, -1)
    : '';

  if (!dailyChallengeStarted && !dailyChallengeFinal) {
    return (
      <div className="daily-challenge-container">
        <header className="daily-header">
          <button className="back-btn" onClick={handleBackToLobby}>
            <HomeIcon size={18} />
            <span>返回大厅</span>
          </button>
          <h1 className="daily-title">每日挑战</h1>
          <ThemeSelector />
        </header>

        <main className="daily-main">
          <div className="daily-hero">
            <div className="hero-icon-wrapper">
              <Trophy size={56} className="hero-icon" />
            </div>
            <h2 className="hero-title">每日成语接龙挑战</h2>
            <p className="hero-subtitle">
              每天10道固定题目，全服玩家同场竞技，看看你能排第几！
            </p>
          </div>

          <div className="info-cards">
            <div className="info-card">
              <Calendar size={24} className="info-icon" />
              <div className="info-content">
                <span className="info-label">今日日期</span>
                <span className="info-value">
                  {dailyChallengeInfo?.date || '加载中...'}
                </span>
              </div>
            </div>

            <div className="info-card">
              <Target size={24} className="info-icon" />
              <div className="info-content">
                <span className="info-label">今日题数</span>
                <span className="info-value">
                  {dailyChallengeInfo?.totalRounds || 10} 题
                </span>
              </div>
            </div>

            <div className="info-card">
              <Clock size={24} className="info-icon" />
              <div className="info-content">
                <span className="info-label">每题限时</span>
                <span className="info-value">15 秒</span>
              </div>
            </div>

            <div className="info-card">
              <Award size={24} className="info-icon" />
              <div className="info-content">
                <span className="info-label">历史最佳</span>
                <span className="info-value">
                  {dailyChallengeInfo?.bestScore || 0} 分
                </span>
              </div>
            </div>
          </div>

          {dailyChallengeInfo?.hasPlayedToday ? (
            <div className="played-card">
              <div className="played-icon">
                <Star size={32} />
              </div>
              <h3>今日已完成</h3>
              <p className="played-score">
                今日得分：
                <span className="score-number">
                  {dailyChallengeInfo.todayScore}
                </span>{' '}
                分
              </p>
              <p className="played-hint">明天零点刷新题目，再来挑战吧！</p>
            </div>
          ) : (
            <button
              className="start-challenge-btn"
              onClick={() => setShowNicknameModal(true)}
            >
              <Play size={24} />
              <span>开始挑战</span>
            </button>
          )}

          <div className="challenge-rules">
            <h3>
              <Zap size={18} />
              挑战规则
            </h3>
            <ul>
              <li>系统每日选取固定的10道成语接龙题</li>
              <li>每道题限时15秒，超时或答错不得分</li>
              <li>题目难度递增，越靠后分数越高</li>
              <li>完成后可查看全服排名百分比</li>
              <li>每日零点重置，不可重复挑战</li>
            </ul>
          </div>
        </main>

        {showNicknameModal && (
          <div className="modal-overlay" onClick={() => setShowNicknameModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3 className="modal-title">开始挑战</h3>
              <p className="modal-desc">请输入你的昵称开始今日挑战</p>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleStart();
                }}
                placeholder="请输入昵称"
                className="modal-input"
                maxLength={12}
                autoFocus
              />
              {error && <div className="modal-error">{error}</div>}
              <div className="modal-actions">
                <button
                  className="modal-btn modal-btn-cancel"
                  onClick={() => setShowNicknameModal(false)}
                >
                  取消
                </button>
                <button className="modal-btn modal-btn-confirm" onClick={handleStart}>
                  开始
                </button>
              </div>
            </div>
          </div>
        )}

        <style>{dailyStyles}</style>
      </div>
    );
  }

  if (dailyChallengeFinal) {
    const rankingPercent = dailyChallengeFinal.rankingPercent;
    const isTopPercent = rankingPercent >= 80;

    return (
      <div className="daily-challenge-container">
        <header className="daily-header">
          <button className="back-btn" onClick={handleBackToLobby}>
            <HomeIcon size={18} />
            <span>返回大厅</span>
          </button>
          <h1 className="daily-title">挑战结果</h1>
          <ThemeSelector />
        </header>

        <main className="daily-main">
          <div className="result-card">
            <div className="result-icon">
              <Trophy size={64} className={isTopPercent ? 'trophy-gold' : ''} />
            </div>
            <h2 className="result-title">挑战完成！</h2>
            <p className="result-date">{dailyChallengeFinal.date}</p>

            <div className="result-score-section">
              <div className="score-main">
                <span className="score-label">今日得分</span>
                <span className="score-value">{dailyChallengeFinal.score}</span>
                <span className="score-unit">分</span>
              </div>

              <div className="score-stats">
                <div className="stat-item">
                  <span className="stat-label">答对</span>
                  <span className="stat-value">
                    {dailyChallengeFinal.correctCount}/
                    {dailyChallengeFinal.totalRounds}
                  </span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-label">历史最佳</span>
                  <span className="stat-value gold">
                    {dailyChallengeFinal.bestScore}
                  </span>
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <span className="stat-label">参与人数</span>
                  <span className="stat-value">
                    {dailyChallengeFinal.totalPlayers}
                  </span>
                </div>
              </div>
            </div>

            <div className="ranking-section">
              <div className="ranking-header">
                <TrendingUp size={20} />
                <span>全服排名</span>
              </div>
              <div className="ranking-percent">
                <span className="percent-value">{rankingPercent}%</span>
                <span className="percent-label">的玩家</span>
              </div>
              <div className="ranking-bar">
                <div
                  className="ranking-fill"
                  style={{ width: `${Math.max(rankingPercent, 5)}%` }}
                />
              </div>
              <p className="ranking-text">
                你超过了全国 {rankingPercent}% 的挑战者
                {isTopPercent && '，太厉害了！'}
              </p>
            </div>

            <div className="result-chain-section">
              <h3>今日接龙链</h3>
              <div className="result-chain">
                {dailyChallengeFinal.chain.map((idiom, index) => (
                  <div key={index} className="chain-item-wrapper">
                    <span className="chain-number">{index + 1}</span>
                    <span className="chain-idiom">{idiom}</span>
                    {index < dailyChallengeFinal.chain.length - 1 && (
                      <ChevronRight size={16} className="chain-arrow" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button className="back-lobby-btn" onClick={handleBackToLobby}>
              <HomeIcon size={20} />
              <span>返回大厅</span>
            </button>
          </div>
        </main>

        <style>{dailyStyles}</style>
      </div>
    );
  }

  return (
    <div className="daily-challenge-container">
      <header className="daily-header">
        <button className="back-btn" onClick={handleBackToLobby}>
          <HomeIcon size={18} />
          <span>退出</span>
        </button>
        <h1 className="daily-title">每日挑战</h1>
        <div className="daily-header-right">
          <div className="round-badge">
            第 {dailyChallengeRound}/{dailyChallengeInfo?.totalRounds || 10} 题
          </div>
          <ThemeSelector />
        </div>
      </header>

      <main className="daily-game-main">
        <div className="game-status-bar">
          <div className="status-item">
            <Star size={18} className="status-icon score-icon" />
            <span className="status-label">得分</span>
            <span className="status-value score-value">{dailyChallengeScore}</span>
          </div>
          <div className={`status-item timer-item ${getTimerColor()}`}>
            <Clock size={18} className="status-icon" />
            <span className="status-label">剩余</span>
            <span className="status-value timer-value">
              {dailyChallengeTimeRemaining}s
            </span>
          </div>
          <div className="status-item">
            <Target size={18} className="status-icon" />
            <span className="status-label">进度</span>
            <span className="status-value">
              {dailyChallengeRound}/{dailyChallengeInfo?.totalRounds || 10}
            </span>
          </div>
        </div>

        <div className="timer-progress-bar">
          <div
            className="timer-progress-fill"
            style={{
              width: `${(dailyChallengeTimeRemaining / 15) * 100}%`,
              backgroundColor:
                dailyChallengeTimeRemaining <= 3
                  ? '#d13a33'
                  : dailyChallengeTimeRemaining <= 7
                  ? '#d4af37'
                  : '#42957d',
            }}
          />
        </div>

        <div className="idiom-display-area">
          <div className="scroll-decoration">
            <div className="scroll-top" />
            <div className="scroll-content">
              <div className="idiom-text">
                <span className="idiom-normal">{firstPart}</span>
                <span className="idiom-highlight">{lastChar}</span>
              </div>
              <div className="hint-text">
                下一个成语请以「<span className="hint-char">{lastChar}</span>」开头
              </div>
            </div>
            <div className="scroll-bottom" />
          </div>
        </div>

        <div className="answer-area">
          <div className={`input-container ${error ? 'has-error' : ''}`}>
            <input
              ref={inputRef}
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="请输入四字成语..."
              className="idiom-input"
              maxLength={10}
              autoFocus
            />
            <button
              onClick={handleSubmit}
              disabled={!answer.trim()}
              className="submit-btn"
            >
              <span>提交</span>
            </button>
          </div>
          {error && <div className="error-message">{error}</div>}
        </div>

        <div className="chain-display-area">
          <h3 className="chain-title">已接龙</h3>
          <div className="chain-scroll">
            {dailyChallengeChain.map((idiom, index) => (
              <div key={index} className="chain-item">
                <span className="chain-index">{index + 1}</span>
                <span className="chain-text">{idiom}</span>
                {index < dailyChallengeChain.length - 1 && (
                  <ChevronRight size={14} className="chain-arrow-small" />
                )}
              </div>
            ))}
          </div>
        </div>
      </main>

      <style>{dailyStyles}</style>
    </div>
  );
}

const dailyStyles = `
  .daily-challenge-container {
    min-height: 100vh;
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #fdf8ef 0%, #faf3e4 100%);
  }

  .daily-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
    gap: 12px;
  }

  .daily-header-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .back-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 8px;
    color: #524738;
    font-family: "Noto Serif SC", serif;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .back-btn:hover {
    background: rgba(212, 175, 55, 0.1);
    border-color: rgba(212, 175, 55, 0.5);
  }

  .daily-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.6rem;
    color: #922824;
    margin: 0;
    font-weight: 500;
  }

  .round-badge {
    padding: 6px 14px;
    background: rgba(212, 175, 55, 0.15);
    color: #c79a23;
    border-radius: 20px;
    font-size: 0.85rem;
    font-weight: 500;
    font-family: "Noto Serif SC", serif;
  }

  .daily-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .daily-game-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .daily-hero {
    background: linear-gradient(135deg, rgba(209, 58, 51, 0.08) 0%, rgba(212, 175, 55, 0.12) 100%);
    border-radius: 16px;
    padding: 40px 24px;
    text-align: center;
    border: 1px solid rgba(212, 175, 55, 0.25);
    position: relative;
    overflow: hidden;
  }

  .daily-hero::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #d4af37, #c41e3a, #d4af37);
  }

  .hero-icon-wrapper {
    display: inline-flex;
    margin-bottom: 16px;
  }

  .hero-icon {
    color: #d4af37;
    filter: drop-shadow(0 2px 8px rgba(212, 175, 55, 0.3));
  }

  .hero-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.8rem;
    color: #922824;
    margin: 0 0 10px;
    font-weight: 500;
  }

  .hero-subtitle {
    color: #7d6f56;
    font-size: 0.95rem;
    margin: 0;
    line-height: 1.6;
  }

  .info-cards {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .info-card {
    background: rgba(255, 255, 255, 0.9);
    border-radius: 12px;
    padding: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    box-shadow: 0 2px 10px rgba(32, 28, 22, 0.04);
  }

  .info-icon {
    color: #d4af37;
    flex-shrink: 0;
  }

  .info-content {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .info-label {
    font-size: 0.75rem;
    color: #978b70;
  }

  .info-value {
    font-size: 1.1rem;
    font-weight: 600;
    color: #3c342b;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .played-card {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.1) 0%, rgba(209, 58, 51, 0.08) 100%);
    border-radius: 16px;
    padding: 30px 24px;
    text-align: center;
    border: 1px solid rgba(212, 175, 55, 0.3);
  }

  .played-icon {
    color: #d4af37;
    margin-bottom: 12px;
  }

  .played-card h3 {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.4rem;
    color: #922824;
    margin: 0 0 8px;
  }

  .played-score {
    font-size: 1rem;
    color: #7d6f56;
    margin: 0 0 8px;
  }

  .score-number {
    font-size: 1.5rem;
    font-weight: 600;
    color: #d13a33;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .played-hint {
    font-size: 0.85rem;
    color: #978b70;
    margin: 0;
  }

  .start-challenge-btn {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 16px 24px;
    background: linear-gradient(135deg, #d13a33 0%, #922824 100%);
    color: white;
    border: none;
    border-radius: 12px;
    font-family: "Noto Serif SC", serif;
    font-size: 1.1rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 4px 15px rgba(209, 58, 51, 0.35);
  }

  .start-challenge-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(209, 58, 51, 0.45);
  }

  .start-challenge-btn:active {
    transform: translateY(0);
  }

  .challenge-rules {
    background: rgba(255, 255, 255, 0.7);
    border-radius: 12px;
    padding: 20px;
    border: 1px solid rgba(212, 175, 55, 0.2);
  }

  .challenge-rules h3 {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.1rem;
    color: #524738;
    margin: 0 0 12px;
    font-weight: 500;
  }

  .challenge-rules h3 svg {
    color: #d4af37;
  }

  .challenge-rules ul {
    margin: 0;
    padding-left: 20px;
    color: #7d6f56;
    font-size: 0.9rem;
    line-height: 2;
  }

  .game-status-bar {
    display: flex;
    justify-content: space-around;
    background: rgba(255, 255, 255, 0.9);
    border-radius: 12px;
    padding: 12px 16px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    box-shadow: 0 2px 10px rgba(32, 28, 22, 0.04);
  }

  .status-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .status-icon {
    color: #b5ac97;
  }

  .score-icon {
    color: #d4af37;
  }

  .status-label {
    font-size: 0.7rem;
    color: #978b70;
  }

  .status-value {
    font-size: 1.2rem;
    font-weight: 600;
    color: #3c342b;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .score-value {
    color: #d13a33;
  }

  .timer-item.timer-normal .status-value {
    color: #42957d;
  }

  .timer-item.timer-warning .status-value {
    color: #d4af37;
  }

  .timer-item.timer-danger .status-value {
    color: #d13a33;
  }

  .timer-value {
    font-variant-numeric: tabular-nums;
  }

  .timer-progress-bar {
    height: 4px;
    background: rgba(181, 172, 151, 0.2);
    border-radius: 2px;
    overflow: hidden;
  }

  .timer-progress-fill {
    height: 100%;
    border-radius: 2px;
    transition: width 1s linear;
  }

  .idiom-display-area {
    margin: 8px 0;
  }

  .scroll-decoration {
    position: relative;
    background: linear-gradient(180deg, #fffdf8 0%, #faf5eb 100%);
    border-radius: 12px;
    padding: 32px 20px;
    border: 2px solid rgba(212, 175, 55, 0.4);
    box-shadow: 0 4px 20px rgba(32, 28, 22, 0.08);
  }

  .scroll-top,
  .scroll-bottom {
    position: absolute;
    left: 0;
    right: 0;
    height: 8px;
    background: linear-gradient(90deg, #d4af37, #c4a030, #d4af37);
  }

  .scroll-top {
    top: 0;
    border-radius: 10px 10px 0 0;
  }

  .scroll-bottom {
    bottom: 0;
    border-radius: 0 0 10px 10px;
  }

  .scroll-content {
    text-align: center;
  }

  .idiom-text {
    font-family: "ZCOOL XiaoWei", "STKaiti", "KaiTi", serif;
    font-size: 2.8rem;
    letter-spacing: 0.2em;
    margin-bottom: 12px;
  }

  .idiom-normal {
    color: #3c342b;
  }

  .idiom-highlight {
    color: #d13a33;
    font-weight: 600;
  }

  .hint-text {
    color: #7d6f56;
    font-size: 0.9rem;
  }

  .hint-char {
    color: #d13a33;
    font-weight: 600;
    font-size: 1.1rem;
  }

  .answer-area {
    margin: 8px 0;
  }

  .input-container {
    display: flex;
    gap: 10px;
    background: rgba(255, 255, 255, 0.9);
    border: 2px solid rgba(212, 175, 55, 0.3);
    border-radius: 10px;
    padding: 6px;
    transition: all 0.2s ease;
  }

  .input-container:focus-within {
    border-color: rgba(209, 58, 51, 0.4);
    box-shadow: 0 0 0 3px rgba(209, 58, 51, 0.1);
  }

  .input-container.has-error {
    border-color: rgba(209, 58, 51, 0.5);
  }

  .idiom-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    padding: 10px 14px;
    font-size: 1.1rem;
    font-family: "Noto Serif SC", serif;
    color: #3c342b;
  }

  .idiom-input::placeholder {
    color: #b5ac97;
  }

  .submit-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 24px;
    background: linear-gradient(135deg, #d13a33 0%, #922824 100%);
    color: white;
    border: none;
    border-radius: 8px;
    font-family: "Noto Serif SC", serif;
    font-size: 0.95rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .submit-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 2px 10px rgba(209, 58, 51, 0.3);
  }

  .submit-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .error-message {
    color: #d13a33;
    font-size: 0.85rem;
    margin-top: 8px;
    text-align: center;
  }

  .chain-display-area {
    flex: 1;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 12px;
    padding: 16px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    min-height: 120px;
    max-height: 200px;
    display: flex;
    flex-direction: column;
  }

  .chain-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1rem;
    color: #524738;
    margin: 0 0 12px;
    font-weight: 500;
  }

  .chain-scroll {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-content: flex-start;
  }

  .chain-item {
    display: flex;
    align-items: center;
    gap: 4px;
    background: rgba(212, 175, 55, 0.1);
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 0.85rem;
    color: #524738;
  }

  .chain-index {
    font-size: 0.7rem;
    color: #978b70;
    background: rgba(255, 255, 255, 0.8);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .chain-text {
    font-family: "Noto Serif SC", serif;
  }

  .chain-arrow-small {
    color: #b5ac97;
  }

  .result-card {
    background: linear-gradient(180deg, #fffdf8 0%, #faf5eb 100%);
    border-radius: 20px;
    padding: 32px 24px;
    border: 2px solid rgba(212, 175, 55, 0.3);
    box-shadow: 0 8px 30px rgba(32, 28, 22, 0.1);
    text-align: center;
  }

  .result-icon {
    margin-bottom: 16px;
    color: #d4af37;
  }

  .trophy-gold {
    filter: drop-shadow(0 2px 8px rgba(212, 175, 55, 0.5));
  }

  .result-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.8rem;
    color: #922824;
    margin: 0 0 4px;
    font-weight: 500;
  }

  .result-date {
    color: #978b70;
    font-size: 0.85rem;
    margin: 0 0 24px;
  }

  .result-score-section {
    background: linear-gradient(135deg, rgba(209, 58, 51, 0.06) 0%, rgba(212, 175, 55, 0.1) 100%);
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 20px;
  }

  .score-main {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
    margin-bottom: 16px;
  }

  .score-label {
    font-size: 0.9rem;
    color: #7d6f56;
  }

  .score-unit {
    font-size: 1rem;
    color: #7d6f56;
  }

  .score-value {
    font-size: 3.5rem;
    font-weight: 600;
    color: #d13a33;
    font-family: "ZCOOL XiaoWei", serif;
    line-height: 1;
  }

  .score-stats {
    display: flex;
    justify-content: space-around;
    align-items: center;
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .stat-label {
    font-size: 0.75rem;
    color: #978b70;
  }

  .stat-value {
    font-size: 1.2rem;
    font-weight: 600;
    color: #3c342b;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .stat-value.gold {
    color: #d4af37;
  }

  .stat-divider {
    width: 1px;
    height: 32px;
    background: rgba(181, 172, 151, 0.3);
  }

  .ranking-section {
    background: rgba(255, 255, 255, 0.8);
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 20px;
    border: 1px solid rgba(212, 175, 55, 0.2);
  }

  .ranking-header {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #524738;
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1rem;
    margin-bottom: 12px;
  }

  .ranking-header svg {
    color: #42957d;
  }

  .ranking-percent {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
    margin-bottom: 12px;
  }

  .percent-value {
    font-size: 2.5rem;
    font-weight: 600;
    color: #42957d;
    font-family: "ZCOOL XiaoWei", serif;
    line-height: 1;
  }

  .percent-label {
    font-size: 0.9rem;
    color: #7d6f56;
  }

  .ranking-bar {
    height: 10px;
    background: rgba(181, 172, 151, 0.2);
    border-radius: 5px;
    overflow: hidden;
    margin-bottom: 10px;
  }

  .ranking-fill {
    height: 100%;
    background: linear-gradient(90deg, #42957d, #6ab59d);
    border-radius: 5px;
    transition: width 0.5s ease;
  }

  .ranking-text {
    font-size: 0.85rem;
    color: #7d6f56;
    margin: 0;
    text-align: center;
  }

  .result-chain-section {
    background: rgba(255, 255, 255, 0.7);
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 24px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    text-align: left;
  }

  .result-chain-section h3 {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1rem;
    color: #524738;
    margin: 0 0 12px;
    font-weight: 500;
  }

  .result-chain {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .chain-item-wrapper {
    display: flex;
    align-items: center;
    gap: 4px;
    background: rgba(212, 175, 55, 0.1);
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 0.85rem;
    color: #524738;
  }

  .chain-number {
    font-size: 0.7rem;
    color: #978b70;
    background: rgba(255, 255, 255, 0.8);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .chain-idiom {
    font-family: "Noto Serif SC", serif;
  }

  .chain-arrow {
    color: #b5ac97;
    margin-left: 2px;
  }

  .back-lobby-btn {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 14px 24px;
    background: linear-gradient(135deg, #d13a33 0%, #922824 100%);
    color: white;
    border: none;
    border-radius: 10px;
    font-family: "Noto Serif SC", serif;
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 4px 15px rgba(209, 58, 51, 0.3);
  }

  .back-lobby-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(209, 58, 51, 0.4);
  }

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(32, 28, 22, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
    padding: 20px;
  }

  .modal-content {
    background: #fffdf8;
    border-radius: 16px;
    padding: 28px 24px;
    width: 100%;
    max-width: 360px;
    border: 2px solid rgba(212, 175, 55, 0.3);
    box-shadow: 0 10px 40px rgba(32, 28, 22, 0.2);
  }

  .modal-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.4rem;
    color: #922824;
    margin: 0 0 8px;
    text-align: center;
    font-weight: 500;
  }

  .modal-desc {
    color: #7d6f56;
    font-size: 0.9rem;
    text-align: center;
    margin: 0 0 20px;
  }

  .modal-input {
    width: 100%;
    padding: 12px 16px;
    border: 2px solid rgba(212, 175, 55, 0.3);
    border-radius: 8px;
    font-size: 1rem;
    font-family: "Noto Serif SC", serif;
    color: #3c342b;
    background: rgba(255, 255, 255, 0.8);
    outline: none;
    box-sizing: border-box;
  }

  .modal-input:focus {
    border-color: rgba(209, 58, 51, 0.4);
    box-shadow: 0 0 0 3px rgba(209, 58, 51, 0.1);
  }

  .modal-error {
    color: #d13a33;
    font-size: 0.8rem;
    margin-top: 8px;
    text-align: center;
  }

  .modal-actions {
    display: flex;
    gap: 12px;
    margin-top: 20px;
  }

  .modal-btn {
    flex: 1;
    padding: 12px;
    border-radius: 8px;
    font-family: "Noto Serif SC", serif;
    font-size: 0.95rem;
    cursor: pointer;
    transition: all 0.2s ease;
    border: none;
  }

  .modal-btn-cancel {
    background: rgba(181, 172, 151, 0.15);
    color: #7d6f56;
  }

  .modal-btn-cancel:hover {
    background: rgba(181, 172, 151, 0.25);
  }

  .modal-btn-confirm {
    background: linear-gradient(135deg, #d13a33 0%, #922824 100%);
    color: white;
  }

  .modal-btn-confirm:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 10px rgba(209, 58, 51, 0.3);
  }

  @media (max-width: 480px) {
    .daily-challenge-container {
      padding: 12px;
    }

    .idiom-text {
      font-size: 2.2rem;
    }

    .score-value {
      font-size: 2.8rem;
    }

    .info-cards {
      grid-template-columns: repeat(2, 1fr);
    }
  }
`;
