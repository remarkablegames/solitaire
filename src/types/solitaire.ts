export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';

export type DrawCount = 1 | 3;

export type GameStatus = 'playing' | 'won';

export interface Card {
  id: string;
  suit: Suit;
  rank: number;
  faceUp: boolean;
}

export interface StockPileRef {
  kind: 'stock';
}

export interface WastePileRef {
  kind: 'waste';
}

export interface FoundationPileRef {
  kind: 'foundation';
  index: number;
}

export interface TableauPileRef {
  kind: 'tableau';
  index: number;
}

export type PlayablePileRef = WastePileRef | FoundationPileRef | TableauPileRef;

export type PileRef = StockPileRef | PlayablePileRef;

export type Destination = FoundationPileRef | TableauPileRef;

export interface FoundationPile {
  suit: Suit | null;
  cards: Card[];
}

export type Foundations = FoundationPile[];

export interface Selection {
  source: PlayablePileRef;
  cardIndex: number;
}

export interface LifetimeStats {
  gamesWon: number;
  bestTimeSeconds: number | null;
  fewestMoves: number | null;
}

export interface GameSnapshot {
  stock: Card[];
  waste: Card[];
  foundations: Foundations;
  tableau: Card[][];
  score: number;
  moves: number;
  status: GameStatus;
  startedAt: number | null;
  finishedAt: number | null;
  stats: LifetimeStats;
}

export interface GameState extends GameSnapshot {
  drawCount: DrawCount;
  history: GameSnapshot[];
}

export interface AutoFinishMove {
  source: PlayablePileRef;
  cardIndex: number;
  destination: FoundationPileRef;
}

export interface DragData {
  source: PlayablePileRef;
  cardIndex: number;
}

export interface DropData {
  destination: Destination;
}
