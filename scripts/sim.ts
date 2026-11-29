import { createGame } from '../src/game/engine';
import { simulateToEnd } from '../src/game/bot';
let stuck = 0, rounds = 0;
for (let i = 0; i < 300; i++) {
  const s = simulateToEnd(createGame(['A', 'B', 'C', 'D']));
  rounds += s.round;
  if (s.phase !== 'gameOver') stuck++;
  else if (i < 3) console.log(s.players.map(p => `${p.name}:${p.score}${p.eliminated ? 'x' : ''}`).join(' '), 'winner', s.winnerId, 'rounds', s.round);
}
console.log('stuck', stuck, 'avg rounds', rounds / 300);
