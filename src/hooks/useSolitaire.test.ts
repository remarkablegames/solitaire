import { act, renderHook } from '@testing-library/react';
import { DEFAULT_SETTINGS } from 'src/constants';
import type {
  Card as CardModel,
  FoundationPile,
  Foundations,
  GameState,
  Settings,
  Suit,
} from 'src/types';
import { createGame } from 'src/utils';

import {
  loadGame,
  loadSettings,
  saveGame,
  STORAGE_KEY,
  useSolitaire,
} from './useSolitaire';

function card(suit: Suit, rank: number, faceUp = true): CardModel {
  return {
    id: `${suit}-${String(rank)}`,
    suit,
    rank,
    faceUp,
  };
}

function pile(suit: Suit | null, cards: CardModel[] = []): FoundationPile {
  return { suit, cards };
}

function emptyFoundations(): Foundations {
  return [pile(null), pile(null), pile(null), pile(null)];
}

function storedGame(
  state: GameState,
  settings: Settings = DEFAULT_SETTINGS,
): string {
  return JSON.stringify({ version: 1, state, settings });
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
    settings: DEFAULT_SETTINGS,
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

    expect(state.drawCount).toBe(1);
    expect(state.moves).toBe(0);
    expect(state.tableau.map((column) => column.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('creates a new game when reading storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });

    const state = loadGame();

    expect(state.drawCount).toBe(1);
    expect(state.moves).toBe(0);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('creates a new game when stored JSON is invalid', () => {
    localStorage.setItem(STORAGE_KEY, '{not-json');

    const state = loadGame();

    expect(state.drawCount).toBe(1);
    expect(state.moves).toBe(0);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('restores a valid stored game and settings', () => {
    const saved = createGame(3, {
      gamesWon: 2,
      bestTimeSeconds: 45,
      fewestMoves: 100,
    });
    const savedSettings: Settings = {
      sound: { enabled: false, volume: 0.2 },
      music: { enabled: true, volume: 0.8 },
    };
    localStorage.setItem(STORAGE_KEY, storedGame(saved, savedSettings));

    expect(loadGame()).toEqual(saved);
    expect(loadSettings()).toEqual(savedSettings);

    const wonState: GameState = {
      ...createGame(1, {
        gamesWon: 2,
        bestTimeSeconds: 45,
        fewestMoves: 100,
      }),
      status: 'won',
      elapsedSeconds: 60,
    };
    localStorage.setItem(STORAGE_KEY, storedGame(wonState));

    expect(loadGame()).toEqual(wonState);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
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

    expect(state.drawCount).toBe(1);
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
      label: 'a foundation list without four slots',
      patch: (state) => withState(state, { foundations: [] }),
    },
    {
      label: 'a non-object foundation slot',
      patch: (state) =>
        withState(state, {
          foundations: [null, ...emptyFoundations().slice(0, 3)],
        }),
    },
    {
      label: 'an invalid foundation suit',
      patch: (state) =>
        withState(state, {
          foundations: [
            { suit: 'joker', cards: [] },
            ...emptyFoundations().slice(0, 3),
          ],
        }),
    },
    {
      label: 'foundation cards that are not an array',
      patch: (state) =>
        withState(state, {
          foundations: [
            { suit: null, cards: 'nope' },
            ...emptyFoundations().slice(0, 3),
          ],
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
      label: 'a non-numeric elapsed time',
      patch: (state) => withState(state, { elapsedSeconds: '60' }),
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
    {
      label: 'a history entry that is not a snapshot',
      patch: (state) => withState(state, { history: [null] }),
    },
    {
      label: 'a history entry without snapshot fields',
      patch: (state) => withState(state, { history: [{}] }),
    },
    {
      label: 'a history entry with invalid foundations',
      patch: (state) =>
        withState(state, {
          history: [
            {
              stock: [],
              waste: [],
              foundations: null,
              tableau: [[], [], [], [], [], [], []],
              score: 0,
              moves: 0,
              elapsedSeconds: 0,
              status: 'playing',
              stats: {
                gamesWon: 0,
                bestTimeSeconds: null,
                fewestMoves: null,
              },
            },
          ],
        }),
    },
  ])('rejects stored state with $label', ({ patch }) => {
    const validState = createGame(3);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patch(validState)));

    const state = loadGame();

    expect(state.drawCount).toBe(1);
    expect(state.moves).toBe(0);
  });

  it.each<{
    label: string;
    settings: unknown;
  }>([
    { label: 'null settings', settings: null },
    { label: 'missing settings', settings: undefined },
    {
      label: 'null sound settings',
      settings: { sound: null, music: DEFAULT_SETTINGS.music },
    },
    {
      label: 'a non-boolean sound enabled flag',
      settings: {
        sound: { enabled: 'yes', volume: 0.5 },
        music: DEFAULT_SETTINGS.music,
      },
    },
    {
      label: 'a non-numeric sound volume',
      settings: {
        sound: { enabled: true, volume: '0.5' },
        music: DEFAULT_SETTINGS.music,
      },
    },
    {
      label: 'null music settings',
      settings: { sound: DEFAULT_SETTINGS.sound, music: null },
    },
    {
      label: 'a non-boolean music enabled flag',
      settings: {
        sound: DEFAULT_SETTINGS.sound,
        music: { enabled: 1, volume: 0.5 },
      },
    },
    {
      label: 'a non-numeric music volume',
      settings: {
        sound: DEFAULT_SETTINGS.sound,
        music: { enabled: true, volume: null },
      },
    },
  ])('rejects $label', ({ settings }) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: createGame(3), settings }),
    );

    expect(loadGame()).toMatchObject({ drawCount: 1, moves: 0 });
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('wraps the state and settings with a version when saving', () => {
    const state = createGame(1);
    const settings: Settings = {
      sound: { enabled: false, volume: 0.25 },
      music: { enabled: true, volume: 0.75 },
    };

    saveGame(state, settings);

    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '');
    expect(stored).toEqual({ version: 1, state, settings });
  });

  it('ignores storage write failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    expect(() => {
      saveGame(createGame(), DEFAULT_SETTINGS);
    }).not.toThrow();
  });
});

interface TransitionDocument {
  startViewTransition?: (callback: () => void) => ViewTransition;
}

const transitionDocument = document as unknown as TransitionDocument;

function fullSuit(suit: Suit): CardModel[] {
  return Array.from({ length: 13 }, (_, index) => card(suit, index + 1));
}

function createFinishableState(): GameState {
  return {
    ...createGame(1),
    stock: [],
    waste: [],
    foundations: [
      pile('clubs', fullSuit('clubs')),
      pile('diamonds', fullSuit('diamonds')),
      pile('hearts', fullSuit('hearts')),
      pile('spades', fullSuit('spades').slice(0, 10)),
    ],
    tableau: [
      [card('spades', 13), card('spades', 12), card('spades', 11)],
      [],
      [],
      [],
      [],
      [],
      [],
    ],
    elapsedSeconds: 9,
  };
}

function seedFinishableGame() {
  localStorage.setItem(STORAGE_KEY, storedGame(createFinishableState()));
}

function createTransition() {
  const skipTransition = vi.fn();
  const transition = {
    finished: new Promise<void>(() => {
      // Keep the transition pending until a test ends it.
    }),
    skipTransition,
  } as unknown as ViewTransition;

  return { transition, skipTransition };
}

describe('auto finish', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete transitionDocument.startViewTransition;
  });

  it('flies the cards home in stages and freezes the clock', () => {
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    expect(result.current.canAutoFinish).toBe(true);
    expect(result.current.elapsedSeconds).toBe(9);

    act(() => {
      result.current.autoFinish();
    });

    expect(result.current.isAutoFinishing).toBe(true);
    expect(result.current.canAutoFinish).toBe(false);
    expect(result.current.elapsedSeconds).toBe(9);

    act(() => {
      vi.advanceTimersByTime(140);
    });

    expect(result.current.state.moves).toBe(2);
    expect(result.current.elapsedSeconds).toBe(9);

    act(() => {
      vi.advanceTimersByTime(140);
    });

    expect(result.current.state.status).toBe('won');
    expect(result.current.state.moves).toBe(3);
    expect(result.current.state.score).toBe(30);
    expect(result.current.state.history).toHaveLength(1);
    expect(result.current.state.stats).toEqual({
      gamesWon: 1,
      bestTimeSeconds: 9,
      fewestMoves: 3,
    });
    expect(result.current.isAutoFinishing).toBe(true);

    act(() => {
      vi.advanceTimersByTime(449);
    });

    expect(result.current.isAutoFinishing).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current.isAutoFinishing).toBe(false);
    expect(result.current.canAutoFinish).toBe(false);
    expect(result.current.elapsedSeconds).toBe(9);
  });

  it('finishes instantly when reduced motion is preferred', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });

    expect(result.current.isAutoFinishing).toBe(false);
    expect(result.current.state.status).toBe('won');
    expect(result.current.state.moves).toBe(3);
    expect(result.current.state.score).toBe(30);
    expect(result.current.state.history).toHaveLength(1);
    expect(result.current.state.elapsedSeconds).toBe(9);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.state.moves).toBe(3);
  });

  it('does nothing without a finish plan', () => {
    const { result } = renderHook(() => useSolitaire());
    const state = result.current.state;

    act(() => {
      result.current.autoFinish();
    });

    expect(result.current.state).toBe(state);
    expect(result.current.isAutoFinishing).toBe(false);
  });

  it('ignores play actions while the cards are flying', () => {
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(140);
    });

    const state = result.current.state;

    act(() => {
      result.current.autoFinish();
      result.current.draw();
      result.current.move({ kind: 'tableau', index: 0 }, 2, {
        kind: 'foundation',
        index: 3,
      });
    });

    expect(result.current.state).toBe(state);
    expect(result.current.isAutoFinishing).toBe(true);
  });

  it('cancels the run when undoing or starting a new game', () => {
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(140);
    });

    expect(result.current.state.moves).toBe(2);

    act(() => {
      result.current.undo();
    });

    expect(result.current.isAutoFinishing).toBe(false);
    expect(result.current.state.moves).toBe(0);
    expect(result.current.state.foundations[3].cards).toHaveLength(10);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.state.moves).toBe(0);

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(140);
    });

    act(() => {
      result.current.newGame(1);
    });

    expect(result.current.isAutoFinishing).toBe(false);
    expect(result.current.state.moves).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.state.moves).toBe(0);
  });

  it('uses the view transition API and clears finished transitions', async () => {
    let resolveTransition: () => void = () => {
      // Replaced below.
    };
    const finished = new Promise<void>((resolve) => {
      resolveTransition = resolve;
    });
    const skipTransition = vi.fn();
    const transition = {
      finished,
      skipTransition,
    } as unknown as ViewTransition;
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();
      return transition;
    });
    transitionDocument.startViewTransition = startViewTransition;
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(0);
    });

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(result.current.state.moves).toBe(1);

    await act(async () => {
      resolveTransition();
      await finished;
    });

    act(() => {
      result.current.undo();
    });

    expect(skipTransition).not.toHaveBeenCalled();
  });

  it('keeps tracking the newest transition when an older one finishes', async () => {
    let resolveFirst: () => void = () => {
      // Replaced below.
    };
    const firstFinished = new Promise<void>((resolve) => {
      resolveFirst = resolve;
    });
    const skipFirst = vi.fn();
    const first = {
      finished: firstFinished,
      skipTransition: skipFirst,
    } as unknown as ViewTransition;
    const newest = createTransition();
    const transitions = [first, newest.transition];
    let index = 0;
    transitionDocument.startViewTransition = vi.fn((callback: () => void) => {
      callback();
      const transition = transitions[index];
      index += 1;
      return transition;
    });
    seedFinishableGame();
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(0);
    });
    act(() => {
      vi.advanceTimersByTime(140);
    });

    expect(index).toBe(2);

    await act(async () => {
      resolveFirst();
      await firstFinished;
    });

    act(() => {
      result.current.undo();
    });

    expect(skipFirst).not.toHaveBeenCalled();
    expect(newest.skipTransition).toHaveBeenCalledTimes(1);
  });

  it('skips an active view transition when cancelling or unmounting', () => {
    const { transition, skipTransition } = createTransition();
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();
      return transition;
    });
    transitionDocument.startViewTransition = startViewTransition;
    seedFinishableGame();
    const { result, unmount } = renderHook(() => useSolitaire());

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(0);
    });

    act(() => {
      result.current.undo();
    });

    expect(skipTransition).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.autoFinish();
    });
    act(() => {
      vi.advanceTimersByTime(0);
    });

    unmount();

    expect(skipTransition).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(startViewTransition).toHaveBeenCalledTimes(2);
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
      elapsedSeconds: 60,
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
        index: 0,
      });
    });

    expect(result.current.state.foundations[0]).toEqual(
      pile('spades', [card('spades', 1)]),
    );
    expect(result.current.state.moves).toBe(2);

    act(() => {
      result.current.undo();
    });

    expect(result.current.state.foundations[0]).toEqual(pile(null));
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

  it('loads and persists settings without changing game state', () => {
    const savedSettings: Settings = {
      sound: { enabled: false, volume: 0.25 },
      music: { enabled: true, volume: 0.75 },
    };
    const savedState = createMoveState();
    localStorage.setItem(STORAGE_KEY, storedGame(savedState, savedSettings));

    const { result } = renderHook(() => useSolitaire());

    expect(result.current.settings).toEqual(savedSettings);
    expect(result.current.state).toEqual(savedState);

    const nextSettings: Settings = {
      sound: { enabled: true, volume: 0.1 },
      music: { enabled: false, volume: 0.2 },
    };

    act(() => {
      result.current.updateSettings(nextSettings);
    });

    expect(result.current.settings).toEqual(nextSettings);
    expect(result.current.state).toEqual(savedState);

    const persisted = localStorage.getItem(STORAGE_KEY);
    expect(persisted).not.toBeNull();
    if (persisted) {
      const parsed = JSON.parse(persisted) as {
        version: number;
        state: GameState;
        settings: Settings;
      };
      expect(parsed).toEqual({
        version: 1,
        state: savedState,
        settings: nextSettings,
      });
    }
  });
});

describe('game timer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });
  });

  it('persists elapsed time and does not count time while closed', () => {
    const saved: GameState = {
      ...createMoveState(),
      moves: 4,
      elapsedSeconds: 42,
    };
    localStorage.setItem(STORAGE_KEY, storedGame(saved));

    const first = renderHook(() => useSolitaire());

    expect(first.result.current.elapsedSeconds).toBe(42);

    act(() => {
      vi.advanceTimersByTime(2500);
    });

    expect(first.result.current.elapsedSeconds).toBe(44);

    first.unmount();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    const second = renderHook(() => useSolitaire());

    expect(second.result.current.elapsedSeconds).toBe(44);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(second.result.current.elapsedSeconds).toBe(45);
  });

  it('does not start the timer before the first move', () => {
    const { result } = renderHook(() => useSolitaire());

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedSeconds).toBe(0);

    act(() => {
      result.current.draw();
    });

    expect(result.current.elapsedSeconds).toBe(0);

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(result.current.elapsedSeconds).toBe(3);
  });

  it('pauses the timer while the page is hidden', () => {
    const saved: GameState = {
      ...createMoveState(),
      moves: 1,
      elapsedSeconds: 10,
    };
    localStorage.setItem(STORAGE_KEY, storedGame(saved));
    const { result } = renderHook(() => useSolitaire());

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedSeconds).toBe(10);

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(2000);
    });

    expect(result.current.elapsedSeconds).toBe(12);
  });
});
