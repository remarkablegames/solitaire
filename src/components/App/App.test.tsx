import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../Solitaire', () => ({
  Solitaire: () => <section aria-label="Solitaire game" />,
}));

vi.mock('src/utils/music', () => ({
  playMusic: vi.fn(),
  pauseMusic: vi.fn(),
}));

import { pauseMusic, playMusic } from 'src/utils';

import { App } from '.';

describe('App component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the game heading and instructions', () => {
    render(<App />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeVisible();
    expect(heading).toHaveTextContent('Solitaire');

    expect(screen.getByText(/Click or drag a card to move it/i)).toBeVisible();
    expect(
      screen.getByRole('region', { name: 'Solitaire game' }),
    ).toBeVisible();
  });

  it('plays, pauses, and resumes music', () => {
    render(<App />);

    expect(playMusic).toHaveBeenCalledTimes(1);

    // hidden tab pauses music
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));

    expect(pauseMusic).toHaveBeenCalledTimes(1);

    // visibile tab resumes music
    Object.defineProperty(document, 'hidden', {
      value: false,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));

    expect(playMusic).toHaveBeenCalledTimes(2);
  });
});
