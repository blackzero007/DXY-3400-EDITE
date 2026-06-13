import { useRef, useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { ArrowRight } from 'lucide-react';
import { getIdiomDetail } from '../data/idiomDetails';

export function IdiomChain() {
  const { chain } = useGameStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [chain]);

  if (chain.length === 0) {
    return null;
  }

  return (
    <div className="idiom-chain-wrapper">
      <div className="chain-label">成语链 ({chain.length})</div>
      <div className="idiom-chain" ref={scrollRef}>
        {chain.map((idiom, index) => {
          const detail = getIdiomDetail(idiom);
          return (
            <div key={`${idiom}-${index}`} className="chain-item-wrapper">
              <div className={`chain-item ${index === chain.length - 1 ? 'current' : ''}`}>
                {idiom}
                {detail && (
                  <div className="chain-tooltip">
                    <div className="chain-tooltip-pinyin">{detail.pinyin}</div>
                    <div className="chain-tooltip-definition">{detail.definition}</div>
                  </div>
                )}
              </div>
              {index < chain.length - 1 && (
                <ArrowRight className="chain-arrow" size={16} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
