// Hints that teach: name the idea first, then the piece, then the move and why.
// Also short reasons for the marks in game review. Plain chess.js, so it runs anywhere.
import { Chess } from '../vendor/chess.js';
import { MATE } from './engine/engine.js';

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const other = (c) => (c === 'w' ? 'b' : 'w');
const load = (fen) => { try { return new Chess(fen); } catch { return new Chess(fen, { skipValidation: true }); } };
const uciMove = (c, u) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } };
const isMate = (s) => Math.abs(s) > MATE - 200;
const mateIn = (s) => Math.ceil((MATE - Math.abs(s)) / 2);

export function material(c) {
  const m = { w: 0, b: 0 };
  for (const p of c.board().flat()) if (p && p.type !== 'k') m[p.color] += VALUE[p.type];
  return m;
}

// Pieces of `color` that can be taken for profit: attacked, and either undefended or attacked by something cheaper.
export function loosePieces(c, color, minValue = 1) {
  const out = [];
  for (const p of c.board().flat()) {
    if (!p || p.color !== color || p.type === 'k' || VALUE[p.type] < minValue) continue;
    const attackers = c.attackers(p.square, other(color));
    if (!attackers.length) continue;
    const defenders = c.attackers(p.square, color);
    const cheapest = Math.min(...attackers.map((s) => VALUE[c.get(s).type]));
    if (!defenders.length || cheapest < VALUE[p.type]) out.push(p);
  }
  return out;
}

// Squares a piece on `sq` attacks (any colour on them), using chess.js's own attack test.
function attackedBy(c, sq) {
  const p = c.get(sq);
  const out = [];
  for (const row of c.board()) {
    for (const t of row) {
      if (!t) continue;
      if (c.attackers(t.square, p.color).includes(sq)) out.push(t);
    }
  }
  return out;
}

// Does the piece just moved to `sq` pin or skewer something along a line?
function lineTactic(c, sq) {
  const p = c.get(sq);
  if (!p || !'brq'.includes(p.type)) return null;
  const dirs = [];
  if (p.type !== 'r') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  if (p.type !== 'b') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  for (const [df, dr] of dirs) {
    let f = sq.charCodeAt(0) - 97 + df, r = Number(sq[1]) - 1 + dr;
    const hits = [];
    while (f >= 0 && f < 8 && r >= 0 && r < 8 && hits.length < 2) {
      const t = c.get(String.fromCharCode(97 + f) + (r + 1));
      if (t) { if (t.color === p.color) break; hits.push(t); }
      f += df; r += dr;
    }
    if (hits.length === 2) {
      const [front, back] = hits;
      if (VALUE[back.type] > VALUE[front.type] && (back.type === 'k' || VALUE[back.type] >= 5)) return { kind: 'pin', front, back };
      if (VALUE[front.type] > VALUE[back.type] && VALUE[front.type] >= 5 && front.type !== 'k') return { kind: 'skewer', front, back };
      if (front.type === 'k') return { kind: 'skewer', front, back };
    }
  }
  return null;
}

// Material swing for `color` along a line of UCI moves from `fen`.
function swing(fen, line, color, plies = 4) {
  const c = load(fen);
  const before = material(c);
  for (const u of (line || []).slice(0, plies)) if (!uciMove(c, u)) break;
  const after = material(c);
  return (after[color] - after[other(color)]) - (before[color] - before[other(color)]);
}

const sqName = (p) => `${NAME[p.type]} on ${p.square}`;

// A three-step hint for the side to move. `best` is the engine's answer: { move, score, pv }.
// Returns { idea, from, san, why }: show idea first, then highlight `from`, then the move and why.
export function teachHint(fen, best, ply = 20) {
  const c = load(fen);
  const me = c.turn();
  const m = uciMove(load(fen), best.move);
  if (!m) return null;
  const after = load(m.after);
  const out = { from: m.from, to: m.to, san: m.san, idea: '', why: '' };
  const gain = swing(fen, best.pv?.length ? best.pv : [best.move], me);

  if (isMate(best.score) && best.score > 0) {
    const n = mateIn(best.score);
    out.idea = n === 1 ? 'You can checkmate in one move. Look at every check you have.' : `There is a forced checkmate in ${n}. Start with checks.`;
    out.why = n === 1 ? `${m.san} is checkmate.` : `${m.san} starts a mate in ${n}.`;
    return out;
  }
  if (m.promotion) {
    out.idea = 'One of your pawns can become a queen.';
    out.why = `${m.san} promotes the pawn.`;
    return out;
  }
  const threatened = loosePieces(c, me, 3).sort((a, b) => VALUE[b.type] - VALUE[a.type]);
  if (threatened.length && threatened.some((p) => p.square === m.from) && !m.captured) {
    const p = threatened.find((x) => x.square === m.from);
    out.idea = `Your ${sqName(p)} is in danger. Move it somewhere safe and useful.`;
    out.why = `${m.san} gets the ${NAME[p.type]} out of trouble.`;
    return out;
  }
  if (m.captured && gain >= 1) {
    const target = { type: m.captured, square: m.to };
    const free = !c.attackers(m.to, other(me)).length;
    out.idea = free ? 'One of their pieces is not protected. Can you take it for free?' : 'You can win material: capture something worth more than what you might lose.';
    out.why = `${m.san} wins the ${sqName(target)}.`;
    return out;
  }
  // Fork: after the move, the piece hits two valuable targets.
  const hits = attackedBy(after, m.to).filter((t) => t.color !== me && (t.type === 'k' || VALUE[t.type] > VALUE[m.piece] || !after.attackers(t.square, t.color).length) && VALUE[t.type] >= 3);
  if (hits.length >= 2) {
    out.idea = 'Look for a move that attacks two things at once: a fork.';
    out.why = `${m.san} attacks the ${hits.slice(0, 2).map((t) => NAME[t.type]).join(' and the ')} at the same time.`;
    return out;
  }
  const line = lineTactic(after, m.to);
  if (line && gain >= 0) {
    out.idea = line.kind === 'pin'
      ? 'Pin a piece: attack it so it can’t move without exposing something more valuable behind it.'
      : 'Look for a skewer: attack a big piece so that, when it moves, the piece behind it falls.';
    out.why = `${m.san} ${line.kind}s the ${NAME[line.front.type]} to the ${NAME[line.back.type]}.`;
    return out;
  }
  if (gain >= 2) {
    out.idea = 'There is a way to win material here. Look at checks, captures and threats.';
    out.why = `${m.san} wins material a few moves later.`;
    return out;
  }
  if (threatened.length) {
    out.idea = `Your ${sqName(threatened[0])} is loose. Protect it, move it, or find something stronger.`;
    out.why = `${m.san} deals with the threat.`;
    return out;
  }
  if (/[kq]/.test(m.flags)) {
    out.idea = 'Your king is still in the middle. Tuck it away.';
    out.why = `${m.san} castles: the king is safer and a rook joins the game.`;
    return out;
  }
  if (m.san.includes('+')) {
    out.idea = 'A check helps here. Look at the checks you have.';
    out.why = `${m.san} gains time with a check.`;
    return out;
  }
  const backRank = me === 'w' ? '1' : '8';
  if (ply < 24 && 'nb'.includes(m.piece) && m.from[1] === backRank) {
    out.idea = 'Bring another piece into the game. Knights and bishops first.';
    out.why = `${m.san} develops the ${NAME[m.piece]}.`;
    return out;
  }
  if (ply < 16 && m.piece === 'p' && 'de'.includes(m.to[0])) {
    out.idea = 'Claim the centre with a pawn.';
    out.why = `${m.san} takes space in the centre.`;
    return out;
  }
  out.idea = m.piece === 'k' ? 'Your king has a job to do. Find it a better square.' : `Find your least active piece and give it a better square. Your ${NAME[m.piece]}s could do more.`;
  out.why = `${m.san} improves the ${NAME[m.piece]}.`;
  return out;
}

// One sentence on why a move was marked a mistake, for game review.
// before / after are { cp (White's view), best (uci), pv } for the positions before and after the move.
export function explainMove(fenBefore, played, before, after, kind) {
  const c = load(fenBefore);
  const me = c.turn();
  const sign = me === 'w' ? 1 : -1;
  const pm = uciMove(load(fenBefore), played);
  if (!pm) return '';
  const fenAfter = pm.after;
  const bm = before?.best ? uciMove(load(fenBefore), before.best) : null;

  if (after && Math.abs(after.cp) >= 1800 && sign * after.cp < 0) return 'This allows a forced checkmate.';
  if (before && Math.abs(before.cp) >= 1800 && sign * before.cp > 0 && bm && !(after && sign * after.cp >= 1800)) {
    return `This misses a forced checkmate that starts with ${bm.san}.`;
  }
  if (['inaccuracy', 'mistake', 'blunder'].includes(kind)) {
    // What their best reply does to us.
    const theirLine = after?.pv?.length ? after.pv : after?.best ? [after.best] : [];
    const loss = swing(fenAfter, theirLine, me);
    if (loss <= -2 && theirLine.length) {
      const reply = uciMove(load(fenAfter), theirLine[0]);
      const lost = reply?.captured ? `your ${NAME[reply.captured]}` : 'material';
      return `This loses material: after ${reply?.san}, ${lost} ${reply?.captured ? 'falls' : 'is lost'}.`;
    }
    const loose = loosePieces(load(fenAfter), me, 3).filter((p) => !loosePieces(c, me, 3).some((q) => q.square === p.square));
    if (loose.length) return `This leaves your ${sqName(loose[0])} unprotected.`;
    if (bm) {
      const missed = swing(fenBefore, before.pv?.length ? before.pv : [before.best], me);
      if (missed >= 2) return `This misses a chance to win material with ${bm.san}.`;
      if (bm.captured && !pm.captured) return `${bm.san} was better: it takes a ${NAME[bm.captured]}.`;
      if (/[kq]/.test(bm.flags)) return `Castling with ${bm.san} was safer.`;
      return kind === 'inaccuracy' ? `${bm.san} was a little more precise.` : `It gives away part of your advantage. ${bm.san} kept it.`;
    }
  }
  if (kind === 'best') return pm.captured ? 'The strongest move: it wins the most.' : 'The strongest move in the position.';
  return '';
}
