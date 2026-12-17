import type { Card as CardModel, DragData, Selection } from 'src/types';
import { FACE_DOWN_MARGIN, FACE_UP_MARGIN } from 'src/utils/boardLayout';

import { Button } from '../Button';
import { Card } from '../Card';
import { DraggableCard } from '../DraggableCard';

export interface TableauProps {
  cards: CardModel[];
  columnIndex: number;
  selection: Selection | null;
  dragSource: DragData | null;
  hasSelection: boolean;
  isDropTarget: boolean;
  isValidTarget: boolean;
  dropRef: (element: Element | null) => void;
  onCardClick: (cardIndex: number) => void;
  onCardDoubleClick: (cardIndex: number) => void;
  onEmptyClick: () => void;
}

export function Tableau({
  cards,
  columnIndex,
  selection,
  dragSource,
  hasSelection,
  isDropTarget,
  isValidTarget,
  dropRef,
  onCardClick,
  onCardDoubleClick,
  onEmptyClick,
}: TableauProps) {
  const highlight = isDropTarget
    ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-emerald-950'
    : isValidTarget
      ? 'ring-1 ring-amber-300/50'
      : '';

  const draggedFromColumn =
    dragSource?.source.kind === 'tableau' &&
    dragSource.source.index === columnIndex
      ? dragSource.cardIndex
      : null;

  return (
    <div
      aria-label={`Tableau column ${String(columnIndex + 1)}`}
      className={`mx-auto w-[var(--card-width)] rounded-md ${highlight}`}
      ref={dropRef}
      role="group"
    >
      {cards.length === 0 ? (
        <Button
          aria-label={`Empty tableau column ${String(columnIndex + 1)}`}
          className="relative grid aspect-[5/7] w-full cursor-pointer place-items-center rounded-md border-2 border-dashed border-emerald-100/25 bg-emerald-950/20 text-2xl text-emerald-100/30 transition-colors hover:border-emerald-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-default disabled:hover:border-emerald-100/25"
          disabled={!hasSelection}
          onClick={onEmptyClick}
        >
          <span aria-hidden="true">K</span>
        </Button>
      ) : (
        cards.map((card, cardIndex) => {
          const style =
            cardIndex === 0
              ? undefined
              : { marginTop: card.faceUp ? FACE_UP_MARGIN : FACE_DOWN_MARGIN };
          const selected =
            selection?.source.kind === 'tableau' &&
            selection.source.index === columnIndex &&
            selection.cardIndex === cardIndex;
          const dragging =
            draggedFromColumn !== null && cardIndex >= draggedFromColumn;
          const viewTransitionName =
            cardIndex === cards.length - 1 && card.faceUp
              ? `card-${card.id}`
              : undefined;

          if (!card.faceUp) {
            return (
              <Card
                card={card}
                key={card.id}
                style={style}
                viewTransitionName={viewTransitionName}
              />
            );
          }

          if (dragging) {
            return null;
          }

          return (
            <DraggableCard
              card={card}
              cardIndex={cardIndex}
              dragging={dragging}
              key={card.id}
              onClick={() => {
                onCardClick(cardIndex);
              }}
              onDoubleClick={() => {
                onCardDoubleClick(cardIndex);
              }}
              selected={selected}
              source={{ kind: 'tableau', index: columnIndex }}
              style={style}
              viewTransitionName={viewTransitionName}
            />
          );
        })
      )}
    </div>
  );
}
