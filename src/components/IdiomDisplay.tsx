import { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';

export function IdiomDisplay() {
  const { currentIdiom, currentIdiomDetail, lastAnswerByNickname } = useGameStore();

  const { firstPart, lastChar } = useMemo(() => {
    if (!currentIdiom) return { firstPart: '', lastChar: '' };
    return {
      firstPart: currentIdiom.slice(0, -1),
      lastChar: currentIdiom.slice(-1),
    };
  }, [currentIdiom]);

  if (!currentIdiom) {
    return (
      <div className="idiom-display flex items-center justify-center min-h-[200px]">
        <div className="text-gray-400 text-xl">加载中...</div>
      </div>
    );
  }

  return (
    <div className="idiom-display relative">
      <div className="scroll-decoration">
        <div className="scroll-top" />
        <div className="scroll-content">
          <div className="idiom-text">
            <span className="idiom-normal">{firstPart}</span>
            <span className="idiom-highlight">{lastChar}</span>
          </div>
          {currentIdiomDetail && (
            <div className="idiom-detail">
              <div className="idiom-pinyin">{currentIdiomDetail.pinyin}</div>
              <div className="idiom-definition">{currentIdiomDetail.definition}</div>
            </div>
          )}
          <div className="hint-text">
            下一个成语请以「<span className="hint-char">{lastChar}</span>」开头
          </div>
        </div>
        <div className="scroll-bottom" />
      </div>
      
      {lastAnswerByNickname && (
        <div className="answered-by">
          上一题由 <span className="answered-name">{lastAnswerByNickname}</span> 答对
        </div>
      )}
    </div>
  );
}
