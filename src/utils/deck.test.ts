import { SUIT_NAMES, SUIT_SYMBOLS } from 'src/constants';

import {
  createDeck,
  getCardName,
  getRankDisplay,
  getRankLabel,
  isRedSuit,
  RANKS,
  shuffle,
  SUITS,
} from './deck';

describe('deck utilities', () => {
  it('exposes four suits and thirteen ranks', () => {
    expect(SUITS).toHaveLength(4);
    expect(RANKS).toHaveLength(13);
    expect(new Set(SUITS).size).toBe(4);
    expect(new Set(RANKS).size).toBe(13);
  });

  it.each([
    ['hearts', true],
    ['diamonds', true],
    ['clubs', false],
    ['spades', false],
  ] as const)('identifies %s as red or black', (suit, isRed) => {
    expect(isRedSuit(suit)).toBe(isRed);
  });

  it('provides readable suit names and symbols', () => {
    expect(SUIT_NAMES.hearts).toBe('Hearts');
    expect(SUIT_SYMBOLS.spades).toBe('♠');
  });

  it.each([
    [1, 'Ace', 'A'],
    [2, '2', '2'],
    [10, '10', '10'],
    [11, 'Jack', 'J'],
    [12, 'Queen', 'Q'],
    [13, 'King', 'K'],
  ])('labels rank %i', (rank, label, display) => {
    expect(getRankLabel(rank)).toBe(label);
    expect(getRankDisplay(rank)).toBe(display);
  });

  it('builds a card name', () => {
    expect(getCardName({ suit: 'spades', rank: 1 })).toBe('Ace of spades');
    expect(getCardName({ suit: 'hearts', rank: 10 })).toBe('10 of hearts');
  });

  it('creates a complete face-down deck', () => {
    const deck = createDeck();

    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((card) => card.id)).size).toBe(52);
    expect(deck.every((card) => !card.faceUp)).toBe(true);

    for (const suit of SUITS) {
      const suitCards = deck.filter((card) => card.suit === suit);
      expect(suitCards).toHaveLength(13);
      expect(suitCards.map((card) => card.rank).sort((a, b) => a - b)).toEqual([
        ...RANKS,
      ]);
    }
  });

  it('shuffles without mutating the source deck', () => {
    const deck = createDeck();
    const originalIds = deck.map((card) => card.id);
    const shuffled = shuffle(deck, () => 0);

    expect(shuffled).not.toBe(deck);
    expect(deck.map((card) => card.id)).toEqual(originalIds);
    expect(shuffled.map((card) => card.id).sort()).toEqual(
      [...originalIds].sort(),
    );
    expect(shuffled.map((card) => card.id)).not.toEqual(originalIds);
  });

  it('shuffles with the default random source', () => {
    const deck = createDeck();
    const shuffled = shuffle(deck);

    expect(shuffled).toHaveLength(52);
    expect(new Set(shuffled.map((card) => card.id)).size).toBe(52);
  });
});
