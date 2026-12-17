import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Card as CardModel } from 'src/types';

import type { DraggableCardProps } from '../DraggableCard';
import { StockWaste } from '.';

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
    viewTransitionName,
  }: DraggableCardProps) => (
    <button
      aria-label={`draggable ${card.id}`}
      aria-pressed={selected}
      className={dragging ? 'dragging' : undefined}
      data-view-transition-name={viewTransitionName}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    />
  ),
}));

const stockTop: CardModel = {
  id: 'clubs-10',
  suit: 'clubs',
  rank: 10,
  faceUp: false,
};

const wasteCard: CardModel = {
  id: 'hearts-2',
  suit: 'hearts',
  rank: 2,
  faceUp: true,
};

const secondWasteCard: CardModel = {
  ...wasteCard,
  id: 'hearts-3',
  rank: 3,
};

const thirdWasteCard: CardModel = {
  ...wasteCard,
  id: 'hearts-4',
  rank: 4,
};

const fourthWasteCard: CardModel = {
  ...wasteCard,
  id: 'hearts-5',
  rank: 5,
};

function createProps() {
  return {
    stock: [stockTop],
    waste: [wasteCard],
    drawCount: 3 as const,
    wasteSelected: false,
    wasteDragging: false,
    onStockClick: vi.fn(),
    onWasteClick: vi.fn(),
    onWasteDoubleClick: vi.fn(),
  };
}

describe('StockWaste', () => {
  it('draws the configured number of cards from the stock', async () => {
    const user = userEvent.setup();
    const props = {
      ...createProps(),
      stock: [stockTop, stockTop],
    };
    const { rerender } = render(<StockWaste {...props} />);

    const stockButton = screen.getByRole('button', {
      name: 'Draw 3 cards (2 remaining)',
    });
    expect(stockButton).toBeVisible();

    await user.click(stockButton);
    expect(props.onStockClick).toHaveBeenCalledTimes(1);

    rerender(<StockWaste {...props} drawCount={1} />);

    expect(
      screen.getByRole('button', {
        name: 'Draw 1 card (2 remaining)',
      }),
    ).toBeVisible();
  });

  it('recycles the waste pile when the stock is empty', async () => {
    const user = userEvent.setup();
    const props = {
      ...createProps(),
      stock: [],
      waste: [wasteCard],
    };
    const { rerender } = render(<StockWaste {...props} />);

    const recycleButton = screen.getByRole('button', {
      name: 'Recycle 1 waste card',
    });
    expect(recycleButton).toBeVisible();
    expect(recycleButton).toBeEnabled();

    await user.click(recycleButton);
    expect(props.onStockClick).toHaveBeenCalledTimes(1);

    rerender(<StockWaste {...props} waste={[wasteCard, secondWasteCard]} />);

    expect(
      screen.getByRole('button', {
        name: 'Recycle 2 waste cards',
      }),
    ).toBeVisible();
  });

  it('disables the stock when stock and waste are empty', () => {
    const props = {
      ...createProps(),
      stock: [],
      waste: [],
    };
    render(<StockWaste {...props} />);

    const stockButton = screen.getByRole('button', {
      name: 'Stock and waste are empty',
    });
    expect(stockButton).toBeVisible();
    expect(stockButton).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /draggable/ }),
    ).not.toBeInTheDocument();
  });

  it('fans the last three waste cards when drawing three', () => {
    const props = {
      ...createProps(),
      waste: [wasteCard, secondWasteCard, thirdWasteCard, fourthWasteCard],
    };
    render(<StockWaste {...props} />);

    const wastePile = screen.getByRole('group', { name: 'Waste pile' });
    expect(wastePile.children).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /^draggable/ })).toHaveLength(
      1,
    );
    const topWasteCard = screen.getByRole('button', {
      name: 'draggable hearts-5',
    });
    expect(topWasteCard).toBeVisible();
    expect(topWasteCard).toHaveAttribute(
      'data-view-transition-name',
      'card-hearts-5',
    );
  });

  it('shows only the top waste card when drawing one', () => {
    const props = {
      ...createProps(),
      drawCount: 1 as const,
      waste: [wasteCard, secondWasteCard, thirdWasteCard],
    };
    render(<StockWaste {...props} />);

    const wastePile = screen.getByRole('group', { name: 'Waste pile' });
    expect(wastePile.children).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'draggable hearts-4' }),
    ).toBeVisible();
  });

  it('hides the top waste card while dragging', () => {
    const props = {
      ...createProps(),
      waste: [wasteCard, secondWasteCard],
      wasteDragging: true,
      wasteSelected: true,
    };
    render(<StockWaste {...props} />);

    expect(
      screen.queryByRole('button', { name: 'draggable hearts-3' }),
    ).not.toBeInTheDocument();
  });

  it('reveals the card beneath the top waste card while dragging when drawing one', () => {
    const props = {
      ...createProps(),
      drawCount: 1 as const,
      waste: [wasteCard, secondWasteCard],
      wasteDragging: true,
    };
    render(<StockWaste {...props} />);

    const wastePile = screen.getByRole('group', { name: 'Waste pile' });

    expect(
      screen.queryByRole('button', { name: 'draggable hearts-3' }),
    ).not.toBeInTheDocument();

    expect(wastePile.querySelector('div[aria-hidden="true"]')).not.toBeNull();
  });
});
