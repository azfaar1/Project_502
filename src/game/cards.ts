import { Card, Rank, Suit } from './types';

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_NAME: Record<Suit, string> = {
  S: 'Spades',
  H: 'Hearts',
  D: 'Diamonds',
  C: 'Clubs',
};

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

export const isRed = (suit: Suit) => suit === 'H' || suit === 'D';

export const isSevenHearts = (c: Card) => c.rank === '7' && c.suit === 'H';
export const isAceSpades = (c: Card) => c.rank === 'A' && c.suit === 'S';

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ id: `${rank}${suit}`, suit, rank });
  return deck;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function cardPoints(c: Card): number {
  if (isSevenHearts(c) || isAceSpades(c)) return 100;
  switch (c.rank) {
    case '2':
    case 'J':
    case '8':
      return 30;
    case 'A':
      return 20;
    case '10':
    case 'Q':
    case 'K':
      return 10;
    default:
      return 5;
  }
}

export const handPoints = (hand: Card[]) => hand.reduce((s, c) => s + cardPoints(c), 0);

export const cardLabel = (c: Card) => `${c.rank}${SUIT_SYMBOL[c.suit]}`;

/** Short tag that describes a card's special power (undefined for plain cards). */
export function specialTag(c: Card, short = false): string | undefined {
  if (isSevenHearts(c)) return short ? 'WIN' : 'INSTANT WIN';
  if (isAceSpades(c)) return 'DRAW 5';
  if (c.rank === '2') return 'DRAW 2';
  if (c.rank === '8') return 'SKIP';
  if (c.rank === 'J') return 'WILD';
  return undefined;
}

const SUIT_ORDER: Record<Suit, number> = { S: 0, H: 1, C: 2, D: 3 };
export function sortHand(hand: Card[]): Card[] {
  return hand
    .slice()
    .sort((a, b) =>
      SUIT_ORDER[a.suit] !== SUIT_ORDER[b.suit]
        ? SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit]
        : RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank),
    );
}
