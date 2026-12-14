import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Toolbar } from '.';

function createProps() {
  return {
    drawCount: 3 as const,
    elapsedSeconds: 65,
    moves: 12,
    score: 340,
    canUndo: false,
    onNewGame: vi.fn(),
    onUndo: vi.fn(),
    onDrawCountChange: vi.fn(),
  };
}

describe('Toolbar', () => {
  it('shows the game statistics', () => {
    render(<Toolbar {...createProps()} />);

    expect(screen.getByText('340')).toBeVisible();
    expect(screen.getByText('1:05')).toBeVisible();
    expect(screen.getByText('12')).toBeVisible();
  });

  it('starts a new game', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<Toolbar {...props} />);

    await user.click(screen.getByRole('button', { name: 'New Game' }));

    expect(props.onNewGame).toHaveBeenCalledTimes(1);
  });

  it('disables undo until there is history', async () => {
    const user = userEvent.setup();
    const props = createProps();
    const { rerender } = render(<Toolbar {...props} />);

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

    rerender(<Toolbar {...props} canUndo />);

    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo).toBeEnabled();

    await user.click(undo);

    expect(props.onUndo).toHaveBeenCalledTimes(1);
  });

  it('changes the draw count', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<Toolbar {...props} />);

    const select = screen.getByRole('combobox', { name: 'Draw' });
    expect(select).toHaveValue('3');

    await user.selectOptions(select, '1');
    expect(props.onDrawCountChange).toHaveBeenCalledWith(1);

    await user.selectOptions(select, '3');
    expect(props.onDrawCountChange).toHaveBeenCalledWith(3);
  });
});
