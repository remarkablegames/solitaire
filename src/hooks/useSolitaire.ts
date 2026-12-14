import { useEffect, useReducer } from 'react';
import type {
  Destination,
  DrawCount,
  Foundations,
  GameState,
  LifetimeStats,
  PlayablePileRef,
} from 'src/types';
import { SUITS } from 'src/utils/deck';
import { createGame, gameReducer } from 'src/utils/solitaire';

import { useElapsedSeconds } from './useElapsedSeconds';

export const STORAGE_KEY = 'org.remarkablegames.solitaire';

interface StoredGame {
  version: 1;
  state: GameState;
}

export interface SolitaireController {
  state: GameState;
  elapsedSeconds: number;
  newGame: (drawCount: DrawCount) => void;
  draw: () => void;
  move: (
    source: PlayablePileRef,
    cardIndex: number,
    destination: Destination,
  ) => void;
  undo: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || typeof value === 'number';
}

function isFoundations(value: unknown): value is Foundations {
  if (!isRecord(value)) {
    return false;
  }

  return SUITS.every((suit) => Array.isArray(value[suit]));
}

function isStats(value: unknown): value is LifetimeStats {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.gamesWon === 'number' &&
    isNullableNumber(value.bestTimeSeconds) &&
    isNullableNumber(value.fewestMoves)
  );
}

function isStoredGame(value: unknown): value is StoredGame {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.state)) {
    return false;
  }

  const state = value.state;

  return (
    (state.drawCount === 1 || state.drawCount === 3) &&
    Array.isArray(state.stock) &&
    Array.isArray(state.waste) &&
    Array.isArray(state.tableau) &&
    state.tableau.length === 7 &&
    isFoundations(state.foundations) &&
    typeof state.score === 'number' &&
    typeof state.moves === 'number' &&
    (state.status === 'playing' || state.status === 'won') &&
    isNullableNumber(state.startedAt) &&
    isNullableNumber(state.finishedAt) &&
    isStats(state.stats) &&
    Array.isArray(state.history)
  );
}

export function loadGame(): GameState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return createGame();
    }

    const parsed: unknown = JSON.parse(stored);
    return isStoredGame(parsed) ? parsed.state : createGame();
  } catch {
    return createGame();
  }
}

export function saveGame(state: GameState): void {
  try {
    const stored: StoredGame = {
      version: 1,
      state,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Storage can be unavailable or full; the game still works in memory.
  }
}

export function useSolitaire(): SolitaireController {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);
  const elapsedSeconds = useElapsedSeconds(state.startedAt, state.finishedAt);

  useEffect(() => {
    saveGame(state);
  }, [state]);

  return {
    state,
    elapsedSeconds,
    newGame(drawCount) {
      dispatch({
        type: 'new-game',
        state: createGame(drawCount, state.stats),
      });
    },
    draw() {
      dispatch({ type: 'draw', now: Date.now() });
    },
    move(source, cardIndex, destination) {
      dispatch({
        type: 'move',
        source,
        cardIndex,
        destination,
        now: Date.now(),
      });
    },
    undo() {
      dispatch({ type: 'undo' });
    },
  };
}
