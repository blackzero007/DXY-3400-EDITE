import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';
import { useGameStore } from '../store/useGameStore';
import { Send } from 'lucide-react';
import { TitleBadge } from './TitleBadge';

export function ChatPanel() {
  const [message, setMessage] = useState('');
  const { sendMessage } = useGameSocket();
  const { messages, isJoined } = useGameStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleSend = () => {
    if (!message.trim() || !isJoined) return;
    sendMessage(message.trim());
    setMessage('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <span>聊天</span>
        <span className="chat-count">{messages.length}</span>
      </div>
      
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-chat">
            暂无消息
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-message ${msg.type}`}
            >
              <span className="chat-sender" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {msg.equippedTitle && (
                  <TitleBadge title={msg.equippedTitle} size="sm" />
                )}
                {msg.nickname}：
              </span>
              <span className="chat-text">{msg.message}</span>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="chat-input-wrapper">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isJoined ? "发送消息..." : "请先加入游戏"}
          disabled={!isJoined}
          className="chat-input"
          maxLength={50}
        />
        <button
          onClick={handleSend}
          disabled={!isJoined || !message.trim()}
          className="chat-send-btn"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
