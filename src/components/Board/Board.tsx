import {
  DragDropProvider,
  DragOverlay,
  PointerSensor,
  useDragOperation,
  useDroppable,
} from '@dnd-kit/react';
import type {
  Destination,
  DragData,
  DropData,
  GameState,
  PlayablePileRef,
  Selection,
} from 'src/types';
import {
  canMove,
  createBoardDndHandlers,
  getCardMaxWidth,
  getPickUpCards,
} from 'src/utils';

import { Card } from '../Card';
import { Foundation } from '../Foundation';
import { StockWaste } from '../StockWaste';
import { Tableau } from '../Tableau';

export interface BoardProps {
  state: GameState;
  selection: Selection | null;
  onStockClick: () => void;
  onCardClick: (source: PlayablePileRef, cardIndex: number) => void;
  onCardDoubleClick: (source: PlayablePileRef, cardIndex: number) => void;
  onEmptyPileClick: (destination: Destination) => void;
  onDragStart: () => void;
  onDrop: (drag: DragData, destination: Destination) => void;
}

interface BoardStyle extends React.CSSProperties {
  '--card-width': string;
}

const BOARD_SENSORS = [PointerSensor];

const TABLEAU_COLUMNS = Array.from({ length: 7 }, (_, index) => ({
  id: `tableau-${String(index)}`,
  index,
}));

const FOUNDATION_SLOTS = Array.from({ length: 4 }, (_, index) => ({
  id: `foundation-${String(index)}`,
  index,
}));

interface DroppableFoundationProps {
  index: number;
  state: GameState;
  drag: DragData | null;
  selection: Selection | null;
  hasSelection: boolean;
  onCardClick: BoardProps['onCardClick'];
  onEmptyPileClick: BoardProps['onEmptyPileClick'];
}

function DroppableFoundation({
  index,
  state,
  drag,
  selection,
  hasSelection,
  onCardClick,
  onEmptyPileClick,
}: DroppableFoundationProps) {
  const foundation = state.foundations[index];
  const destination: Destination = { kind: 'foundation', index };
  const { ref, isDropTarget } = useDroppable<DropData>({
    id: `foundation-${String(index)}`,
    data: { destination },
  });
  const selected =
    selection?.source.kind === 'foundation' &&
    selection.source.index === index &&
    selection.cardIndex === foundation.cards.length - 1;
  const dragging =
    drag?.source.kind === 'foundation' && drag.source.index === index;
  const isValidTarget = drag
    ? canMove(state, drag.source, drag.cardIndex, destination)
    : false;

  return (
    <Foundation
      cards={foundation.cards}
      dragging={dragging}
      dropRef={ref}
      hasSelection={hasSelection}
      index={index}
      isDropTarget={isDropTarget}
      isValidTarget={isValidTarget}
      onCardClick={() => {
        onCardClick({ kind: 'foundation', index }, foundation.cards.length - 1);
      }}
      onEmptyClick={() => {
        onEmptyPileClick(destination);
      }}
      selected={selected}
      suit={foundation.suit}
    />
  );
}

interface DroppableTableauProps {
  index: number;
  state: GameState;
  drag: DragData | null;
  selection: Selection | null;
  hasSelection: boolean;
  onCardClick: BoardProps['onCardClick'];
  onCardDoubleClick: BoardProps['onCardDoubleClick'];
  onEmptyPileClick: BoardProps['onEmptyPileClick'];
}

function DroppableTableau({
  index,
  state,
  drag,
  selection,
  hasSelection,
  onCardClick,
  onCardDoubleClick,
  onEmptyPileClick,
}: DroppableTableauProps) {
  const cards = state.tableau[index];
  const destination: Destination = { kind: 'tableau', index };
  const { ref, isDropTarget } = useDroppable<DropData>({
    id: `tableau-${String(index)}`,
    data: { destination },
  });
  const isValidTarget = drag
    ? canMove(state, drag.source, drag.cardIndex, destination)
    : false;

  return (
    <Tableau
      cards={cards}
      columnIndex={index}
      dragSource={drag}
      dropRef={ref}
      hasSelection={hasSelection}
      isDropTarget={isDropTarget}
      isValidTarget={isValidTarget}
      onCardClick={(cardIndex) => {
        onCardClick({ kind: 'tableau', index }, cardIndex);
      }}
      onCardDoubleClick={(cardIndex) => {
        onCardDoubleClick({ kind: 'tableau', index }, cardIndex);
      }}
      onEmptyClick={() => {
        onEmptyPileClick(destination);
      }}
      selection={selection}
    />
  );
}

function DragPreview({ state, drag }: { state: GameState; drag: DragData }) {
  const cards = getPickUpCards(state, drag.source, drag.cardIndex);

  return (
    <div className="w-full">
      {cards.map((card, index) => (
        <Card
          card={card}
          className="shadow-2xl"
          key={card.id}
          style={index === 0 ? undefined : { marginTop: '-105%' }}
        />
      ))}
    </div>
  );
}

function BoardContent({
  state,
  selection,
  onStockClick,
  onCardClick,
  onCardDoubleClick,
  onEmptyPileClick,
}: BoardProps) {
  const { source } = useDragOperation();
  const drag = source ? (source.data as DragData) : null;
  const hasSelection = selection !== null;
  const boardStyle: BoardStyle = {
    '--card-width': getCardMaxWidth(state.tableau),
  };
  const wasteSelected =
    selection?.source.kind === 'waste' &&
    selection.cardIndex === state.waste.length - 1;

  return (
    <>
      <div
        aria-label="Solitaire board"
        className="flex w-full flex-col gap-3 sm:gap-4"
        role="group"
        style={boardStyle}
      >
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          <StockWaste
            drawCount={state.drawCount}
            onStockClick={onStockClick}
            onWasteClick={() => {
              onCardClick({ kind: 'waste' }, state.waste.length - 1);
            }}
            onWasteDoubleClick={() => {
              onCardDoubleClick({ kind: 'waste' }, state.waste.length - 1);
            }}
            stock={state.stock}
            waste={state.waste}
            wasteDragging={drag?.source.kind === 'waste'}
            wasteSelected={wasteSelected}
          />

          <div aria-hidden="true" />

          {FOUNDATION_SLOTS.map(({ id, index }) => (
            <DroppableFoundation
              drag={drag}
              hasSelection={hasSelection}
              index={index}
              key={id}
              onCardClick={onCardClick}
              onEmptyPileClick={onEmptyPileClick}
              selection={selection}
              state={state}
            />
          ))}
        </div>

        <div className="grid grid-cols-7 items-start gap-1 sm:gap-2">
          {TABLEAU_COLUMNS.map(({ id, index }) => (
            <DroppableTableau
              drag={drag}
              hasSelection={hasSelection}
              index={index}
              key={id}
              onCardClick={onCardClick}
              onCardDoubleClick={onCardDoubleClick}
              onEmptyPileClick={onEmptyPileClick}
              selection={selection}
              state={state}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {drag ? <DragPreview drag={drag} state={state} /> : null}
      </DragOverlay>
    </>
  );
}

export function Board(props: BoardProps) {
  const { handleDragStart, handleDragEnd } = createBoardDndHandlers(
    props.onDragStart,
    props.onDrop,
  );

  return (
    <DragDropProvider
      onDragEnd={handleDragEnd}
      onDragStart={handleDragStart}
      sensors={BOARD_SENSORS}
    >
      <BoardContent {...props} />
    </DragDropProvider>
  );
}
