import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameSocket } from '../hooks/useGameSocket';
import { useGameStore } from '../store/useGameStore';
import { useCollectionStore } from '../store/useCollectionStore';
import { CreateRoomModal } from './CreateRoomModal';
import { JoinRoomModal } from './JoinRoomModal';
import { ThemeSelector } from './ThemeSelector';
import type { RoomInfo } from '../types/game';
import {
  Plus,
  RefreshCw,
  Users,
  Lock,
  Unlock,
  Play,
  Clock,
  Gamepad2,
  Crown,
  Trophy,
  Zap,
  ChevronRight,
  BookOpen,
  Video,
  Settings,
} from 'lucide-react';

export function RoomLobby() {
  const navigate = useNavigate();
  const { rooms, enabledIdiomPacks, createRoom, joinRoom, getRoomList, isConnected, getDailyChallengeInfo, dailyChallengeInfo } = useGameSocket();
  const { setView } = useGameStore();
  const collectionCount = useCollectionStore(s => s.getCollectedCount());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<RoomInfo | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    getDailyChallengeInfo();
  }, [getDailyChallengeInfo]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    getRoomList();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleCreateRoom = (data: {
    name: string;
    maxPlayers: number;
    isPrivate: boolean;
    password?: string;
    nickname: string;
  }) => {
    createRoom(data);
  };

  const handleJoinRoom = (data: { roomId: string; nickname: string; password?: string; isSpectator?: boolean }) => {
    joinRoom(data);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - timestamp;
    if (diff < 60000) return '刚刚创建';
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前创建';
    const month = String(date.getMonth() + 1);
    const day = String(date.getDate());
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return month + '月' + day + '日 ' + hour + ':' + minute;
  };

  return (
    <div className="lobby-container">
      <div className="lobby-hero">
        <div className="lobby-hero-content">
          <div className="lobby-hero-icon">
            <Gamepad2 size={48} />
          </div>
          <h1 className="lobby-title">成语接龙大乱斗</h1>
          <p className="lobby-subtitle">比拼词汇量，看谁接得快！选择一个房间开始游戏，或者创建自己的房间邀请好友一起玩</p>
        </div>
      </div>

      <div className="daily-challenge-entry" onClick={() => setView('daily_challenge')}>
        <div className="daily-entry-left">
          <div className="daily-entry-icon">
            <Trophy size={28} />
          </div>
          <div className="daily-entry-info">
            <h3 className="daily-entry-title">
              每日挑战
              <span className="daily-entry-badge">
                <Zap size={12} />
                限时
              </span>
            </h3>
            <p className="daily-entry-desc">
              {dailyChallengeInfo?.hasPlayedToday
                ? `今日已完成 · ${dailyChallengeInfo.todayScore}分`
                : '10道固定题目 · 全服玩家同场竞技'}
            </p>
          </div>
        </div>
        <div className="daily-entry-right">
          <span className="daily-entry-score">
            最佳 {dailyChallengeInfo?.bestScore || 0}
          </span>
          <ChevronRight size={20} className="daily-entry-arrow" />
        </div>
      </div>

      <div className="collection-entry" onClick={() => setView('collection')}>
        <div className="collection-entry-left">
          <div className="collection-entry-icon">
            <BookOpen size={28} />
          </div>
          <div className="collection-entry-info">
            <h3 className="collection-entry-title">成语图鉴</h3>
            <p className="collection-entry-desc">
              {collectionCount > 0
                ? `已收集 ${collectionCount} 个成语`
                : '收集游戏中遇到的成语'}
            </p>
          </div>
        </div>
        <div className="collection-entry-right">
          <ChevronRight size={20} className="collection-entry-arrow" />
        </div>
      </div>

      <div className="replay-entry" onClick={() => navigate('/replays')}>
        <div className="replay-entry-left">
          <div className="replay-entry-icon">
            <Video size={28} />
          </div>
          <div className="replay-entry-info">
            <h3 className="replay-entry-title">
              对局回放
            </h3>
            <p className="replay-entry-desc">回顾精彩对局，重温战斗过程</p>
          </div>
        </div>
        <div className="replay-entry-right">
          <ChevronRight size={20} className="replay-entry-arrow" />
        </div>
      </div>

      <div className="admin-entry" onClick={() => setView('admin')}>
        <div className="admin-entry-left">
          <div className="admin-entry-icon">
            <Settings size={28} />
          </div>
          <div className="admin-entry-info">
            <h3 className="admin-entry-title">成语包管理</h3>
            <p className="admin-entry-desc">导入自定义成语包，管理游戏词库</p>
          </div>
        </div>
        <div className="admin-entry-right">
          <ChevronRight size={20} className="admin-entry-arrow" />
        </div>
      </div>

      <div className="lobby-toolbar">
        <div className="lobby-left">
          <h2 className="section-title">
            <Crown size={22} />
            <span>房间大厅</span>
          </h2>
          <span className="room-count-badge">
            {rooms.length} 个房间
          </span>
        </div>
        <div className="lobby-right">
          <ThemeSelector />
          <button
            className="btn-refresh"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="刷新列表"
          >
            <RefreshCw size={18} className={isRefreshing ? 'spin' : ''} />
            <span>刷新</span>
          </button>
          <button className="btn-create" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} />
            <span>创建房间</span>
          </button>
        </div>
      </div>

      <div className="rooms-grid">
        {rooms.length === 0 ? (
          <div className="lobby-empty">
            <div className="empty-icon">
              <Play size={48} />
            </div>
            <p className="empty-title">暂无房间</p>
            <p className="empty-subtitle">点击右上角「创建房间」按钮，开始你的第一场接龙之旅吧！</p>
            <button className="btn-create-large" onClick={() => setShowCreateModal(true)}>
              <Plus size={20} />
              <span>立即创建</span>
            </button>
          </div>
        ) : (
          rooms.map((room) => (
            <div
              key={room.id}
              className={`room-card ${room.currentPlayers >= room.maxPlayers ? 'room-full' : ''}`}
              onClick={() => {
                if (room.currentPlayers < room.maxPlayers) {
                  setSelectedRoom(room);
                }
              }}
            >
              <div className="room-card-header">
              <h3 className="room-card-name">{room.name}</h3>
                <div className={`room-status-badge status-${room.gameStatus}`}>
                  {room.gameStatus === 'playing' ? '游戏中' : room.gameStatus === 'waiting' ? '等待中' : '已暂停'}
                </div>
              </div>

              <div className="room-card-info">
                <div className="info-item">
                  <Users size={16} />
                  <span className={`player-count ${room.currentPlayers >= room.maxPlayers ? 'full' : ''}`}>
                    {room.currentPlayers} / {room.maxPlayers}
                  </span>
                </div>
                <div className="info-item">
                  {room.isPrivate ? (
                    <>
                      <Lock size={16} className="private-icon" />
                      <span>私人</span>
                    </>
                  ) : (
                    <>
                      <Unlock size={16} className="public-icon" />
                      <span>公开</span>
                    </>
                  )}
                </div>
                <div className="info-item idiom-pack-line">
                  <BookOpen size={16} className="idiom-pack-mini-icon" />
                  <span className="idiom-pack-text">
                    {room.idiomPackName || '默认成语包'}
                  </span>
                </div>
                <div className="info-item">
                  <Clock size={16} />
                  <span>{formatTime(room.createdAt)}</span>
                </div>
              </div>

              <div className="room-card-footer">
                <button
                  className={`btn-join-room ${room.currentPlayers >= room.maxPlayers ? 'disabled' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (room.currentPlayers < room.maxPlayers) {
                      setSelectedRoom(room);
                    }
                  }}
                  disabled={room.currentPlayers >= room.maxPlayers}
                >
                  {room.currentPlayers >= room.maxPlayers ? '房间已满' : '加入房间'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="lobby-footer">
        <p>成语接龙大乱斗 · 传承中华文化</p>
        <p className="connection-status" style={{ opacity: isConnected ? 1 : 0.6 }}>
          {isConnected ? '已连接到服务器' : '正在连接...'}
        </p>
      </div>

      <CreateRoomModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateRoom}
        idiomPacks={enabledIdiomPacks}
      />

      <JoinRoomModal
        isOpen={selectedRoom !== null}
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onJoin={handleJoinRoom}
      />

      <style>{`
        .lobby-container {
          min-height: 100vh;
          max-width: 1200px;
          margin: 0 auto;
          padding: 30px;
          display: flex;
          flex-direction: column;
        }
        .lobby-hero {
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.08) 0%, rgba(212, 175, 55, 0.08) 100%);
          border-radius: 20px;
          padding: 50px 40px;
          text-align: center;
          margin-bottom: 30px;
          border: 1px solid rgba(212, 175, 55, 0.25);
          position: relative;
          overflow: hidden;
        }
        .lobby-hero::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, #d4af37, #c41e3a, #d4af37);
        }
        .lobby-hero-content {
          position: relative;
          z-index: 1;
        }
        .lobby-hero-icon {
          display: inline-flex;
          background: linear-gradient(135deg, #d13a33, #d4af37);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          margin-bottom: 16px;
        }
        .lobby-title {
          font-family: "ZCOOL XiaoWei", "STKaiti", "KaiTi", serif;
          font-size: 3rem;
          font-weight: 500;
          color: #922824;
          margin: 0 0 12px;
          letter-spacing: 0.15em;
          text-shadow: 2px 2px 8px rgba(209, 58, 51, 0.1);
        }
        .lobby-subtitle {
          color: #7d6f56;
          font-size: 1.05rem;
          margin: 0;
          max-width: 600px;
          margin-left: auto;
          margin-right: auto;
          line-height: 1.8;
        }
        .daily-challenge-entry {
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.06) 0%, rgba(212, 175, 55, 0.12) 100%);
          border-radius: 16px;
          padding: 20px 24px;
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border: 2px solid rgba(212, 175, 55, 0.3);
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .daily-challenge-entry::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #d4af37, #d13a33, #d4af37);
        }
        .daily-challenge-entry:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(209, 58, 51, 0.15);
          border-color: rgba(209, 58, 51, 0.4);
        }
        .daily-entry-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .daily-entry-icon {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #d13a33, #d4af37);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 4px 12px rgba(209, 58, 51, 0.3);
        }
        .daily-entry-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .daily-entry-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.25rem;
          color: #922824;
          margin: 0;
          font-weight: 500;
        }
        .daily-entry-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 10px;
          background: linear-gradient(135deg, #d4af37, #c79a23);
          color: white;
          border-radius: 12px;
          font-size: 0.7rem;
          font-family: "Noto Serif SC", serif;
        }
        .daily-entry-desc {
          color: #7d6f56;
          font-size: 0.9rem;
          margin: 0;
        }
        .daily-entry-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .daily-entry-score {
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.1rem;
          color: #c79a23;
          font-weight: 600;
        }
        .daily-entry-arrow {
          color: #b5ac97;
          transition: transform 0.2s ease;
        }
        .daily-challenge-entry:hover .daily-entry-arrow {
          transform: translateX(4px);
          color: #d13a33;
        }
        .collection-entry {
          background: linear-gradient(135deg, rgba(66, 149, 125, 0.06) 0%, rgba(212, 175, 55, 0.10) 100%);
          border-radius: 16px;
          padding: 20px 24px;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border: 2px solid rgba(66, 149, 125, 0.3);
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .collection-entry::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #42957d, #d4af37, #42957d);
        }
        .collection-entry:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(66, 149, 125, 0.15);
          border-color: rgba(66, 149, 125, 0.5);
        }
        .collection-entry-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .collection-entry-icon {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #42957d, #d4af37);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 4px 12px rgba(66, 149, 125, 0.3);
        }
        .collection-entry-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .collection-entry-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.25rem;
          color: #3c7a63;
          margin: 0;
          font-weight: 500;
        }
        .collection-entry-desc {
          color: #7d6f56;
          font-size: 0.9rem;
          margin: 0;
        }
        .collection-entry-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .collection-entry-arrow {
          color: #b5ac97;
          transition: transform 0.2s ease;
        }
        .collection-entry:hover .collection-entry-arrow {
          transform: translateX(4px);
          color: #42957d;
        }
        .replay-entry {
          background: linear-gradient(135deg, rgba(138, 43, 226, 0.06) 0%, rgba(212, 175, 55, 0.10) 100%);
          border-radius: 16px;
          padding: 20px 24px;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border: 2px solid rgba(138, 43, 226, 0.3);
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .replay-entry::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #8a2be2, #d4af37, #8a2be2);
        }
        .replay-entry:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(138, 43, 226, 0.15);
          border-color: rgba(138, 43, 226, 0.5);
        }
        .replay-entry-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .replay-entry-icon {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #8a2be2, #d4af37);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 4px 12px rgba(138, 43, 226, 0.3);
        }
        .replay-entry-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .replay-entry-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.25rem;
          color: #6a0dad;
          margin: 0;
          font-weight: 500;
        }
        .replay-entry-desc {
          color: #7d6f56;
          font-size: 0.9rem;
          margin: 0;
        }
        .replay-entry-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .replay-entry-arrow {
          color: #b5ac97;
          transition: transform 0.2s ease;
        }
        .replay-entry:hover .replay-entry-arrow {
          transform: translateX(4px);
          color: #8a2be2;
        }
        .admin-entry {
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.05) 0%, rgba(66, 149, 125, 0.08) 100%);
          border-radius: 16px;
          padding: 20px 24px;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border: 2px solid rgba(209, 58, 51, 0.2);
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .admin-entry::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #d13a33, #42957d, #d13a33);
        }
        .admin-entry:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(209, 58, 51, 0.12);
          border-color: rgba(209, 58, 51, 0.4);
        }
        .admin-entry-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .admin-entry-icon {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #d13a33, #42957d);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 4px 12px rgba(209, 58, 51, 0.25);
        }
        .admin-entry-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .admin-entry-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.25rem;
          color: #922824;
          margin: 0;
          font-weight: 500;
        }
        .admin-entry-desc {
          color: #7d6f56;
          font-size: 0.9rem;
          margin: 0;
        }
        .admin-entry-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .admin-entry-arrow {
          color: #b5ac97;
          transition: transform 0.2s ease;
        }
        .admin-entry:hover .admin-entry-arrow {
          transform: translateX(4px);
          color: #d13a33;
        }
        .idiom-pack-line {
          padding: 2px 0;
        }
        .idiom-pack-mini-icon {
          color: #d13a33 !important;
          opacity: 0.7;
        }
        .idiom-pack-text {
          font-size: 0.85rem !important;
          color: #8a6a52 !important;
          font-weight: 500;
        }
        .lobby-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding: 0 4px;
        }
        .lobby-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .section-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.6rem;
          color: #524738;
          margin: 0;
          font-weight: 500;
        }
        .section-title svg {
          color: #d4af37;
        }
        .room-count-badge {
          background: rgba(212, 175, 55, 0.15);
          color: #c79a23;
          padding: 4px 14px;
          border-radius: 20px;
          font-size: 0.9rem;
          font-weight: 500;
        }
        .lobby-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .btn-refresh {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 18px;
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid rgba(212, 175, 55, 0.3);
          border-radius: 8px;
          color: #524738;
          font-family: "Noto Serif SC", serif;
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .btn-refresh:hover {
          background: rgba(212, 175, 55, 0.1);
          border-color: rgba(212, 175, 55, 0.5);
        }
        .btn-refresh .spin {
          animation: spin 0.5s linear;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .btn-create {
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
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(209, 58, 51, 0.35);
        }
        .btn-create:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(209, 58, 51, 0.45);
        }
        .btn-create:active {
          transform: translateY(0);
        }
        .rooms-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 20px;
          margin-bottom: 30px;
          flex: 1;
        }
        .room-card {
          background: linear-gradient(180deg, #fffdf8 0%, #faf5eb 100%);
          border-radius: 14px;
          padding: 22px;
          border: 1px solid rgba(212, 175, 55, 0.25);
          box-shadow: 0 4px 20px rgba(32, 28, 22, 0.06);
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          overflow: hidden;
        }
        .room-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.5), transparent);
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        .room-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 30px rgba(32, 28, 22, 0.12);
          border-color: rgba(212, 175, 55, 0.4);
        }
        .room-card:hover::before {
          opacity: 1;
        }
        .room-card.room-full {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .room-card.room-full:hover {
          transform: none;
          box-shadow: 0 4px 20px rgba(32, 28, 22, 0.06);
        }
        .room-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }
        .room-card-name {
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.25rem;
          color: #3c342b;
          margin: 0;
          font-weight: 500;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .room-status-badge {
          padding: 3px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
          font-family: "Noto Serif SC", serif;
          white-space: nowrap;
        }
        .room-status-badge.status-waiting {
          background: rgba(199, 154, 35, 0.15);
          color: #c79a23;
        }
        .room-status-badge.status-playing {
          background: rgba(66, 149, 125, 0.15);
          color: #42957d;
        }
        .room-status-badge.status-paused {
          background: rgba(151, 139, 112, 0.15);
          color: #978b70;
        }
        .room-card-info {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .info-item {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #7d6f56;
          font-size: 0.9rem;
        }
        .info-item svg {
          color: #b5ac97;
          flex-shrink: 0;
        }
        .player-count.full {
          color: #d13a33;
          font-weight: 600;
        }
        .private-icon {
          color: #d13a33 !important;
        }
        .public-icon {
          color: #42957d !important;
        }
        .room-card-footer {
          margin-top: auto;
          padding-top: 4px;
        }
        .btn-join-room {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.1), rgba(212, 175, 55, 0.15));
          border: 1px solid rgba(209, 58, 51, 0.3);
          color: #d13a33;
          border-radius: 8px;
          font-family: "Noto Serif SC", serif;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .btn-join-room:hover:not(.disabled):not(:disabled) {
          background: linear-gradient(135deg, #d13a33, #922824);
          color: white;
          border-color: transparent;
          box-shadow: 0 4px 15px rgba(209, 58, 51, 0.3);
        }
        .btn-join-room.disabled,
        .btn-join-room:disabled {
          background: rgba(181, 172, 151, 0.1);
          border-color: rgba(181, 172, 151, 0.3);
          color: #b5ac97;
          cursor: not-allowed;
        }
        .lobby-empty {
          grid-column: 1 / -1;
          background: linear-gradient(180deg, #fffdf8 0%, #faf5eb 100%);
          border-radius: 16px;
          padding: 60px 40px;
          border: 1px solid rgba(212, 175, 55, 0.2);
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }
        .empty-icon {
          color: rgba(212, 175, 55, 0.5);
          margin-bottom: 8px;
        }
        .empty-title {
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.5rem;
          color: #7d6f56;
          margin: 0;
        }
        .empty-subtitle {
          color: #978b70;
          font-size: 0.95rem;
          margin: 0;
          max-width: 400px;
          line-height: 1.7;
        }
        .btn-create-large {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 14px 32px;
          background: linear-gradient(135deg, #d13a33 0%, #922824 100%);
          color: white;
          border: none;
          border-radius: 10px;
          font-family: "Noto Serif SC", serif;
          font-size: 1.1rem;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 6px 20px rgba(209, 58, 51, 0.4);
          margin-top: 8px;
        }
        .btn-create-large:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(209, 58, 51, 0.5);
        }
        .lobby-footer {
          text-align: center;
          padding: 20px;
          color: #978b70;
          font-size: 0.9rem;
          border-top: 1px solid rgba(212, 175, 55, 0.2);
          margin-top: auto;
        }
        .lobby-footer p {
          margin: 4px 0;
          font-family: "ZCOOL XiaoWei", serif;
        }
        .connection-status {
          font-size: 0.8rem;
          transition: opacity 0.3s ease;
        }
        @media (max-width: 768px) {
          .lobby-container {
            padding: 16px;
          }
          .lobby-hero {
            padding: 30px 20px;
          }
          .lobby-title {
            font-size: 2rem;
          }
          .lobby-toolbar {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }
          .lobby-right {
            justify-content: space-between;
          }
          .lobby-left {
            justify-content: center;
          }
          .rooms-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
