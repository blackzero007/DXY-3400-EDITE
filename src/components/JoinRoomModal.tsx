import { useState, KeyboardEvent } from 'react';
import { X, LogIn, Lock, Crown, Check, Sparkles, UserPlus, Eye } from 'lucide-react';
import type { RoomInfo } from '../types/game';
import { useAchievementStore, type AvailableTitle } from '../store/useAchievementStore';
import { cn } from '../lib/utils';

interface JoinRoomModalProps {
  isOpen: boolean;
  room: RoomInfo | null;
  onClose: () => void;
  onJoin: (data: { roomId: string; nickname: string; password?: string; selectedTitleId?: string | null; isSpectator?: boolean }) => void;
}

export function JoinRoomModal({ isOpen, room, onClose, onJoin }: JoinRoomModalProps) {
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const { availableTitles } = useAchievementStore();

  const storedTitles = typeof window !== 'undefined'
    ? (() => {
        try {
          const raw = localStorage.getItem('achievement_available_titles');
          return raw ? JSON.parse(raw) as AvailableTitle[] : [];
        } catch { return []; }
      })()
    : [];
  const displayTitles = availableTitles.length > 0 ? availableTitles : storedTitles;

  const handleSubmit = () => {
    setError('');

    if (!room) return;

    if (!nickname.trim()) {
      setError('请输入你的昵称');
      return;
    }
    if (nickname.trim().length > 10) {
      setError('昵称不能超过10个字');
      return;
    }
    if (room.isPrivate && !password.trim()) {
      setError('请输入房间密码');
      return;
    }

    if (typeof window !== 'undefined' && selectedTitleId !== null) {
      localStorage.setItem('preferred_title', selectedTitleId);
    }

    onJoin({
      roomId: room.id,
      nickname: nickname.trim(),
      password: room.isPrivate ? password.trim() : undefined,
      selectedTitleId,
      isSpectator,
    });

    setNickname('');
    setPassword('');
    onClose();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  if (!isOpen || !room) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="modal-header">
          <h2>加入房间</h2>
          <p>{room.name}</p>
        </div>

        <div className="modal-body">
          <div className="room-preview-card">
            <div className="room-preview-row">
              <span className="preview-label">玩家数</span>
              <span className="preview-value">
                {room.currentPlayers} / {room.maxPlayers}
              </span>
            </div>
            <div className="room-preview-row">
              <span className="preview-label">状态</span>
              <span className={`preview-value status-${room.gameStatus}`}>
                {room.gameStatus === 'playing' ? '游戏中' : room.gameStatus === 'waiting' ? '等待中' : '已暂停'}
              </span>
            </div>
            {room.isPrivate && (
              <div className="room-preview-row">
                <span className="preview-label">类型</span>
                <span className="preview-value private-tag">
                  <Lock size={14} />
                  私人房间
                </span>
              </div>
            )}
          </div>

          <div className="input-group">
            <label>你的昵称</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="请输入昵称..."
              className="join-input"
              maxLength={10}
              autoFocus
            />
          </div>

          {room.isPrivate && (
            <div className="input-group">
              <label>房间密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                onKeyDown={handleKeyDown}
                placeholder="请输入密码..."
                className="join-input"
                maxLength={20}
              />
            </div>
          )}

          <div className="input-group">
            <label>加入方式</label>
            <div className="join-mode-selector">
              <button
                type="button"
                className={cn(
                  'mode-btn',
                  !isSpectator ? 'mode-btn-active' : ''
                )}
                onClick={() => setIsSpectator(false)}
              >
                <UserPlus size={16} />
                <span>参赛</span>
              </button>
              <button
                type="button"
                className={cn(
                  'mode-btn',
                  isSpectator ? 'mode-btn-active' : ''
                )}
                onClick={() => setIsSpectator(true)}
              >
                <Eye size={16} />
                <span>旁观</span>
              </button>
            </div>
            {isSpectator && (
              <div className="spectator-hint-text">
                旁观者可以实时观看游戏进程，但不能参与答题。随时可转为参赛玩家。
              </div>
            )}
          </div>

          {displayTitles.length > 0 && (
            <div className="input-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Crown size={14} className="text-amber-500" />
                选择佩戴称号
              </label>
              <div className="title-select-list flex flex-wrap gap-2 mt-2">
                <button
                  type="button"
                  className={cn(
                    'title-select-item px-3 py-1.5 rounded-lg border-2 transition-all cursor-pointer flex items-center gap-1.5',
                    selectedTitleId === null
                      ? 'bg-[#d13a33] text-white border-[#d13a33]'
                      : 'bg-white text-[#7d6f56] border-gray-200 hover:border-[#d4af37]'
                  )}
                  onClick={() => setSelectedTitleId(null)}
                >
                  <span className="text-sm">不佩戴</span>
                </button>
                {displayTitles.map((t) => {
                  const isSel = selectedTitleId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={cn(
                        'title-select-item px-3 py-1.5 rounded-lg border-2 transition-all cursor-pointer flex items-center gap-1.5',
                        isSel
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-white border-amber-400 shadow-md'
                          : 'bg-white text-[#524738] border-gray-200 hover:border-amber-400 hover:bg-amber-50'
                      )}
                      onClick={() => setSelectedTitleId(t.id)}
                    >
                      <span>{t.icon}</span>
                      <span className="text-sm font-calligraphy">{t.title}</span>
                      {isSel ? <Check size={12} /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {displayTitles.length === 0 && (
            <div className="input-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Sparkles size={14} className="text-amber-500" />
                称号系统
              </label>
              <div className="title-hint-box">
                <p className="text-xs text-[#7d6f56] m-0 leading-relaxed">
                  完成成就后可解锁专属称号，称号会展示在排行榜和聊天昵称旁。
                  解锁后可在此处选择佩戴。
                </p>
              </div>
            </div>
          )}

          {error && <div className="input-error" style={{ marginBottom: '16px', textAlign: 'center' }}>{error}</div>}

          <button className="join-btn" onClick={handleSubmit}>
            {isSpectator ? <Eye size={20} /> : <LogIn size={20} />}
            <span>{isSpectator ? '旁观房间' : '加入房间'}</span>
          </button>
        </div>
      </div>

      <style>{`
        .room-preview-card {
          background: rgba(212, 175, 55, 0.08);
          border: 1px solid rgba(212, 175, 55, 0.25);
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 20px;
        }
        .room-preview-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 6px 0;
        }
        .room-preview-row + .room-preview-row {
          border-top: 1px dashed rgba(181, 172, 151, 0.3);
        }
        .preview-label {
          color: #7d6f56;
          font-size: 0.9rem;
        }
        .preview-value {
          color: #524738;
          font-weight: 500;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .preview-value.status-playing {
          color: #42957d;
        }
        .preview-value.status-waiting {
          color: #c79a23;
        }
        .preview-value.private-tag {
          color: #d13a33;
        }
        .title-hint-box {
          background: rgba(212, 175, 55, 0.08);
          border: 1px dashed rgba(212, 175, 55, 0.3);
          border-radius: 8px;
          padding: 12px;
        }
        .title-select-list {
          max-height: 140px;
          overflow-y: auto;
          padding: 4px;
        }
        .title-select-list::-webkit-scrollbar {
          width: 4px;
        }
        .title-select-list::-webkit-scrollbar-thumb {
          background: rgba(212, 175, 55, 0.3);
          border-radius: 2px;
        }
        .join-mode-selector {
          display: flex;
          gap: 12px;
          margin-top: 8px;
        }
        .mode-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 16px;
          border: 2px solid rgba(181, 172, 151, 0.3);
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.8);
          color: #7d6f56;
          font-family: "Noto Serif SC", serif;
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .mode-btn:hover {
          border-color: rgba(212, 175, 55, 0.5);
          background: rgba(212, 175, 55, 0.05);
        }
        .mode-btn-active {
          border-color: #d13a33;
          background: rgba(209, 58, 51, 0.08);
          color: #d13a33;
          font-weight: 500;
        }
        .mode-btn-active:hover {
          border-color: #d13a33;
          background: rgba(209, 58, 51, 0.12);
        }
        .spectator-hint-text {
          margin-top: 8px;
          padding: 10px 12px;
          background: rgba(66, 149, 125, 0.06);
          border: 1px dashed rgba(66, 149, 125, 0.3);
          border-radius: 8px;
          color: #42957d;
          font-size: 0.85rem;
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
}
