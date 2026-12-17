import { useEffect, useReducer, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from 'src/constants';
import type {
  AudioChannelSettings,
  Destination,
  DrawCount,
  FoundationPile,
  Foundations,
  GameSnapshot,
  GameState,
  LifetimeStats,
  PlayablePileRef,
  Settings,
  Suit,
} from 'src/types';
import {
  canAutoFinish,
  createGame,
  gameReducer,
  getAutoFinishMoves,
  playSound,
  prefersReducedMotion,
  runViewTransition,
} from 'src/utils';

import { useGameTimer } from './useGameTimer';

export const STORAGE_KEY = 'org.remarkablegames.solitaire';

const AUTO_FINISH_STEP_MS = 140;
const AUTO_FINISH_WIN_DELAY_MS = 450;

interface StoredGame {
  version: 1;
  state: GameState;
  settings: Settings;
}

export interface SolitaireController {
  state: GameState;
  elapsedSeconds: number;
  settings: Settings;
  canAutoFinish: boolean;
  isAutoFinishing: boolean;
  newGame: (drawCount: DrawCount) => void;
  draw: () => void;
  move: (
    source: PlayablePileRef,
    cardIndex: number,
    destination: Destination,
  ) => void;
  undo: () => void;
  autoFinish: () => void;
  updateSettings: (settings: Settings) => void;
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
    typeof value.elapsedSeconds === 'number' &&
    (value.status === 'playing' || value.status === 'won') &&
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

function isChannelSettings(value: unknown): value is AudioChannelSettings {
  return (
    isRecord(value) &&
    typeof value.enabled === 'boolean' &&
    typeof value.volume === 'number'
  );
}

function isSettings(value: unknown): value is Settings {
  return (
    isRecord(value) &&
    isChannelSettings(value.sound) &&
    isChannelSettings(value.music)
  );
}

function isStoredGame(value: unknown): value is StoredGame {
  return (
    isRecord(value) &&
    value.version === 1 &&
    isGameState(value.state) &&
    isSettings(value.settings)
  );
}

function loadStoredGame(): StoredGame | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return null;
    }

    const parsed: unknown = JSON.parse(stored);

    if (isStoredGame(parsed)) {
      return parsed;
    }

    return null;
  } catch {
    return null;
  }
}

export function loadGame(): GameState {
  return loadStoredGame()?.state ?? createGame();
}

export function loadSettings(): Settings {
  return loadStoredGame()?.settings ?? DEFAULT_SETTINGS;
}

export function saveGame(state: GameState, settings: Settings): void {
  try {
    const stored: StoredGame = {
      version: 1,
      state,
      settings,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Storage can be unavailable or full; the game still works in memory.
  }
}

export function useSolitaire(): SolitaireController {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [isAutoFinishing, setIsAutoFinishing] = useState(false);
  const timersRef = useRef<number[]>([]);
  const transitionRef = useRef<ViewTransition | null>(null);
  const autoFinishingRef = useRef(false);

  useGameTimer(
    state.status === 'playing' && state.moves > 0 && !isAutoFinishing,
    dispatch,
  );

  const elapsedSeconds = state.elapsedSeconds;

  useEffect(() => {
    saveGame(state, settings);
  }, [state, settings]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => {
        clearTimeout(timer);
      });
      transitionRef.current?.skipTransition();
    };
  }, []);

  function stopAutoFinish() {
    timersRef.current.forEach((timer) => {
      clearTimeout(timer);
    });
    timersRef.current = [];
    transitionRef.current?.skipTransition();
    transitionRef.current = null;
    autoFinishingRef.current = false;
  }

  function cancelAutoFinish() {
    stopAutoFinish();
    setIsAutoFinishing(false);
  }

  function autoFinish() {
    if (autoFinishingRef.current) {
      return;
    }

    const moves = getAutoFinishMoves(state);

    if (!moves) {
      return;
    }

    if (prefersReducedMotion()) {
      dispatch({ type: 'auto-finish', moves });
      return;
    }

    autoFinishingRef.current = true;
    setIsAutoFinishing(true);

    moves.forEach((autoMove, index) => {
      const timer = window.setTimeout(() => {
        playSound('drop');
        const transition = runViewTransition(() => {
          dispatch({
            type: 'move',
            source: autoMove.source,
            cardIndex: autoMove.cardIndex,
            destination: autoMove.destination,
            recordHistory: index === 0,
          });
        });

        if (transition) {
          transitionRef.current = transition;

          const clearTransition = () => {
            if (transitionRef.current === transition) {
              transitionRef.current = null;
            }
          };

          void transition.finished.then(clearTransition, clearTransition);
        }

        if (index === moves.length - 1) {
          const winTimer = window.setTimeout(() => {
            autoFinishingRef.current = false;
            setIsAutoFinishing(false);
            timersRef.current = [];
          }, AUTO_FINISH_WIN_DELAY_MS);

          timersRef.current.push(winTimer);
        }
      }, index * AUTO_FINISH_STEP_MS);

      timersRef.current.push(timer);
    });
  }

  return {
    state,
    elapsedSeconds,
    settings,
    canAutoFinish: !isAutoFinishing && canAutoFinish(state),
    isAutoFinishing,
    newGame(drawCount) {
      cancelAutoFinish();
      dispatch({
        type: 'new-game',
        state: createGame(drawCount, state.stats),
      });
    },
    draw() {
      if (autoFinishingRef.current) {
        return;
      }

      dispatch({ type: 'draw' });
    },
    move(source, cardIndex, destination) {
      if (autoFinishingRef.current) {
        return;
      }

      dispatch({
        type: 'move',
        source,
        cardIndex,
        destination,
      });
    },
    undo() {
      cancelAutoFinish();
      dispatch({ type: 'undo' });
    },
    autoFinish,
    updateSettings(nextSettings) {
      setSettings(nextSettings);
    },
  };
}
