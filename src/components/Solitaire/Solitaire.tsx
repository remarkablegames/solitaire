import { useEffect, useState } from 'react';
import { useSolitaire } from 'src/hooks/useSolitaire';
import type {
  Card,
  Destination,
  DragData,
  DrawCount,
  GameState,
  PlayablePileRef,
  Selection,
} from 'src/types';
import { getCardName, SUIT_NAMES } from 'src/utils/deck';
import { formatTime } from 'src/utils/format';
import {
  canMove,
  getFoundationMove,
  getPickUpCards,
} from 'src/utils/solitaire';

import { Board } from '../Board';
import { Toolbar } from '../Toolbar';
import { WinDialog } from '../WinDialog';

function getPileKey(pile: PlayablePileRef): string {
  if (pile.kind === 'waste') {
    return 'waste';
  }

  if (pile.kind === 'foundation') {
    return `foundation-${String(pile.index)}`;
  }

  return `tableau-${String(pile.index)}`;
}

function getDestinationName(
  state: GameState,
  destination: Destination,
  cards: Card[],
): string {
  if (destination.kind === 'foundation') {
    const suit = state.foundations[destination.index]?.suit ?? cards[0].suit;
    return `${SUIT_NAMES[suit]} foundation`;
  }

  return `tableau column ${String(destination.index + 1)}`;
}

function getMoveDescription(
  state: GameState,
  cards: Card[],
  destination: Destination,
): string {
  const subject =
    cards.length === 1
      ? getCardName(cards[0])
      : `${String(cards.length)} cards`;

  return `Moved ${subject} to ${getDestinationName(state, destination, cards)}`;
}

export function Solitaire() {
  const { state, elapsedSeconds, newGame, draw, move, undo } = useSolitaire();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [winDismissed, setWinDismissed] = useState(false);
  const showWinDialog = state.status === 'won' && !winDismissed;

  useEffect(() => {
    if (!selection) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelection(null);
        setAnnouncement('Selection cleared');
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selection]);

  function startNewGame(drawCount: DrawCount) {
    newGame(drawCount);
    setSelection(null);
    setWinDismissed(false);
    setAnnouncement('New game started');
  }

  function handleCardClick(source: PlayablePileRef, cardIndex: number) {
    const destination = source.kind === 'waste' ? null : source;

    if (
      selection &&
      destination &&
      canMove(state, selection.source, selection.cardIndex, destination)
    ) {
      const cards = getPickUpCards(
        state,
        selection.source,
        selection.cardIndex,
      );
      move(selection.source, selection.cardIndex, destination);
      setSelection(null);
      setAnnouncement(getMoveDescription(state, cards, destination));
      return;
    }

    if (
      selection?.cardIndex === cardIndex &&
      getPileKey(selection.source) === getPileKey(source)
    ) {
      setSelection(null);
      setAnnouncement('Selection cleared');
      return;
    }

    const cards = getPickUpCards(state, source, cardIndex);
    setSelection({ source, cardIndex });
    setAnnouncement(`Selected ${getCardName(cards[0])}`);
  }

  function handleCardDoubleClick(source: PlayablePileRef, cardIndex: number) {
    const destination = getFoundationMove(state, source, cardIndex);

    if (!destination) {
      return;
    }

    const cards = getPickUpCards(state, source, cardIndex);
    move(source, cardIndex, destination);
    setSelection(null);
    setAnnouncement(getMoveDescription(state, cards, destination));
  }

  function handleEmptyPileClick(destination: Destination) {
    if (
      selection &&
      canMove(state, selection.source, selection.cardIndex, destination)
    ) {
      const cards = getPickUpCards(
        state,
        selection.source,
        selection.cardIndex,
      );
      move(selection.source, selection.cardIndex, destination);
      setSelection(null);
      setAnnouncement(getMoveDescription(state, cards, destination));
      return;
    }

    setSelection(null);
    setAnnouncement('Selection cleared');
  }

  function handleStockClick() {
    setSelection(null);

    if (state.stock.length > 0) {
      const count = Math.min(state.drawCount, state.stock.length);
      draw();
      setAnnouncement(
        `Drew ${String(count)} ${count === 1 ? 'card' : 'cards'}`,
      );
      return;
    }

    draw();
    setAnnouncement('Recycled waste pile');
  }

  function handleUndo() {
    undo();
    setSelection(null);
    setWinDismissed(false);
    setAnnouncement('Undid last move');
  }

  function handleDrop(drag: DragData, destination: Destination) {
    if (!canMove(state, drag.source, drag.cardIndex, destination)) {
      return;
    }

    const cards = getPickUpCards(state, drag.source, drag.cardIndex);
    move(drag.source, drag.cardIndex, destination);
    setSelection(null);
    setAnnouncement(getMoveDescription(state, cards, destination));
  }

  const bestTime =
    state.stats.bestTimeSeconds === null
      ? '—'
      : formatTime(state.stats.bestTimeSeconds);

  return (
    <section aria-label="Klondike Solitaire" className="relative">
      <div className="flex flex-col gap-3 sm:gap-4" inert={showWinDialog}>
        <Toolbar
          canUndo={state.history.length > 0}
          drawCount={state.drawCount}
          elapsedSeconds={elapsedSeconds}
          moves={state.moves}
          onDrawCountChange={startNewGame}
          onNewGame={() => {
            startNewGame(state.drawCount);
          }}
          onUndo={handleUndo}
          score={state.score}
        />

        <div className="rounded-2xl bg-emerald-950/25 p-2 ring-1 ring-white/10 sm:p-4">
          <Board
            onCardClick={handleCardClick}
            onCardDoubleClick={handleCardDoubleClick}
            onDragStart={() => {
              setSelection(null);
            }}
            onDrop={handleDrop}
            onEmptyPileClick={handleEmptyPileClick}
            onStockClick={handleStockClick}
            selection={selection}
            state={state}
          />
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-emerald-100/70">
          <span>
            Wins:{' '}
            <strong className="font-semibold text-emerald-50">
              {state.stats.gamesWon}
            </strong>
          </span>
          <span>
            Best time:{' '}
            <strong className="font-semibold text-emerald-50">
              {bestTime}
            </strong>
          </span>
          <span>
            Fewest moves:{' '}
            <strong className="font-semibold text-emerald-50">
              {state.stats.fewestMoves ?? '—'}
            </strong>
          </span>
        </footer>
      </div>

      {showWinDialog ? (
        <WinDialog
          elapsedSeconds={elapsedSeconds}
          moves={state.moves}
          onClose={() => {
            setWinDismissed(true);
          }}
          onNewGame={() => {
            startNewGame(state.drawCount);
          }}
          score={state.score}
          stats={state.stats}
        />
      ) : null}

      <p aria-live="polite" className="sr-only" role="status">
        {announcement}
      </p>
    </section>
  );
}
