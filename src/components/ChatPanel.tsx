import { useState, useEffect, useRef, KeyboardEvent, useCallback } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';
import { useGameStore } from '../store/useGameStore';
import { Send, Flag, X, AlertTriangle, Smile } from 'lucide-react';
import { TitleBadge } from './TitleBadge';
import { REPORT_REASONS, type ReportReason } from '../types/report';
import type { ChatMessage } from '../types/game';
import { cn } from '../lib/utils';

const QUICK_PHRASES = ['加油！', '太强了', '差一点', 'GG', '好厉害', '再来一局'];

const EMOJI_CATEGORIES = [
  {
    name: '表情',
    emojis: ['😀', '😂', '🤣', '😊', '😎', '🥳', '😍', '🤔', '😅', '😆', '😉', '😋', '🤗', '😏', '😌', '😔', '😢', '😭', '😤', '😡', '🤯', '😱', '😰', '🥺', '😈', '👿'],
  },
  {
    name: '手势',
    emojis: ['👍', '👎', '👏', '🙌', '🤝', '✌️', '🤞', '🤟', '👌', '👋', '💪', '👊', '✊', '🫡', '🫶', '🤙'],
  },
  {
    name: '庆祝',
    emojis: ['🎉', '🎊', '🏆', '🥇', '🥈', '🥉', '🎖️', '⭐', '🌟', '💫', '✨', '🔥', '💥', '💖', '💝', '🎯'],
  },
  {
    name: '符号',
    emojis: ['❤️', '💔', '💯', '💢', '💤', '❓', '❗', '‼️', '♻️', '🀄', '🃏', '♠️', '♥️', '♦️', '♣️', '🎵'],
  },
];

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function ChatPanel() {
  const [message, setMessage] = useState('');
  const { sendMessage, reportMessage, isMuted, muteInfo, chatWarning } = useGameSocket();
  const { messages, isJoined, currentPlayerId } = useGameStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const emojiPanelRef = useRef<HTMLDivElement>(null);
  const emojiBtnRef = useRef<HTMLButtonElement>(null);

  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState(0);

  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    message: ChatMessage | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    message: null,
  });

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportingMessage, setReportingMessage] = useState<ChatMessage | null>(null);
  const [selectedReason, setSelectedReason] = useState<ReportReason>('abuse');
  const [reasonDetail, setReasonDetail] = useState('');

  const [muteRemaining, setMuteRemaining] = useState(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    if (isMuted && muteInfo?.mutedUntil) {
      const updateRemaining = () => {
        const remaining = Math.max(0, Math.ceil((muteInfo.mutedUntil! - Date.now()) / 1000));
        setMuteRemaining(remaining);
      };
      updateRemaining();
      const interval = setInterval(updateRemaining, 1000);
      return () => clearInterval(interval);
    } else {
      setMuteRemaining(0);
    }
  }, [isMuted, muteInfo]);

  useEffect(() => {
    if (!showEmojiPanel) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        emojiPanelRef.current && !emojiPanelRef.current.contains(e.target as Node) &&
        emojiBtnRef.current && !emojiBtnRef.current.contains(e.target as Node)
      ) {
        setShowEmojiPanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPanel]);

  const handleSend = useCallback(() => {
    if (!message.trim() || !isJoined || isMuted) return;
    sendMessage(message.trim());
    setMessage('');
  }, [message, isJoined, isMuted, sendMessage]);

  const handleQuickPhrase = useCallback((phrase: string) => {
    if (!isJoined || isMuted) return;
    sendMessage(phrase);
  }, [isJoined, isMuted, sendMessage]);

  const handleEmojiSelect = useCallback((emoji: string) => {
    setMessage((prev) => {
      const next = prev + emoji;
      return next.length <= 50 ? next : prev;
    });
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const handleContextMenu = useCallback((e: React.MouseEvent, msg: ChatMessage) => {
    e.preventDefault();
    if (msg.type !== 'player' || msg.playerId === currentPlayerId) return;

    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      message: msg,
    });
  }, [currentPlayerId]);

  const handleTouchStart = useCallback((msg: ChatMessage) => {
    if (msg.type !== 'player' || msg.playerId === currentPlayerId) return;

    longPressTimerRef.current = setTimeout(() => {
      setShowReportModal(true);
      setReportingMessage(msg);
      setSelectedReason('abuse');
      setReasonDetail('');
    }, 500);
  }, [currentPlayerId]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleTouchMove = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0, message: null });
  }, []);

  const handleReportClick = () => {
    if (contextMenu.message) {
      setReportingMessage(contextMenu.message);
      setSelectedReason('abuse');
      setReasonDetail('');
      setShowReportModal(true);
    }
    closeContextMenu();
  };

  const handleSubmitReport = () => {
    if (!reportingMessage) return;

    reportMessage({
      messageId: reportingMessage.id,
      messageContent: reportingMessage.message,
      reportedPlayerId: reportingMessage.playerId,
      reportedPlayerNickname: reportingMessage.nickname,
      reason: selectedReason,
      reasonDetail: reasonDetail.trim() || undefined,
    });

    setShowReportModal(false);
    setReportingMessage(null);
    setSelectedReason('abuse');
    setReasonDetail('');
  };

  const formatMuteTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        closeContextMenu();
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [contextMenu.visible, closeContextMenu]);

  const isSelfMessage = (msg: ChatMessage) =>
    msg.type === 'player' && msg.playerId === currentPlayerId;

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <span>聊天</span>
        <span className="chat-count">{messages.length}</span>
      </div>

      {chatWarning && (
        <div className="chat-warning">
          <AlertTriangle size={16} />
          <span>{chatWarning.message}</span>
        </div>
      )}

      {isMuted && (
        <div className="chat-muted-banner">
          <AlertTriangle size={16} />
          <span>您已被禁言，剩余 {formatMuteTime(muteRemaining)}</span>
        </div>
      )}

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-chat">
            暂无消息
          </div>
        ) : (
          messages.map((msg) => {
            const self = isSelfMessage(msg);
            return (
              <div
                key={msg.id}
                className={cn(
                  'chat-message',
                  msg.type,
                  self && 'self',
                  msg.type === 'player' && !self && 'cursor-pointer hover:bg-amber-50/50'
                )}
                onContextMenu={(e) => handleContextMenu(e, msg)}
                onTouchStart={() => handleTouchStart(msg)}
                onTouchEnd={handleTouchEnd}
                onTouchMove={handleTouchMove}
                onTouchCancel={handleTouchEnd}
              >
                {msg.type === 'system' ? (
                  <span className="chat-text">{msg.message}</span>
                ) : self ? (
                  <div className="chat-bubble-self">
                    <div className="chat-bubble-content">
                      <span className="chat-text">{msg.message}</span>
                    </div>
                    <span className="chat-timestamp">{formatTimestamp(msg.timestamp)}</span>
                  </div>
                ) : (
                  <div className="chat-bubble-other">
                    <span className="chat-sender" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {msg.equippedTitle && (
                        <TitleBadge title={msg.equippedTitle} size="sm" />
                      )}
                      {msg.nickname}
                    </span>
                    <div className="chat-bubble-content">
                      <span className="chat-text">{msg.message}</span>
                    </div>
                    <span className="chat-timestamp">{formatTimestamp(msg.timestamp)}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-quick-phrases">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            className="chat-quick-btn"
            onClick={() => handleQuickPhrase(phrase)}
            disabled={!isJoined || isMuted}
          >
            {phrase}
          </button>
        ))}
      </div>

      <div className="chat-input-wrapper">
        <button
          ref={emojiBtnRef}
          className={cn('chat-emoji-toggle', showEmojiPanel && 'active')}
          onClick={() => setShowEmojiPanel((v) => !v)}
          disabled={!isJoined || isMuted}
          type="button"
        >
          <Smile size={18} />
        </button>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isMuted ? '您已被禁言' : isJoined ? '发送消息...' : '请先加入游戏'}
          disabled={!isJoined || isMuted}
          className="chat-input"
          maxLength={50}
        />
        <button
          onClick={handleSend}
          disabled={!isJoined || !message.trim() || isMuted}
          className="chat-send-btn"
        >
          <Send size={16} />
        </button>
      </div>

      {showEmojiPanel && (
        <div className="chat-emoji-panel" ref={emojiPanelRef}>
          <div className="emoji-category-tabs">
            {EMOJI_CATEGORIES.map((cat, idx) => (
              <button
                key={cat.name}
                className={cn('emoji-tab', activeEmojiCategory === idx && 'active')}
                onClick={() => setActiveEmojiCategory(idx)}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <div className="emoji-grid">
            {EMOJI_CATEGORIES[activeEmojiCategory].emojis.map((emoji) => (
              <button
                key={emoji}
                className="emoji-item"
                onClick={() => handleEmojiSelect(emoji)}
                type="button"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {contextMenu.visible && contextMenu.message && (
        <div
          className="fixed z-50 min-w-[120px] bg-white rounded-lg shadow-lg border border-amber-100 py-1"
          style={{
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
            onClick={handleReportClick}
          >
            <Flag size={14} />
            举报消息
          </button>
        </div>
      )}

      {showReportModal && reportingMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-amber-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#524738] flex items-center gap-2">
                  <Flag className="text-[#d13a33]" size={20} />
                  举报消息
                </h3>
                <button
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                  onClick={() => {
                    setShowReportModal(false);
                    setReportingMessage(null);
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 bg-amber-50 rounded-lg">
                <p className="text-sm text-[#7d6f56] mb-1">被举报玩家</p>
                <p className="font-medium text-[#524738]">{reportingMessage.nickname}</p>
                <p className="text-sm text-[#7d6f56] mt-2">消息内容：</p>
                <p className="text-sm text-[#524738] mt-1 break-all">{reportingMessage.message}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#524738] mb-2">
                  举报理由 <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  {REPORT_REASONS.map((reason) => (
                    <button
                      key={reason.value}
                      className={cn(
                        'w-full px-4 py-3 rounded-lg border text-left transition-all',
                        selectedReason === reason.value
                          ? 'border-[#d13a33] bg-red-50 text-[#d13a33]'
                          : 'border-amber-200 hover:border-amber-300 text-[#524738]'
                      )}
                      onClick={() => setSelectedReason(reason.value)}
                    >
                      {reason.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#524738] mb-2">
                  补充说明（选填）
                </label>
                <textarea
                  value={reasonDetail}
                  onChange={(e) => setReasonDetail(e.target.value)}
                  placeholder="请补充说明具体情况..."
                  rows={3}
                  maxLength={200}
                  className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all resize-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-amber-100 flex justify-end gap-3">
              <button
                className="px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all font-medium"
                onClick={() => {
                  setShowReportModal(false);
                  setReportingMessage(null);
                }}
              >
                取消
              </button>
              <button
                className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#d13a33] to-[#e85a4f] text-white font-medium shadow-md hover:shadow-lg transition-all"
                onClick={handleSubmitReport}
              >
                提交举报
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
