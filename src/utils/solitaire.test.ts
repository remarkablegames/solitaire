import type {
  AutoFinishMove,
  Card,
  FoundationPile,
  Foundations,
  GameState,
  LifetimeStats,
  Suit,
} from 'src/types';

import { RANKS } from './deck';
import {
  autoFinish,
  canAutoFinish,
  canMove,
  canStackOnFoundation,
  canStackOnTableau,
  createGame,
  draw,
  gameReducer,
  getAutoFinishMoves,
  getFoundationMove,
  getPickUpCards,
  isWon,
  move,
  undo,
} from './solitaire';

function card(suit: Suit, rank: number, faceUp = true): Card {
  return {
    id: `${suit}-${String(rank)}`,
    suit,
    rank,
    faceUp,
  };
}

function pile(suit: Suit | null, cards: Card[] = []): FoundationPile {
  return { suit, cards };
}

function emptyFoundations(): Foundations {
  return [pile(null), pile(null), pile(null), pile(null)];
}

function createTestState(overrides: Partial<GameState> = {}): GameState {
  return {
    drawCount: 3,
    stock: [],
    waste: [],
    foundations: emptyFoundations(),
    tableau: [[], [], [], [], [], [], []],
    score: 0,
    moves: 0,
    status: 'playing',
    startedAt: null,
    finishedAt: null,
    stats: {
      gamesWon: 0,
      bestTimeSeconds: null,
      fewestMoves: null,
    },
    history: [],
    ...overrides,
  };
}

function fullSuit(suit: Suit): Card[] {
  return RANKS.map((rank) => card(suit, rank));
}

function nearWinState(
  stats?: LifetimeStats,
  startedAt: number | null = 1000,
): GameState {
  return createTestState({
    foundations: [
      pile('clubs', fullSuit('clubs')),
      pile('diamonds', fullSuit('diamonds')),
      pile('hearts', fullSuit('hearts')),
      pile('spades', fullSuit('spades').slice(0, 12)),
    ],
    tableau: [[card('spades', 13)], [], [], [], [], [], []],
    moves: 20,
    startedAt,
    stats: stats ?? {
      gamesWon: 0,
      bestTimeSeconds: null,
      fewestMoves: null,
    },
  });
}

describe('stacking rules', () => {
  it('allows descending alternating colors on the tableau', () => {
    const redSeven = card('hearts', 7);

    expect(canStackOnTableau(card('spades', 6), redSeven)).toBe(true);
    expect(canStackOnTableau(card('diamonds', 6), redSeven)).toBe(false);
    expect(canStackOnTableau(card('spades', 8), redSeven)).toBe(false);
  });

  it('allows only kings on an empty tableau column', () => {
    expect(canStackOnTableau(card('spades', 13), undefined)).toBe(true);
    expect(canStackOnTableau(card('hearts', 12), undefined)).toBe(false);
  });

  it('builds foundations from ace to king in one suit', () => {
    expect(canStackOnFoundation(card('hearts', 1), [])).toBe(true);
    expect(canStackOnFoundation(card('hearts', 2), [])).toBe(false);
    expect(canStackOnFoundation(card('hearts', 2), [card('hearts', 1)])).toBe(
      true,
    );
    expect(canStackOnFoundation(card('spades', 2), [card('hearts', 1)])).toBe(
      false,
    );
    expect(canStackOnFoundation(card('hearts', 3), [card('hearts', 1)])).toBe(
      false,
    );
  });
});

describe('getPickUpCards', () => {
  const state = createTestState({
    waste: [card('hearts', 2), card('hearts', 3)],
    foundations: [
      pile('hearts', [card('hearts', 1)]),
      pile(null),
      pile(null),
      pile(null),
    ],
    tableau: [
      [card('clubs', 9, false), card('spades', 5), card('hearts', 4)],
      ...Array.from({ length: 6 }, () => []),
    ],
  });

  it('picks only the top waste card', () => {
    expect(getPickUpCards(state, { kind: 'waste' }, 1)).toEqual([
      card('hearts', 3),
    ]);
    expect(getPickUpCards(state, { kind: 'waste' }, 0)).toEqual([]);
    expect(getPickUpCards(state, { kind: 'waste' }, -1)).toEqual([]);
    expect(getPickUpCards(createTestState(), { kind: 'waste' }, -1)).toEqual(
      [],
    );
  });

  it('picks only the top foundation card', () => {
    expect(getPickUpCards(state, { kind: 'foundation', index: 0 }, 0)).toEqual([
      card('hearts', 1),
    ]);
    expect(getPickUpCards(state, { kind: 'foundation', index: 0 }, 1)).toEqual(
      [],
    );
    expect(getPickUpCards(state, { kind: 'foundation', index: 1 }, -1)).toEqual(
      [],
    );
    expect(getPickUpCards(state, { kind: 'foundation', index: 9 }, 0)).toEqual(
      [],
    );
  });

  it('picks a face-up run and rejects face-down or missing cards', () => {
    expect(getPickUpCards(state, { kind: 'tableau', index: 0 }, 1)).toEqual([
      card('spades', 5),
      card('hearts', 4),
    ]);
    expect(getPickUpCards(state, { kind: 'tableau', index: 0 }, 0)).toEqual([]);
    expect(getPickUpCards(state, { kind: 'tableau', index: 0 }, 2)).toEqual([
      card('hearts', 4),
    ]);
    expect(getPickUpCards(state, { kind: 'tableau', index: 0 }, 5)).toEqual([]);
    expect(getPickUpCards(state, { kind: 'tableau', index: 1 }, 0)).toEqual([]);
  });
});

describe('canMove', () => {
  const state = createTestState({
    waste: [card('clubs', 2), card('hearts', 2)],
    foundations: [
      pile('hearts', [card('hearts', 1)]),
      pile('spades', [card('spades', 1), card('spades', 2)]),
      pile(null),
      pile(null),
    ],
    tableau: [
      [card('hearts', 8)],
      [card('diamonds', 4, false), card('spades', 7), card('hearts', 6)],
      [card('hearts', 7)],
      [],
      [card('diamonds', 9)],
      [card('spades', 13)],
      [card('hearts', 3)],
    ],
  });

  it('moves runs onto alternating descending cards', () => {
    expect(
      canMove(state, { kind: 'tableau', index: 1 }, 1, {
        kind: 'tableau',
        index: 0,
      }),
    ).toBe(true);
    expect(
      canMove(state, { kind: 'tableau', index: 1 }, 1, {
        kind: 'tableau',
        index: 2,
      }),
    ).toBe(false);
  });

  it('rejects face-down cards, same-column moves, and bad targets', () => {
    expect(
      canMove(state, { kind: 'tableau', index: 1 }, 0, {
        kind: 'tableau',
        index: 0,
      }),
    ).toBe(false);
    expect(
      canMove(state, { kind: 'tableau', index: 1 }, 1, {
        kind: 'tableau',
        index: 1,
      }),
    ).toBe(false);
    expect(
      canMove(state, { kind: 'tableau', index: 0 }, 0, {
        kind: 'tableau',
        index: 3,
      }),
    ).toBe(false);
  });

  it('moves kings to empty columns only', () => {
    expect(
      canMove(state, { kind: 'tableau', index: 5 }, 0, {
        kind: 'tableau',
        index: 3,
      }),
    ).toBe(true);
    expect(
      canMove(state, { kind: 'tableau', index: 5 }, 0, {
        kind: 'tableau',
        index: 0,
      }),
    ).toBe(false);
  });

  it('moves single cards to matching foundations', () => {
    expect(
      canMove(state, { kind: 'waste' }, 1, {
        kind: 'foundation',
        index: 0,
      }),
    ).toBe(true);
    expect(
      canMove(state, { kind: 'waste' }, 1, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
    expect(
      canMove(state, { kind: 'tableau', index: 1 }, 1, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
    expect(
      canMove(state, { kind: 'foundation', index: 1 }, 1, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
    expect(
      canMove(state, { kind: 'foundation', index: 1 }, -1, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
  });

  it('lets aces claim unassigned slots and blocks duplicate suits', () => {
    const unassigned = createTestState({
      waste: [card('diamonds', 1)],
    });
    expect(
      canMove(unassigned, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 2,
      }),
    ).toBe(true);
    expect(
      canMove(unassigned, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 9,
      }),
    ).toBe(false);

    const nonAce = createTestState({
      waste: [card('diamonds', 2)],
    });
    expect(
      canMove(nonAce, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 0,
      }),
    ).toBe(false);

    const duplicate = createTestState({
      waste: [card('hearts', 1)],
      foundations: [pile('hearts'), pile(null), pile(null), pile(null)],
    });
    expect(
      canMove(duplicate, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 0,
      }),
    ).toBe(true);
    expect(
      canMove(duplicate, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
  });

  it('builds assigned foundations by suit and rank', () => {
    const build = createTestState({
      waste: [card('spades', 3)],
      foundations: [
        pile('spades', [card('spades', 1), card('spades', 2)]),
        pile(null),
        pile(null),
        pile(null),
      ],
    });
    expect(
      canMove(build, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 0,
      }),
    ).toBe(true);

    const wrongSuit = createTestState({
      waste: [card('hearts', 3)],
      foundations: [
        pile('spades', [card('spades', 1), card('spades', 2)]),
        pile(null),
        pile(null),
        pile(null),
      ],
    });
    expect(
      canMove(wrongSuit, { kind: 'waste' }, 0, {
        kind: 'foundation',
        index: 0,
      }),
    ).toBe(false);
  });

  it('lets a lone ace relocate to another foundation slot', () => {
    const state = createTestState({
      foundations: [
        pile('hearts', [card('hearts', 1)]),
        pile('spades'),
        pile(null),
        pile(null),
      ],
    });

    expect(
      canMove(state, { kind: 'foundation', index: 0 }, 0, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(true);
    expect(
      canMove(state, { kind: 'foundation', index: 0 }, 0, {
        kind: 'foundation',
        index: 2,
      }),
    ).toBe(true);

    const built = createTestState({
      foundations: [
        pile('hearts', [card('hearts', 1), card('hearts', 2)]),
        pile(null),
        pile(null),
        pile(null),
      ],
    });

    expect(
      canMove(built, { kind: 'foundation', index: 0 }, 0, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
    expect(
      canMove(built, { kind: 'foundation', index: 0 }, 1, {
        kind: 'foundation',
        index: 1,
      }),
    ).toBe(false);
  });

  it('moves foundation cards back to the tableau', () => {
    expect(
      canMove(state, { kind: 'foundation', index: 1 }, 1, {
        kind: 'tableau',
        index: 6,
      }),
    ).toBe(true);
    expect(
      canMove(state, { kind: 'waste' }, 0, { kind: 'tableau', index: 6 }),
    ).toBe(false);
  });
});

describe('getFoundationMove', () => {
  const state = createTestState({
    waste: [card('hearts', 1), card('spades', 2)],
    foundations: [
      pile(null),
      pile('spades', [card('spades', 1)]),
      pile(null),
      pile(null),
    ],
    tableau: [
      [card('spades', 4), card('spades', 3)],
      ...Array.from({ length: 6 }, () => []),
    ],
  });

  it('finds a foundation destination for a single playable card', () => {
    expect(getFoundationMove(state, { kind: 'waste' }, 1)).toEqual({
      kind: 'foundation',
      index: 1,
    });
    expect(getFoundationMove(state, { kind: 'waste' }, 0)).toBeNull();
  });

  it('assigns an unassigned ace to the first available slot', () => {
    const unassigned = createTestState({
      waste: [card('hearts', 1)],
      foundations: [pile('spades'), pile(null), pile(null), pile(null)],
    });

    expect(getFoundationMove(unassigned, { kind: 'waste' }, 0)).toEqual({
      kind: 'foundation',
      index: 1,
    });
  });

  it('rejects cards that cannot claim or build on a foundation', () => {
    const unassignedNonAce = createTestState({
      waste: [card('hearts', 2)],
    });
    expect(
      getFoundationMove(unassignedNonAce, { kind: 'waste' }, 0),
    ).toBeNull();

    const noOpenSlot = createTestState({
      waste: [card('hearts', 1)],
      foundations: [
        pile('clubs'),
        pile('diamonds'),
        pile('spades'),
        pile('spades'),
      ],
    });
    expect(getFoundationMove(noOpenSlot, { kind: 'waste' }, 0)).toBeNull();
  });

  it('rejects runs, foundation sources, and missing cards', () => {
    expect(
      getFoundationMove(state, { kind: 'tableau', index: 0 }, 0),
    ).toBeNull();
    expect(
      getFoundationMove(state, { kind: 'foundation', index: 1 }, 0),
    ).toBeNull();
    expect(
      getFoundationMove(state, { kind: 'tableau', index: 0 }, 2),
    ).toBeNull();
  });
});

describe('createGame', () => {
  it('deals a classic draw-one game with default options', () => {
    const game = createGame();

    expect(game.drawCount).toBe(1);
    expect(game.tableau.map((column) => column.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(game.stock).toHaveLength(24);
    expect(game.waste).toEqual([]);
    expect(game.foundations).toEqual(emptyFoundations());
    expect(game.score).toBe(0);
    expect(game.moves).toBe(0);
    expect(game.status).toBe('playing');
    expect(game.startedAt).toBeNull();
    expect(game.finishedAt).toBeNull();
    expect(game.history).toEqual([]);
    expect(game.stats).toEqual({
      gamesWon: 0,
      bestTimeSeconds: null,
      fewestMoves: null,
    });

    const allCards = [...game.stock, ...game.tableau.flat()];
    expect(allCards).toHaveLength(52);
    expect(new Set(allCards.map((item) => item.id)).size).toBe(52);

    for (const column of game.tableau) {
      column.forEach((item, index) => {
        expect(item.faceUp).toBe(index === column.length - 1);
      });
    }
    expect(game.stock.every((item) => !item.faceUp)).toBe(true);
  });

  it('honours the draw count, stats, and random source', () => {
    const stats: LifetimeStats = {
      gamesWon: 4,
      bestTimeSeconds: 42,
      fewestMoves: 80,
    };
    const game = createGame(1, stats, () => 0.5);

    expect(game.drawCount).toBe(1);
    expect(game.stats).toBe(stats);
    expect(game.tableau.map((column) => column.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });
});

describe('isWon', () => {
  it('requires all four foundations to be complete', () => {
    const foundations = emptyFoundations();

    expect(isWon(foundations)).toBe(false);
    expect(
      isWon([
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades').slice(0, 12)),
      ]),
    ).toBe(false);
    expect(
      isWon([
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades')),
      ]),
    ).toBe(true);
  });
});

describe('move', () => {
  it('moves a tableau run, flips the exposed card, and records history', () => {
    const hidden = card('clubs', 9, false);
    const moving = card('spades', 7);
    const target = card('hearts', 8);
    const state = createTestState({
      tableau: [[hidden, moving], [target], [], [], [], [], []],
    });
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      1,
      { kind: 'tableau', index: 1 },
      1000,
    );

    expect(next.tableau[0]).toEqual([{ ...hidden, faceUp: true }]);
    expect(next.tableau[1]).toEqual([target, moving]);
    expect(next.score).toBe(5);
    expect(next.moves).toBe(1);
    expect(next.startedAt).toBe(1000);
    expect(next.history).toHaveLength(1);
    expect(state.tableau[0][0].faceUp).toBe(false);
  });

  it('does not award a flip bonus when no card is revealed', () => {
    const state = createTestState({
      tableau: [
        [card('hearts', 8), card('spades', 7)],
        [card('diamonds', 8)],
        [],
        [],
        [],
        [],
        [],
      ],
      startedAt: 500,
      score: 12,
    });
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      1,
      { kind: 'tableau', index: 1 },
      1000,
    );

    expect(next.score).toBe(12);
    expect(next.startedAt).toBe(500);
    expect(next.tableau[0]).toEqual([card('hearts', 8)]);
    expect(next.tableau[1]).toEqual([card('diamonds', 8), card('spades', 7)]);
  });

  it('scores waste to tableau moves', () => {
    const state = createTestState({
      waste: [card('clubs', 9), card('spades', 7)],
      tableau: [[card('hearts', 8)], [], [], [], [], [], []],
    });
    const next = move(
      state,
      { kind: 'waste' },
      1,
      { kind: 'tableau', index: 0 },
      2000,
    );

    expect(next.waste).toEqual([card('clubs', 9)]);
    expect(next.tableau[0]).toEqual([card('hearts', 8), card('spades', 7)]);
    expect(next.score).toBe(5);
    expect(next.moves).toBe(1);
    expect(next.startedAt).toBe(2000);
  });

  it('scores tableau to foundation moves', () => {
    const state = createTestState({
      tableau: [[card('spades', 1)], [], [], [], [], [], []],
    });
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 0 },
      3000,
    );

    expect(next.tableau[0]).toEqual([]);
    expect(next.foundations[0]).toEqual(pile('spades', [card('spades', 1)]));
    expect(next.score).toBe(10);
    expect(next.status).toBe('playing');
    expect(next.startedAt).toBe(3000);
  });

  it('scores waste to foundation moves', () => {
    const state = createTestState({
      waste: [card('hearts', 1)],
    });
    const next = move(
      state,
      { kind: 'waste' },
      0,
      { kind: 'foundation', index: 2 },
      4000,
    );

    expect(next.waste).toEqual([]);
    expect(next.foundations[2]).toEqual(pile('hearts', [card('hearts', 1)]));
    expect(next.score).toBe(10);
  });

  it('penalises moving foundation cards back to the tableau', () => {
    const state = createTestState({
      foundations: [
        pile('spades', [card('spades', 1), card('spades', 2)]),
        pile(null),
        pile(null),
        pile(null),
      ],
      tableau: [[card('hearts', 3)], [], [], [], [], [], []],
      score: 20,
    });
    const next = move(
      state,
      { kind: 'foundation', index: 0 },
      1,
      { kind: 'tableau', index: 0 },
      5000,
    );

    expect(next.foundations[0]).toEqual(pile('spades', [card('spades', 1)]));
    expect(next.tableau[0]).toEqual([card('hearts', 3), card('spades', 2)]);
    expect(next.score).toBe(5);
  });

  it('relocates a lone ace between foundation slots without scoring', () => {
    const state = createTestState({
      foundations: [
        pile('hearts', [card('hearts', 1)]),
        pile('spades'),
        pile(null),
        pile(null),
      ],
      score: 20,
    });

    const swapped = move(
      state,
      { kind: 'foundation', index: 0 },
      0,
      { kind: 'foundation', index: 1 },
      6000,
    );

    expect(swapped.foundations[0]).toEqual(pile('spades'));
    expect(swapped.foundations[1]).toEqual(pile('hearts', [card('hearts', 1)]));
    expect(swapped.score).toBe(20);
    expect(swapped.moves).toBe(1);
    expect(swapped.history).toHaveLength(1);

    const restored = undo(swapped);

    expect(restored.foundations).toEqual(state.foundations);
    expect(restored.score).toBe(20);

    const claimed = move(
      state,
      { kind: 'foundation', index: 0 },
      0,
      { kind: 'foundation', index: 2 },
      7000,
    );

    expect(claimed.foundations[0]).toEqual(pile(null));
    expect(claimed.foundations[2]).toEqual(pile('hearts', [card('hearts', 1)]));
  });

  it('never lets the score drop below zero', () => {
    const state = createTestState({
      foundations: [
        pile('spades', [card('spades', 1), card('spades', 2)]),
        pile(null),
        pile(null),
        pile(null),
      ],
      tableau: [[card('hearts', 3)], [], [], [], [], [], []],
      score: 10,
    });
    const next = move(
      state,
      { kind: 'foundation', index: 0 },
      1,
      { kind: 'tableau', index: 0 },
      5000,
    );

    expect(next.score).toBe(0);
  });

  it('ignores invalid moves', () => {
    const state = createTestState({
      tableau: [[card('hearts', 8)], [], [], [], [], [], []],
    });
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'tableau', index: 1 },
      1000,
    );

    expect(next).toBe(state);
  });

  it('wins the game and records lifetime stats', () => {
    const state = nearWinState();
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 3 },
      11000,
    );

    expect(next.status).toBe('won');
    expect(next.finishedAt).toBe(11000);
    expect(next.foundations[3].cards).toHaveLength(13);
    expect(next.stats).toEqual({
      gamesWon: 1,
      bestTimeSeconds: 10,
      fewestMoves: 21,
    });
    expect(next.history).toHaveLength(1);
  });

  it('keeps the better best time and fewest moves on later wins', () => {
    const state = nearWinState(
      {
        gamesWon: 2,
        bestTimeSeconds: 5,
        fewestMoves: 30,
      },
      1000,
    );
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 3 },
      11000,
    );

    expect(next.stats).toEqual({
      gamesWon: 3,
      bestTimeSeconds: 5,
      fewestMoves: 21,
    });
  });

  it('updates best time and clamps a negative elapsed time', () => {
    const faster = nearWinState(
      {
        gamesWon: 1,
        bestTimeSeconds: 100,
        fewestMoves: 5,
      },
      1000,
    );
    const fasterNext = move(
      faster,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 3 },
      11000,
    );
    expect(fasterNext.stats).toEqual({
      gamesWon: 2,
      bestTimeSeconds: 10,
      fewestMoves: 5,
    });

    const oddClock = nearWinState(
      {
        gamesWon: 1,
        bestTimeSeconds: 20,
        fewestMoves: 5,
      },
      20000,
    );
    const oddNext = move(
      oddClock,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 3 },
      11000,
    );
    expect(oddNext.stats).toEqual({
      gamesWon: 2,
      bestTimeSeconds: 0,
      fewestMoves: 5,
    });
  });
});

describe('draw', () => {
  it('draws three cards face up from the stock', () => {
    const stock = [
      card('hearts', 1, false),
      card('hearts', 2, false),
      card('hearts', 3, false),
      card('hearts', 4, false),
    ];
    const state = createTestState({ stock });
    const next = draw(state, 1000);

    expect(next.stock).toEqual([card('hearts', 1, false)]);
    expect(next.waste).toEqual([
      card('hearts', 4),
      card('hearts', 3),
      card('hearts', 2),
    ]);
    expect(next.moves).toBe(1);
    expect(next.startedAt).toBe(1000);
    expect(next.history).toHaveLength(1);
  });

  it('draws one card when configured for draw one', () => {
    const state = createTestState({
      drawCount: 1,
      stock: [card('spades', 2, false), card('spades', 3, false)],
      startedAt: 500,
    });
    const next = draw(state, 1000);

    expect(next.stock).toEqual([card('spades', 2, false)]);
    expect(next.waste).toEqual([card('spades', 3)]);
    expect(next.startedAt).toBe(500);
  });

  it('draws fewer than three cards when the stock is short', () => {
    const state = createTestState({
      stock: [card('clubs', 2, false), card('clubs', 3, false)],
    });
    const next = draw(state, 1000);

    expect(next.stock).toEqual([]);
    expect(next.waste).toEqual([card('clubs', 3), card('clubs', 2)]);
  });

  it('recycles the waste pile back into the stock', () => {
    const state = createTestState({
      waste: [card('clubs', 2), card('clubs', 3), card('clubs', 4)],
      score: 150,
    });
    const next = draw(state, 2000);

    expect(next.stock).toEqual([
      card('clubs', 4, false),
      card('clubs', 3, false),
      card('clubs', 2, false),
    ]);
    expect(next.waste).toEqual([]);
    expect(next.score).toBe(50);
    expect(next.moves).toBe(1);
    expect(next.startedAt).toBe(2000);
    expect(next.history).toHaveLength(1);
  });

  it('clamps the recycle penalty at zero', () => {
    const state = createTestState({
      waste: [card('clubs', 2)],
      score: 40,
    });
    const next = draw(state, 1000);

    expect(next.score).toBe(0);
  });

  it('does nothing when stock and waste are empty', () => {
    const state = createTestState();
    expect(draw(state, 1000)).toBe(state);
  });
});

describe('undo', () => {
  it('does nothing without history', () => {
    const state = createTestState();
    expect(undo(state)).toBe(state);
  });

  it('restores the previous board and keeps the draw count', () => {
    const state = createTestState({
      drawCount: 1,
      stock: [card('hearts', 2, false), card('hearts', 3, false)],
    });
    const drawn = draw(state, 1000);
    const restored = undo(drawn);

    expect(restored).toEqual(state);
    expect(restored.drawCount).toBe(1);
    expect(restored.history).toEqual([]);
  });

  it('rolls back a win and its stats', () => {
    const state = nearWinState();
    const won = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 3 },
      11000,
    );
    const restored = undo(won);

    expect(restored.status).toBe('playing');
    expect(restored.finishedAt).toBeNull();
    expect(restored.stats).toEqual(state.stats);
    expect(restored.history).toHaveLength(0);
    expect(restored.foundations[3].cards).toHaveLength(12);
  });

  it('restores unassigned foundation slots after undoing an ace', () => {
    const state = createTestState({
      tableau: [[card('hearts', 1)], [], [], [], [], [], []],
    });
    const next = move(
      state,
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 1 },
      1000,
    );

    expect(next.foundations[1]).toEqual(pile('hearts', [card('hearts', 1)]));

    const restored = undo(next);

    expect(restored.foundations[1]).toEqual(pile(null));
  });
});

describe('auto finish', () => {
  function wasteFinishState(): GameState {
    return createTestState({
      waste: [card('spades', 13)],
      foundations: [
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades').slice(0, 12)),
      ],
      startedAt: 1000,
    });
  }

  it('flies the waste top home first', () => {
    const state = wasteFinishState();

    expect(getAutoFinishMoves(state)).toEqual([
      {
        source: { kind: 'waste' },
        cardIndex: 0,
        destination: { kind: 'foundation', index: 3 },
      },
    ]);
    expect(canAutoFinish(state)).toBe(true);

    const finished = autoFinish(state, getAutoFinishMoves(state) ?? [], 11_000);

    expect(finished.status).toBe('won');
    expect(finished.moves).toBe(1);
    expect(finished.score).toBe(10);
    expect(finished.finishedAt).toBe(11_000);
    expect(finished.history).toHaveLength(1);
    expect(finished.stats).toEqual({
      gamesWon: 1,
      bestTimeSeconds: 10,
      fewestMoves: 1,
    });
  });

  it('cascades through the tableau and back to the waste', () => {
    const state = createTestState({
      foundations: [
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', [card('hearts', 1)]),
        pile('spades', fullSuit('spades')),
      ],
      tableau: [
        [...fullSuit('hearts').slice(3).reverse(), card('hearts', 2)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
      waste: [card('hearts', 3)],
      startedAt: 1000,
    });
    const moves = getAutoFinishMoves(state);

    expect(moves).toHaveLength(12);
    expect(moves?.[0]).toEqual({
      source: { kind: 'tableau', index: 0 },
      cardIndex: 10,
      destination: { kind: 'foundation', index: 2 },
    });
    expect(moves?.[1]).toEqual({
      source: { kind: 'waste' },
      cardIndex: 0,
      destination: { kind: 'foundation', index: 2 },
    });

    const finished = autoFinish(state, moves ?? [], 11_000);

    expect(finished.status).toBe('won');
    expect(finished.moves).toBe(12);
    expect(finished.score).toBe(120);
    expect(finished.history).toHaveLength(1);
    expect(finished.stats.fewestMoves).toBe(12);
  });

  it('awards flip bonuses while clearing the board', () => {
    const state = createTestState({
      foundations: [
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades').slice(0, 11)),
      ],
      tableau: [
        [card('spades', 13, false), card('spades', 12)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
      startedAt: 1000,
    });
    const moves = getAutoFinishMoves(state);

    expect(moves).toHaveLength(2);

    const finished = autoFinish(state, moves ?? [], 5000);

    expect(finished.status).toBe('won');
    expect(finished.moves).toBe(2);
    expect(finished.score).toBe(25);
  });

  it('refuses to finish with a stock or a won game', () => {
    const state = wasteFinishState();
    const withStock = {
      ...state,
      stock: [card('clubs', 2, false)],
    };

    expect(getAutoFinishMoves(withStock)).toBeNull();
    expect(getAutoFinishMoves({ ...state, status: 'won' })).toBeNull();
    expect(canAutoFinish(withStock)).toBe(false);
  });

  it('needs a legal plan that clears every card', () => {
    const blocked = createTestState({
      tableau: [[card('hearts', 5)], [], [], [], [], [], []],
    });
    const partial = createTestState({
      foundations: [
        pile('clubs', [card('clubs', 1)]),
        pile(null),
        pile(null),
        pile(null),
      ],
      tableau: [[card('clubs', 2)], [], [], [], [], [], []],
    });

    expect(getAutoFinishMoves(blocked)).toBeNull();
    expect(getAutoFinishMoves(partial)).toBeNull();
    expect(canAutoFinish(blocked)).toBe(false);
    expect(canAutoFinish(partial)).toBe(false);
  });

  it('skips invalid moves and snapshots only the first successful one', () => {
    const state = wasteFinishState();
    const invalid: AutoFinishMove = {
      source: { kind: 'waste' },
      cardIndex: 5,
      destination: { kind: 'foundation', index: 3 },
    };

    const finished = autoFinish(
      state,
      [invalid, ...(getAutoFinishMoves(state) ?? [])],
      11_000,
    );

    expect(finished.status).toBe('won');
    expect(finished.moves).toBe(1);
    expect(finished.history).toHaveLength(1);
  });
});

describe('gameReducer', () => {
  it('starts a new game', () => {
    const state = createTestState();
    const replacement = createTestState({ score: 42 });

    expect(gameReducer(state, { type: 'new-game', state: replacement })).toBe(
      replacement,
    );
  });

  it('handles draw, move, and undo actions', () => {
    const state = createTestState({
      stock: [card('hearts', 2, false)],
      tableau: [[card('spades', 1)], [], [], [], [], [], []],
    });
    const drawn = gameReducer(state, { type: 'draw', now: 1000 });
    expect(drawn.waste).toEqual([card('hearts', 2)]);

    const moved = gameReducer(drawn, {
      type: 'move',
      source: { kind: 'tableau', index: 0 },
      cardIndex: 0,
      destination: { kind: 'foundation', index: 0 },
      now: 2000,
    });
    expect(moved.foundations[0]).toEqual(pile('spades', [card('spades', 1)]));
    expect(moved.moves).toBe(2);

    expect(gameReducer(moved, { type: 'undo' })).toEqual(drawn);
  });

  it('applies an auto finish action', () => {
    const state = createTestState({
      waste: [card('spades', 13)],
      foundations: [
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades').slice(0, 12)),
      ],
    });
    const moves = getAutoFinishMoves(state) ?? [];

    const finished = gameReducer(state, {
      type: 'auto-finish',
      moves,
      now: 5000,
    });

    expect(finished.status).toBe('won');
    expect(finished.moves).toBe(1);
    expect(finished.history).toHaveLength(1);
  });

  it('can skip history for a move', () => {
    const state = createTestState({
      tableau: [[card('spades', 1)], [], [], [], [], [], []],
    });

    const moved = gameReducer(state, {
      type: 'move',
      source: { kind: 'tableau', index: 0 },
      cardIndex: 0,
      destination: { kind: 'foundation', index: 0 },
      now: 1000,
      recordHistory: false,
    });

    expect(moved.foundations[0]).toEqual(pile('spades', [card('spades', 1)]));
    expect(moved.history).toEqual([]);
  });
});
