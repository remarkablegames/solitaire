import type { Card, Suit } from 'src/types';

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export const SUIT_NAMES: Record<Suit, string> = {
  clubs: 'Clubs',
  diamonds: 'Diamonds',
  hearts: 'Hearts',
  spades: 'Spades',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠',
};

export const RANKS: readonly number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
];

const RANK_LABELS: Record<number, string> = {
  1: 'Ace',
  11: 'Jack',
  12: 'Queen',
  13: 'King',
};

const RANK_DISPLAYS: Record<number, string> = {
  1: 'A',
  11: 'J',
  12: 'Q',
  13: 'K',
};

export function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function getRankLabel(rank: number): string {
  return RANK_LABELS[rank] ?? String(rank);
}

export function getRankDisplay(rank: number): string {
  return RANK_DISPLAYS[rank] ?? String(rank);
}

export function getCardName(card: Pick<Card, 'suit' | 'rank'>): string {
  return `${getRankLabel(card.rank)} of ${SUIT_NAMES[card.suit].toLowerCase()}`;
}

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({
      id: `${suit}-${String(rank)}`,
      suit,
      rank,
      faceUp: false,
    })),
  );
}

export function shuffle(
  cards: readonly Card[],
  random: () => number = Math.random,
): Card[] {
  const result = [...cards];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = result[index];
    result[index] = result[swapIndex];
    result[swapIndex] = current;
  }

  return result;
}
