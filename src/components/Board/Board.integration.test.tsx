import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  Card as CardModel,
  FoundationPile,
  Foundations,
  GameState,
  Suit,
} from 'src/types';

import type { BoardProps } from '.';
import { Board } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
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

function makeState(): GameState {
  return {
    drawCount: 3,
    stock: [card('clubs', 6, false), card('clubs', 7, false)],
    waste: [],
    foundations: emptyFoundations(),
    tableau: [[card('spades', 6)], [card('hearts', 7)], [], [], [], [], []],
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
  };
}

function makeProps(): BoardProps {
  return {
    state: makeState(),
    selection: null,
    onStockClick: vi.fn(),
    onCardClick: vi.fn(),
    onCardDoubleClick: vi.fn(),
    onEmptyPileClick: vi.fn(),
    onDragStart: vi.fn(),
    onDrop: vi.fn(),
  };
}

describe('Board integration with dnd-kit', () => {
  it('mounts with the real drag-and-drop provider and handles clicks', async () => {
    const user = userEvent.setup();
    const props = makeProps();
    render(<Board {...props} />);

    expect(
      screen.getByRole('group', { name: 'Solitaire board' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: '6 of spades' }));
    expect(props.onCardClick).toHaveBeenCalledWith(
      { kind: 'tableau', index: 0 },
      0,
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Draw 3 cards (2 remaining)',
      }),
    );
    expect(props.onStockClick).toHaveBeenCalledTimes(1);
  });
});
