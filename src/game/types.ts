export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type Demand = { type: 'suit'; suit: Suit } | { type: 'rank'; rank: Rank };

export interface Player {
  id: number;
  name: string;
  isHuman: boolean;
  hand: Card[];
  score: number;
  eliminated: boolean;
}

export type PenaltyType = '2' | 'AS' | null;

export interface RoundResult {
  winnerId: number;
  reason: 'empty' | 'seven';
  /** points added this round, per player id */
  deltas: Record<number, number>;
  /** hands left at the end of the round, per player id */
  hands: Record<number, Card[]>;
  eliminatedIds: number[];
}

export type Phase = 'playing' | 'roundOver' | 'gameOver';

export interface GameState {
  players: Player[];
  drawPile: Card[];
  discardPile: Card[];
  current: number;
  starter: number;
  round: number;
  penalty: number;
  penaltyType: PenaltyType;
  skipPending: boolean;
  demand: Demand | null;
  phase: Phase;
  roundResult: RoundResult | null;
  winnerId: number | null;
  message: string;
  /** increments on every move so the UI can key animations */
  moveCount: number;
  lastPlay: { playerId: number; card: Card; seq: number } | null;
  lastDraw: { playerId: number; count: number; seq: number } | null;
}

export type Action =
  | { type: 'PLAY'; cardId: string; demand?: Demand }
  | { type: 'DRAW' };

export const ELIMINATION_SCORE = 502;
export const HAND_SIZE = 7;
