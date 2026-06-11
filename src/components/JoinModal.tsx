import { useState, KeyboardEvent } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';
import { UserPlus, X } from 'lucide-react';

interface JoinModalProps {
  isOpen: boolean;
  onClose?: () => void;
}

export function JoinModal({ isOpen, onClose }: JoinModalProps) {
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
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
    
    joinGame(nickname.trim());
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
          
          <button className="join-btn" onClick={handleJoin}>
            <UserPlus size={20} />
            <span>加入游戏</span>
          </button>
        </div>
      </div>
    </div>
  );
}
