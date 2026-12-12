// Offline computer opponents, all driven by the built-in engine.
import { Chess } from '../vendor/chess.js';
import { engine } from './engine/client.js';
import { bookMoves } from './openings.js';

export const BOTS = [
  { id: 'pebble', name: 'Pebble', color: '#5fb36b', level: 1, blurb: 'Just learned how the pieces move. Leaves things hanging.',
    play: { kind: 'scores', depth: 1, temp: 260, random: 0.3, book: 0 } },
  { id: 'sprout', name: 'Sprout', color: '#3f9e7d', level: 2, blurb: 'Knows the basics and grabs free pieces, but misses tricks.',
    play: { kind: 'scores', depth: 2, temp: 110, random: 0.08, book: 0.5 } },
  { id: 'blaze', name: 'Blaze', color: '#e0873a', level: 3, blurb: 'Loves checks and captures. Attacks first, thinks later.',
    play: { kind: 'scores', depth: 2, temp: 45, random: 0, aggressive: true, book: 0.6 } },
  { id: 'ray', name: 'Rookie Ray', color: '#4f8fd6', level: 3, blurb: 'A steady club beginner. Plays sensibly, sometimes slips.',
    play: { kind: 'best', depth: 3, noise: 70, book: 0.8 } },
  { id: 'ivy', name: 'Ivy', color: '#d4633f', level: 4, blurb: 'A sharp club player who spots most tactics.',
    play: { kind: 'best', depth: 5, timeMs: 700, noise: 30, book: 1 } },
  { id: 'atlas', name: 'Atlas', color: '#7b62c9', level: 5, blurb: 'Strong and patient. Punishes every mistake.',
    play: { kind: 'best', depth: 30, timeMs: 1300, noise: 8, book: 1 } },
  { id: 'titan', name: 'Titan', color: '#c2404f', level: 6, blurb: 'Full strength, thinks the longest. Good luck!',
    play: { kind: 'best', depth: 40, timeMs: 3000, book: 1 } },
];

export const botById = (id) => BOTS.find((b) => b.id === id) || BOTS[0];

const pickWeighted = (items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

// Choose a move for `bot` in the game so far. Returns a UCI string like "e2e4".
export async function botMove(bot, startFen, uciMoves, sanHistory) {
  const p = bot.play;
  const chess = new Chess(startFen);
  for (const u of uciMoves) chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const fen = chess.fen();

  // Opening variety: follow a known line some of the time.
  if (startFen === new Chess().fen() && sanHistory.length < 12 && Math.random() < (p.book || 0)) {
    const book = bookMoves(sanHistory);
    if (book.length) {
      const m = chess.move(book[Math.floor(Math.random() * book.length)]);
      return m.from + m.to + (m.promotion || '');
    }
  }

  if (p.kind === 'best') {
    const r = await engine.best(startFen, { depth: p.depth, timeMs: p.timeMs || 0, noise: p.noise || 0 }, uciMoves);
    return r?.move ?? null;
  }

  const scored = await engine.scores(fen, { depth: p.depth });
  if (!scored.length) return null;
  if (Math.random() < p.random) return scored[Math.floor(Math.random() * scored.length)].move;
  if (p.aggressive) {
    for (const s of scored) {
      const m = new Chess(fen).move({ from: s.move.slice(0, 2), to: s.move.slice(2, 4), promotion: s.move[4] });
      if (m.san.includes('+')) s.score += 60;
      if (m.captured) s.score += 40;
    }
    scored.sort((a, b) => b.score - a.score);
  }
  const best = scored[0].score;
  // A forced mate is too tempting for anyone above the first bot to miss.
  if (best > 20000 && bot.level > 1) return scored[0].move;
  const weights = scored.map((s) => Math.exp(Math.max(-30, (s.score - best) / p.temp)));
  return pickWeighted(scored, weights).move;
}
