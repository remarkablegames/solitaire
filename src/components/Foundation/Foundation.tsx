import { SUIT_NAMES, SUIT_SYMBOLS } from 'src/constants';
import type { Card as CardModel, Suit } from 'src/types';

import { Button } from '../Button';
import { DraggableCard } from '../DraggableCard';

export interface FoundationProps {
  index: number;
  suit: Suit | null;
  cards: CardModel[];
  selected: boolean;
  dragging: boolean;
  hasSelection: boolean;
  isDropTarget: boolean;
  isValidTarget: boolean;
  dropRef: (element: Element | null) => void;
  onCardClick: () => void;
  onEmptyClick: () => void;
}

export function Foundation({
  index,
  suit,
  cards,
  selected,
  dragging,
  hasSelection,
  isDropTarget,
  isValidTarget,
  dropRef,
  onCardClick,
  onEmptyClick,
}: FoundationProps) {
  const suitName = suit === null ? null : SUIT_NAMES[suit];
  const label =
    suitName === null
      ? `Foundation slot ${String(index + 1)}`
      : `${suitName} foundation`;
  const emptyLabel =
    suitName === null
      ? `Empty foundation slot ${String(index + 1)}`
      : `Empty ${suitName} foundation`;
  const topCard = cards.at(-1);
  const cardUnderneath = cards.length > 1 ? cards.at(-2) : null;
  const highlight = isDropTarget
    ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-emerald-950'
    : isValidTarget
      ? 'ring-1 ring-amber-300/50'
      : '';

  return (
    <div
      aria-label={label}
      className={`mx-auto w-[var(--card-width)] rounded-md ${highlight}`}
      ref={dropRef}
      role="group"
    >
      {topCard && !dragging ? (
        <DraggableCard
          card={topCard}
          cardIndex={cards.length - 1}
          dragging={dragging}
          key={topCard.id}
          onClick={onCardClick}
          selected={selected}
          source={{ kind: 'foundation', index }}
          viewTransitionName={`card-${topCard.id}`}
        />
      ) : cardUnderneath && dragging ? (
        <DraggableCard
          card={cardUnderneath}
          cardIndex={cards.length - 2}
          dragging={false}
          key={cardUnderneath.id}
          onClick={onCardClick}
          selected={selected}
          source={{ kind: 'foundation', index }}
          viewTransitionName={`card-${cardUnderneath.id}`}
        />
      ) : (
        <Button
          aria-label={emptyLabel}
          className="relative grid aspect-[5/7] w-full cursor-pointer place-items-center rounded-md border-2 border-dashed border-emerald-100/25 bg-emerald-950/20 text-2xl text-emerald-100/30 transition-colors hover:border-emerald-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-default disabled:hover:border-emerald-100/25"
          disabled={!hasSelection}
          onClick={onEmptyClick}
        >
          <span aria-hidden="true">
            {suit === null ? 'A' : SUIT_SYMBOLS[suit]}
          </span>
        </Button>
      )}
    </div>
  );
}
