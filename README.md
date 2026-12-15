<p align="center">
  <img src="public/logo.svg" width="100" alt="Solitaire">
</p>

# Solitaire

[![build](https://github.com/remarkablegames/solitaire/actions/workflows/build.yml/badge.svg)](https://github.com/remarkablegames/solitaire/actions/workflows/build.yml)
[![test](https://github.com/remarkablegames/solitaire/actions/workflows/test.yml/badge.svg)](https://github.com/remarkablegames/solitaire/actions/workflows/test.yml)
[![codecov](https://codecov.io/gh/remarkablegames/solitaire/graph/badge.svg?token=DEr2eVeqdz)](https://codecov.io/gh/remarkablegames/solitaire)

♠️ Play **Klondike Solitaire**: move cards in alternating colors, uncover hidden cards, and build each suit from _Ace_ to _King_ to clear the board.

Play in your browser:

- [remarkablegames](https://remarkablegames.org/solitaire/)

Or download for desktop:

- [Windows](https://github.com/remarkablegames/solitaire/releases/latest/download/windows.zip)
- [macOS](https://github.com/remarkablegames/solitaire/releases/latest/download/macos.zip)
- [Linux](https://github.com/remarkablegames/solitaire/releases/latest/download/linux.zip)

## How to Play

- **Move cards**: click or tap a card to select it, then click or tap a destination pile. You can also drag and drop cards, or drag a face-up run from the tableau.
- **Quick foundation move**: double-click a card to send it to its foundation automatically.
- **Foundations**: foundation slots start unassigned. Place each Ace in the slot you want it to occupy; the first four Aces claim the slots in the order you place them, so you choose the left-to-right suit order.
- **Cancel**: press <kbd>Escape</kbd> or click the selected card again to clear your selection.
- **Draw pile**: use the stock to draw cards; recycle the waste when the stock is empty. Choose draw 1 or draw 3 in the toolbar.

## Features

- **Card game**: classic 7-column Klondike deal with stock/waste, 4 foundations, draw 1/3 toggle (default 3).
- **Flexible foundations**: the first Aces claim foundation slots, letting you choose the left-to-right suit order.
- **Controls**: click/tap select-then-destination, double-click to foundation, and <kbd>Escape</kbd> to cancel selection.
- **Undo, score, and timer**: undo any move, track your score and moves, and start a new game at any time.
- **Saved progress**: your current game is saved in local storage, and lifetime statistics (wins, best time, fewest moves) are kept across games. Undoing a winning move also rolls back the win.
- **Responsive**: supports touch dragging via long-press and includes dark-mode styling.
- **Accessibility**: accessible buttons, live announcements, focus styles, and an inert background while a dialog is open.

## Prerequisites

[nvm](https://github.com/nvm-sh/nvm#installing-and-updating):

```sh
brew install nvm
```

## Install

Clone the repository:

```sh
git clone https://github.com/remarkablegames/solitaire.git
cd solitaire
```

Install the dependencies:

```sh
npm install
```

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the game in development mode.

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) to view it in the browser.

The page will reload if you make edits.

You will also see any errors in the console.

### `npm run build`

Builds the game for production to the `dist` folder.

It correctly bundles in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.

Your game is ready to be deployed!

### `npm run lint`

Checks the code quality.

### `npm run lint:tsc`

Checks for type errors.

### `npm test`

Runs the tests.

## License

[MIT](LICENSE)
