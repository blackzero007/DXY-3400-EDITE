import { useState, KeyboardEvent } from 'react';
import { X, LogIn, Lock } from 'lucide-react';
import type { RoomInfo } from '../types/game';

interface JoinRoomModalProps {
  isOpen: boolean;
  room: RoomInfo | null;
  onClose: () => void;
  onJoin: (data: { roomId: string; nickname: string; password?: string }) => void;
}

export function JoinRoomModal({ isOpen, room, onClose, onJoin }: JoinRoomModalProps) {
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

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

    onJoin({
      roomId: room.id,
      nickname: nickname.trim(),
      password: room.isPrivate ? password.trim() : undefined,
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

          {error && <div className="input-error" style={{ marginBottom: '16px', textAlign: 'center' }}>{error}</div>}

          <button className="join-btn" onClick={handleSubmit}>
            <LogIn size={20} />
            <span>加入房间</span>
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
      `}</style>
    </div>
  );
}
