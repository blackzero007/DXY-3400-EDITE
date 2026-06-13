import { useState, KeyboardEvent } from 'react';
import { X, Plus, Lock, Unlock, Users, Crown, Check, Sparkles, BookOpen } from 'lucide-react';
import { useAchievementStore, type AvailableTitle } from '../store/useAchievementStore';
import { cn } from '../lib/utils';
import type { IdiomPackListItem } from '../types/game';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: { name: string; maxPlayers: number; isPrivate: boolean; password?: string; nickname: string; selectedTitleId?: string | null; idiomPackId?: string }) => void;
  idiomPacks?: IdiomPackListItem[];
}

export function CreateRoomModal({ isOpen, onClose, onCreate, idiomPacks = [] }: CreateRoomModalProps) {
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [selectedIdiomPackId, setSelectedIdiomPackId] = useState<string>('default');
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

    if (typeof window !== 'undefined' && selectedTitleId !== null) {
      localStorage.setItem('preferred_title', selectedTitleId);
    }

    onCreate({
      name: name.trim(),
      maxPlayers,
      isPrivate,
      password: isPrivate ? password.trim() : undefined,
      nickname: nickname.trim(),
      selectedTitleId,
      idiomPackId: selectedIdiomPackId,
    });

    setName('');
    setMaxPlayers(10);
    setIsPrivate(false);
    setPassword('');
    setNickname('');
    setSelectedIdiomPackId('default');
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

          <div className="input-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <BookOpen size={14} className="text-[#d13a33]" />
              选择成语包
            </label>
            <div className="idiom-pack-select mt-2 rounded-lg border-2 border-amber-200 bg-amber-50/50 overflow-hidden">
              <select
                value={selectedIdiomPackId}
                onChange={(e) => setSelectedIdiomPackId(e.target.value)}
                className="idiom-pack-select-input"
              >
                {idiomPacks.length === 0 ? (
                  <option value="default">默认成语包（正在加载...）</option>
                ) : (
                  idiomPacks.map((pack) => (
                    <option key={pack.id} value={pack.id}>
                      {pack.isDefault ? '📚 ' : '📦 '}
                      {pack.name}  ({pack.idiomCount} 条成语)
                      {pack.author ? ` - ${pack.author}` : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
            {idiomPacks.length > 0 && (() => {
              const pack = idiomPacks.find((p) => p.id === selectedIdiomPackId);
              if (pack?.description) {
                return (
                  <p className="idiom-pack-desc mt-2 text-xs text-[#7d6f56]">
                    {pack.description}
                  </p>
                );
              }
              return null;
            })()}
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
        .idiom-pack-select-input {
          width: 100%;
          padding: 12px 16px;
          background: transparent;
          border: none;
          outline: none;
          font-family: "Noto Serif SC", serif;
          font-size: 0.95rem;
          color: #524738;
          cursor: pointer;
        }
        .idiom-pack-select-input:focus {
          outline: none;
        }
        .idiom-pack-desc {
          padding: 0 4px;
        }
      `}</style>
    </div>
  );
}
