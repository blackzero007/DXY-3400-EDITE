import { useState, useEffect, useRef, KeyboardEvent, useCallback, useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useGameSocket } from '../hooks/useGameSocket';
import { ItemShop } from './ItemShop';
import { Send } from 'lucide-react';
import { searchIdioms, getLastChar, createIdiomContext, type AnswerErrorType } from '../data/idioms';

interface AnswerInputProps {
  disabled?: boolean;
}

export function AnswerInput({ disabled }: AnswerInputProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [errorType, setErrorType] = useState<AnswerErrorType | undefined>(undefined);
  const [errorSuggestion, setErrorSuggestion] = useState<string | undefined>(undefined);
  const [autocompleteOpen, setAutocompleteOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { submitAnswer, sendPlayerTyping } = useGameSocket();
  const { lastAnswerResult, isJoined, isSpectator, currentIdiom, chain, hintSuggestions, hintEliminated, autofillValue, lastItemResult, clearHints } = useGameStore();

  const idiomCtx = useMemo(() => createIdiomContext(), []);

  const expectedFirstChar = currentIdiom ? getLastChar(currentIdiom) : '';

  const usedIdiomsSet = useMemo(() => new Set(chain || []), [chain]);

  const autocompleteSuggestions = useMemo(() => {
    if (!value.trim() || !currentIdiom) return [];
    const suggestions = searchIdioms(value, {
      firstChar: expectedFirstChar,
      usedIdioms: usedIdiomsSet,
      ctx: idiomCtx,
      limit: 8,
    });
    return suggestions;
  }, [value, currentIdiom, expectedFirstChar, usedIdiomsSet, idiomCtx]);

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
      setErrorType(undefined);
      setErrorSuggestion(undefined);
      clearHints();
      sendTypingEnd();
    } else if (lastAnswerResult && !lastAnswerResult.success) {
      setError(lastAnswerResult.message);
      setErrorType(lastAnswerResult.errorType);
      setErrorSuggestion(lastAnswerResult.suggestion);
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
    setAutocompleteOpen(false);
    submitAnswer(value.trim());
    setError('');
    setErrorType(undefined);
    setErrorSuggestion(undefined);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (autocompleteOpen && autocompleteSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < autocompleteSuggestions.length - 1 ? prev + 1 : 0
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : autocompleteSuggestions.length - 1
        );
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setAutocompleteOpen(false);
        setSelectedIndex(-1);
        return;
      }
      if (e.key === 'Enter' && selectedIndex >= 0) {
        e.preventDefault();
        handleAutocompleteSelect(autocompleteSuggestions[selectedIndex]);
        return;
      }
    }
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleAutocompleteSelect = (suggestion: string) => {
    setValue(suggestion);
    setAutocompleteOpen(false);
    setSelectedIndex(-1);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleChange = (val: string) => {
    setValue(val);
    if (error) setError('');
    if (errorType) setErrorType(undefined);
    if (errorSuggestion) setErrorSuggestion(undefined);
    if (val.length > 0) {
      handleTypingStart();
      setAutocompleteOpen(true);
      setSelectedIndex(-1);
    } else {
      setAutocompleteOpen(false);
      setSelectedIndex(-1);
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
          onFocus={() => value.trim() && currentIdiom && setAutocompleteOpen(true)}
          onBlur={() => setTimeout(() => setAutocompleteOpen(false), 150)}
          placeholder={isSpectator ? "旁观者无法答题" : isJoined ? "请输入成语..." : "请先加入游戏"}
          disabled={disabled || !isJoined || isSpectator}
          className="idiom-input"
          maxLength={10}
        />
        {autocompleteOpen && autocompleteSuggestions.length > 0 && (
          <div className="autocomplete-dropdown">
            {autocompleteSuggestions.map((suggestion, idx) => (
              <button
                key={suggestion}
                className={`autocomplete-item ${idx === selectedIndex ? 'selected' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleAutocompleteSelect(suggestion);
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                <span className="autocomplete-first-char">{suggestion.charAt(0)}</span>
                <span className="autocomplete-rest">{suggestion.slice(1)}</span>
              </button>
            ))}
          </div>
        )}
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
        <div className={`error-message error-type-${errorType || 'default'}`}>
          <div className="error-main">
            {errorType === 'not_idiom' && <span className="error-icon">📖</span>}
            {errorType === 'first_char_mismatch' && <span className="error-icon">🔤</span>}
            {errorType === 'already_used' && <span className="error-icon">♻️</span>}
            {!errorType && <span className="error-icon">⚠️</span>}
            <span className="error-text">{error}</span>
          </div>
          {errorSuggestion && (
            <div className="error-suggestion">
              💡 {errorSuggestion}
            </div>
          )}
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
