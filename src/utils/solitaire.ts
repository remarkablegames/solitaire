import type {
  AutoFinishMove,
  Card,
  Destination,
  DrawCount,
  Foundations,
  GameSnapshot,
  GameState,
  GameStatus,
  LifetimeStats,
  PlayablePileRef,
} from 'src/types';

import { createDeck, isRedSuit, shuffle } from './deck';

const DEFAULT_DRAW_COUNT: DrawCount = 1;

const DEFAULT_STATS: LifetimeStats = {
  gamesWon: 0,
  bestTimeSeconds: null,
  fewestMoves: null,
};

export type GameAction =
  | { type: 'new-game'; state: GameState }
  | { type: 'draw'; now: number }
  | {
      type: 'move';
      source: PlayablePileRef;
      cardIndex: number;
      destination: Destination;
      now: number;
      recordHistory?: boolean;
    }
  | { type: 'auto-finish'; moves: AutoFinishMove[]; now: number }
  | { type: 'undo' };

function createFoundations(): Foundations {
  return Array.from({ length: 4 }, () => ({
    suit: null,
    cards: [],
  }));
}

export function createGame(
  drawCount: DrawCount = DEFAULT_DRAW_COUNT,
  stats: LifetimeStats = DEFAULT_STATS,
  random: () => number = Math.random,
): GameState {
  const deck = shuffle(createDeck(), random);
  const tableau: Card[][] = Array.from({ length: 7 }, () => []);
  let deckIndex = 0;

  for (let column = 0; column < 7; column += 1) {
    for (let row = 0; row <= column; row += 1) {
      const card = deck[deckIndex];
      deckIndex += 1;
      tableau[column].push({
        ...card,
        faceUp: row === column,
      });
    }
  }

  return {
    drawCount,
    stock: deck.slice(deckIndex).map((card) => ({ ...card, faceUp: false })),
    waste: [],
    foundations: createFoundations(),
    tableau,
    score: 0,
    moves: 0,
    status: 'playing',
    startedAt: null,
    finishedAt: null,
    stats,
    history: [],
  };
}

export function canStackOnTableau(
  card: Card,
  target: Card | undefined,
): boolean {
  if (!target) {
    return card.rank === 13;
  }

  return (
    isRedSuit(card.suit) !== isRedSuit(target.suit) &&
    card.rank === target.rank - 1
  );
}

export function canStackOnFoundation(
  card: Card,
  foundation: readonly Card[],
): boolean {
  const topCard = foundation.at(-1);

  if (!topCard) {
    return card.rank === 1;
  }

  return topCard.suit === card.suit && card.rank === topCard.rank + 1;
}

export function getPickUpCards(
  state: GameState,
  source: PlayablePileRef,
  cardIndex: number,
): Card[] {
  if (source.kind === 'waste') {
    if (cardIndex !== state.waste.length - 1) {
      return [];
    }

    const card = state.waste.at(cardIndex);
    return card ? [card] : [];
  }

  if (source.kind === 'foundation') {
    const foundation = state.foundations.at(source.index);

    if (!foundation || cardIndex !== foundation.cards.length - 1) {
      return [];
    }

    const card = foundation.cards.at(cardIndex);
    return card ? [card] : [];
  }

  const tableau = state.tableau[source.index];
  const card = tableau.at(cardIndex);

  if (!card?.faceUp) {
    return [];
  }

  return tableau.slice(cardIndex);
}

function canMoveCards(
  state: GameState,
  source: PlayablePileRef,
  cards: Card[],
  destination: Destination,
): boolean {
  const card = cards[0];

  if (destination.kind === 'tableau') {
    if (source.kind === 'tableau' && source.index === destination.index) {
      return false;
    }

    const tableau = state.tableau[destination.index];
    return canStackOnTableau(card, tableau[tableau.length - 1]);
  }

  if (cards.length !== 1) {
    return false;
  }

  const foundation = state.foundations.at(destination.index);

  if (!foundation) {
    return false;
  }

  if (source.kind === 'foundation' && foundation.cards.length === 0) {
    return card.rank === 1;
  }

  if (foundation.suit === null) {
    return (
      card.rank === 1 &&
      !state.foundations.some((pile) => pile.suit === card.suit)
    );
  }

  return (
    foundation.suit === card.suit &&
    canStackOnFoundation(card, foundation.cards)
  );
}

export function canMove(
  state: GameState,
  source: PlayablePileRef,
  cardIndex: number,
  destination: Destination,
): boolean {
  const cards = getPickUpCards(state, source, cardIndex);
  return cards.length > 0 && canMoveCards(state, source, cards, destination);
}

export function getFoundationMove(
  state: GameState,
  source: PlayablePileRef,
  cardIndex: number,
): Destination | null {
  const cards = getPickUpCards(state, source, cardIndex);

  if (cards.length !== 1) {
    return null;
  }

  const card = cards[0];
  let index = state.foundations.findIndex(
    (foundation) => foundation.suit === card.suit,
  );

  if (index === -1) {
    if (card.rank !== 1) {
      return null;
    }

    index = state.foundations.findIndex(
      (foundation) => foundation.suit === null,
    );
  }

  if (index === -1) {
    return null;
  }

  const destination: Destination = {
    kind: 'foundation',
    index,
  };

  return canMoveCards(state, source, cards, destination) ? destination : null;
}

export function isWon(foundations: Foundations): boolean {
  return foundations.every(
    (foundation) => foundation.suit !== null && foundation.cards.length === 13,
  );
}

function getNextAutoFinishMove(state: GameState): AutoFinishMove | null {
  const wasteCardIndex = state.waste.length - 1;

  if (wasteCardIndex >= 0) {
    const destination = getFoundationMove(
      state,
      { kind: 'waste' },
      wasteCardIndex,
    );

    if (destination?.kind === 'foundation') {
      return {
        source: { kind: 'waste' },
        cardIndex: wasteCardIndex,
        destination,
      };
    }
  }

  for (let index = 0; index < state.tableau.length; index += 1) {
    const column = state.tableau[index];
    const cardIndex = column.length - 1;

    if (cardIndex < 0) {
      continue;
    }

    const destination = getFoundationMove(
      state,
      { kind: 'tableau', index },
      cardIndex,
    );

    if (destination?.kind === 'foundation') {
      return {
        source: { kind: 'tableau', index },
        cardIndex,
        destination,
      };
    }
  }

  return null;
}

export function getAutoFinishMoves(state: GameState): AutoFinishMove[] | null {
  if (state.stock.length > 0 || state.status === 'won') {
    return null;
  }

  let simulated = state;
  const moves: AutoFinishMove[] = [];

  for (;;) {
    const next = getNextAutoFinishMove(simulated);

    if (!next) {
      break;
    }

    simulated = move(
      simulated,
      next.source,
      next.cardIndex,
      next.destination,
      0,
      false,
    );
    moves.push(next);
  }

  return moves.length > 0 && isWon(simulated.foundations) ? moves : null;
}

export function canAutoFinish(state: GameState): boolean {
  return getAutoFinishMoves(state) !== null;
}

export function autoFinish(
  state: GameState,
  moves: AutoFinishMove[],
  now: number,
): GameState {
  let current = state;
  let recordedHistory = false;

  for (const autoMove of moves) {
    const next = move(
      current,
      autoMove.source,
      autoMove.cardIndex,
      autoMove.destination,
      now,
      !recordedHistory,
    );

    if (next !== current) {
      current = next;
      recordedHistory = true;
    }
  }

  return current;
}

function createSnapshot(state: GameState): GameSnapshot {
  return {
    stock: state.stock,
    waste: state.waste,
    foundations: state.foundations,
    tableau: state.tableau,
    score: state.score,
    moves: state.moves,
    status: state.status,
    startedAt: state.startedAt,
    finishedAt: state.finishedAt,
    stats: state.stats,
  };
}

function recordWin(
  stats: LifetimeStats,
  startedAt: number,
  finishedAt: number,
  moves: number,
): LifetimeStats {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((finishedAt - startedAt) / 1000),
  );

  return {
    gamesWon: stats.gamesWon + 1,
    bestTimeSeconds:
      stats.bestTimeSeconds === null
        ? elapsedSeconds
        : Math.min(stats.bestTimeSeconds, elapsedSeconds),
    fewestMoves:
      stats.fewestMoves === null ? moves : Math.min(stats.fewestMoves, moves),
  };
}

function getScoreDelta(
  source: PlayablePileRef,
  destination: Destination,
): number {
  if (destination.kind === 'foundation') {
    return source.kind === 'foundation' ? 0 : 10;
  }

  if (source.kind === 'foundation') {
    return -15;
  }

  return source.kind === 'waste' ? 5 : 0;
}

export function move(
  state: GameState,
  source: PlayablePileRef,
  cardIndex: number,
  destination: Destination,
  now: number,
  recordHistory = true,
): GameState {
  const cards = getPickUpCards(state, source, cardIndex);

  if (cards.length === 0 || !canMoveCards(state, source, cards, destination)) {
    return state;
  }

  const startedAt = state.startedAt ?? now;
  const movedCards = cards.map((card) => ({ ...card, faceUp: true }));
  let waste = state.waste;
  let foundations = state.foundations;
  let tableau = state.tableau;
  let flipBonus = 0;

  if (source.kind === 'tableau') {
    const remaining = state.tableau[source.index].slice(0, cardIndex);
    const exposedCard = remaining.at(-1);

    if (exposedCard && !exposedCard.faceUp) {
      remaining[remaining.length - 1] = {
        ...exposedCard,
        faceUp: true,
      };
      flipBonus = 5;
    }

    tableau = state.tableau.map((column, index) =>
      index === source.index ? remaining : column,
    );
  } else if (source.kind === 'waste') {
    waste = state.waste.slice(0, -1);
  } else {
    foundations = state.foundations.map((foundation, index) =>
      index === source.index
        ? { ...foundation, cards: foundation.cards.slice(0, -1) }
        : foundation,
    );
  }

  if (destination.kind === 'tableau') {
    tableau = tableau.map((column, index) =>
      index === destination.index ? [...column, ...movedCards] : column,
    );
  } else {
    foundations = foundations.map((foundation, index) =>
      index === destination.index
        ? {
            suit: foundation.suit ?? movedCards[0].suit,
            cards: [...foundation.cards, ...movedCards],
          }
        : foundation,
    );
  }

  if (source.kind === 'foundation' && destination.kind === 'foundation') {
    const destinationSuit = state.foundations[destination.index].suit;

    foundations = foundations.map((foundation, index) => {
      if (index === source.index) {
        return { ...foundation, suit: destinationSuit };
      }

      if (index === destination.index) {
        return { ...foundation, suit: movedCards[0].suit };
      }

      return foundation;
    });
  }

  const scoreDelta = getScoreDelta(source, destination);

  let status: GameStatus = state.status;
  let finishedAt = state.finishedAt;
  let stats = state.stats;

  if (destination.kind === 'foundation' && isWon(foundations)) {
    status = 'won';
    finishedAt = now;
    stats = recordWin(state.stats, startedAt, now, state.moves + 1);
  }

  return {
    ...state,
    waste,
    foundations,
    tableau,
    score: Math.max(0, state.score + scoreDelta + flipBonus),
    moves: state.moves + 1,
    status,
    startedAt,
    finishedAt,
    stats,
    history: recordHistory
      ? [...state.history, createSnapshot(state)]
      : state.history,
  };
}

export function draw(state: GameState, now: number): GameState {
  const startedAt = state.startedAt ?? now;

  if (state.stock.length > 0) {
    const drawCount = Math.min(state.drawCount, state.stock.length);
    const drawnCards = state.stock
      .slice(-drawCount)
      .reverse()
      .map((card) => ({ ...card, faceUp: true }));

    return {
      ...state,
      stock: state.stock.slice(0, -drawCount),
      waste: [...state.waste, ...drawnCards],
      moves: state.moves + 1,
      startedAt,
      history: [...state.history, createSnapshot(state)],
    };
  }

  if (state.waste.length > 0) {
    const recycledCards = [...state.waste]
      .reverse()
      .map((card) => ({ ...card, faceUp: false }));

    return {
      ...state,
      stock: recycledCards,
      waste: [],
      score: Math.max(0, state.score - 100),
      moves: state.moves + 1,
      startedAt,
      history: [...state.history, createSnapshot(state)],
    };
  }

  return state;
}

export function undo(state: GameState): GameState {
  const snapshot = state.history.at(-1);

  if (!snapshot) {
    return state;
  }

  return {
    ...snapshot,
    drawCount: state.drawCount,
    history: state.history.slice(0, -1),
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'new-game':
      return action.state;
    case 'draw':
      return draw(state, action.now);
    case 'move':
      return move(
        state,
        action.source,
        action.cardIndex,
        action.destination,
        action.now,
        action.recordHistory,
      );
    case 'auto-finish':
      return autoFinish(state, action.moves, action.now);
    case 'undo':
      return undo(state);
  }
}
