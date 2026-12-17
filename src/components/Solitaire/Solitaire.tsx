import { useEffect, useRef, useState } from 'react';
import { useAudioSettings, useHoverSound, useSolitaire } from 'src/hooks';
import type {
  Card,
  Destination,
  DragData,
  DrawCount,
  PlayablePileRef,
  Selection,
} from 'src/types';
import {
  canMove,
  getCardName,
  getFoundationMove,
  getPickUpCards,
  playSound,
  SUIT_NAMES,
} from 'src/utils';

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

function getDestinationName(cards: Card[], destination: Destination): string {
  if (destination.kind === 'foundation') {
    return `${SUIT_NAMES[cards[0].suit]} foundation`;
  }

  return `tableau column ${String(destination.index + 1)}`;
}

function getMoveDescription(cards: Card[], destination: Destination): string {
  const subject =
    cards.length === 1
      ? getCardName(cards[0])
      : `${String(cards.length)} cards`;

  return `Moved ${subject} to ${getDestinationName(cards, destination)}`;
}

export function Solitaire() {
  const {
    state,
    elapsedSeconds,
    settings,
    canAutoFinish,
    isAutoFinishing,
    newGame,
    draw,
    move,
    undo,
    autoFinish,
    updateSettings,
  } = useSolitaire();
  useAudioSettings(settings);
  useHoverSound();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [winDismissed, setWinDismissed] = useState(false);
  const showWinDialog =
    state.status === 'won' && !winDismissed && !isAutoFinishing;
  const prevStatusRef = useRef(state.status);

  useEffect(() => {
    if (prevStatusRef.current !== 'won' && state.status === 'won') {
      playSound('success');
    }
    prevStatusRef.current = state.status;
  }, [state.status]);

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
    playSound('click');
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
      setAnnouncement(getMoveDescription(cards, destination));
      playSound('drop');
      return;
    }

    if (
      selection?.cardIndex === cardIndex &&
      getPileKey(selection.source) === getPileKey(source)
    ) {
      setSelection(null);
      setAnnouncement('Selection cleared');
      playSound('click');
      return;
    }

    const cards = getPickUpCards(state, source, cardIndex);
    setSelection({ source, cardIndex });
    setAnnouncement(`Selected ${getCardName(cards[0])}`);
    playSound('click');
  }

  function handleCardDoubleClick(source: PlayablePileRef, cardIndex: number) {
    const destination = getFoundationMove(state, source, cardIndex);

    if (!destination) {
      return;
    }

    const cards = getPickUpCards(state, source, cardIndex);
    move(source, cardIndex, destination);
    setSelection(null);
    setAnnouncement(getMoveDescription(cards, destination));
    playSound('drop');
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
      setAnnouncement(getMoveDescription(cards, destination));
      playSound('drop');
      return;
    }

    setSelection(null);
    setAnnouncement('Selection cleared');
    playSound('click');
  }

  function handleStockClick() {
    setSelection(null);

    if (state.stock.length > 0) {
      const count = Math.min(state.drawCount, state.stock.length);
      draw();
      setAnnouncement(
        `Drew ${String(count)} ${count === 1 ? 'card' : 'cards'}`,
      );
      playSound('draw');
      return;
    }

    draw();
    setAnnouncement('Recycled waste pile');
    playSound('redeal');
  }

  function handleUndo() {
    undo();
    setSelection(null);
    setWinDismissed(false);
    setAnnouncement('Undid last move');
    playSound('click');
  }

  function handleAutoFinish() {
    setSelection(null);
    setWinDismissed(false);
    setAnnouncement('Auto-finishing the game');
    autoFinish();
  }

  function handleDrop(drag: DragData, destination: Destination) {
    if (!canMove(state, drag.source, drag.cardIndex, destination)) {
      return;
    }

    const cards = getPickUpCards(state, drag.source, drag.cardIndex);
    move(drag.source, drag.cardIndex, destination);
    setSelection(null);
    setAnnouncement(getMoveDescription(cards, destination));
    playSound('drop');
  }

  return (
    <section
      aria-label="Klondike Solitaire"
      className="relative flex flex-1 flex-col"
    >
      <div
        className="flex flex-1 flex-col gap-3 sm:gap-4"
        inert={showWinDialog}
      >
        <Toolbar
          canAutoFinish={canAutoFinish}
          canUndo={state.history.length > 0}
          drawCount={state.drawCount}
          elapsedSeconds={elapsedSeconds}
          isAutoFinishing={isAutoFinishing}
          moves={state.moves}
          onAutoFinish={handleAutoFinish}
          onDrawCountChange={startNewGame}
          onNewGame={() => {
            startNewGame(state.drawCount);
          }}
          onSettingsChange={updateSettings}
          onUndo={handleUndo}
          score={state.score}
          settings={settings}
        />

        <div
          className="flex-1 rounded-2xl bg-emerald-950/25 p-2 ring-1 ring-white/10 sm:p-4"
          inert={isAutoFinishing}
        >
          <Board
            onCardClick={handleCardClick}
            onCardDoubleClick={handleCardDoubleClick}
            onDragStart={() => {
              setSelection(null);
              playSound('drag');
            }}
            onDrop={handleDrop}
            onEmptyPileClick={handleEmptyPileClick}
            onStockClick={handleStockClick}
            selection={selection}
            state={state}
          />
        </div>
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
