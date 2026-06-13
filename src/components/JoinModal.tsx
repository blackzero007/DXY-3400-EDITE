import { useState, KeyboardEvent } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';
import { UserPlus, Eye, X } from 'lucide-react';

interface JoinModalProps {
  isOpen: boolean;
  onClose?: () => void;
}

export function JoinModal({ isOpen, onClose }: JoinModalProps) {
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [isSpectator, setIsSpectator] = useState(false);
  const { joinGame } = useGameSocket();

  const handleJoin = () => {
    if (!nickname.trim()) {
      setError('请输入昵称');
      return;
    }
    if (nickname.trim().length > 10) {
      setError('昵称不能超过10个字');
      return;
    }
    
    joinGame(nickname.trim(), isSpectator);
    setError('');
    onClose?.();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleJoin();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content join-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>
        
        <div className="modal-header">
          <h2>加入游戏</h2>
          <p>输入你的昵称，开始成语接龙大乱斗！</p>
        </div>
        
        <div className="modal-body">
          <div className="input-group">
            <label>玩家昵称</label>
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
            {error && <div className="input-error">{error}</div>}
          </div>
          
          <div className="join-mode-selector">
            <button
              className={`mode-btn ${!isSpectator ? 'active' : ''}`}
              onClick={() => setIsSpectator(false)}
              type="button"
            >
              <UserPlus size={18} />
              <span>参赛</span>
            </button>
            <button
              className={`mode-btn ${isSpectator ? 'active' : ''}`}
              onClick={() => setIsSpectator(true)}
              type="button"
            >
              <Eye size={18} />
              <span>旁观</span>
            </button>
          </div>
          {isSpectator && (
            <div className="spectator-hint">
              旁观者可以实时观看游戏进程，但不能参与答题。随时可转为参赛玩家。
            </div>
          )}
          
          <button className="join-btn" onClick={handleJoin}>
            {isSpectator ? <Eye size={20} /> : <UserPlus size={20} />}
            <span>{isSpectator ? '旁观游戏' : '加入游戏'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
