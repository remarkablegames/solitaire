import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_SETTINGS } from 'src/constants';
import { playSound } from 'src/utils';

import { Toolbar } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
  playSound: vi.fn(),
}));

const mockedPlaySound = vi.mocked(playSound);

function createProps() {
  return {
    drawCount: 3 as const,
    elapsedSeconds: 65,
    moves: 12,
    score: 340,
    settings: DEFAULT_SETTINGS,
    canUndo: false,
    canAutoFinish: false,
    isAutoFinishing: false,
    onNewGame: vi.fn(),
    onUndo: vi.fn(),
    onDrawCountChange: vi.fn(),
    onAutoFinish: vi.fn(),
    onSettingsChange: vi.fn(),
  };
}

describe('Toolbar', () => {
  beforeEach(() => {
    mockedPlaySound.mockReset();
  });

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

  it('plays the click sound when the draw count changes', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<Toolbar {...props} />);

    const select = screen.getByRole('combobox', { name: 'Draw' });

    await user.selectOptions(select, '1');

    expect(mockedPlaySound).toHaveBeenCalledWith('click');
  });

  it('only offers auto finish when the game is ready', async () => {
    const user = userEvent.setup();
    const props = createProps();
    const { rerender } = render(<Toolbar {...props} />);

    expect(
      screen.queryByRole('button', { name: /Auto Finish/ }),
    ).not.toBeInTheDocument();

    rerender(<Toolbar {...props} canAutoFinish />);

    const autoFinish = screen.getByRole('button', { name: /Auto Finish/ });
    expect(autoFinish).toBeEnabled();

    await user.click(autoFinish);

    expect(props.onAutoFinish).toHaveBeenCalledTimes(1);
  });

  it('disables auto finish while it runs', () => {
    const props = createProps();
    render(<Toolbar {...props} isAutoFinishing />);

    const finishing = screen.getByRole('button', { name: /Finishing/ });
    expect(finishing).toBeVisible();
    expect(finishing).toBeDisabled();
  });

  it('forwards settings changes from the settings menu', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<Toolbar {...props} />);

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Sound' }));

    expect(props.onSettingsChange).toHaveBeenCalledWith({
      ...DEFAULT_SETTINGS,
      sound: { enabled: false, volume: 0.5 },
    });
  });
});
