import type { Card as CardModel, Suit } from 'src/types';
import { SUIT_NAMES, SUIT_SYMBOLS } from 'src/utils/deck';

import { DraggableCard } from '../DraggableCard';

export interface FoundationProps {
  suit: Suit;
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
  const suitName = SUIT_NAMES[suit];
  const topCard = cards.at(-1);
  const highlight = isDropTarget
    ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-emerald-950'
    : isValidTarget
      ? 'ring-1 ring-amber-300/50'
      : '';

  return (
    <div
      aria-label={`${suitName} foundation`}
      className={`rounded-md ${highlight}`}
      ref={dropRef}
      role="group"
    >
      {topCard ? (
        <DraggableCard
          card={topCard}
          cardIndex={cards.length - 1}
          dragging={dragging}
          onClick={onCardClick}
          selected={selected}
          source={{ kind: 'foundation', suit }}
        />
      ) : (
        <button
          aria-label={`Empty ${suitName} foundation`}
          className="relative grid aspect-[5/7] w-full cursor-pointer place-items-center rounded-md border-2 border-dashed border-emerald-100/25 bg-emerald-950/20 text-2xl text-emerald-100/30 transition-colors hover:border-emerald-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-default disabled:hover:border-emerald-100/25"
          disabled={!hasSelection}
          onClick={onEmptyClick}
          type="button"
        >
          <span aria-hidden="true">{SUIT_SYMBOLS[suit]}</span>
        </button>
      )}
    </div>
  );
}
