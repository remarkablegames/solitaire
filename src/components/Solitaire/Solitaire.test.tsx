import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_SETTINGS } from 'src/constants';
import type { SolitaireController } from 'src/hooks';
import type {
  Card as CardModel,
  FoundationPile,
  Foundations,
  GameState,
  Suit,
} from 'src/types';
import { playSound } from 'src/utils';

import type { BoardProps } from '../Board';
import { Solitaire } from '.';

const { boardState, useSolitaireMock } = vi.hoisted(() => ({
  boardState: {
    current: null as BoardProps | null,
  },
  useSolitaireMock: vi.fn(),
}));

vi.mock('../Board', () => ({
  Board: (props: BoardProps) => {
    boardState.current = props;
    return <div aria-label="Game board" role="group" />;
  },
}));

vi.mock('src/hooks/useSolitaire', () => ({
  useSolitaire: useSolitaireMock,
}));

vi.mock('src/utils/music', () => ({
  configureMusic: vi.fn(),
  pauseMusic: vi.fn(),
  playMusic: vi.fn(),
}));

vi.mock('src/utils/sound', () => ({
  configureSound: vi.fn(),
  playHoverSound: vi.fn(),
  playSound: vi.fn(),
}));

const mockedPlaySound = vi.mocked(playSound);

function card(suit: Suit, rank: number, faceUp = true): CardModel {
  return {
    id: `${suit}-${String(rank)}`,
    suit,
    rank,
    faceUp,
  };
}

function fullSuit(suit: Suit): CardModel[] {
  return Array.from({ length: 13 }, (_, index) => card(suit, index + 1));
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

function createController(
  state: GameState,
  overrides: Partial<SolitaireController> = {},
): SolitaireController {
  return {
    state,
    elapsedSeconds: 0,
    settings: DEFAULT_SETTINGS,
    canAutoFinish: false,
    isAutoFinishing: false,
    newGame: vi.fn(),
    draw: vi.fn(),
    move: vi.fn(),
    undo: vi.fn(),
    autoFinish: vi.fn(),
    updateSettings: vi.fn(),
    ...overrides,
  };
}

function setup(state: GameState, overrides: Partial<SolitaireController> = {}) {
  const controller = createController(state, overrides);
  useSolitaireMock.mockReturnValue(controller);
  const view = render(<Solitaire />);

  return {
    controller,
    ...view,
  };
}

function getBoard(): BoardProps {
  const props = boardState.current;

  if (!props) {
    throw new Error('Board was not rendered');
  }

  return props;
}

function expectAnnouncement(message: string | RegExp) {
  expect(screen.getByRole('status')).toHaveTextContent(message);
}

describe('Solitaire', () => {
  beforeEach(() => {
    boardState.current = null;
    useSolitaireMock.mockReset();
    mockedPlaySound.mockReset();
  });

  it('renders the game', () => {
    setup(makeState());

    expect(
      screen.getByRole('region', { name: 'Klondike Solitaire' }),
    ).toBeVisible();
    expect(screen.getByRole('group', { name: 'Game board' })).toBeVisible();
  });

  it('shows live elapsed time in the toolbar', () => {
    setup(makeState(), { elapsedSeconds: 125 });

    expect(screen.getByText('2:05')).toBeVisible();
  });

  it('selects and deselects a tableau card', () => {
    setup(
      makeState({
        tableau: [[card('spades', 6)], [], [], [], [], [], []],
      }),
    );

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    expect(getBoard().selection).toEqual({
      source: { kind: 'tableau', index: 0 },
      cardIndex: 0,
    });
    expectAnnouncement('Selected 6 of spades');

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Selection cleared');
  });

  it('selects and deselects waste and foundation cards', () => {
    setup(
      makeState({
        waste: [card('clubs', 2), card('hearts', 3)],
        foundations: [
          pile('hearts', [card('hearts', 1), card('hearts', 2)]),
          pile(null),
          pile(null),
          pile(null),
        ],
      }),
    );

    act(() => {
      getBoard().onCardClick({ kind: 'waste' }, 1);
    });
    expect(getBoard().selection).toEqual({
      source: { kind: 'waste' },
      cardIndex: 1,
    });
    expectAnnouncement('Selected 3 of hearts');

    act(() => {
      getBoard().onCardClick({ kind: 'waste' }, 1);
    });
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Selection cleared');

    act(() => {
      getBoard().onCardClick({ kind: 'foundation', index: 0 }, 1);
    });
    expect(getBoard().selection).toEqual({
      source: { kind: 'foundation', index: 0 },
      cardIndex: 1,
    });
    expectAnnouncement('Selected 2 of hearts');

    act(() => {
      getBoard().onCardClick({ kind: 'foundation', index: 0 }, 1);
    });
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Selection cleared');
  });

  it('moves a selected card onto another tableau card', () => {
    const state = makeState({
      tableau: [[card('spades', 6)], [card('hearts', 7)], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 1 }, 0);
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'tableau', index: 1 },
    );
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved 6 of spades to tableau column 2');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('drop');
  });

  it('selects the clicked card when it cannot receive the selection', () => {
    const state = makeState({
      tableau: [[card('spades', 6)], [card('diamonds', 4)], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 1 }, 0);
    });

    expect(controller.move).not.toHaveBeenCalled();
    expect(getBoard().selection).toEqual({
      source: { kind: 'tableau', index: 1 },
      cardIndex: 0,
    });
    expectAnnouncement('Selected 4 of diamonds');
  });

  it('selects the waste when another card is already selected', () => {
    const state = makeState({
      waste: [card('hearts', 3)],
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onCardClick({ kind: 'waste' }, 0);
    });

    expect(controller.move).not.toHaveBeenCalled();
    expect(getBoard().selection).toEqual({
      source: { kind: 'waste' },
      cardIndex: 0,
    });
    expectAnnouncement('Selected 3 of hearts');
  });

  it('double-clicks a single card to its foundation', () => {
    const state = makeState({
      tableau: [[card('spades', 1)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardDoubleClick({ kind: 'tableau', index: 0 }, 0);
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 0 },
    );
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved Ace of spades to Spades foundation');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('drop');
  });

  it('double-clicks the waste top card to its foundation', () => {
    const state = makeState({
      waste: [card('clubs', 2), card('hearts', 1)],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardDoubleClick({ kind: 'waste' }, 1);
    });

    expect(controller.move).toHaveBeenCalledWith({ kind: 'waste' }, 1, {
      kind: 'foundation',
      index: 0,
    });
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved Ace of hearts to Hearts foundation');
  });

  it('ignores a double-click with no foundation move', () => {
    const state = makeState({
      tableau: [[card('spades', 2)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onCardDoubleClick({ kind: 'tableau', index: 0 }, 0);
    });

    expect(controller.move).not.toHaveBeenCalled();
    expect(getBoard().selection).toEqual({
      source: { kind: 'tableau', index: 0 },
      cardIndex: 0,
    });
    expectAnnouncement('Selected 2 of spades');
  });

  it('moves a selected card to an empty tableau column', () => {
    const state = makeState({
      tableau: [[card('spades', 13)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onEmptyPileClick({ kind: 'tableau', index: 1 });
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'tableau', index: 1 },
    );
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved King of spades to tableau column 2');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('drop');
  });

  it('moves a selected ace into the chosen foundation slot', () => {
    const state = makeState({
      tableau: [[card('hearts', 1)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onEmptyPileClick({ kind: 'foundation', index: 2 });
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'foundation', index: 2 },
    );
    expectAnnouncement('Moved Ace of hearts to Hearts foundation');
  });

  it('moves a selected lone ace to another foundation slot', () => {
    const state = makeState({
      foundations: [
        pile('hearts', [card('hearts', 1)]),
        pile('spades'),
        pile(null),
        pile(null),
      ],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'foundation', index: 0 }, 0);
    });
    act(() => {
      getBoard().onEmptyPileClick({ kind: 'foundation', index: 1 });
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'foundation', index: 0 },
      0,
      { kind: 'foundation', index: 1 },
    );
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved Ace of hearts to Hearts foundation');
  });

  it('clears the selection when an empty pile cannot accept it', () => {
    const state = makeState({
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onEmptyPileClick({ kind: 'tableau', index: 1 });
    });
    expectAnnouncement('Selection cleared');

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onEmptyPileClick({ kind: 'tableau', index: 1 });
    });

    expect(controller.move).not.toHaveBeenCalled();
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Selection cleared');
  });

  it('draws from the stock and clears the selection', () => {
    const state = makeState({
      stock: [card('clubs', 2, false), card('clubs', 3, false)],
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onStockClick();
    });

    expect(controller.draw).toHaveBeenCalledTimes(1);
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Drew 2 cards');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('draw');
  });

  it('draws a single card in draw-one mode', () => {
    const state = makeState({
      drawCount: 1,
      stock: [card('clubs', 3, false)],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onStockClick();
    });

    expect(controller.draw).toHaveBeenCalledTimes(1);
    expectAnnouncement('Drew 1 card');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('draw');
  });

  it('recycles the waste when the stock is empty', () => {
    const state = makeState({
      waste: [card('hearts', 2)],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onStockClick();
    });

    expect(controller.draw).toHaveBeenCalledTimes(1);
    expectAnnouncement('Recycled waste pile');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('redeal');
  });

  it('undoes the last move and clears the selection', async () => {
    const user = userEvent.setup();
    const state = makeState({
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
      history: [makeState()],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(controller.undo).toHaveBeenCalledTimes(1);
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Undid last move');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('click');
  });

  it('starts a new game from the toolbar and draw-count select', async () => {
    const user = userEvent.setup();
    const state = makeState({
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    await user.click(screen.getByRole('button', { name: 'New Game' }));

    expect(controller.newGame).toHaveBeenCalledWith(3);
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('New game started');

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Draw' }),
      '1',
    );

    expect(controller.newGame).toHaveBeenLastCalledWith(1);
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('New game started');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('click');
  });

  it('auto finishes the game when available', async () => {
    const user = userEvent.setup();
    const state = makeState({
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    const { controller } = setup(state, { canAutoFinish: true });

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    await user.click(screen.getByRole('button', { name: /Auto Finish/ }));

    expect(controller.autoFinish).toHaveBeenCalledTimes(1);
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Auto-finishing the game');
  });

  it('inerts the board while auto finish runs', () => {
    const { controller, rerender } = setup(makeState(), {
      isAutoFinishing: true,
    });

    expect(
      screen.getByRole('group', { name: 'Game board' }).closest('[inert]'),
    ).not.toBeNull();
    expect(screen.getByRole('button', { name: /Finishing/ })).toBeDisabled();

    controller.isAutoFinishing = false;
    rerender(<Solitaire />);

    expect(
      screen.getByRole('group', { name: 'Game board' }).closest('[inert]'),
    ).toBeNull();
  });

  it('waits for auto finish before showing the win dialog', () => {
    const wonState = makeState({ status: 'won' });
    const { controller, rerender } = setup(wonState, {
      isAutoFinishing: true,
    });

    expect(
      screen.queryByRole('dialog', { name: 'You win!' }),
    ).not.toBeInTheDocument();

    controller.isAutoFinishing = false;
    rerender(<Solitaire />);

    expect(screen.getByRole('dialog', { name: 'You win!' })).toBeVisible();
  });

  it('handles drag start and valid drops', () => {
    const state = makeState({
      tableau: [
        [card('clubs', 8), card('diamonds', 7)],
        [card('hearts', 9)],
        [],
        [],
        [],
        [],
        [],
      ],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });
    act(() => {
      getBoard().onDragStart();
    });

    expect(getBoard().selection).toBeNull();

    act(() => {
      getBoard().onDrop(
        { source: { kind: 'tableau', index: 0 }, cardIndex: 0 },
        { kind: 'tableau', index: 1 },
      );
    });

    expect(controller.move).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
      { kind: 'tableau', index: 1 },
    );
    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Moved 2 cards to tableau column 2');
    expect(mockedPlaySound).toHaveBeenLastCalledWith('drop');
  });

  it('ignores invalid drops', () => {
    const state = makeState({
      tableau: [
        [card('clubs', 8), card('diamonds', 7)],
        [card('hearts', 9)],
        [],
        [],
        [],
        [],
        [],
      ],
    });
    const { controller } = setup(state);

    act(() => {
      getBoard().onDrop(
        { source: { kind: 'tableau', index: 1 }, cardIndex: 0 },
        { kind: 'tableau', index: 0 },
      );
    });

    expect(controller.move).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('handles Escape to clear a selection', () => {
    const state = makeState({
      tableau: [[card('spades', 6)], [], [], [], [], [], []],
    });
    setup(state);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => {
      getBoard().onCardClick({ kind: 'tableau', index: 0 }, 0);
    });

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(getBoard().selection).toEqual({
      source: { kind: 'tableau', index: 0 },
      cardIndex: 0,
    });

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(getBoard().selection).toBeNull();
    expectAnnouncement('Selection cleared');

    fireEvent.keyDown(document, { key: 'Escape' });
    expectAnnouncement('Selection cleared');
  });

  it('shows the win dialog, closes it, and reopens it on undo', async () => {
    const user = userEvent.setup();
    const wonState: GameState = makeState({
      foundations: [
        pile('clubs', fullSuit('clubs')),
        pile('diamonds', fullSuit('diamonds')),
        pile('hearts', fullSuit('hearts')),
        pile('spades', fullSuit('spades')),
      ],
      status: 'won',
      elapsedSeconds: 65,
      moves: 50,
      score: 500,
      stats: {
        gamesWon: 1,
        bestTimeSeconds: 65,
        fewestMoves: 50,
      },
      history: [makeState()],
    });
    const { controller } = setup(wonState, {
      elapsedSeconds: 65,
    });

    const dialog = screen.getByRole('dialog', { name: 'You win!' });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent(/1 win/);
    expect(dialog).toHaveTextContent(/Best time\s*1:05/);
    expect(dialog).toHaveTextContent(/Fewest moves\s*50/);

    await user.click(screen.getByRole('button', { name: 'View board' }));
    expect(
      screen.queryByRole('dialog', { name: 'You win!' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(controller.undo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'You win!' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Play again' }));
    expect(controller.newGame).toHaveBeenCalledWith(3);
    expectAnnouncement('New game started');
    expect(
      within(screen.getByRole('dialog')).getByText('You win!'),
    ).toBeVisible();
  });

  it('plays the success sound when the game transitions to won', () => {
    const state = makeState();
    const { controller, rerender } = setup(state);

    expect(mockedPlaySound).not.toHaveBeenCalledWith('success');

    controller.state = { ...controller.state, status: 'won' };
    rerender(<Solitaire />);

    expect(mockedPlaySound).toHaveBeenCalledWith('success');
  });

  it('updates audio settings from the toolbar', async () => {
    const user = userEvent.setup();
    const { controller } = setup(makeState());

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Sound' }));

    expect(controller.updateSettings).toHaveBeenCalledWith({
      ...DEFAULT_SETTINGS,
      sound: { enabled: false, volume: 0.5 },
    });
  });
});
