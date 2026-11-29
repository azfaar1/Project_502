import { cardPoints, handPoints, isAceSpades, isSevenHearts, SUITS } from './cards';
import { canPlay, playableCards, reducer, startNextRound } from './engine';
import { Action, Card, Demand, GameState, Suit } from './types';

function pickDemand(hand: Card[]): Demand {
  const counts: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  hand.forEach((c) => counts[c.suit]++);
  const best = SUITS.reduce((a, b) => (counts[b] > counts[a] ? b : a), SUITS[Math.floor(Math.random() * 4)]);
  return { type: 'suit', suit: best };
}

/** Decide what the bot at state.current should do. */
export function chooseAction(state: GameState): Action {
  const me = state.players[state.current];
  const playable = playableCards(state, me);
  if (playable.length === 0) return { type: 'DRAW' };

  const forced = state.penalty > 0 || state.skipPending;
  const sevenHearts = playable.find(isSevenHearts);
  if (sevenHearts) {
    const rest = me.hand.filter((c) => c.id !== sevenHearts.id);
    // Cash in the instant win when the leftover hand is cheap.
    if (handPoints(rest) <= 25 || rest.length <= 2) return { type: 'PLAY', cardId: sevenHearts.id };
  }

  const options = playable.filter((c) => !isSevenHearts(c));
  if (options.length === 0) return { type: 'PLAY', cardId: sevenHearts!.id };

  // Counter stacking penalties/skips whenever possible.
  const suitCount: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  me.hand.forEach((c) => suitCount[c.suit]++);
  const scored = options.map((c) => {
    let s = cardPoints(c);
    if (c.rank === 'J' && !forced) s = 12 - (me.hand.length <= 3 ? 12 : 0); // keep wilds for later
    if (isAceSpades(c)) s = 100;
    s += suitCount[c.suit] * 0.5 + Math.random();
    return { c, s };
  });
  scored.sort((a, b) => b.s - a.s);
  const card = scored[0].c;
  const rest = me.hand.filter((c) => c.id !== card.id);
  return {
    type: 'PLAY',
    cardId: card.id,
    demand: card.rank === 'J' ? pickDemand(rest) : undefined,
  };
}

export { canPlay };

/** Play the rest of a game with only bots (used once the human is out). */
export function simulateToEnd(initial: GameState): GameState {
  let s = initial;
  let guard = 0;
  while (s.phase !== 'gameOver' && guard++ < 50000) {
    if (s.phase === 'roundOver') s = startNextRound(s);
    else s = reducer(s, chooseAction(s));
  }
  return s;
}
