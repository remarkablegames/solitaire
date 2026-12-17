import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Settings } from 'src/types';
import { playSound } from 'src/utils';

import { SettingsMenu } from '.';

vi.mock('src/utils', () => ({
  playHoverSound: vi.fn(),
  playSound: vi.fn(),
}));

const mockedPlaySound = vi.mocked(playSound);

function createSettings(): Settings {
  return {
    sound: { enabled: true, volume: 0.5 },
    music: { enabled: true, volume: 0.5 },
  };
}

function createProps() {
  return {
    settings: createSettings(),
    onChange: vi.fn(),
  };
}

async function openMenu(): Promise<HTMLElement> {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Settings' });
  await user.click(trigger);
  return trigger;
}

describe('SettingsMenu', () => {
  beforeEach(() => {
    mockedPlaySound.mockReset();
  });

  it('starts closed and opens and closes from the gear button', async () => {
    render(<SettingsMenu {...createProps()} />);

    const trigger = screen.getByRole('button', { name: 'Settings' });
    expect(trigger).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('dialog', { name: 'Settings' }),
    ).not.toBeInTheDocument();

    await userEvent.setup().click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    expect(mockedPlaySound).toHaveBeenCalledWith('click');
    expect(screen.getByRole('button', { name: 'Sound' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Music' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('slider', { name: 'Sound volume' })).toHaveValue(
      '0.5',
    );
    expect(screen.getByRole('slider', { name: 'Music volume' })).toHaveValue(
      '0.5',
    );

    await userEvent.setup().click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(mockedPlaySound).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByRole('dialog', { name: 'Settings' }),
    ).not.toBeInTheDocument();
  });

  it('toggles sound and music independently', async () => {
    const user = userEvent.setup();
    const props = createProps();
    render(<SettingsMenu {...props} />);
    await openMenu();
    mockedPlaySound.mockClear();

    await user.click(screen.getByRole('button', { name: 'Sound' }));

    expect(props.onChange).toHaveBeenLastCalledWith({
      ...props.settings,
      sound: { enabled: false, volume: 0.5 },
    });
    expect(mockedPlaySound).toHaveBeenCalledWith('click');

    await user.click(screen.getByRole('button', { name: 'Music' }));

    expect(props.onChange).toHaveBeenLastCalledWith({
      ...props.settings,
      music: { enabled: false, volume: 0.5 },
    });
    expect(mockedPlaySound).toHaveBeenCalledTimes(2);
  });

  it('updates sound and music volumes', async () => {
    const props = createProps();
    render(<SettingsMenu {...props} />);
    await openMenu();

    fireEvent.change(screen.getByRole('slider', { name: 'Sound volume' }), {
      target: { value: '0.25' },
    });

    expect(props.onChange).toHaveBeenLastCalledWith({
      ...props.settings,
      sound: { enabled: true, volume: 0.25 },
    });

    fireEvent.change(screen.getByRole('slider', { name: 'Music volume' }), {
      target: { value: '0.75' },
    });

    expect(props.onChange).toHaveBeenLastCalledWith({
      ...props.settings,
      music: { enabled: true, volume: 0.75 },
    });
  });

  it('reflects disabled settings and toggles them back on', async () => {
    const user = userEvent.setup();
    const props = createProps();
    const { rerender } = render(<SettingsMenu {...props} />);
    await openMenu();

    const disabled: Settings = {
      sound: { enabled: false, volume: 0.5 },
      music: { enabled: false, volume: 1 },
    };
    rerender(<SettingsMenu {...props} settings={disabled} />);

    expect(screen.getByRole('button', { name: 'Sound' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Music' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getAllByText('Off')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Sound' }));

    expect(props.onChange).toHaveBeenLastCalledWith({
      ...disabled,
      sound: { enabled: true, volume: 0.5 },
    });
  });

  it('closes on Escape without closing on other keys', async () => {
    render(<SettingsMenu {...createProps()} />);
    await openMenu();

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Settings' }),
    ).not.toBeInTheDocument();
  });

  it('stays open on inside clicks and closes on outside clicks', async () => {
    const user = userEvent.setup();
    render(<SettingsMenu {...createProps()} />);
    await openMenu();

    await user.click(screen.getByRole('heading', { name: 'Audio' }));
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();

    await user.click(document.body);
    expect(
      screen.queryByRole('dialog', { name: 'Settings' }),
    ).not.toBeInTheDocument();
  });

  it('closes when a mouse down target is not an element', async () => {
    render(<SettingsMenu {...createProps()} />);
    await openMenu();

    fireEvent.mouseDown(document);

    expect(
      screen.queryByRole('dialog', { name: 'Settings' }),
    ).not.toBeInTheDocument();
  });
});
