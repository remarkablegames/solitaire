import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  Card as CardModel,
  DragData,
  FoundationPile,
  Foundations,
  GameState,
  Suit,
} from 'src/types';
import { getBoardHeightUnits, getCardMaxWidth } from 'src/utils';

import { Board, type BoardProps } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

const { dndState } = vi.hoisted(() => ({
  dndState: {
    source: null as DragData | null,
    dropTargetId: null as string | null,
  },
}));

vi.mock('@dnd-kit/react', () => ({
  DragDropProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  DragOverlay: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PointerSensor: {},
  useDragOperation: () => ({
    source: dndState.source ? { data: dndState.source } : null,
  }),
  useDraggable: () => ({
    ref: () => undefined,
    isDragging: false,
  }),
  useDroppable: ({ id }: { id: string }) => ({
    ref: () => undefined,
    isDropTarget: dndState.dropTargetId === id,
  }),
}));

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

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    drawCount: 3,
    stock: [],
    waste: [],
    foundations: emptyFoundations(),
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
    history: [],
    ...overrides,
  };
}

function makeProps(state: GameState): BoardProps {
  return {
    state,
    selection: null,
    onStockClick: vi.fn(),
    onCardClick: vi.fn(),
    onCardDoubleClick: vi.fn(),
    onEmptyPileClick: vi.fn(),
    onDragStart: vi.fn(),
    onDrop: vi.fn(),
  };
}

function makeDragState(): GameState {
  return makeState({
    waste: [card('clubs', 2)],
    foundations: [
      pile('spades', [card('spades', 1), card('spades', 2)]),
      pile('clubs'),
      pile(null),
      pile(null),
    ],
    tableau: [
      [card('spades', 10)],
      [card('diamonds', 9), card('clubs', 8)],
      [card('hearts', 3)],
      [],
      [],
      [],
      [],
    ],
  });
}

describe('Board', () => {
  beforeEach(() => {
    dndState.source = null;
    dndState.dropTargetId = null;
  });

  it('renders the piles and forwards stock, waste, foundation, and tableau clicks', async () => {
    const user = userEvent.setup();
    const state = makeState({
      stock: [card('clubs', 6, false), card('clubs', 7, false)],
      waste: [card('hearts', 2)],
      foundations: [
        pile('spades', [card('spades', 1)]),
        pile(null),
        pile(null),
        pile(null),
      ],
      tableau: [
        [card('diamonds', 5, false), card('spades', 6)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    });
    const props = makeProps(state);
    const { container } = render(<Board {...props} />);

    expect(
      screen.getByRole('group', { name: 'Solitaire board' }),
    ).toBeVisible();
    expect(container.querySelectorAll('.shadow-2xl')).toHaveLength(0);

    await user.click(
      screen.getByRole('button', {
        name: 'Draw 3 cards (2 remaining)',
      }),
    );
    expect(props.onStockClick).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: '2 of hearts' }));
    expect(props.onCardClick).toHaveBeenCalledWith({ kind: 'waste' }, 0);

    await user.dblClick(screen.getByRole('button', { name: '2 of hearts' }));
    expect(props.onCardDoubleClick).toHaveBeenCalledWith({ kind: 'waste' }, 0);

    await user.click(screen.getByRole('button', { name: 'Ace of spades' }));
    expect(props.onCardClick).toHaveBeenCalledWith(
      { kind: 'foundation', index: 0 },
      0,
    );

    await user.click(screen.getByRole('button', { name: '6 of spades' }));
    expect(props.onCardClick).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      1,
    );

    await user.dblClick(screen.getByRole('button', { name: '6 of spades' }));
    expect(props.onCardDoubleClick).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      1,
    );
  });

  it('scales cards in place based on the tallest tableau column', () => {
    const state = makeState();
    const { rerender } = render(<Board {...makeProps(state)} />);
    const board = screen.getByRole('group', { name: 'Solitaire board' });

    expect(board.style.getPropertyValue('--card-width')).toBe(
      getCardMaxWidth(state.tableau),
    );
    expect(board.style.maxWidth).toBe('');

    const tallState = makeState({
      tableau: [
        [card('hearts', 1), card('spades', 2), card('hearts', 3)],
        [],
        [],
        [],
        [],
        [],
        [],
      ],
    });

    rerender(<Board {...makeProps(tallState)} />);

    expect(board.style.getPropertyValue('--card-width')).toBe(
      getCardMaxWidth(tallState.tableau),
    );
    expect(getBoardHeightUnits(tallState.tableau)).toBeGreaterThan(
      getBoardHeightUnits(state.tableau),
    );
  });

  it('enables empty piles while selected and forwards their destinations', async () => {
    const user = userEvent.setup();
    const state = makeState({
      waste: [card('hearts', 2), card('hearts', 3)],
      foundations: [pile('clubs'), pile(null), pile(null), pile(null)],
    });
    const props: BoardProps = {
      ...makeProps(state),
      selection: { source: { kind: 'waste' }, cardIndex: 0 },
    };
    const { rerender } = render(<Board {...props} />);

    const wasteCard = screen.getByRole('button', {
      name: '3 of hearts',
    });
    expect(wasteCard).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Board
        {...props}
        selection={{ source: { kind: 'tableau', index: 0 }, cardIndex: 0 }}
      />,
    );
    expect(
      screen.getByRole('button', { name: '3 of hearts' }),
    ).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Board
        {...props}
        selection={{ source: { kind: 'waste' }, cardIndex: 1 }}
      />,
    );

    expect(screen.getByRole('button', { name: '3 of hearts' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Empty tableau column 2',
      }),
    );
    expect(props.onEmptyPileClick).toHaveBeenCalledWith({
      kind: 'tableau',
      index: 1,
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Empty Clubs foundation',
      }),
    );
    expect(props.onEmptyPileClick).toHaveBeenCalledWith({
      kind: 'foundation',
      index: 0,
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Empty foundation slot 2',
      }),
    );
    expect(props.onEmptyPileClick).toHaveBeenCalledWith({
      kind: 'foundation',
      index: 1,
    });
  });

  it('marks a selected foundation top card', () => {
    const state = makeState({
      foundations: [
        pile('spades', [card('spades', 1), card('spades', 2)]),
        pile('hearts', [card('hearts', 1)]),
        pile(null),
        pile(null),
      ],
    });
    const props = makeProps(state);
    const { rerender } = render(
      <Board
        {...props}
        selection={{
          source: { kind: 'foundation', index: 0 },
          cardIndex: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: '2 of spades' }),
    ).not.toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Ace of hearts' }),
    ).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Board
        {...props}
        selection={{
          source: { kind: 'foundation', index: 0 },
          cardIndex: 1,
        }}
      />,
    );

    expect(screen.getByRole('button', { name: '2 of spades' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('button', { name: 'Ace of hearts' }),
    ).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Board
        {...props}
        selection={{
          source: { kind: 'foundation', index: 1 },
          cardIndex: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Ace of hearts' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('highlights valid tableau destinations while dragging a foundation card', () => {
    dndState.source = {
      source: { kind: 'foundation', index: 0 },
      cardIndex: 1,
    };
    const props = makeProps(makeDragState());
    const { container } = render(<Board {...props} />);

    expect(
      screen.queryByRole('button', { name: '2 of spades' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tableau column 3' })).toHaveClass(
      'ring-1',
    );
    expect(
      screen.getByRole('group', { name: 'Tableau column 1' }),
    ).not.toHaveClass('ring-1');
    expect(
      screen.getByRole('group', { name: 'Spades foundation' }),
    ).not.toHaveClass('ring-1');
    expect(
      screen.getByRole('group', { name: 'Foundation slot 3' }),
    ).not.toHaveClass('ring-1');

    const previews = container.querySelectorAll('.shadow-2xl');
    expect(previews).toHaveLength(1);
    expect(previews[0]).toBeVisible();
  });

  it('highlights other foundation slots while dragging a lone ace', () => {
    dndState.source = {
      source: { kind: 'foundation', index: 0 },
      cardIndex: 0,
    };
    const state = makeState({
      foundations: [
        pile('hearts', [card('hearts', 1)]),
        pile('spades'),
        pile(null),
        pile(null),
      ],
    });
    render(<Board {...makeProps(state)} />);

    expect(
      screen.getByRole('group', { name: 'Spades foundation' }),
    ).toHaveClass('ring-1');
    expect(
      screen.getByRole('group', { name: 'Foundation slot 3' }),
    ).toHaveClass('ring-1');
    expect(
      screen.getByRole('group', { name: 'Foundation slot 4' }),
    ).toHaveClass('ring-1');
    expect(
      screen.getByRole('group', { name: 'Hearts foundation' }),
    ).not.toHaveClass('ring-1');
  });

  it('highlights valid tableau destinations while dragging the waste card', () => {
    dndState.source = {
      source: { kind: 'waste' },
      cardIndex: 0,
    };
    const props = makeProps(makeDragState());
    const { container } = render(<Board {...props} />);

    expect(
      screen.queryByRole('button', { name: '2 of clubs' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tableau column 3' })).toHaveClass(
      'ring-1',
    );
    expect(
      screen.getByRole('group', { name: 'Tableau column 1' }),
    ).not.toHaveClass('ring-1');
    expect(container.querySelectorAll('.shadow-2xl')).toHaveLength(1);
  });

  it('dims tableau runs and previews every dragged card', () => {
    dndState.source = {
      source: { kind: 'tableau', index: 1 },
      cardIndex: 0,
    };
    const props = makeProps(makeDragState());
    const { container } = render(<Board {...props} />);

    expect(
      screen.queryByRole('button', { name: '9 of diamonds' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '8 of clubs' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tableau column 1' })).toHaveClass(
      'ring-1',
    );
    expect(
      screen.getByRole('group', { name: 'Tableau column 2' }),
    ).not.toHaveClass('ring-1');

    const previews = container.querySelectorAll('.shadow-2xl');
    expect(previews).toHaveLength(2);
    expect(previews[0]).not.toHaveStyle({ marginTop: '-105%' });
    expect(previews[1]).toHaveStyle({ marginTop: '-105%' });
  });

  it('marks the current drop target', () => {
    dndState.source = {
      source: { kind: 'waste' },
      cardIndex: 0,
    };
    dndState.dropTargetId = 'tableau-2';
    const props = makeProps(makeDragState());
    const { rerender } = render(<Board {...props} />);

    expect(screen.getByRole('group', { name: 'Tableau column 3' })).toHaveClass(
      'ring-2',
    );

    dndState.dropTargetId = 'foundation-1';
    rerender(<Board {...props} />);

    expect(screen.getByRole('group', { name: 'Clubs foundation' })).toHaveClass(
      'ring-2',
    );
    expect(
      screen.getByRole('group', { name: 'Tableau column 3' }),
    ).not.toHaveClass('ring-2');
  });
});
