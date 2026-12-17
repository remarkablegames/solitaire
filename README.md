<p align="center">
  <img src="public/cover.jpeg" width="500" alt="Solitaire">
</p>

# Solitaire

[![build](https://github.com/remarkablegames/solitaire/actions/workflows/build.yml/badge.svg)](https://github.com/remarkablegames/solitaire/actions/workflows/build.yml)
[![test](https://github.com/remarkablegames/solitaire/actions/workflows/test.yml/badge.svg)](https://github.com/remarkablegames/solitaire/actions/workflows/test.yml)
[![codecov](https://codecov.io/gh/remarkablegames/solitaire/graph/badge.svg?token=DEr2eVeqdz)](https://codecov.io/gh/remarkablegames/solitaire)

♠️ Play **Klondike Solitaire**: move cards in alternating colors, uncover hidden cards, and build each suit from _Ace_ to _King_ to clear the board.

Play in your browser:

- [Wavedash](https://wavedash.com/games/klondike)
- [itch.io](https://remarkablegames.itch.io/solitaire)
- [remarkablegames](https://remarkablegames.org/solitaire/)

Or download for desktop:

- [Windows](https://github.com/remarkablegames/solitaire/releases/latest/download/windows.zip)
- [macOS](https://github.com/remarkablegames/solitaire/releases/latest/download/macos.zip)
- [Linux](https://github.com/remarkablegames/solitaire/releases/latest/download/linux.zip)

Read the [blog post](https://remarkablegames.org/posts/solitaire/) or watch the [YouTube video](https://youtu.be/9uI5fGe-4bg).

## How to Play

- **Move cards**: click or tap a card to select it, then click or tap a destination pile. You can also drag and drop cards, or drag a face-up run from the tableau.
- **Auto-place**: double-click a card to auto-place it.
- **Cancel**: press <kbd>Escape</kbd> or click the selected card again to clear your selection.
- **Draw pile**: use the stock to draw cards; recycle the waste when the stock is empty. Choose draw 1 or draw 3 in the toolbar.

## Features

- **Card game**: classic 7-column Klondike deal with stock/waste, 4 foundations, and draw 1 or 3 cards.
- **Controls**: click/tap select-then-destination, double-click to foundation, <kbd>Escape</kbd> to cancel selection, and double-click to auto-place card.
- **Undo, score, and timer**: undo any move, track your score and moves, and start a new game at any time.
- **Auto finish**: when every remaining card can go to the foundations, this button appears in the toolbar and clicking it moves the cards home.
- **Saved progress**: your current game is saved in local storage, and lifetime statistics (wins, best time, fewest moves) are kept across games. Undoing a winning move also rolls back the win.
- **Responsive**: supports touch dragging via long-press, includes dark-mode styling, and scales the board to fit the cards on screen.
- **Accessibility**: accessible buttons, live announcements, focus styles, and an inert background while a dialog is open.

## Credits

### Music

- [Bossa Nova Jazz](https://pixabay.com/music/bossa-nova-bossa-nova-jazz-637865/)

### Sounds

- [Computer Mouse Click](https://pixabay.com/sound-effects/film-special-effects-computer-mouse-click-352734/)
- [Mouse click](https://pixabay.com/sound-effects/film-special-effects-mouse-click-290204/)
- [Placing playing card](https://pixabay.com/sound-effects/film-special-effects-placing-playing-card-522514/)
- [Taking playing card - 2](https://pixabay.com/sound-effects/film-special-effects-taking-playing-card-2-522516/)
- [Taking playing card 3](https://pixabay.com/sound-effects/film-special-effects-taking-playing-card-3-522513/)
- [Taking playing card](https://pixabay.com/sound-effects/film-special-effects-taking-playing-card-522520/)
- [success](https://pixabay.com/sound-effects/film-special-effects-success-340660/)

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
