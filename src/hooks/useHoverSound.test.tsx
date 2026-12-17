import { fireEvent, render, screen } from '@testing-library/react';
import { playHoverSound } from 'src/utils/sound';

import { useHoverSound } from './useHoverSound';

vi.mock('src/utils/sound', () => ({
  playHoverSound: vi.fn(),
}));

const mockedPlayHoverSound = vi.mocked(playHoverSound);

function TestButtons() {
  useHoverSound();

  return (
    <div>
      <button type="button">
        <span>Play</span>
      </button>
      <button disabled type="button">
        Disabled
      </button>
      <button data-hover-sound="off" type="button">
        Card
      </button>
      <p>Outside</p>
    </div>
  );
}

describe('useHoverSound', () => {
  beforeEach(() => {
    mockedPlayHoverSound.mockReset();
  });

  it('plays the hover sound when a mouse enters a button', () => {
    render(<TestButtons />);

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Play' }), {
      pointerType: 'mouse',
      relatedTarget: null,
    });

    expect(mockedPlayHoverSound).toHaveBeenCalledTimes(1);
  });

  it('ignores non-mouse pointers, non-button targets, disabled buttons, and opted-out buttons', () => {
    render(<TestButtons />);
    const playButton = screen.getByRole('button', { name: 'Play' });

    fireEvent.pointerOver(playButton, { pointerType: 'touch' });
    expect(mockedPlayHoverSound).not.toHaveBeenCalled();

    fireEvent.pointerOver(screen.getByText('Outside'), {
      pointerType: 'mouse',
    });
    expect(mockedPlayHoverSound).not.toHaveBeenCalled();

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Disabled' }), {
      pointerType: 'mouse',
    });
    expect(mockedPlayHoverSound).not.toHaveBeenCalled();

    fireEvent.pointerOver(screen.getByRole('button', { name: 'Card' }), {
      pointerType: 'mouse',
    });
    expect(mockedPlayHoverSound).not.toHaveBeenCalled();
  });

  it('ignores pointer movement within the same button but plays when entering from outside', () => {
    render(<TestButtons />);
    const button = screen.getByRole('button', { name: 'Play' });
    const label = screen.getByText('Play');
    const outside = screen.getByText('Outside');

    fireEvent.pointerOver(label, {
      pointerType: 'mouse',
      relatedTarget: button,
    });
    expect(mockedPlayHoverSound).not.toHaveBeenCalled();

    fireEvent.pointerOver(label, {
      pointerType: 'mouse',
      relatedTarget: outside,
    });
    expect(mockedPlayHoverSound).toHaveBeenCalledTimes(1);
  });

  it('ignores pointer events whose target is not an element', () => {
    render(<TestButtons />);

    fireEvent.pointerOver(document, { pointerType: 'mouse' });

    expect(mockedPlayHoverSound).not.toHaveBeenCalled();
  });

  it('removes the listener on unmount', () => {
    const button = document.createElement('button');
    document.body.append(button);
    const { unmount } = render(<TestButtons />);

    unmount();
    fireEvent.pointerOver(button, { pointerType: 'mouse' });

    expect(mockedPlayHoverSound).not.toHaveBeenCalled();
    button.remove();
  });
});
