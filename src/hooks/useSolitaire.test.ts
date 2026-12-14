import { act, renderHook } from '@testing-library/react';
import type {
  Card as CardModel,
  Foundations,
  GameState,
  Suit,
} from 'src/types';
import { createGame } from 'src/utils/solitaire';

import { loadGame, saveGame, STORAGE_KEY, useSolitaire } from './useSolitaire';

function card(suit: Suit, rank: number, faceUp = true): CardModel {
  return {
    id: `${suit}-${String(rank)}`,
    suit,
    rank,
    faceUp,
  };
}

function emptyFoundations(): Foundations {
  return {
    clubs: [],
    diamonds: [],
    hearts: [],
    spades: [],
  };
}

function storedGame(state: GameState): string {
  return JSON.stringify({ version: 1, state });
}

function withState(
  state: GameState,
  patch: Partial<Record<string, unknown>>,
): Record<string, unknown> {
  return {
    version: 1,
    state: {
      ...state,
      ...patch,
    },
  };
}

function createMoveState(): GameState {
  const base = createGame(3, {
    gamesWon: 2,
    bestTimeSeconds: 45,
    fewestMoves: 100,
  });

  return {
    ...base,
    stock: [
      card('clubs', 2, false),
      card('clubs', 3, false),
      card('clubs', 4, false),
    ],
    tableau: [[card('spades', 1)], [], [], [], [], [], []],
  };
}

describe('game persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('creates a new game when nothing is stored', () => {
    const state = loadGame();

    expect(state.drawCount).toBe(3);
    expect(state.moves).toBe(0);
    expect(state.tableau.map((column) => column.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });

  it('creates a new game when reading storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    const state = loadGame();

    expect(state.drawCount).toBe(3);
    expect(state.moves).toBe(0);
  });

  it('creates a new game when stored JSON is invalid', () => {
    localStorage.setItem(STORAGE_KEY, '{not-json');

    const state = loadGame();

    expect(state.drawCount).toBe(3);
    expect(state.moves).toBe(0);
  });

  it('restores a valid stored game', () => {
    const saved = createGame(3, {
      gamesWon: 2,
      bestTimeSeconds: 45,
      fewestMoves: 100,
    });
    localStorage.setItem(STORAGE_KEY, storedGame(saved));

    expect(loadGame()).toEqual(saved);

    const wonState: GameState = {
      ...createGame(1, {
        gamesWon: 2,
        bestTimeSeconds: 45,
        fewestMoves: 100,
      }),
      status: 'won',
      startedAt: 1000,
      finishedAt: 61_000,
    };
    localStorage.setItem(STORAGE_KEY, storedGame(wonState));

    expect(loadGame()).toEqual(wonState);
  });

  it.each<{
    label: string;
    value: unknown;
  }>([
    { label: 'null', value: null },
    { label: 'a string', value: 'game' },
    { label: 'a missing version', value: {} },
    { label: 'a null state', value: { version: 1, state: null } },
  ])('rejects $label', ({ value }) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));

    const state = loadGame();

    expect(state.drawCount).toBe(3);
    expect(state.moves).toBe(0);
  });

  it.each<{
    label: string;
    patch: (state: GameState) => Record<string, unknown>;
  }>([
    {
      label: 'an invalid draw count',
      patch: (state) => withState(state, { drawCount: 2 }),
    },
    {
      label: 'a non-array stock',
      patch: (state) => withState(state, { stock: 'nope' }),
    },
    {
      label: 'a non-array waste',
      patch: (state) => withState(state, { waste: null }),
    },
    {
      label: 'a non-array tableau',
      patch: (state) => withState(state, { tableau: 'nope' }),
    },
    {
      label: 'a tableau without seven columns',
      patch: (state) => withState(state, { tableau: [] }),
    },
    {
      label: 'null foundations',
      patch: (state) => withState(state, { foundations: null }),
    },
    {
      label: 'foundations missing a suit',
      patch: (state) =>
        withState(state, {
          foundations: {
            ...emptyFoundations(),
            clubs: 'nope',
          },
        }),
    },
    {
      label: 'a non-numeric score',
      patch: (state) => withState(state, { score: '0' }),
    },
    {
      label: 'a non-numeric move count',
      patch: (state) => withState(state, { moves: '0' }),
    },
    {
      label: 'an invalid status',
      patch: (state) => withState(state, { status: 'paused' }),
    },
    {
      label: 'a non-numeric start time',
      patch: (state) => withState(state, { startedAt: '1000' }),
    },
    {
      label: 'a non-numeric finish time',
      patch: (state) => withState(state, { finishedAt: '2000' }),
    },
    {
      label: 'null stats',
      patch: (state) => withState(state, { stats: null }),
    },
    {
      label: 'stats without a numeric win count',
      patch: (state) =>
        withState(state, {
          stats: {
            gamesWon: '1',
            bestTimeSeconds: null,
            fewestMoves: null,
          },
        }),
    },
    {
      label: 'stats with an invalid best time',
      patch: (state) =>
        withState(state, {
          stats: {
            gamesWon: 1,
            bestTimeSeconds: 'fast',
            fewestMoves: null,
          },
        }),
    },
    {
      label: 'stats with an invalid fewest moves',
      patch: (state) =>
        withState(state, {
          stats: {
            gamesWon: 1,
            bestTimeSeconds: 10,
            fewestMoves: '10',
          },
        }),
    },
    {
      label: 'a non-array history',
      patch: (state) => withState(state, { history: 'nope' }),
    },
  ])('rejects stored state with $label', ({ patch }) => {
    const validState = createGame(3);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patch(validState)));

    const state = loadGame();

    expect(state.drawCount).toBe(3);
    expect(state.moves).toBe(0);
  });

  it('wraps the state with a version when saving', () => {
    const state = createGame(1);

    saveGame(state);

    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '');
    expect(stored).toEqual({ version: 1, state });
  });

  it('ignores storage write failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    expect(() => {
      saveGame(createGame());
    }).not.toThrow();
  });
});

describe('useSolitaire', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads a saved game and persists changes', () => {
    const saved: GameState = {
      ...createMoveState(),
      startedAt: 1000,
      finishedAt: 61_000,
    };
    localStorage.setItem(STORAGE_KEY, storedGame(saved));
    const { result } = renderHook(() => useSolitaire());

    expect(result.current.state).toEqual(saved);
    expect(result.current.elapsedSeconds).toBe(60);

    act(() => {
      result.current.draw();
    });

    expect(result.current.state.moves).toBe(1);
    expect(result.current.state.stock).toHaveLength(0);
    expect(result.current.state.waste).toEqual([
      card('clubs', 4),
      card('clubs', 3),
      card('clubs', 2),
    ]);

    const persisted = localStorage.getItem(STORAGE_KEY);
    expect(persisted).not.toBeNull();
    if (persisted) {
      const parsed = JSON.parse(persisted) as {
        version: number;
        state: GameState;
      };
      expect(parsed.version).toBe(1);
      expect(parsed.state.moves).toBe(1);
    }

    act(() => {
      result.current.move({ kind: 'tableau', index: 0 }, 0, {
        kind: 'foundation',
        suit: 'spades',
      });
    });

    expect(result.current.state.foundations.spades).toEqual([
      card('spades', 1),
    ]);
    expect(result.current.state.moves).toBe(2);

    act(() => {
      result.current.undo();
    });

    expect(result.current.state.foundations.spades).toEqual([]);
    expect(result.current.state.moves).toBe(1);

    act(() => {
      result.current.undo();
    });

    expect(result.current.state.moves).toBe(0);
    expect(result.current.state.waste).toEqual([]);

    act(() => {
      result.current.newGame(1);
    });

    expect(result.current.state.drawCount).toBe(1);
    expect(result.current.state.tableau.map((column) => column.length)).toEqual(
      [1, 2, 3, 4, 5, 6, 7],
    );
    expect(result.current.state.stats).toEqual(saved.stats);
  });
});
