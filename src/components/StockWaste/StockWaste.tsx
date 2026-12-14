import type { Card as CardModel, DrawCount } from 'src/types';

import { Card } from '../Card';
import { DraggableCard } from '../DraggableCard';

export interface StockWasteProps {
  stock: CardModel[];
  waste: CardModel[];
  drawCount: DrawCount;
  wasteSelected: boolean;
  wasteDragging: boolean;
  onStockClick: () => void;
  onWasteClick: () => void;
}

const PLACEHOLDER_CLASS =
  'relative grid aspect-[5/7] w-full place-items-center rounded-md border-2 border-dashed border-emerald-100/25 bg-emerald-950/20 text-2xl text-emerald-100/30 transition-colors';

export function StockWaste({
  stock,
  waste,
  drawCount,
  wasteSelected,
  wasteDragging,
  onStockClick,
  onWasteClick,
}: StockWasteProps) {
  const stockCard = stock.at(-1);
  const wasteCard = waste.at(-1);
  const drawLabel = `Draw ${String(drawCount)} ${
    drawCount === 1 ? 'card' : 'cards'
  } (${String(stock.length)} remaining)`;
  const recycleLabel = `Recycle ${String(waste.length)} waste ${
    waste.length === 1 ? 'card' : 'cards'
  }`;

  return (
    <div className="col-span-2 grid grid-cols-2 gap-1 sm:gap-2">
      <div aria-label="Stock pile" role="group">
        {stockCard ? (
          <Card card={stockCard} label={drawLabel} onClick={onStockClick} />
        ) : (
          <button
            aria-label={wasteCard ? recycleLabel : 'Stock and waste are empty'}
            className={`${PLACEHOLDER_CLASS} ${
              wasteCard
                ? 'cursor-pointer hover:border-emerald-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300'
                : 'cursor-default'
            }`}
            disabled={!wasteCard}
            onClick={onStockClick}
            type="button"
          >
            <span aria-hidden="true">↻</span>
          </button>
        )}
      </div>

      <div aria-label="Waste pile" role="group">
        {wasteCard ? (
          <DraggableCard
            card={wasteCard}
            cardIndex={waste.length - 1}
            dragging={wasteDragging}
            onClick={onWasteClick}
            selected={wasteSelected}
            source={{ kind: 'waste' }}
          />
        ) : (
          <div aria-hidden="true" className={PLACEHOLDER_CLASS}>
            <span>♦</span>
          </div>
        )}
      </div>
    </div>
  );
}
