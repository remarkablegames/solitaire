import { fireEvent, render, screen } from '@testing-library/react';
import { playHoverSound } from 'src/utils';

import { Button } from '.';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

const mockedPlayHoverSound = vi.mocked(playHoverSound);

describe('Button', () => {
  beforeEach(() => {
    mockedPlayHoverSound.mockReset();
  });

  it('renders a native button and forwards props', () => {
    const onClick = vi.fn();
    render(
      <Button aria-label="Save" className="custom-button" onClick={onClick}>
        Save game
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeVisible();
    expect(button).toHaveClass('custom-button');
    expect(button).toHaveAttribute('type', 'button');

    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('plays the hover sound when a mouse enters the button', () => {
    render(<Button>Play</Button>);
    const button = screen.getByRole('button', { name: 'Play' });

    fireEvent.pointerEnter(button, { pointerType: 'mouse' });

    expect(mockedPlayHoverSound).toHaveBeenCalledTimes(1);
  });

  it('forwards pointer enter handlers without playing for non-mouse pointers', () => {
    const onPointerEnter = vi.fn();
    render(<Button onPointerEnter={onPointerEnter}>Play</Button>);
    const button = screen.getByRole('button', { name: 'Play' });

    fireEvent.pointerEnter(button, { pointerType: 'touch' });

    expect(mockedPlayHoverSound).not.toHaveBeenCalled();
    expect(onPointerEnter).toHaveBeenCalledTimes(1);
  });

  it('does not play the hover sound when disabled', () => {
    render(<Button disabled>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button).toBeDisabled();

    fireEvent.pointerEnter(button, { pointerType: 'mouse' });

    expect(mockedPlayHoverSound).not.toHaveBeenCalled();
  });
});
