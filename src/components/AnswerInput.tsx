import { useState, useEffect, useRef, KeyboardEvent, useCallback } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useGameSocket } from '../hooks/useGameSocket';
import { ItemShop } from './ItemShop';
import { Send } from 'lucide-react';

interface AnswerInputProps {
  disabled?: boolean;
}

export function AnswerInput({ disabled }: AnswerInputProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { submitAnswer, sendPlayerTyping } = useGameSocket();
  const { lastAnswerResult, isJoined, isSpectator, currentIdiom, hintSuggestions, hintEliminated, autofillValue, lastItemResult, clearHints } = useGameStore();

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const sendTypingEnd = useCallback(() => {
    if (isJoined && !isSpectator) {
      sendPlayerTyping(false);
    }
  }, [isJoined, isSpectator, sendPlayerTyping]);

  const handleTypingStart = useCallback(() => {
    if (isJoined && !isSpectator) {
      sendPlayerTyping(true);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingEnd();
    }, 2000);
  }, [isJoined, isSpectator, sendPlayerTyping, sendTypingEnd]);

  useEffect(() => {
    if (lastAnswerResult?.success) {
      setValue('');
      setError('');
      clearHints();
      sendTypingEnd();
    } else if (lastAnswerResult && !lastAnswerResult.success) {
      setError(lastAnswerResult.message);
    }
  }, [lastAnswerResult, clearHints, sendTypingEnd]);

  useEffect(() => {
    if (isJoined && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isJoined, currentIdiom]);

  useEffect(() => {
    if (autofillValue) {
      setValue(autofillValue);
    }
  }, [autofillValue]);

  useEffect(() => {
    if (lastItemResult && !lastItemResult.success) {
      setError(lastItemResult.message);
    }
  }, [lastItemResult]);

  const handleSubmit = () => {
    if (!value.trim()) {
      setError('请输入成语');
      return;
    }

    if (disabled || !isJoined || isSpectator) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    sendTypingEnd();
    submitAnswer(value.trim());
    setError('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleChange = (val: string) => {
    setValue(val);
    if (error) setError('');
    if (val.length > 0) {
      handleTypingStart();
    } else {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      sendTypingEnd();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setValue(suggestion);
    handleTypingStart();
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <div className="answer-input-wrapper">
      <div className={`input-container ${error ? 'has-error' : ''}`}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isSpectator ? "旁观者无法答题" : isJoined ? "请输入成语..." : "请先加入游戏"}
          disabled={disabled || !isJoined || isSpectator}
          className="idiom-input"
          maxLength={10}
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !isJoined || isSpectator || !value.trim()}
          className="submit-btn"
        >
          <Send size={20} />
          <span>抢答</span>
        </button>
      </div>

      {hintSuggestions.length > 0 && (
        <div className="hint-suggestions">
          <span className="hint-suggestions-label">💡 可选成语：</span>
          <div className="hint-suggestions-list">
            {hintSuggestions.map((s) => (
              <button
                key={s}
                className="hint-suggestion-btn"
                onClick={() => handleSuggestionClick(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {hintEliminated && (
        <div className="hint-eliminated">
          🚫 「<span className="eliminated-text">{hintEliminated}</span>」不可使用！
        </div>
      )}

      {autofillValue && (
        <div className="hint-autofill">
          ✨ 已自动填充：「<span className="autofill-text">{autofillValue}</span>」
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <ItemShop />

      {!isJoined && (
        <div className="join-hint">
          输入昵称加入游戏，即可参与抢答！
        </div>
      )}
      {isSpectator && (
        <div className="spectator-join-hint">
          你正在旁观中，点击上方「转为参赛」按钮即可参与答题
        </div>
      )}
    </div>
  );
}
