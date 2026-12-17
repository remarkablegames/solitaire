import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { Card as CardModel } from 'src/types';

import type { DraggableCardProps } from '../DraggableCard';
import { Foundation } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

vi.mock('../DraggableCard', () => ({
  DraggableCard: ({
    card,
    dragging,
    onClick,
    selected,
    viewTransitionName,
  }: DraggableCardProps) => {
    const [mountedCard] = useState(card.id);

    return (
      <button
        aria-label={`draggable ${card.id}`}
        aria-pressed={selected}
        className={dragging ? 'dragging' : undefined}
        data-mounted-card={mountedCard}
        data-view-transition-name={viewTransitionName}
        onClick={onClick}
      />
    );
  },
}));

const aceOfHearts: CardModel = {
  id: 'hearts-1',
  suit: 'hearts',
  rank: 1,
  faceUp: true,
};

const twoOfHearts: CardModel = {
  id: 'hearts-2',
  suit: 'hearts',
  rank: 2,
  faceUp: true,
};

describe('Foundation', () => {
  it('shows a disabled empty slot until a selection exists', async () => {
    const user = userEvent.setup();
    const onEmptyClick = vi.fn();
    const dropRef = vi.fn();
    const props = {
      index: 0,
      suit: 'hearts' as const,
      cards: [],
      selected: false,
      dragging: false,
      hasSelection: false,
      isDropTarget: false,
      isValidTarget: false,
      dropRef,
      onCardClick: vi.fn(),
      onEmptyClick,
    };
    const { rerender } = render(<Foundation {...props} />);

    const group = screen.getByRole('group', {
      name: 'Hearts foundation',
    });
    expect(group).toBeVisible();
    expect(dropRef).toHaveBeenCalledWith(group);

    const emptyButton = screen.getByRole('button', {
      name: 'Empty Hearts foundation',
    });
    expect(emptyButton).toBeVisible();
    expect(emptyButton).toBeDisabled();

    await user.click(emptyButton);
    expect(onEmptyClick).not.toHaveBeenCalled();

    rerender(<Foundation {...props} hasSelection />);

    const enabledButton = screen.getByRole('button', {
      name: 'Empty Hearts foundation',
    });
    expect(enabledButton).toBeEnabled();

    await user.click(enabledButton);
    expect(onEmptyClick).toHaveBeenCalledTimes(1);
  });

  it('reveals the card underneath while dragging the top card', () => {
    render(
      <Foundation
        cards={[aceOfHearts, twoOfHearts]}
        dragging
        dropRef={vi.fn()}
        hasSelection={false}
        index={1}
        isDropTarget={false}
        isValidTarget={false}
        onCardClick={vi.fn()}
        onEmptyClick={vi.fn()}
        selected
        suit="hearts"
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'draggable hearts-2' }),
    ).not.toBeInTheDocument();

    const underneath = screen.getByRole('button', {
      name: 'draggable hearts-1',
    });
    expect(underneath).toBeVisible();
    expect(underneath).toHaveAttribute(
      'data-view-transition-name',
      'card-hearts-1',
    );

    expect(
      screen.queryByRole('button', { name: 'Empty Hearts foundation' }),
    ).not.toBeInTheDocument();
  });

  it('remounts the revealed card so an active drag keeps its source', () => {
    const props = {
      cards: [aceOfHearts, twoOfHearts],
      dragging: false,
      dropRef: vi.fn(),
      hasSelection: false,
      index: 1,
      isDropTarget: false,
      isValidTarget: false,
      onCardClick: vi.fn(),
      onEmptyClick: vi.fn(),
      selected: false,
      suit: 'hearts' as const,
    };
    const { rerender } = render(<Foundation {...props} />);

    expect(
      screen.getByRole('button', { name: 'draggable hearts-2' }),
    ).toHaveAttribute('data-mounted-card', 'hearts-2');

    rerender(<Foundation {...props} dragging />);

    expect(
      screen.getByRole('button', { name: 'draggable hearts-1' }),
    ).toHaveAttribute('data-mounted-card', 'hearts-1');
  });

  it('names the top card for view transitions', () => {
    render(
      <Foundation
        cards={[aceOfHearts, twoOfHearts]}
        dragging={false}
        dropRef={vi.fn()}
        hasSelection={false}
        index={1}
        isDropTarget={false}
        isValidTarget={false}
        onCardClick={vi.fn()}
        onEmptyClick={vi.fn()}
        selected={false}
        suit="hearts"
      />,
    );

    expect(
      screen.getByRole('button', { name: 'draggable hearts-2' }),
    ).toHaveAttribute('data-view-transition-name', 'card-hearts-2');
  });

  it('shows the empty placeholder while dragging the only card', () => {
    render(
      <Foundation
        cards={[aceOfHearts]}
        dragging
        dropRef={vi.fn()}
        hasSelection={false}
        index={1}
        isDropTarget={false}
        isValidTarget={false}
        onCardClick={vi.fn()}
        onEmptyClick={vi.fn()}
        selected
        suit="hearts"
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'draggable hearts-1' }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Empty Hearts foundation' }),
    ).toBeVisible();
  });

  it('labels an unassigned slot and lets an ace claim it', async () => {
    const user = userEvent.setup();
    const onEmptyClick = vi.fn();
    const props = {
      cards: [],
      dragging: false,
      dropRef: vi.fn(),
      hasSelection: false,
      index: 2,
      isDropTarget: false,
      isValidTarget: false,
      onCardClick: vi.fn(),
      onEmptyClick,
      selected: false,
      suit: null,
    };
    const { rerender } = render(<Foundation {...props} />);

    expect(
      screen.getByRole('group', { name: 'Foundation slot 3' }),
    ).toBeVisible();

    const emptyButton = screen.getByRole('button', {
      name: 'Empty foundation slot 3',
    });
    expect(emptyButton).toBeDisabled();
    expect(emptyButton).toHaveTextContent('A');

    rerender(<Foundation {...props} hasSelection />);

    await user.click(
      screen.getByRole('button', { name: 'Empty foundation slot 3' }),
    );
    expect(onEmptyClick).toHaveBeenCalledTimes(1);
  });

  it('highlights drop targets and valid destinations', () => {
    const props = {
      index: 2,
      suit: 'hearts' as const,
      cards: [],
      selected: false,
      dragging: false,
      hasSelection: false,
      isDropTarget: false,
      isValidTarget: false,
      dropRef: vi.fn(),
      onCardClick: vi.fn(),
      onEmptyClick: vi.fn(),
    };
    const { rerender } = render(<Foundation {...props} />);
    const group = screen.getByRole('group', {
      name: 'Hearts foundation',
    });

    expect(group).not.toHaveClass('ring-2');
    expect(group).not.toHaveClass('ring-1');

    rerender(<Foundation {...props} isValidTarget />);
    expect(
      screen.getByRole('group', { name: 'Hearts foundation' }),
    ).toHaveClass('ring-1');

    rerender(<Foundation {...props} isDropTarget isValidTarget />);
    expect(
      screen.getByRole('group', { name: 'Hearts foundation' }),
    ).toHaveClass('ring-2');
  });
});
