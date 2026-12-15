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
    play: { kind: 'scores', depth: 2, temp: 45, random: 0, aggressive: true, maxLoss: 1e9, book: 0.6 } },
  { id: 'ray', name: 'Rookie Ray', color: '#4f8fd6', level: 3, blurb: 'A steady club beginner. Plays sensibly, sometimes slips.',
    play: { kind: 'best', depth: 3, noise: 70, book: 0.8 } },
  { id: 'ivy', name: 'Ivy', color: '#d4633f', level: 4, blurb: 'A sharp club player who spots most tactics.',
    play: { kind: 'best', depth: 5, timeMs: 700, noise: 30, book: 1 } },
  { id: 'atlas', name: 'Atlas', color: '#7b62c9', level: 5, blurb: 'Strong and patient. Punishes every mistake.',
    play: { kind: 'best', depth: 30, timeMs: 1300, noise: 8, book: 1 } },
  { id: 'titan', name: 'Titan', color: '#c2404f', level: 6, blurb: 'Full strength, thinks the longest. Good luck!',
    play: { kind: 'best', depth: 40, timeMs: 3000, book: 1 } },

  // Playstyle bots: club strength, each with a habit that shapes its moves.
  { id: 'echo', name: 'Echo', group: 'style', color: '#8a9bb0', level: 2, blurb: 'Copies your moves, mirrored, whenever it safely can.',
    play: { kind: 'scores', depth: 2, temp: 70, style: 'mirror', book: 0 } },
  { id: 'quinn', name: 'Quinn', group: 'style', color: '#c94f9b', level: 2, blurb: 'Brings the queen out early and goes hunting with it.',
    play: { kind: 'scores', depth: 2, temp: 60, style: 'queen', book: 0 } },
  { id: 'zara', name: 'Zara', group: 'style', color: '#e0b43a', level: 3, blurb: 'Throws her pawns at your king. Pawn storms, every game.',
    play: { kind: 'scores', depth: 3, temp: 30, style: 'pawnstorm', book: 0.5 } },
  { id: 'gus', name: 'Gambit Gus', group: 'style', color: '#e2603b', level: 3, blurb: 'Gives up pawns for fast development and an attack.',
    play: { kind: 'scores', depth: 3, temp: 30, style: 'gambit', book: 0 } },
  { id: 'nell', name: 'Nell', group: 'style', color: '#5aa0a8', level: 3, blurb: 'Loves knights. Hops around looking for forks.',
    play: { kind: 'scores', depth: 3, temp: 28, style: 'knights', book: 0.7 } },
  { id: 'lena', name: 'Lena', group: 'style', color: '#6f7fd8', level: 4, blurb: 'Long diagonals: fianchettoes her bishops and keeps them.',
    play: { kind: 'scores', depth: 3, temp: 18, style: 'bishops', book: 0 } },
  { id: 'duke', name: 'Duke', group: 'style', color: '#7d6a55', level: 4, blurb: 'Castles early and builds a wall. Hard to break, slow to attack.',
    play: { kind: 'scores', depth: 3, temp: 18, style: 'defensive', book: 0.8 } },
  { id: 'hugo', name: 'Hugo', group: 'style', color: '#4c9a5f', level: 4, blurb: 'Trades pieces whenever he can, then grinds out the endgame.',
    play: { kind: 'scores', depth: 3, temp: 18, style: 'trader', book: 0.8 } },
];

export const LADDER = BOTS.filter((b) => b.group !== 'style');
export const STYLE_BOTS = BOTS.filter((b) => b.group === 'style');

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const rankOf = (sq, color) => (color === 'w' ? Number(sq[1]) : 9 - Number(sq[1])); // 1 = own back rank
const fileIdx = (sq) => sq.charCodeAt(0) - 97;

// Extra points (in centipawns) a playstyle gives a move. `m` is a chess.js move made from `chess`'s position.
export function styleBonus(style, chess, m, { ply = 0, lastMove = null } = {}) {
  const fwd = rankOf(m.to, m.color) - rankOf(m.from, m.color);
  const theirKing = chess.board().flat().find((p) => p && p.type === 'k' && p.color !== m.color);
  const kingFile = theirKing ? fileIdx(theirKing.square) : 4;
  switch (style) {
    case 'aggressive': return (m.san.includes('+') ? 60 : 0) + (m.captured ? 40 : 0);
    case 'mirror': {
      if (!lastMove) return 0;
      const mirror = (sq) => sq[0] + (9 - Number(sq[1]));
      return m.from === mirror(lastMove.from) && m.to === mirror(lastMove.to) ? 250 : 0;
    }
    case 'queen': return m.piece === 'q' ? (ply < 30 ? 70 : 35) + (fwd > 0 ? 15 : 0) : 0;
    case 'pawnstorm': {
      if (m.piece !== 'p') return 0;
      const near = Math.abs(fileIdx(m.to) - kingFile) <= 2;
      return 25 + (near ? 40 : 0) + (rankOf(m.to, m.color) >= 5 ? 20 : 0);
    }
    case 'gambit': {
      let b = fwd > 0 ? 18 * fwd : 0;
      if (ply < 16 && m.piece === 'p' && 'cdef'.includes(m.to[0])) b += 35;
      if (ply < 20 && 'nb'.includes(m.piece) && rankOf(m.from, m.color) === 1) b += 40;
      if (m.san.includes('+')) b += 40;
      return b;
    }
    case 'knights': return (m.piece === 'n' ? 55 : 0) + (m.captured === 'n' ? -40 : 0) + (m.piece === 'b' ? -15 : 0);
    case 'bishops': {
      let b = m.piece === 'b' ? 40 : 0;
      if (m.piece === 'p' && ['g3', 'b3', 'g6', 'b6'].includes(m.to)) b += 50;
      if (m.piece === 'b' && ['g2', 'b2', 'g7', 'b7'].includes(m.to)) b += 60;
      if (m.piece === 'b' && m.captured && m.captured !== 'b' && VALUE[m.captured] <= 3) b -= 50; // keeps its bishops
      return b;
    }
    case 'defensive': {
      if (/[kq]/.test(m.flags)) return 120;
      let b = fwd < 0 ? 15 : 0;
      if (rankOf(m.to, m.color) >= 6) b -= 25;
      const myKing = chess.board().flat().find((p) => p && p.type === 'k' && p.color === m.color);
      if (m.piece === 'p' && myKing && Math.abs(fileIdx(m.from) - fileIdx(myKing.square)) <= 1 && rankOf(myKing.square, m.color) === 1) b -= 60;
      return b;
    }
    case 'trader': {
      if (!m.captured) return 0;
      return VALUE[m.captured] >= VALUE[m.piece] && m.piece !== 'p' ? 80 : 10;
    }
    default: return 0;
  }
}

export const botById = (id) => BOTS.find((b) => b.id === id) || BOTS[0];

const pickWeighted = (items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};

// Choose a move for `bot` in the game so far. Returns a UCI string like "e2e4".
// `maxMs` caps thinking time when the bot is on a clock.
export async function botMove(bot, startFen, uciMoves, sanHistory, { maxMs = 0 } = {}) {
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
    const timeMs = maxMs ? Math.min(p.timeMs || maxMs, maxMs) : p.timeMs || 0;
    const r = await engine.best(startFen, { depth: maxMs && !p.timeMs ? Math.min(p.depth, 4) : p.depth, timeMs, noise: p.noise || 0 }, uciMoves);
    return r?.move ?? null;
  }

  const scored = await engine.scores(fen, { depth: p.depth });
  if (!scored.length) return null;
  if (Math.random() < (p.random || 0)) return scored[Math.floor(Math.random() * scored.length)].move;
  const style = p.style || (p.aggressive ? 'aggressive' : null);
  if (style) {
    // A habit only bends the choice between reasonable moves: nothing much worse than the best gets a bonus.
    const top = scored[0].score;
    const last = uciMoves.length ? { from: uciMoves[uciMoves.length - 1].slice(0, 2), to: uciMoves[uciMoves.length - 1].slice(2, 4) } : null;
    const ctx = { ply: uciMoves.length, lastMove: last };
    for (const s of scored) {
      if (top > 20000 || s.score < top - (p.maxLoss ?? 140)) continue;
      const m = new Chess(fen).move({ from: s.move.slice(0, 2), to: s.move.slice(2, 4), promotion: s.move[4] });
      s.score += styleBonus(style, chess, m, ctx);
    }
    scored.sort((a, b) => b.score - a.score);
  }
  const best = scored[0].score;
  // A forced mate is too tempting for anyone above the first bot to miss.
  if (best > 20000 && bot.level > 1) return scored[0].move;
  const weights = scored.map((s) => Math.exp(Math.max(-30, (s.score - best) / p.temp)));
  return pickWeighted(scored, weights).move;
}
