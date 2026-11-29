import {
  buildDeck,
  cardLabel,
  cardPoints,
  handPoints,
  isAceSpades,
  isSevenHearts,
  shuffle,
  SUIT_NAME,
} from './cards';
import {
  Action,
  Card,
  Demand,
  ELIMINATION_SCORE,
  GameState,
  HAND_SIZE,
  Player,
  RoundResult,
} from './types';

export const demandLabel = (d: Demand) => (d.type === 'suit' ? SUIT_NAME[d.suit] : `any ${d.rank}`);

const isSpecialStart = (c: Card) =>
  c.rank === 'J' || c.rank === '2' || c.rank === '8' || isAceSpades(c) || isSevenHearts(c);

export function topCard(state: GameState): Card {
  return state.discardPile[state.discardPile.length - 1];
}

function nextAlive(players: Player[], from: number): number {
  const n = players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (from + i) % n;
    if (!players[idx].eliminated) return idx;
  }
  return from;
}

/* ------------------------------------------------------------------ */
/* Setup                                                              */
/* ------------------------------------------------------------------ */

export function createGame(names: string[]): GameState {
  const players: Player[] = names.map((name, id) => ({
    id,
    name,
    isHuman: id === 0,
    hand: [],
    score: 0,
    eliminated: false,
  }));
  return dealRound(
    {
      players,
      drawPile: [],
      discardPile: [],
      current: 0,
      starter: players.length - 1, // so player 0 starts the first round
      round: 0,
      penalty: 0,
      penaltyType: null,
      skipPending: false,
      demand: null,
      phase: 'playing',
      roundResult: null,
      winnerId: null,
      message: '',
      moveCount: 0,
      lastPlay: null,
      lastDraw: null,
    },
  );
}

/** Deal a fresh round to all surviving players. */
export function dealRound(state: GameState): GameState {
  const deck = shuffle(buildDeck());
  const players = state.players.map((p) => ({ ...p, hand: [] as Card[] }));
  for (let i = 0; i < HAND_SIZE; i++) {
    for (const p of players) if (!p.eliminated) p.hand.push(deck.pop()!);
  }
  // first discard must be a plain card
  let startIdx = deck.length - 1;
  while (startIdx > 0 && isSpecialStart(deck[startIdx])) startIdx--;
  const [start] = deck.splice(startIdx, 1);
  const starter = nextAlive(players, state.starter);
  return {
    ...state,
    players,
    drawPile: deck,
    discardPile: [start],
    current: starter,
    starter,
    round: state.round + 1,
    penalty: 0,
    penaltyType: null,
    skipPending: false,
    demand: null,
    phase: 'playing',
    roundResult: null,
    message: `Round ${state.round + 1} — ${players[starter].isHuman ? "you start" : players[starter].name + " starts"}`,
    lastPlay: null,
    lastDraw: null,
  };
}

/* ------------------------------------------------------------------ */
/* Rules                                                              */
/* ------------------------------------------------------------------ */

export function canPlay(state: GameState, card: Card): boolean {
  if (isSevenHearts(card)) return true; // always allowed
  if (state.penalty > 0) {
    return state.penaltyType === '2' ? card.rank === '2' : isAceSpades(card);
  }
  if (state.skipPending) return card.rank === '8';
  if (card.rank === 'J') return true;
  if (state.demand) {
    return state.demand.type === 'suit'
      ? card.suit === state.demand.suit
      : card.rank === state.demand.rank;
  }
  const top = topCard(state);
  return card.suit === top.suit || card.rank === top.rank;
}

export function playableCards(state: GameState, player: Player): Card[] {
  return player.hand.filter((c) => canPlay(state, c));
}

function drawCards(state: GameState, count: number): { cards: Card[]; drawPile: Card[]; discardPile: Card[] } {
  let drawPile = state.drawPile.slice();
  let discardPile = state.discardPile.slice();
  const cards: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0 && discardPile.length > 1) {
      const top = discardPile[discardPile.length - 1];
      drawPile = shuffle(discardPile.slice(0, -1));
      discardPile = [top];
    }
    const c = drawPile.pop();
    if (!c) break;
    cards.push(c);
  }
  return { cards, drawPile, discardPile };
}

/* ------------------------------------------------------------------ */
/* Round end & scoring                                                */
/* ------------------------------------------------------------------ */

function endRound(state: GameState, winnerId: number, reason: 'empty' | 'seven'): GameState {
  const deltas: Record<number, number> = {};
  const hands: Record<number, Card[]> = {};
  const players = state.players.map((p) => {
    if (p.eliminated) return p;
    hands[p.id] = p.hand;
    const delta = reason === 'empty' && p.id === winnerId ? 0 : handPoints(p.hand);
    deltas[p.id] = delta;
    return { ...p, score: p.score + delta };
  });

  // Elimination (502+). If everybody would go out, the lowest score survives.
  const alive = players.filter((p) => !p.eliminated);
  let out = alive.filter((p) => p.score >= ELIMINATION_SCORE);
  if (out.length === alive.length) {
    const best = alive.reduce((a, b) => (b.score < a.score ? b : a));
    out = out.filter((p) => p.id !== best.id);
  }
  const eliminatedIds = out.map((p) => p.id);
  const finalPlayers = players.map((p) => (eliminatedIds.includes(p.id) ? { ...p, eliminated: true } : p));
  const remaining = finalPlayers.filter((p) => !p.eliminated);

  const result: RoundResult = { winnerId, reason, deltas, hands, eliminatedIds };
  const winnerName = state.players[winnerId].name;
  const base: GameState = {
    ...state,
    players: finalPlayers,
    roundResult: result,
    penalty: 0,
    penaltyType: null,
    skipPending: false,
    demand: null,
  };
  if (remaining.length <= 1) {
    return {
      ...base,
      phase: 'gameOver',
      winnerId: remaining[0]?.id ?? winnerId,
      message: `${remaining[0]?.name ?? winnerName} wins the game!`,
    };
  }
  return {
    ...base,
    phase: 'roundOver',
    message:
      reason === 'seven' ? `${winnerName} played 7♥ — round over!` : `${winnerName} emptied their hand!`,
  };
}

/* ------------------------------------------------------------------ */
/* Reducer                                                            */
/* ------------------------------------------------------------------ */

export function reducer(state: GameState, action: Action): GameState {
  if (state.phase !== 'playing') return state;
  const me = state.players[state.current];
  const seq = state.moveCount + 1;

  if (action.type === 'PLAY') {
    const card = me.hand.find((c) => c.id === action.cardId);
    if (!card || !canPlay(state, card)) return state;

    const hand = me.hand.filter((c) => c.id !== card.id);
    const players = state.players.map((p) => (p.id === me.id ? { ...p, hand } : p));
    let next: GameState = {
      ...state,
      players,
      discardPile: [...state.discardPile, card],
      demand: null,
      moveCount: seq,
      lastPlay: { playerId: me.id, card, seq },
    };

    if (isSevenHearts(card)) return endRound(next, me.id, 'seven');
    if (hand.length === 0) return endRound(next, me.id, 'empty');

    const nextIdx = nextAlive(players, me.id);
    const nextName = players[nextIdx].name;
    let msg = `${me.name} played ${cardLabel(card)}`;

    if (card.rank === 'J') {
      const d = action.demand ?? { type: 'suit' as const, suit: card.suit };
      next = { ...next, demand: d };
      msg += ` and demands ${demandLabel(d)}`;
    } else if (card.rank === '2') {
      next = { ...next, penalty: state.penalty + 2, penaltyType: '2' };
      msg += ` — ${nextName} must draw ${next.penalty}`;
    } else if (isAceSpades(card)) {
      next = { ...next, penalty: state.penalty + 5, penaltyType: 'AS' };
      msg += ` — ${nextName} must draw ${next.penalty}`;
    } else if (card.rank === '8') {
      if (state.skipPending) {
        next = { ...next, skipPending: false };
        msg += ' — skip cancelled';
      } else {
        next = { ...next, skipPending: true };
        msg += ` — ${nextName} is skipped`;
      }
    }
    return { ...next, current: nextIdx, message: msg };
  }

  // DRAW (also doubles as "pass" when skipped)
  if (state.skipPending) {
    const nextIdx = nextAlive(state.players, me.id);
    return {
      ...state,
      skipPending: false,
      demand: null,
      current: nextIdx,
      moveCount: seq,
      message: `${me.name} was skipped`,
    };
  }
  // Drawing voluntarily is only allowed when there is nothing to play
  if (state.penalty === 0 && playableCards(state, me).length > 0) return state;

  const count = state.penalty > 0 ? state.penalty : 1;
  const { cards, drawPile, discardPile } = drawCards(state, count);
  const players = state.players.map((p) => (p.id === me.id ? { ...p, hand: [...p.hand, ...cards] } : p));
  const nextIdx = nextAlive(players, me.id);
  return {
    ...state,
    players,
    drawPile,
    discardPile,
    penalty: 0,
    penaltyType: null,
    demand: null,
    current: nextIdx,
    moveCount: seq,
    lastDraw: { playerId: me.id, count: cards.length, seq },
    message: `${me.name} drew ${cards.length} card${cards.length === 1 ? '' : 's'}`,
  };
}

export function startNextRound(state: GameState): GameState {
  if (state.phase !== 'roundOver') return state;
  return dealRound(state);
}

/* ------------------------------------------------------------------ */
/* Helpers for UI                                                     */
/* ------------------------------------------------------------------ */

export const ranking = (state: GameState): Player[] =>
  state.players
    .slice()
    .sort((a, b) => Number(a.eliminated) - Number(b.eliminated) || a.score - b.score);

export { cardPoints };
