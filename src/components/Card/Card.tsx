import type { Card as CardModel } from 'src/types';
import {
  getCardName,
  getRankDisplay,
  isRedSuit,
  playHoverSound,
  SUIT_SYMBOLS,
} from 'src/utils';

export interface CardProps {
  card: CardModel;
  ref?: React.Ref<HTMLButtonElement>;
  label?: string;
  selected?: boolean;
  dragging?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  style?: React.CSSProperties;
  className?: string;
  viewTransitionName?: string;
}

function CardBack() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0.5 overflow-hidden rounded-sm border border-sky-300/40 bg-blue-800"
    >
      <span className="grid h-full grid-cols-3 place-items-center text-sm leading-none text-sky-300/40">
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index}>{index % 2 === 0 ? '♠' : '♦'}</span>
        ))}
      </span>
    </span>
  );
}

function CardFace({ card }: { card: CardModel }) {
  const suit = SUIT_SYMBOLS[card.suit];
  const rank = getRankDisplay(card.rank);

  return (
    <span
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden rounded-md text-lg lg:text-xl ${
        isRedSuit(card.suit) ? 'text-red-600' : 'text-slate-900'
      }`}
    >
      <span className="absolute top-0.5 left-1 flex items-center leading-none md:flex-col">
        <span className="mr-0.5 font-bold">{rank}</span>
        <span className="leading-none">{suit}</span>
      </span>

      <span className="absolute inset-0 hidden place-items-center sm:grid sm:text-2xl md:text-4xl">
        {suit}
      </span>

      <span className="absolute right-1 bottom-0.5 flex rotate-180 items-center leading-none md:flex-col">
        <span className="mr-0.5 font-bold">{rank}</span>
        <span className="leading-none">{suit}</span>
      </span>
    </span>
  );
}

export function Card({
  card,
  ref,
  label,
  selected,
  dragging,
  onClick,
  onDoubleClick,
  style,
  className,
  viewTransitionName,
}: CardProps) {
  const classes = `relative block aspect-[5/7] w-full shrink-0 rounded-md border-2 border-slate-400 bg-white shadow-md transition-shadow select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
    selected
      ? 'z-10 ring-2 ring-amber-300 ring-offset-2 ring-offset-emerald-950'
      : ''
  } ${dragging ? 'opacity-40' : ''} ${className ?? ''}`;
  const cardStyle = viewTransitionName
    ? { ...style, viewTransitionName }
    : style;

  const content = card.faceUp ? <CardFace card={card} /> : <CardBack />;

  if (!onClick) {
    return (
      <div aria-hidden="true" className={classes} style={cardStyle}>
        {content}
      </div>
    );
  }

  return (
    <button
      aria-label={label ?? getCardName(card)}
      aria-pressed={selected}
      className={`cursor-pointer ${classes}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          playHoverSound();
        }
      }}
      ref={ref}
      style={cardStyle}
      type="button"
    >
      {content}
    </button>
  );
}
