// Scores and move labels shared by game review and the live eval bar.
import { MATE } from './engine/engine.js';

// [symbol, label, css class]
export const LABELS = {
  book: ['', 'Book move', 'book'],
  best: ['!', 'Best move', 'best'],
  excellent: ['', 'Excellent', 'excellent'],
  good: ['', 'Good move', 'good'],
  inaccuracy: ['?!', 'Inaccuracy', 'inacc'],
  mistake: ['?', 'Mistake', 'mistake'],
  blunder: ['??', 'Blunder', 'blunder'],
};
export const BAD = ['inaccuracy', 'mistake', 'blunder'];

// Score for White in centipawns, with mates squashed to a large number.
export const whiteCp = (score, turn) => {
  let s = score;
  if (Math.abs(s) > MATE - 200) s = Math.sign(s) * (2000 - (MATE - Math.abs(s)));
  return turn === 'w' ? s : -s;
};
export const winChance = (cp) => 1 / (1 + Math.exp(-0.004 * cp));
export const fmt = (cp) => {
  if (Math.abs(cp) >= 1800) return `${cp > 0 ? 'White' : 'Black'} mates${Math.abs(cp) < 2000 ? ` in ${Math.ceil((2000 - Math.abs(cp)) / 2)}` : ''}`;
  return (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1);
};

// Mark one move from the evaluations before and after it.
export function classifyMove({ before, after, uci, color, inBook }) {
  if (inBook) return 'book';
  if (!before || !after) return null;
  const sign = color === 'w' ? 1 : -1;
  const drop = winChance(sign * before.cp) - winChance(sign * after.cp);
  if (before.best === uci) return 'best';
  if (drop >= 0.2) return 'blunder';
  if (drop >= 0.1) return 'mistake';
  if (drop >= 0.05) return 'inaccuracy';
  if (drop < 0.02) return 'excellent';
  return 'good';
}
