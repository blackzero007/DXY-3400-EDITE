import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchReplay, formatDuration } from '../lib/replayApi';
import { useReplayStore } from '../store/useReplayStore';
import type { GameReplay, ReplayEvent } from '../types/replay';
import type { Player } from '../types/game';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ArrowLeft,
  Trophy,
  Clock,
  Gauge,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

const PLAYBACK_RATES = [0.5, 1, 1.5, 2, 3];

export function ReplayPlayerPage() {
  const { replayId } = useParams<{ replayId: string }>();
  const navigate = useNavigate();
  const {
    replay,
    isLoading,
    error,
    playback,
    setReplay,
    setLoading,
    setError,
    setPlaying,
    setPlaybackRate,
    setCurrentTime,
    setCurrentEventIndex,
    resetPlayback,
    applyEvent,
    applyEventsUntil,
  } = useReplayStore();

  const animationRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadReplay(id: string) {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchReplay(id);
        setReplay(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载回放失败');
      } finally {
        setLoading(false);
      }
    }

    if (replayId) {
      loadReplay(replayId);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [replayId, setLoading, setError, setReplay]);

  const startTime = useMemo(() => {
    if (!replay || replay.events.length === 0) return 0;
    return replay.events[0].timestamp;
  }, [replay]);

  const totalDuration = useMemo(() => {
    if (!replay) return 0;
    return replay.duration;
  }, [replay]);

  const tick = useCallback(
    (now: number) => {
      if (!replay) return;
      const { playback: pb } = useReplayStore.getState();
      if (!pb.isPlaying) return;

      const delta = (now - lastTickRef.current) * pb.playbackRate;
      let newTime = pb.currentTime + delta;
      lastTickRef.current = now;

      if (newTime >= totalDuration) {
        newTime = totalDuration;
        setPlaying(false);
      }

      let nextEventIdx = pb.currentEventIndex + 1;
      while (
        nextEventIdx < replay.events.length &&
        replay.events[nextEventIdx].timestamp - startTime <= newTime
      ) {
        applyEvent(replay.events[nextEventIdx]);
        nextEventIdx++;
      }

      setCurrentTime(newTime);
      if (nextEventIdx - 1 !== pb.currentEventIndex) {
        setCurrentEventIndex(nextEventIdx - 1);
      }

      animationRef.current = requestAnimationFrame(tick);
    },
    [replay, startTime, totalDuration, setPlaying, setCurrentTime, setCurrentEventIndex, applyEvent]
  );

  useEffect(() => {
    if (playback.isPlaying && replay) {
      lastTickRef.current = performance.now();
      animationRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [playback.isPlaying, replay, tick]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [playback.displayedChain]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [playback.displayedMessages]);

  const handleTogglePlay = () => {
    if (playback.currentTime >= totalDuration && totalDuration > 0) {
      resetPlayback();
    }
    setPlaying(!playback.isPlaying);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!replay || totalDuration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    const targetTime = ratio * totalDuration;
    seekToTime(targetTime);
  };

  const seekToTime = (targetTime: number) => {
    if (!replay) return;

    let targetIdx = -1;
    for (let i = 0; i < replay.events.length; i++) {
      if (replay.events[i].timestamp - startTime <= targetTime) {
        targetIdx = i;
      } else {
        break;
      }
    }

    applyEventsUntil(replay.events, targetIdx);
    setCurrentTime(targetTime);
  };

  const handleSkipBack = () => {
    if (!replay) return;
    const newTime = Math.max(0, playback.currentTime - 5000);
    seekToTime(newTime);
  };

  const handleSkipForward = () => {
    if (!replay) return;
    const newTime = Math.min(totalDuration, playback.currentTime + 5000);
    seekToTime(newTime);
  };

  const handleChangeRate = () => {
    const currentIdx = PLAYBACK_RATES.indexOf(playback.playbackRate);
    const nextIdx = (currentIdx + 1) % PLAYBACK_RATES.length;
    setPlaybackRate(PLAYBACK_RATES[nextIdx]);
  };

  const sortedPlayers = useMemo(() => {
    return [...playback.displayedPlayers].sort((a, b) => b.score - a.score);
  }, [playback.displayedPlayers]);

  const progressPercent = totalDuration > 0 ? (playback.currentTime / totalDuration) * 100 : 0;

  if (isLoading) {
    return (
      <div className="replay-loading-page">
        <div className="spinner" />
        <p>加载回放数据...</p>
      </div>
    );
  }

  if (error || !replay) {
    return (
      <div className="replay-error-page">
        <p>加载失败: {error || '回放不存在'}</p>
        <button onClick={() => navigate('/replays')}>返回列表</button>
      </div>
    );
  }

  return (
    <div className="replay-player-page">
      <header className="replay-header">
        <button className="back-btn" onClick={() => navigate('/replays')}>
          <ArrowLeft size={18} />
          <span>返回列表</span>
        </button>
        <div className="replay-info">
          <h1 className="replay-title">{replay.roomName}</h1>
          <div className="replay-subtitle">
            <span>
              <Clock size={14} />
              {formatDuration(replay.duration)}
            </span>
            <span>
              <Trophy size={14} />
              {replay.totalRounds} 轮
            </span>
          </div>
        </div>
        <div className="header-spacer" />
      </header>

      <main className="replay-main">
        <div className="replay-left">
          <div className="replay-idiom-area">
            <ReplayIdiomDisplay
              currentIdiom={playback.currentIdiom}
              lastAnswerByNickname={playback.lastAnswerByNickname}
            />
            <ReplayIdiomChain chain={playback.displayedChain} scrollRef={scrollRef} />
          </div>

          <div className="replay-chat-section">
            <div className="chat-panel">
              <div className="chat-header">
                <span>聊天记录</span>
                <span className="chat-count">{playback.displayedMessages.length}</span>
              </div>
              <div className="chat-messages" ref={chatScrollRef}>
                {playback.displayedMessages.length === 0 ? (
                  <div className="empty-chat">暂无消息</div>
                ) : (
                  playback.displayedMessages.map((msg) => (
                    <div key={msg.id} className={`chat-message ${msg.type}`}>
                      <span className="chat-sender">{msg.nickname}：</span>
                      <span className="chat-text">{msg.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <aside className="replay-right">
          <div className="replay-leaderboard">
            <div className="leaderboard-header">
              <Trophy className="header-icon" size={24} />
              <h3>排行榜</h3>
            </div>
            <div className="leaderboard-list">
              {sortedPlayers.length === 0 ? (
                <div className="empty-leaderboard">暂无玩家</div>
              ) : (
                sortedPlayers.map((player, index) => (
                  <ReplayPlayerRank
                    key={player.id}
                    player={player}
                    rank={index + 1}
                    showAnimation={
                      playback.showScoreAnimation &&
                      playback.scoreAnimationPlayer === player.nickname
                    }
                    animationScore={playback.scoreAnimationValue}
                  />
                ))
              )}
            </div>
          </div>

          <div className="replay-event-timeline">
            <div className="timeline-header">
              <h3>事件时间轴</h3>
            </div>
            <div className="timeline-list">
              {replay.events.slice(0, 50).map((event, idx) => (
                <div
                  key={idx}
                  className={`timeline-item ${idx <= playback.currentEventIndex ? 'passed' : ''} ${
                    idx === playback.currentEventIndex ? 'current' : ''
                  }`}
                  onClick={() => seekToEvent(idx, replay, startTime, applyEventsUntil, setCurrentTime)}
                >
                  <span className="timeline-time">
                    {formatDuration(event.timestamp - startTime)}
                  </span>
                  <span className="timeline-type">{getEventLabel(event)}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {playback.showScoreAnimation && playback.scoreAnimationPlayer && (
        <div className="replay-score-animation">
          <div className="score-animation-content">
            <Sparkles className="sparkle-icon left" size={28} />
            <div className="score-text">
              <span className="player-label">{playback.scoreAnimationPlayer}</span>
              <span className="plus">+</span>
              <span className="score-value">{playback.scoreAnimationValue}</span>
              <span className="score-label">分</span>
            </div>
            <Sparkles className="sparkle-icon right" size={28} />
          </div>
        </div>
      )}

      <div className="replay-controls">
        <button className="control-btn skip-btn" onClick={handleSkipBack} title="后退5秒">
          <ChevronLeft size={20} />
          <SkipBack size={16} />
        </button>

        <button className="control-btn play-btn" onClick={handleTogglePlay}>
          {playback.isPlaying ? <Pause size={24} /> : <Play size={24} />}
        </button>

        <button className="control-btn skip-btn" onClick={handleSkipForward} title="前进5秒">
          <SkipForward size={16} />
          <ChevronRight size={20} />
        </button>

        <div className="time-display">
          <span className="current-time">{formatDuration(playback.currentTime)}</span>
          <span className="time-separator">/</span>
          <span className="total-time">{formatDuration(totalDuration)}</span>
        </div>

        <div className="progress-container" onClick={handleSeek}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            <div
              className="progress-thumb"
              style={{ left: `${progressPercent}%` }}
            />
          </div>
        </div>

        <button className="control-btn rate-btn" onClick={handleChangeRate}>
          <Gauge size={16} />
          <span>{playback.playbackRate}x</span>
        </button>
      </div>

      <style>{`
        .replay-player-page {
          min-height: 100vh;
          background: linear-gradient(135deg, #fef7ed 0%, #fde68a30 50%, #fef3c7 100%);
          display: flex;
          flex-direction: column;
          font-family: "Noto Serif SC", serif;
        }
        .replay-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 24px;
          background: rgba(255, 255, 255, 0.8);
          border-bottom: 1px solid rgba(212, 175, 55, 0.2);
        }
        .back-btn {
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
        .back-btn:hover {
          background: rgba(212, 175, 55, 0.1);
          border-color: rgba(212, 175, 55, 0.5);
          transform: translateY(-1px);
        }
        .replay-info {
          text-align: center;
        }
        .replay-title {
          margin: 0;
          color: #524738;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.3rem;
        }
        .replay-subtitle {
          display: flex;
          gap: 16px;
          justify-content: center;
          margin-top: 4px;
          font-size: 0.85rem;
          color: #7d6f56;
        }
        .replay-subtitle span {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .header-spacer {
          width: 100px;
        }
        .replay-main {
          flex: 1;
          display: flex;
          gap: 20px;
          padding: 20px 24px;
          overflow: hidden;
        }
        .replay-left {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }
        .replay-right {
          width: 320px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          flex-shrink: 0;
        }
        .replay-idiom-area {
          background: rgba(255, 255, 255, 0.8);
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.2);
        }
        .replay-chat-section {
          flex: 1;
          min-height: 0;
        }
        .chat-panel {
          background: rgba(255, 255, 255, 0.8);
          border-radius: 16px;
          height: 100%;
          display: flex;
          flex-direction: column;
          box-shadow: 0 4px 20px rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.2);
          overflow: hidden;
        }
        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(212, 175, 55, 0.15);
          color: #524738;
          font-weight: 600;
          font-size: 0.95rem;
        }
        .chat-count {
          background: rgba(212, 175, 55, 0.15);
          padding: 2px 10px;
          border-radius: 10px;
          font-size: 0.8rem;
          color: #a07d1c;
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .empty-chat {
          text-align: center;
          color: #a09080;
          padding: 20px 0;
          font-size: 0.9rem;
        }
        .chat-message {
          font-size: 0.9rem;
          line-height: 1.5;
          padding: 6px 10px;
          border-radius: 8px;
          background: rgba(212, 175, 55, 0.05);
        }
        .chat-message.system {
          background: rgba(66, 149, 125, 0.08);
          color: #42957d;
          font-style: italic;
        }
        .chat-sender {
          font-weight: 600;
          color: #524738;
          margin-right: 4px;
        }
        .chat-message.system .chat-sender {
          color: #42957d;
        }
        .chat-text {
          color: #3d3528;
        }
        .replay-leaderboard, .replay-event-timeline {
          background: rgba(255, 255, 255, 0.8);
          border-radius: 16px;
          padding: 16px;
          box-shadow: 0 4px 20px rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.2);
        }
        .replay-event-timeline {
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }
        .leaderboard-header, .timeline-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          color: #524738;
        }
        .leaderboard-header h3, .timeline-header h3 {
          margin: 0;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.05rem;
        }
        .header-icon {
          color: #d4af37;
        }
        .leaderboard-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .empty-leaderboard {
          text-align: center;
          color: #a09080;
          padding: 20px 0;
        }
        .timeline-list {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .timeline-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 10px;
          border-radius: 8px;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
          opacity: 0.5;
        }
        .timeline-item:hover {
          background: rgba(212, 175, 55, 0.1);
        }
        .timeline-item.passed {
          opacity: 0.85;
          background: rgba(66, 149, 125, 0.06);
        }
        .timeline-item.current {
          opacity: 1;
          background: linear-gradient(90deg, rgba(212, 175, 55, 0.2), rgba(212, 175, 55, 0.05));
          font-weight: 600;
        }
        .timeline-time {
          color: #a07d1c;
          font-family: monospace;
          font-size: 0.8rem;
        }
        .timeline-type {
          color: #524738;
        }
        .replay-score-animation {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          animation: scoreFadeInOut 1.5s ease forwards;
        }
        @keyframes scoreFadeInOut {
          0% { opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { opacity: 0; }
        }
        .score-animation-content {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 20px 40px;
          background: linear-gradient(135deg, rgba(255, 215, 0, 0.95), rgba(255, 165, 0, 0.95));
          border-radius: 50px;
          box-shadow: 0 10px 40px rgba(255, 165, 0, 0.5);
          animation: scoreBounce 0.6s ease;
        }
        @keyframes scoreBounce {
          0% { transform: scale(0.5); }
          60% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        .sparkle-icon {
          color: white;
          animation: sparkleRotate 1s linear infinite;
        }
        @keyframes sparkleRotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .sparkle-icon.left { animation-direction: reverse; }
        .score-text {
          display: flex;
          align-items: baseline;
          gap: 4px;
          color: white;
          font-family: "ZCOOL XiaoWei", serif;
        }
        .player-label {
          font-size: 1.1rem;
          margin-right: 8px;
          font-weight: 600;
        }
        .plus {
          font-size: 2rem;
          font-weight: 700;
        }
        .score-value {
          font-size: 3rem;
          font-weight: 700;
          line-height: 1;
        }
        .score-label {
          font-size: 1.1rem;
        }
        .replay-controls {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px 24px;
          background: rgba(255, 255, 255, 0.95);
          border-top: 1px solid rgba(212, 175, 55, 0.2);
        }
        .control-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: "Noto Serif SC", serif;
        }
        .control-btn.play-btn {
          width: 52px;
          height: 52px;
          background: linear-gradient(135deg, #42957d 0%, #3c7a63 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(66, 149, 125, 0.4);
        }
        .control-btn.play-btn:hover {
          transform: scale(1.08);
          box-shadow: 0 6px 20px rgba(66, 149, 125, 0.5);
        }
        .control-btn.skip-btn {
          width: 42px;
          height: 42px;
          background: rgba(212, 175, 55, 0.15);
          color: #524738;
        }
        .control-btn.skip-btn:hover {
          background: rgba(212, 175, 55, 0.25);
        }
        .control-btn.rate-btn {
          padding: 8px 14px;
          border-radius: 20px;
          background: rgba(212, 175, 55, 0.15);
          color: #524738;
          font-size: 0.9rem;
          font-weight: 600;
          width: auto;
          height: auto;
          min-width: 70px;
        }
        .control-btn.rate-btn:hover {
          background: rgba(212, 175, 55, 0.25);
        }
        .time-display {
          display: flex;
          gap: 4px;
          font-family: monospace;
          font-size: 0.95rem;
          color: #524738;
          min-width: 110px;
        }
        .time-separator {
          opacity: 0.5;
        }
        .total-time {
          opacity: 0.7;
        }
        .progress-container {
          flex: 1;
          padding: 10px 0;
          cursor: pointer;
        }
        .progress-bar {
          position: relative;
          height: 6px;
          background: rgba(212, 175, 55, 0.2);
          border-radius: 3px;
        }
        .progress-fill {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: linear-gradient(90deg, #42957d, #3c7a63);
          border-radius: 3px;
          transition: width 0.1s linear;
        }
        .progress-thumb {
          position: absolute;
          top: 50%;
          width: 16px;
          height: 16px;
          background: #42957d;
          border: 3px solid white;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          box-shadow: 0 2px 8px rgba(66, 149, 125, 0.4);
          transition: left 0.1s linear;
        }
        .replay-loading-page, .replay-error-page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          background: linear-gradient(135deg, #fef7ed 0%, #fde68a30 50%, #fef3c7 100%);
          font-family: "Noto Serif SC", serif;
          color: #524738;
        }
        .replay-error-page button {
          padding: 10px 24px;
          background: linear-gradient(135deg, #42957d 0%, #3c7a63 100%);
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-family: "Noto Serif SC", serif;
          font-size: 0.95rem;
        }
        .replay-player-page .player-rank-item {
          position: relative;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          border-radius: 10px;
          background: rgba(212, 175, 55, 0.05);
          transition: all 0.3s ease;
        }
        .replay-player-page .player-rank-item.has-animation {
          animation: playerScorePulse 0.8s ease;
        }
        @keyframes playerScorePulse {
          0%, 100% { background: rgba(212, 175, 55, 0.05); }
          50% { background: rgba(255, 215, 0, 0.3); transform: scale(1.02); }
        }
        .replay-player-page .player-rank-item .floating-score {
          position: absolute;
          right: 12px;
          top: -10px;
          color: #42957d;
          font-weight: 700;
          font-size: 0.9rem;
          animation: floatingScore 0.8s ease forwards;
          font-family: "ZCOOL XiaoWei", serif;
        }
        @keyframes floatingScore {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-20px); }
        }
      `}</style>
    </div>
  );
}

function seekToEvent(
  idx: number,
  replay: GameReplay,
  startTime: number,
  applyEventsUntil: (events: ReplayEvent[], endIndex: number) => void,
  setCurrentTime: (time: number) => void
) {
  applyEventsUntil(replay.events, idx);
  if (replay.events[idx]) {
    setCurrentTime(replay.events[idx].timestamp - startTime);
  }
}

function getEventLabel(event: ReplayEvent): string {
  switch (event.type) {
    case 'game_start':
      return '🎮 游戏开始';
    case 'game_end':
      return '🏆 游戏结束';
    case 'idiom_change':
      return `📝 ${event.newIdiom}`;
    case 'player_answer':
      return event.success
        ? `✅ ${event.playerNickname} 答对`
        : `❌ ${event.playerNickname} 答错`;
    case 'player_join':
      return `👋 ${event.player.nickname} 加入`;
    case 'player_leave':
      return `🚪 ${event.playerNickname} 离开`;
    case 'chat_message':
      return `💬 ${event.message.nickname}`;
    case 'score_update':
      return `⭐ ${event.playerNickname} +${event.scoreDelta}`;
    default:
      return '未知事件';
  }
}

function ReplayIdiomDisplay({
  currentIdiom,
  lastAnswerByNickname,
}: {
  currentIdiom: string;
  lastAnswerByNickname: string | null;
}) {
  const firstPart = currentIdiom ? currentIdiom.slice(0, -1) : '';
  const lastChar = currentIdiom ? currentIdiom.slice(-1) : '';

  if (!currentIdiom) {
    return (
      <div className="idiom-display flex items-center justify-center" style={{ minHeight: 180 }}>
        <div className="text-gray-400 text-xl">加载中...</div>
      </div>
    );
  }

  return (
    <div className="idiom-display relative">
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

      {lastAnswerByNickname && (
        <div className="answered-by">
          上一题由 <span className="answered-name">{lastAnswerByNickname}</span> 答对
        </div>
      )}
    </div>
  );
}

function ReplayIdiomChain({
  chain,
  scrollRef,
}: {
  chain: string[];
  scrollRef: React.RefObject<HTMLDivElement>;
}) {
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [chain, scrollRef]);

  if (chain.length === 0) {
    return null;
  }

  return (
    <div className="idiom-chain-wrapper" style={{ marginTop: 20 }}>
      <div className="chain-label">成语链 ({chain.length})</div>
      <div className="idiom-chain" ref={scrollRef}>
        {chain.map((idiom, index) => (
          <div key={`${idiom}-${index}`} className="chain-item-wrapper">
            <div
              className={`chain-item replay-chain-item ${
                index === chain.length - 1 ? 'current' : ''
              } ${index === chain.length - 1 ? 'animate-in' : ''}`}
              style={
                index === chain.length - 1
                  ? { animation: 'chainItemIn 0.4s ease' }
                  : undefined
              }
            >
              {idiom}
            </div>
            {index < chain.length - 1 && (
              <ArrowRight className="chain-arrow" size={16} />
            )}
          </div>
        ))}
      </div>
      <style>{`
        @keyframes chainItemIn {
          0% { opacity: 0; transform: scale(0.7) translateX(-10px); }
          100% { opacity: 1; transform: scale(1) translateX(0); }
        }
        .replay-chain-item.current {
          animation: chainItemIn 0.4s ease;
        }
      `}</style>
    </div>
  );
}

function ReplayPlayerRank({
  player,
  rank,
  showAnimation,
  animationScore,
}: {
  player: Player;
  rank: number;
  showAnimation: boolean;
  animationScore: number;
}) {
  const rankIcon = (() => {
    switch (rank) {
      case 1:
        return <Trophy className="rank-icon rank-1" size={18} />;
      default:
        return <span className="rank-number">{rank}</span>;
    }
  })();

  return (
    <div className={`player-rank-item ${showAnimation ? 'has-animation' : ''}`}>
      <div className="rank-col">{rankIcon}</div>
      <div className="player-col">
        <span className="player-name">{player.nickname}</span>
      </div>
      <div className="score-col">
        <span className="score-value">{player.score}</span>
        <span className="score-unit">分</span>
      </div>
      {showAnimation && (
        <span className="floating-score">+{animationScore}</span>
      )}
      <style>{`
        .player-rank-item {
          position: relative;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          border-radius: 10px;
          background: rgba(212, 175, 55, 0.05);
          transition: all 0.3s ease;
        }
        .player-rank-item.has-animation {
          animation: playerScorePulse 0.8s ease;
        }
        @keyframes playerScorePulse {
          0%, 100% { background: rgba(212, 175, 55, 0.05); }
          50% { background: rgba(255, 215, 0, 0.3); transform: scale(1.02); }
        }
        .rank-col {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
        }
        .rank-icon.rank-1 { color: #ffd700; }
        .rank-number {
          color: #7d6f56;
          font-weight: 600;
          font-size: 0.9rem;
        }
        .player-col { flex: 1; min-width: 0; }
        .player-name {
          color: #524738;
          font-size: 0.9rem;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          display: block;
        }
        .score-col {
          display: flex;
          align-items: baseline;
          gap: 2px;
        }
        .score-value {
          color: #d4af37;
          font-weight: 600;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1rem;
        }
        .score-unit {
          color: #a07d1c;
          font-size: 0.75rem;
        }
        .floating-score {
          position: absolute;
          right: 12px;
          top: -8px;
          color: #42957d;
          font-weight: 700;
          font-size: 0.9rem;
          animation: floatingScore 0.8s ease forwards;
          font-family: "ZCOOL XiaoWei", serif;
        }
        @keyframes floatingScore {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-20px); }
        }
      `}</style>
    </div>
  );
}
