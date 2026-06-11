import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useGameSocket } from '../hooks/useGameSocket';
import { Send } from 'lucide-react';

interface AnswerInputProps {
  disabled?: boolean;
}

export function AnswerInput({ disabled }: AnswerInputProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { submitAnswer } = useGameSocket();
  const { lastAnswerResult, isJoined, currentIdiom } = useGameStore();

  useEffect(() => {
    if (lastAnswerResult?.success) {
      setValue('');
      setError('');
    } else if (lastAnswerResult && !lastAnswerResult.success) {
      setError(lastAnswerResult.message);
    }
  }, [lastAnswerResult]);

  useEffect(() => {
    if (isJoined && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isJoined, currentIdiom]);

  const handleSubmit = () => {
    if (!value.trim()) {
      setError('请输入成语');
      return;
    }
    
    if (disabled || !isJoined) return;
    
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
          placeholder={isJoined ? "请输入成语..." : "请先加入游戏"}
          disabled={disabled || !isJoined}
          className="idiom-input"
          maxLength={10}
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !isJoined || !value.trim()}
          className="submit-btn"
        >
          <Send size={20} />
          <span>抢答</span>
        </button>
      </div>
      
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}
      
      {!isJoined && (
        <div className="join-hint">
          输入昵称加入游戏，即可参与抢答！
        </div>
      )}
    </div>
  );
}
