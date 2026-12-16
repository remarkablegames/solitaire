import { render, screen } from '@testing-library/react';
import { playMusic } from 'src/utils';

import { App } from '.';

vi.mock('../Solitaire', () => ({
  Solitaire: () => <section aria-label="Solitaire game" />,
}));

vi.mock('src/utils/music');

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

  it('plays music', () => {
    render(<App />);

    expect(playMusic).toHaveBeenCalledTimes(1);
  });
});
