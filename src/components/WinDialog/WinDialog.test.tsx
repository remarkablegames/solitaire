import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { WinDialog } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

function createProps() {
  return {
    elapsedSeconds: 65,
    moves: 12,
    score: 340,
    stats: {
      gamesWon: 0,
      bestTimeSeconds: null,
      fewestMoves: null,
    },
    onNewGame: vi.fn(),
    onClose: vi.fn(),
  };
}

describe('WinDialog', () => {
  it('shows the game result and lifetime record', () => {
    render(<WinDialog {...createProps()} />);

    const dialog = screen.getByRole('dialog', { name: 'You win!' });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent('Every suit is home.');
    expect(within(dialog).getByText('1:05')).toBeVisible();
    expect(within(dialog).getByText('12')).toBeVisible();
    expect(within(dialog).getByText('340')).toBeVisible();
    expect(dialog).toHaveTextContent(/0 wins/);
    expect(dialog).toHaveTextContent(/Best time\s*—/);
    expect(dialog).toHaveTextContent(/Fewest moves\s*—/);
  });

  it('shows plural wins and stored records', () => {
    const props = createProps();
    render(
      <WinDialog
        {...props}
        elapsedSeconds={0}
        stats={{
          gamesWon: 2,
          bestTimeSeconds: 65,
          fewestMoves: 40,
        }}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'You win!' });
    expect(dialog).toHaveTextContent(/2 wins/);
    expect(dialog).toHaveTextContent(/Best time\s*1:05/);
    expect(dialog).toHaveTextContent(/Fewest moves\s*40/);
    expect(within(dialog).getByText('0:00')).toBeVisible();
  });

  it('uses singular wording for one win', () => {
    const props = createProps();
    render(
      <WinDialog
        {...props}
        stats={{
          gamesWon: 1,
          bestTimeSeconds: null,
          fewestMoves: 40,
        }}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'You win!' })).toHaveTextContent(
      /1 win/,
    );
  });

  it('focuses Play again and forwards both buttons', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<WinDialog {...props} />);

    const playAgain = screen.getByRole('button', { name: 'Play again' });
    expect(playAgain).toHaveFocus();

    await user.click(playAgain);
    expect(props.onNewGame).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'View board' }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape only', () => {
    const props = createProps();
    render(<WinDialog {...props} />);
    const dialog = screen.getByRole('dialog', { name: 'You win!' });

    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(props.onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
