import { useEffect, useReducer } from 'react';
import type {
  Destination,
  DrawCount,
  FoundationPile,
  Foundations,
  GameSnapshot,
  GameState,
  LifetimeStats,
  PlayablePileRef,
  Suit,
} from 'src/types';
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

function isSuit(value: unknown): value is Suit {
  return (
    value === 'clubs' ||
    value === 'diamonds' ||
    value === 'hearts' ||
    value === 'spades'
  );
}

function isFoundationPile(value: unknown): value is FoundationPile {
  return (
    isRecord(value) &&
    (value.suit === null || isSuit(value.suit)) &&
    Array.isArray(value.cards)
  );
}

function isFoundations(value: unknown): value is Foundations {
  return (
    Array.isArray(value) && value.length === 4 && value.every(isFoundationPile)
  );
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

function isSnapshotBase(value: Record<string, unknown>): boolean {
  return (
    Array.isArray(value.stock) &&
    Array.isArray(value.waste) &&
    Array.isArray(value.tableau) &&
    value.tableau.length === 7 &&
    typeof value.score === 'number' &&
    typeof value.moves === 'number' &&
    (value.status === 'playing' || value.status === 'won') &&
    isNullableNumber(value.startedAt) &&
    isNullableNumber(value.finishedAt) &&
    isStats(value.stats)
  );
}

function isStateBase(value: Record<string, unknown>): boolean {
  return (
    (value.drawCount === 1 || value.drawCount === 3) && isSnapshotBase(value)
  );
}

function isSnapshot(value: unknown): value is GameSnapshot {
  return (
    isRecord(value) && isSnapshotBase(value) && isFoundations(value.foundations)
  );
}

function isGameState(value: unknown): value is GameState {
  return (
    isRecord(value) &&
    isStateBase(value) &&
    isFoundations(value.foundations) &&
    Array.isArray(value.history) &&
    value.history.every(isSnapshot)
  );
}

function isStoredGame(value: unknown): value is StoredGame {
  return isRecord(value) && value.version === 1 && isGameState(value.state);
}

export function loadGame(): GameState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return createGame();
    }

    const parsed: unknown = JSON.parse(stored);

    if (isStoredGame(parsed)) {
      return parsed.state;
    }

    return createGame();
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
