import { useState, KeyboardEvent } from 'react';
import { X, Plus, Lock, Unlock, Users } from 'lucide-react';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: { name: string; maxPlayers: number; isPrivate: boolean; password?: string; nickname: string }) => void;
}

export function CreateRoomModal({ isOpen, onClose, onCreate }: CreateRoomModalProps) {
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    setError('');

    if (!nickname.trim()) {
      setError('请输入你的昵称');
      return;
    }
    if (nickname.trim().length > 10) {
      setError('昵称不能超过10个字');
      return;
    }
    if (!name.trim()) {
      setError('请输入房间名');
      return;
    }
    if (name.trim().length > 20) {
      setError('房间名不能超过20个字');
      return;
    }
    if (isPrivate && !password.trim()) {
      setError('私人房间需要设置密码');
      return;
    }
    if (isPrivate && password.trim().length > 20) {
      setError('密码不能超过20个字');
      return;
    }
    if (maxPlayers < 2 || maxPlayers > 100) {
      setError('最大人数需在2-100之间');
      return;
    }

    onCreate({
      name: name.trim(),
      maxPlayers,
      isPrivate,
      password: isPrivate ? password.trim() : undefined,
      nickname: nickname.trim(),
    });

    setName('');
    setMaxPlayers(10);
    setIsPrivate(false);
    setPassword('');
    setNickname('');
    onClose();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content create-room-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="modal-header">
          <h2>创建房间</h2>
          <p>设置房间信息，邀请好友一起玩！</p>
        </div>

        <div className="modal-body">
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

          <div className="input-group">
            <label>房间名</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="请输入房间名..."
              className="join-input"
              maxLength={20}
            />
          </div>

          <div className="input-group">
            <label>最大人数</label>
            <div className="number-input-wrapper">
              <button
                type="button"
                className="number-btn"
                onClick={() => setMaxPlayers(Math.max(2, maxPlayers - 1))}
              >
                -
              </button>
              <div className="number-display">
                <Users size={18} className="number-icon" />
                <span>{maxPlayers}人</span>
              </div>
              <button
                type="button"
                className="number-btn"
                onClick={() => setMaxPlayers(Math.min(100, maxPlayers + 1))}
              >
                +
              </button>
            </div>
          </div>

          <div className="input-group">
            <label>房间类型</label>
            <div className="privacy-toggle">
              <button
                type="button"
                className={`privacy-btn ${!isPrivate ? 'active' : ''}`}
                onClick={() => setIsPrivate(false)}
              >
                <Unlock size={16} />
                <span>公开房间</span>
              </button>
              <button
                type="button"
                className={`privacy-btn ${isPrivate ? 'active' : ''}`}
                onClick={() => setIsPrivate(true)}
              >
                <Lock size={16} />
                <span>私人房间</span>
              </button>
            </div>
          </div>

          {isPrivate && (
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
            <Plus size={20} />
            <span>创建并加入</span>
          </button>
        </div>
      </div>

      <style>{`
        .create-room-modal {
          max-width: 450px;
        }
        .number-input-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 8px;
        }
        .number-btn {
          width: 40px;
          height: 40px;
          border: 2px solid rgba(212, 175, 55, 0.3);
          background: rgba(255, 255, 255, 0.9);
          border-radius: 8px;
          font-size: 1.5rem;
          color: #524738;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .number-btn:hover {
          border-color: #d4af37;
          background: rgba(212, 175, 55, 0.1);
        }
        .number-display {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 24px;
          background: rgba(212, 175, 55, 0.1);
          border: 1px solid rgba(212, 175, 55, 0.3);
          border-radius: 8px;
          font-family: "ZCOOL XiaoWei", serif;
          font-size: 1.2rem;
          color: #524738;
          min-width: 100px;
          justify-content: center;
        }
        .number-icon {
          color: #d4af37;
        }
        .privacy-toggle {
          display: flex;
          gap: 12px;
        }
        .privacy-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px;
          border: 2px solid rgba(212, 175, 55, 0.3);
          background: rgba(255, 255, 255, 0.9);
          border-radius: 8px;
          color: #7d6f56;
          font-family: "Noto Serif SC", serif;
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .privacy-btn:hover {
          border-color: rgba(212, 175, 55, 0.5);
          background: rgba(212, 175, 55, 0.05);
        }
        .privacy-btn.active {
          background: linear-gradient(135deg, rgba(209, 58, 51, 0.1), rgba(212, 175, 55, 0.1));
          border-color: #d13a33;
          color: #d13a33;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
