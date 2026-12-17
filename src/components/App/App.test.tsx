import { render, screen } from '@testing-library/react';

vi.mock('../Solitaire', () => ({
  Solitaire: () => <section aria-label="Solitaire game" />,
}));

import { App } from '.';

describe('App component', () => {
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
});
