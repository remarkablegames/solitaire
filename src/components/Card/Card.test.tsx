import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import type { Card as CardModel } from 'src/types';
import { playHoverSound } from 'src/utils';

import { Card } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

const mockedPlayHoverSound = vi.mocked(playHoverSound);

const aceOfSpades: CardModel = {
  id: 'spades-1',
  suit: 'spades',
  rank: 1,
  faceUp: true,
};

const aceOfHearts: CardModel = {
  id: 'hearts-1',
  suit: 'hearts',
  rank: 1,
  faceUp: true,
};

const hiddenCard: CardModel = {
  id: 'clubs-10',
  suit: 'clubs',
  rank: 10,
  faceUp: false,
};

describe('Card', () => {
  beforeEach(() => {
    mockedPlayHoverSound.mockReset();
  });

  it('renders face-up cards as labelled buttons with red and black faces', () => {
    render(
      <>
        <Card card={aceOfSpades} onClick={vi.fn()} />
        <Card card={aceOfHearts} onClick={vi.fn()} />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Ace of spades' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ace of hearts' })).toBeVisible();
    expect(screen.queryByText('10')).not.toBeInTheDocument();
  });

  it('renders a face-down card without interaction as hidden content', () => {
    const { container } = render(<Card card={hiddenCard} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    const back = container.firstElementChild;
    expect(back).toBeVisible();
    expect(back).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders a playable face-down card such as the stock', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Card
        card={hiddenCard}
        label="Draw 3 cards (24 remaining)"
        onClick={onClick}
      />,
    );

    const button = screen.getByRole('button', {
      name: 'Draw 3 cards (24 remaining)',
    });
    expect(button).toBeVisible();

    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses a custom label and reports selection, dragging, and styling', () => {
    const onClick = vi.fn();
    render(
      <Card
        card={aceOfSpades}
        className="custom-card"
        dragging
        label="Custom card label"
        onClick={onClick}
        selected
        style={{ marginTop: '-105%' }}
      />,
    );

    const button = screen.getByRole('button', {
      name: 'Custom card label',
    });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveClass('custom-card');
    expect(button).toHaveClass('opacity-40');
    expect(button).toHaveStyle({ marginTop: '-105%' });
  });

  it('names a card for view transitions', () => {
    render(
      <Card
        card={aceOfSpades}
        onClick={vi.fn()}
        viewTransitionName="card-spades-1"
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Ace of spades' }).style
        .viewTransitionName,
    ).toBe('card-spades-1');
  });

  it('names a static card for view transitions', () => {
    const { container } = render(
      <Card card={hiddenCard} viewTransitionName="card-clubs-10" />,
    );

    expect(
      container.querySelector<HTMLElement>('div')?.style.viewTransitionName,
    ).toBe('card-clubs-10');
  });

  it('calls click and double-click handlers', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    render(
      <Card
        card={aceOfSpades}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
      />,
    );

    const button = screen.getByRole('button', {
      name: 'Ace of spades',
    });

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    await user.dblClick(button);
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
  });

  it('forwards a ref to the card button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Card card={aceOfSpades} onClick={vi.fn()} ref={ref} />);

    expect(ref.current).toBe(
      screen.getByRole('button', { name: 'Ace of spades' }),
    );
  });

  it('plays the hover sound for mouse pointers only', () => {
    render(<Card card={aceOfSpades} onClick={vi.fn()} />);
    const button = screen.getByRole('button', { name: 'Ace of spades' });

    fireEvent.pointerEnter(button, { pointerType: 'mouse' });
    expect(mockedPlayHoverSound).toHaveBeenCalledTimes(1);

    fireEvent.pointerEnter(button, { pointerType: 'touch' });
    expect(mockedPlayHoverSound).toHaveBeenCalledTimes(1);
  });
});
