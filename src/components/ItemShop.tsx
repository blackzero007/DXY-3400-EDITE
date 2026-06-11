import { useGameStore } from '../store/useGameStore';
import { useGameSocket } from '../hooks/useGameSocket';
import { ITEM_CONFIGS } from '../types/game';
import type { ItemType } from '../types/game';
import { Lightbulb, Ban, Sparkles } from 'lucide-react';

const ITEM_ICONS: Record<ItemType, React.ReactNode> = {
  hint_suggest: <Lightbulb size={18} />,
  hint_eliminate: <Ban size={18} />,
  hint_autofill: <Sparkles size={18} />,
};

export function ItemShop() {
  const { coins } = useGameStore();
  const { useItem, isJoined } = useGameSocket();

  const handleUseItem = (itemType: ItemType, cost: number) => {
    if (!isJoined || coins < cost) return;
    useItem(itemType);
  };

  return (
    <div className="item-shop">
      <div className="item-shop-label">道具商店</div>
      <div className="item-buttons">
        {ITEM_CONFIGS.map((item) => {
          const canAfford = coins >= item.cost;
          return (
            <button
              key={item.type}
              className={`item-btn ${!canAfford || !isJoined ? 'item-btn-disabled' : ''}`}
              onClick={() => handleUseItem(item.type, item.cost)}
              disabled={!canAfford || !isJoined}
              title={`${item.name}：${item.description}（${item.cost}金币）`}
            >
              <span className="item-icon">{ITEM_ICONS[item.type]}</span>
              <span className="item-name">{item.name}</span>
              <span className="item-cost">
                <span className="coin-icon">🪙</span>
                {item.cost}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
