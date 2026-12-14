import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Card as CardModel } from 'src/types';

import { DraggableCard } from '.';

const { useDraggableMock } = vi.hoisted(() => ({
  useDraggableMock: vi.fn(),
}));

vi.mock('@dnd-kit/react', () => ({
  useDraggable: useDraggableMock,
}));

const card: CardModel = {
  id: 'spades-5',
  suit: 'spades',
  rank: 5,
  faceUp: true,
};

describe('DraggableCard', () => {
  beforeEach(() => {
    useDraggableMock.mockReset();
    useDraggableMock.mockReturnValue({
      ref: vi.fn(),
      isDragging: false,
    });
  });

  it('registers the card as draggable and forwards clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const ref = vi.fn();
    useDraggableMock.mockReturnValue({ ref, isDragging: false });

    render(
      <DraggableCard
        card={card}
        cardIndex={2}
        onClick={onClick}
        source={{ kind: 'tableau', index: 0 }}
      />,
    );

    const button = screen.getByRole('button', { name: '5 of spades' });
    expect(button).toBeVisible();
    expect(useDraggableMock).toHaveBeenCalledWith({
      id: 'spades-5',
      data: {
        source: { kind: 'tableau', index: 0 },
        cardIndex: 2,
      },
    });
    expect(ref).toHaveBeenCalledWith(button);

    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).not.toHaveClass('opacity-40');
  });

  it('dims cards that are explicitly being dragged', () => {
    render(
      <DraggableCard
        card={card}
        cardIndex={0}
        dragging
        onClick={vi.fn()}
        source={{ kind: 'waste' }}
      />,
    );

    expect(screen.getByRole('button', { name: '5 of spades' })).toHaveClass(
      'opacity-40',
    );
  });

  it('dims cards reported as dragging by dnd-kit', () => {
    useDraggableMock.mockReturnValue({
      ref: vi.fn(),
      isDragging: true,
    });

    render(
      <DraggableCard
        card={card}
        cardIndex={1}
        dragging={false}
        onClick={vi.fn()}
        source={{ kind: 'foundation', suit: 'spades' }}
      />,
    );

    expect(screen.getByRole('button', { name: '5 of spades' })).toHaveClass(
      'opacity-40',
    );
  });
});
