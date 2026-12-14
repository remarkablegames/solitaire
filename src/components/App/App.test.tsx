import { render, screen } from '@testing-library/react';

import { App } from '.';

vi.mock('../Solitaire', () => ({
  Solitaire: () => <section aria-label="Solitaire game" />,
}));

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
    expect(
      screen.getByText(
        /Double-click to send it to its foundation\. Press Escape to cancel\./i,
      ),
    ).toBeVisible();
  });
});
