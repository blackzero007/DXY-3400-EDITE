import { useState, useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useCollectionStore, type SortBy, type Rarity, type CollectedIdiom } from '../store/useCollectionStore';
import { getIdiomDetail, type IdiomDetail } from '../data/idiomDetails';
import { idioms } from '../../api/data/idioms';
import {
  Home as HomeIcon,
  Search,
  ArrowUpDown,
  BookOpen,
  Star,
  Gem,
  Sparkles,
  ChevronDown,
  X,
} from 'lucide-react';

const TOTAL_IDIOMS = idioms.length;

const RARITY_CONFIG: Record<Rarity, { label: string; color: string; bgColor: string; borderColor: string; icon: typeof Star }> = {
  common: { label: '常见', color: '#7d6f56', bgColor: 'rgba(125, 111, 86, 0.1)', borderColor: 'rgba(125, 111, 86, 0.3)', icon: BookOpen },
  uncommon: { label: '少见', color: '#42957d', bgColor: 'rgba(66, 149, 125, 0.1)', borderColor: 'rgba(66, 149, 125, 0.3)', icon: Sparkles },
  rare: { label: '罕见', color: '#922824', bgColor: 'rgba(146, 40, 36, 0.1)', borderColor: 'rgba(146, 40, 36, 0.3)', icon: Gem },
};

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: 'unlockTime', label: '解锁时间' },
  { value: 'pinyin', label: '拼音排序' },
  { value: 'frequency', label: '词频排序' },
];

export function CollectionPage() {
  const { setView } = useGameStore();
  const { getCollectedList, getCollectedCount, getRarityStats } = useCollectionStore();

  const [sortBy, setSortBy] = useState<SortBy>('unlockTime');
  const [keyword, setKeyword] = useState('');
  const [expandedIdiom, setExpandedIdiom] = useState<string | null>(null);
  const [showSortMenu, setShowSortMenu] = useState(false);

  const collectedCount = getCollectedCount();
  const rarityStats = getRarityStats();
  const collectedList = useMemo(() => getCollectedList(sortBy, keyword), [sortBy, keyword, getCollectedList]);

  const progressPercent = TOTAL_IDIOMS > 0 ? Math.round((collectedCount / TOTAL_IDIOMS) * 100) : 0;

  const handleBack = () => {
    setView('lobby');
  };

  const toggleExpand = (idiom: string) => {
    setExpandedIdiom(prev => prev === idiom ? null : idiom);
  };

  return (
    <div className="collection-container">
      <header className="collection-header">
        <button className="back-btn" onClick={handleBack}>
          <HomeIcon size={18} />
          <span>返回大厅</span>
        </button>
        <h1 className="collection-title">成语图鉴</h1>
        <div style={{ width: 100 }} />
      </header>

      <div className="collection-stats-card">
        <div className="stats-progress">
          <div className="stats-header">
            <span className="stats-label">收集进度</span>
            <span className="stats-value">{collectedCount} / {TOTAL_IDIOMS}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <span className="progress-percent">{progressPercent}%</span>
        </div>
        <div className="rarity-stats">
          {(Object.entries(rarityStats) as [Rarity, number][]).map(([rarity, count]) => {
            const cfg = RARITY_CONFIG[rarity];
            const Icon = cfg.icon;
            return (
              <div key={rarity} className="rarity-stat-item" style={{ background: cfg.bgColor, borderColor: cfg.borderColor }}>
                <Icon size={16} style={{ color: cfg.color }} />
                <span className="rarity-stat-label" style={{ color: cfg.color }}>{cfg.label}</span>
                <span className="rarity-stat-count" style={{ color: cfg.color }}>{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="collection-toolbar">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索成语、拼音或释义..."
            className="search-input"
          />
          {keyword && (
            <button className="search-clear" onClick={() => setKeyword('')}>
              <X size={16} />
            </button>
          )}
        </div>
        <div className="sort-wrapper">
          <button className="sort-btn" onClick={() => setShowSortMenu(!showSortMenu)}>
            <ArrowUpDown size={16} />
            <span>{SORT_OPTIONS.find(o => o.value === sortBy)?.label}</span>
            <ChevronDown size={14} />
          </button>
          {showSortMenu && (
            <div className="sort-menu">
              {SORT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`sort-option ${sortBy === opt.value ? 'active' : ''}`}
                  onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}
                >
                  {opt.label}
                  {sortBy === opt.value && <Star size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="collection-list">
        {collectedList.length === 0 ? (
          <div className="collection-empty">
            <BookOpen size={48} className="empty-icon" />
            <p className="empty-title">{keyword ? '未找到匹配的成语' : '图鉴空空如也'}</p>
            <p className="empty-subtitle">{keyword ? '请尝试其他关键词' : '快去游戏中收集成语吧！每遇到一个成语，它就会自动解锁加入图鉴'}</p>
          </div>
        ) : (
          collectedList.map((item) => (
            <IdiomCard
              key={item.idiom}
              item={item}
              detail={getIdiomDetail(item.idiom)}
              isExpanded={expandedIdiom === item.idiom}
              onToggle={() => toggleExpand(item.idiom)}
            />
          ))
        )}
      </div>

      <style>{collectionStyles}</style>
    </div>
  );
}

function IdiomCard({
  item,
  detail,
  isExpanded,
  onToggle,
}: {
  item: CollectedIdiom;
  detail: IdiomDetail | null;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const cfg = RARITY_CONFIG[item.rarity];
  const RarityIcon = cfg.icon;

  return (
    <div
      className={`idiom-card ${isExpanded ? 'expanded' : ''}`}
      style={{ borderColor: isExpanded ? cfg.borderColor : undefined }}
      onClick={onToggle}
    >
      <div className="idiom-card-header">
        <div className="idiom-card-left">
          <span className="idiom-card-text">{item.idiom}</span>
          {detail && <span className="idiom-card-pinyin">{detail.pinyin}</span>}
        </div>
        <div className="idiom-card-right">
          <span className="rarity-badge" style={{ color: cfg.color, background: cfg.bgColor, borderColor: cfg.borderColor }}>
            <RarityIcon size={12} />
            {cfg.label}
          </span>
          <span className="encounter-badge">×{item.encounterCount}</span>
        </div>
      </div>

      {isExpanded && (
        <div className="idiom-card-detail">
          {detail ? (
            <>
              <div className="detail-section">
                <span className="detail-label">释义</span>
                <span className="detail-text">{detail.definition}</span>
              </div>
              <div className="detail-section">
                <span className="detail-label">出处</span>
                <span className="detail-text">{detail.origin}</span>
              </div>
              <div className="detail-section">
                <span className="detail-label">造句</span>
                <span className="detail-text">{detail.example}</span>
              </div>
            </>
          ) : (
            <div className="detail-section">
              <span className="detail-text no-detail">暂无详细释义</span>
            </div>
          )}
          <div className="detail-meta">
            <span className="meta-item">解锁于 {new Date(item.unlockedAt).toLocaleDateString('zh-CN')}</span>
            <span className="meta-item">遇见 {item.encounterCount} 次</span>
          </div>
        </div>
      )}
    </div>
  );
}

const collectionStyles = `
  .collection-container {
    min-height: 100vh;
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #fdf8ef 0%, #faf3e4 100%);
  }

  .collection-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .back-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 8px;
    color: #524738;
    font-family: "Noto Serif SC", serif;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .back-btn:hover {
    background: rgba(212, 175, 55, 0.1);
    border-color: rgba(212, 175, 55, 0.5);
  }

  .collection-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.6rem;
    color: #922824;
    margin: 0;
    font-weight: 500;
  }

  .collection-stats-card {
    background: rgba(255, 255, 255, 0.9);
    border-radius: 16px;
    padding: 20px;
    margin-bottom: 16px;
    border: 1px solid rgba(212, 175, 55, 0.25);
    box-shadow: 0 2px 12px rgba(32, 28, 22, 0.05);
  }

  .stats-progress {
    margin-bottom: 16px;
  }

  .stats-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .stats-label {
    font-size: 0.85rem;
    color: #7d6f56;
  }

  .stats-value {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.1rem;
    color: #3c342b;
    font-weight: 600;
  }

  .progress-bar {
    height: 8px;
    background: rgba(181, 172, 151, 0.2);
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 4px;
  }

  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #d4af37, #c79a23);
    border-radius: 4px;
    transition: width 0.5s ease;
  }

  .progress-percent {
    font-size: 0.75rem;
    color: #978b70;
  }

  .rarity-stats {
    display: flex;
    gap: 10px;
  }

  .rarity-stat-item {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 8px;
    border-radius: 10px;
    border: 1px solid;
    font-family: "Noto Serif SC", serif;
  }

  .rarity-stat-label {
    font-size: 0.8rem;
    font-weight: 500;
  }

  .rarity-stat-count {
    font-size: 1rem;
    font-weight: 700;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .collection-toolbar {
    display: flex;
    gap: 10px;
    margin-bottom: 16px;
  }

  .search-box {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 10px;
    padding: 0 12px;
    transition: all 0.2s ease;
  }

  .search-box:focus-within {
    border-color: rgba(209, 58, 51, 0.4);
    box-shadow: 0 0 0 3px rgba(209, 58, 51, 0.08);
  }

  .search-icon {
    color: #b5ac97;
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    padding: 10px 0;
    font-size: 0.9rem;
    font-family: "Noto Serif SC", serif;
    color: #3c342b;
  }

  .search-input::placeholder {
    color: #b5ac97;
  }

  .search-clear {
    background: none;
    border: none;
    color: #b5ac97;
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
  }

  .search-clear:hover {
    color: #7d6f56;
  }

  .sort-wrapper {
    position: relative;
  }

  .sort-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 10px;
    color: #524738;
    font-family: "Noto Serif SC", serif;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s ease;
    white-space: nowrap;
  }

  .sort-btn:hover {
    border-color: rgba(212, 175, 55, 0.5);
  }

  .sort-menu {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 6px;
    background: #fffdf8;
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 10px;
    padding: 6px;
    box-shadow: 0 8px 24px rgba(32, 28, 22, 0.12);
    z-index: 10;
    min-width: 130px;
  }

  .sort-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 10px 14px;
    background: none;
    border: none;
    border-radius: 6px;
    font-family: "Noto Serif SC", serif;
    font-size: 0.85rem;
    color: #524738;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .sort-option:hover {
    background: rgba(212, 175, 55, 0.1);
  }

  .sort-option.active {
    color: #d4af37;
    font-weight: 600;
  }

  .collection-list {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
    padding-bottom: 20px;
  }

  .collection-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 60px 20px;
    text-align: center;
  }

  .collection-empty .empty-icon {
    color: rgba(212, 175, 55, 0.4);
  }

  .collection-empty .empty-title {
    font-family: "ZCOOL XiaoWei", serif;
    font-size: 1.3rem;
    color: #7d6f56;
    margin: 0;
  }

  .collection-empty .empty-subtitle {
    font-size: 0.9rem;
    color: #978b70;
    margin: 0;
    max-width: 300px;
    line-height: 1.7;
  }

  .idiom-card {
    background: rgba(255, 255, 255, 0.9);
    border-radius: 12px;
    padding: 14px 16px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .idiom-card:hover {
    border-color: rgba(212, 175, 55, 0.4);
    box-shadow: 0 2px 12px rgba(32, 28, 22, 0.06);
  }

  .idiom-card.expanded {
    background: rgba(255, 255, 255, 0.95);
    box-shadow: 0 4px 16px rgba(32, 28, 22, 0.08);
  }

  .idiom-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .idiom-card-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .idiom-card-text {
    font-family: "ZCOOL XiaoWei", "STKaiti", "KaiTi", serif;
    font-size: 1.3rem;
    color: #3c342b;
    letter-spacing: 0.1em;
  }

  .idiom-card-pinyin {
    font-size: 0.75rem;
    color: #978b70;
    font-style: italic;
  }

  .idiom-card-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .rarity-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border: 1px solid;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 500;
    font-family: "Noto Serif SC", serif;
  }

  .encounter-badge {
    font-size: 0.8rem;
    color: #b5ac97;
    font-family: "ZCOOL XiaoWei", serif;
  }

  .idiom-card-detail {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid rgba(212, 175, 55, 0.15);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .detail-section {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .detail-label {
    font-size: 0.75rem;
    color: #d4af37;
    font-weight: 600;
  }

  .detail-text {
    font-size: 0.85rem;
    color: #524738;
    line-height: 1.6;
    font-family: "Noto Serif SC", serif;
  }

  .detail-text.no-detail {
    color: #b5ac97;
    font-style: italic;
  }

  .detail-meta {
    display: flex;
    gap: 16px;
    margin-top: 4px;
  }

  .meta-item {
    font-size: 0.75rem;
    color: #978b70;
  }

  @media (max-width: 480px) {
    .collection-container {
      padding: 12px;
    }

    .collection-title {
      font-size: 1.3rem;
    }

    .rarity-stats {
      gap: 6px;
    }

    .rarity-stat-item {
      padding: 8px 4px;
      gap: 4px;
    }

    .rarity-stat-label {
      font-size: 0.7rem;
    }

    .rarity-stat-count {
      font-size: 0.85rem;
    }

    .collection-toolbar {
      flex-direction: column;
    }

    .sort-wrapper {
      width: 100%;
    }

    .sort-btn {
      width: 100%;
      justify-content: center;
    }

    .idiom-card-text {
      font-size: 1.1rem;
    }
  }
`;
