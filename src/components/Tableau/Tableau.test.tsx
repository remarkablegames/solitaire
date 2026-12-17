import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Card as CardModel } from 'src/types';

import type { DraggableCardProps } from '../DraggableCard';
import { Tableau } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

vi.mock('../DraggableCard', () => ({
  DraggableCard: ({
    card,
    dragging,
    onClick,
    onDoubleClick,
    selected,
    style,
    viewTransitionName,
  }: DraggableCardProps) => (
    <button
      aria-label={`draggable ${card.id}`}
      aria-pressed={selected}
      className={dragging ? 'dragging' : undefined}
      data-view-transition-name={viewTransitionName}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      style={style}
    />
  ),
}));

const hidden: CardModel = {
  id: 'spades-13',
  suit: 'spades',
  rank: 13,
  faceUp: false,
};

const hiddenTwo: CardModel = {
  id: 'clubs-9',
  suit: 'clubs',
  rank: 9,
  faceUp: false,
};

const queenOfHearts: CardModel = {
  id: 'hearts-12',
  suit: 'hearts',
  rank: 12,
  faceUp: true,
};

const jackOfClubs: CardModel = {
  id: 'clubs-11',
  suit: 'clubs',
  rank: 11,
  faceUp: true,
};

function createProps() {
  return {
    cards: [hidden, queenOfHearts, jackOfClubs],
    columnIndex: 0,
    selection: null,
    dragSource: null,
    hasSelection: false,
    isDropTarget: false,
    isValidTarget: false,
    dropRef: vi.fn(),
    onCardClick: vi.fn(),
    onCardDoubleClick: vi.fn(),
    onEmptyClick: vi.fn(),
  };
}

describe('Tableau', () => {
  it('shows a disabled empty column until a selection exists', async () => {
    const user = userEvent.setup();
    const props = {
      ...createProps(),
      cards: [],
    };
    const { rerender } = render(<Tableau {...props} />);

    const group = screen.getByRole('group', {
      name: 'Tableau column 1',
    });
    expect(group).toBeVisible();
    expect(props.dropRef).toHaveBeenCalledWith(group);

    const emptyButton = screen.getByRole('button', {
      name: 'Empty tableau column 1',
    });
    expect(emptyButton).toBeVisible();
    expect(emptyButton).toBeDisabled();

    await user.click(emptyButton);
    expect(props.onEmptyClick).not.toHaveBeenCalled();

    rerender(<Tableau {...props} hasSelection />);

    const enabledButton = screen.getByRole('button', {
      name: 'Empty tableau column 1',
    });
    expect(enabledButton).toBeEnabled();

    await user.click(enabledButton);
    expect(props.onEmptyClick).toHaveBeenCalledTimes(1);
  });

  it('stacks face-down and face-up cards with decreasing offsets', () => {
    const props = createProps();
    const { container } = render(
      <Tableau
        {...props}
        cards={[hidden, hiddenTwo, queenOfHearts, jackOfClubs]}
      />,
    );

    const cards = [
      screen.getByRole('button', { name: 'draggable hearts-12' }),
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    ];

    expect(
      screen.queryByRole('button', { name: 'draggable spades-13' }),
    ).not.toBeInTheDocument();
    expect(cards[0]).toHaveStyle({ marginTop: '-105%' });
    expect(cards[1]).toHaveStyle({ marginTop: '-105%' });

    const hiddenCards = container.querySelectorAll('div[aria-hidden="true"]');
    expect(hiddenCards).toHaveLength(2);
    expect(hiddenCards[0]).not.toHaveStyle({ marginTop: '-120%' });
    expect(hiddenCards[1]).toHaveStyle({ marginTop: '-120%' });
  });

  it('names only the top face-up card for view transitions', () => {
    render(<Tableau {...createProps()} />);

    expect(
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    ).toHaveAttribute('data-view-transition-name', 'card-clubs-11');
    expect(
      screen.getByRole('button', { name: 'draggable hearts-12' }),
    ).not.toHaveAttribute('data-view-transition-name');
  });

  it('does not name a face-down top card', () => {
    const props = {
      ...createProps(),
      cards: [hidden],
    };
    const { container } = render(<Tableau {...props} />);

    expect(
      container.querySelector<HTMLElement>('div[aria-hidden="true"]')?.style
        .viewTransitionName,
    ).toBe('');
  });

  it('forwards card clicks and double-clicks with their indices', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<Tableau {...props} />);

    await user.click(
      screen.getByRole('button', { name: 'draggable hearts-12' }),
    );
    expect(props.onCardClick).toHaveBeenCalledWith(1);

    await user.dblClick(
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    );
    expect(props.onCardDoubleClick).toHaveBeenCalledWith(2);
  });

  it('marks selected cards and dims dragged runs', () => {
    const props = createProps();
    const { rerender } = render(
      <Tableau
        {...props}
        dragSource={{
          source: { kind: 'tableau', index: 0 },
          cardIndex: 1,
        }}
        selection={{
          source: { kind: 'tableau', index: 0 },
          cardIndex: 2,
        }}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'draggable hearts-12' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'draggable clubs-11' }),
    ).not.toBeInTheDocument();

    rerender(
      <Tableau
        {...props}
        dragSource={{ source: { kind: 'waste' }, cardIndex: 0 }}
        selection={{ source: { kind: 'waste' }, cardIndex: 0 }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'draggable hearts-12' }),
    ).not.toHaveClass('dragging');
    expect(
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    ).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Tableau
        {...props}
        dragSource={{
          source: { kind: 'tableau', index: 1 },
          cardIndex: 0,
        }}
        selection={{
          source: { kind: 'tableau', index: 0 },
          cardIndex: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'draggable hearts-12' }),
    ).not.toHaveClass('dragging');
    expect(
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    ).not.toHaveAttribute('aria-pressed', 'true');
  });

  it('does not select cards in other positions', () => {
    const props = createProps();
    const { rerender } = render(
      <Tableau
        {...props}
        selection={{
          source: { kind: 'tableau', index: 0 },
          cardIndex: 0,
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'draggable clubs-11' }),
    ).not.toHaveAttribute('aria-pressed', 'true');

    rerender(
      <Tableau
        {...props}
        selection={{
          source: { kind: 'tableau', index: 0 },
          cardIndex: 2,
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'draggable hearts-12' }),
    ).not.toHaveAttribute('aria-pressed', 'true');
  });

  it('highlights drop targets and valid destinations', () => {
    const props = createProps();
    const { rerender } = render(<Tableau {...props} />);

    expect(
      screen.getByRole('group', { name: 'Tableau column 1' }),
    ).not.toHaveClass('ring-2');

    rerender(<Tableau {...props} isValidTarget />);
    expect(screen.getByRole('group', { name: 'Tableau column 1' })).toHaveClass(
      'ring-1',
    );

    rerender(<Tableau {...props} isDropTarget isValidTarget />);
    expect(screen.getByRole('group', { name: 'Tableau column 1' })).toHaveClass(
      'ring-2',
    );
  });
});
