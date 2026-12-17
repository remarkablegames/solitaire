import type { Card as CardModel, DrawCount } from 'src/types';

import { Button } from '../Button';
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
  onWasteDoubleClick: () => void;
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
  onWasteDoubleClick,
}: StockWasteProps) {
  const stockCard = stock.at(-1);
  const visibleWaste = drawCount === 1 ? waste.slice(-1) : waste.slice(-3);
  const firstVisibleIndex = waste.length - visibleWaste.length;
  const drawLabel = `Draw ${String(drawCount)} ${
    drawCount === 1 ? 'card' : 'cards'
  } (${String(stock.length)} remaining)`;
  const recycleLabel = `Recycle ${String(waste.length)} waste ${
    waste.length === 1 ? 'card' : 'cards'
  }`;

  return (
    <div className="col-span-2 grid grid-cols-2 gap-1 sm:gap-2">
      <div
        aria-label="Stock pile"
        className="mx-auto w-[var(--card-width)]"
        role="group"
      >
        {stockCard ? (
          <Card card={stockCard} label={drawLabel} onClick={onStockClick} />
        ) : (
          <Button
            aria-label={
              waste.length > 0 ? recycleLabel : 'Stock and waste are empty'
            }
            className={`${PLACEHOLDER_CLASS} ${
              waste.length > 0
                ? 'cursor-pointer hover:border-emerald-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300'
                : 'cursor-default'
            }`}
            disabled={waste.length === 0}
            onClick={onStockClick}
          >
            <span aria-hidden="true">↻</span>
          </Button>
        )}
      </div>

      <div
        aria-label="Waste pile"
        className="relative mx-auto aspect-[5/7] w-[var(--card-width)]"
        role="group"
      >
        {visibleWaste.length > 0 ? (
          <>
            {visibleWaste.map((card, index) => {
              const cardIndex = firstVisibleIndex + index;
              const style =
                index === 0 ? undefined : { left: `${String(index * 25)}%` };

              return (
                <div
                  className="absolute top-0 w-full"
                  key={card.id}
                  style={style}
                >
                  {cardIndex === waste.length - 1 ? (
                    wasteDragging ? null : (
                      <DraggableCard
                        card={card}
                        cardIndex={cardIndex}
                        dragging={wasteDragging}
                        onClick={onWasteClick}
                        onDoubleClick={onWasteDoubleClick}
                        selected={wasteSelected}
                        source={{ kind: 'waste' }}
                        viewTransitionName={`card-${card.id}`}
                      />
                    )
                  ) : (
                    <Card card={card} />
                  )}
                </div>
              );
            })}

            {drawCount === 1 && wasteDragging && waste.length >= 2 && (
              <div className="absolute top-0 w-full">
                <Card card={waste[waste.length - 2]} />
              </div>
            )}
          </>
        ) : (
          <div aria-hidden="true" className={PLACEHOLDER_CLASS}>
            <span>♦</span>
          </div>
        )}
      </div>
    </div>
  );
}
