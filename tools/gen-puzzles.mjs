// Generates original tactics puzzles from engine self-play.
// Usage: node tools/gen-puzzles.mjs <seed> <minutes> <out.jsonl>
// Each line: { fen, moves, rating, themes }. `fen` is the position before the
// opponent's mistake; `moves` starts with that mistake, then the solution.
import { appendFileSync } from 'node:fs';
import { Engine, Position, MATE, isMateScore } from '../js/engine/engine.js';

const [seedArg = '1', minutesArg = '5', out = 'puzzles.jsonl'] = process.argv.slice(2);
let s = Number(seedArg) >>> 0 || 1;
const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rand() * a.length)];
const deadline = Date.now() + Number(minutesArg) * 60000;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const VAL = { p: 100, n: 300, b: 300, r: 500, q: 900, k: 0 };

const engine = new Engine();
const judge = new Engine();

function material(fen) {
  const board = fen.split(' ')[0];
  let w = 0, b = 0;
  for (const ch of board) {
    const v = VAL[ch.toLowerCase()];
    if (v === undefined) continue;
    if (ch === ch.toUpperCase()) w += v; else b += v;
  }
  return { w, b };
}
const balance = (fen, color) => { const m = material(fen); return color === 'w' ? m.w - m.b : m.b - m.w; };

function applyMoves(fen, moves) {
  const p = new Position(fen);
  for (const u of moves) { const m = p.uciToMove(u); if (!m || !p.make(m)) return null; }
  return p;
}

function deep(fen, exclude) {
  judge.setPosition(fen);
  const ex = exclude ? new Set(exclude.map((u) => judge.pos.uciToMove(u))) : null;
  return judge.bestMove({ depth: 9, timeMs: 1200, exclude: ex });
}

// Build and check a solution line starting from the position after the mistake.
function verify(fenBefore, mistake) {
  const pos = applyMoves(fenBefore, [mistake]);
  if (!pos) return null;
  const startFen = pos.fen();
  const solver = startFen.split(' ')[1];
  const startBal = balance(startFen, solver);
  const line = [mistake];
  let fen = startFen, mate = false, gainOk = false;
  for (let step = 0; step < 4; step++) {
    const r1 = deep(fen);
    if (!r1) return null;
    const mating = isMateScore(r1.score) && r1.score > 0;
    if (step === 0 && !mating && r1.score < 250) return null;
    if (!mating && step >= 3) break;
    const mateIn1 = r1.score === MATE - 1;
    if (!mateIn1) {
      const r2 = deep(fen, [r1.move]);
      let unique;
      if (!r2) unique = true;
      else if (mating) unique = !(isMateScore(r2.score) && r2.score > 0);
      else unique = r1.score - r2.score >= 200 && r2.score <= Math.max(150, r1.score / 2);
      if (!unique) {
        if (step === 0) return null;
        line.pop(); // drop the opponent reply that led here
        break;
      }
    }
    line.push(r1.move);
    const p = applyMoves(startFen, line.slice(1));
    fen = p.fen();
    if (!p.legalMoves().length) { mate = p.inCheck(); if (!mate) return null; break; }
    judge.setPosition(fen);
    const reply = judge.bestMove({ depth: 7, timeMs: 600 });
    if (!mating) {
      const after = applyMoves(fen, [reply.move]).fen();
      if (balance(after, solver) - startBal >= 250) { gainOk = true; break; }
    }
    line.push(reply.move);
    fen = applyMoves(startFen, line.slice(1)).fen();
  }
  if (line.length < 2 || line.length % 2 !== 0) return null;
  if (!mate && !gainOk) return null;
  const finalPos = applyMoves(fenBefore, line);
  if (mate && !(finalPos.legalMoves().length === 0 && finalPos.inCheck())) return null;
  return { line, mate, solver, startFen };
}

function themes(fenBefore, line, mate) {
  const out = [];
  const solverMoves = line.length / 2;
  if (mate) out.push(`mateIn${solverMoves}`);
  const pos = new Position(fenBefore);
  for (const u of line) pos.make(pos.uciToMove(u));
  const fenEnd = pos.fen();
  if (mate) {
    const lastTo = line[line.length - 1].slice(2, 4);
    const board = fenToBoard(fenEnd);
    const mover = board[lastTo];
    const kingSq = Object.keys(board).find((k) => board[k] === (pos.side ? 'k' : 'K'));
    const kRank = kingSq[1];
    if (mover && mover.toLowerCase() === 'n') {
      const around = neighbours(kingSq).every((sq) => board[sq] && (board[sq] === board[sq].toUpperCase()) === (board[kingSq] === 'K'));
      if (around) out.push('smotheredMate');
    }
    if ((kRank === '8' && board[kingSq] === 'k') || (kRank === '1' && board[kingSq] === 'K')) {
      if (mover && 'rq'.includes(mover.toLowerCase()) && lastTo[1] === kRank) out.push('backRankMate');
    }
  }
  if (line.some((u, i) => i % 2 === 1 && u.length === 5)) out.push('promotion');
  // Fork: a solver move after which the moved piece attacks two or more valuable pieces.
  const p2 = new Position(fenBefore);
  p2.make(p2.uciToMove(line[0]));
  for (let i = 1; i < line.length; i++) {
    const u = line[i];
    p2.make(p2.uciToMove(u));
    if (i % 2 === 1 && !mate && forks(p2.fen(), u.slice(2, 4)) >= 2) { out.includes('fork') || out.push('fork'); }
  }
  // Sacrifice: material goes down after the first exchange of the solution.
  if (line.length >= 3) {
    const startFen = applyMoves(fenBefore, [line[0]]).fen();
    const solver = startFen.split(' ')[1];
    const afterFirst = applyMoves(fenBefore, line.slice(0, 3)).fen();
    if (balance(afterFirst, solver) - balance(startFen, solver) <= -200) out.push('sacrifice');
  }
  if (!mate && line.length === 2) out.push('hangingPiece');
  const { w, b } = material(fenBefore);
  if (w + b - (countPawns(fenBefore) * 100) <= 1600) out.push('endgame');
  if (!mate && !out.includes('hangingPiece')) out.push('winMaterial');
  return out;
}

const countPawns = (fen) => [...fen.split(' ')[0]].filter((c) => c === 'p' || c === 'P').length;

function fenToBoard(fen) {
  const board = {};
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else { board['abcdefgh'[f] + (8 - i)] = ch; f++; }
    }
  });
  return board;
}

function neighbours(sq) {
  const f = sq.charCodeAt(0) - 97, r = Number(sq[1]);
  const out = [];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if (!df && !dr) continue;
    const nf = f + df, nr = r + dr;
    if (nf >= 0 && nf < 8 && nr >= 1 && nr <= 8) out.push('abcdefgh'[nf] + nr);
  }
  return out;
}

// Count enemy pieces worth more than a pawn (or the king) attacked by the piece on `sq`.
function forks(fen, sq) {
  const board = fenToBoard(fen);
  const piece = board[sq];
  if (!piece) return 0;
  const white = piece === piece.toUpperCase();
  const f = sq.charCodeAt(0) - 97, r = Number(sq[1]);
  const t = piece.toLowerCase();
  const targets = [];
  const add = (nf, nr) => { if (nf >= 0 && nf < 8 && nr >= 1 && nr <= 8) targets.push('abcdefgh'[nf] + nr); };
  const ray = (df, dr) => {
    let nf = f + df, nr = r + dr;
    while (nf >= 0 && nf < 8 && nr >= 1 && nr <= 8) {
      const s2 = 'abcdefgh'[nf] + nr;
      targets.push(s2);
      if (board[s2]) break;
      nf += df; nr += dr;
    }
  };
  if (t === 'n') for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(f + a, r + b);
  else if (t === 'p') { const d = white ? 1 : -1; add(f - 1, r + d); add(f + 1, r + d); }
  else if (t === 'k') for (const [a, b] of [[1, 1], [1, 0], [1, -1], [0, 1], [0, -1], [-1, 1], [-1, 0], [-1, -1]]) add(f + a, r + b);
  else {
    const dirs = [];
    if (t !== 'r') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    if (t !== 'b') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [a, b] of dirs) ray(a, b);
  }
  const mine = VAL[t] || 0;
  return targets.filter((s2) => {
    const q = board[s2];
    if (!q || (q === q.toUpperCase()) === white) return false;
    const v = q.toLowerCase() === 'k' ? 1000 : VAL[q.toLowerCase()];
    return v > 100 && (v > mine || q.toLowerCase() === 'k' || v >= 500);
  }).length;
}

// Difficulty: how deep a plain search has to look to find the first solving move.
function rate(fenBefore, line, tags) {
  const fen = applyMoves(fenBefore, [line[0]]).fen();
  const mateN = tags.find((t) => t.startsWith('mateIn'));
  let found = 7;
  for (let d = 1; d <= 6; d++) {
    judge.setPosition(fen);
    judge.newGame();
    const r = judge.bestMove({ depth: d });
    const mateOk = mateN && r.score >= MATE - (Number(mateN.slice(6)) * 2 - 1);
    if (r.move === line[1] || mateOk) { found = d; break; }
  }
  let rating = 500 + found * 190 + (line.length / 2 - 1) * 110;
  if (tags.includes('sacrifice')) rating += 120;
  if (tags.includes('hangingPiece')) rating -= 120;
  rating += Math.round((rand() - 0.5) * 80);
  return Math.max(400, Math.min(2500, Math.round(rating / 10) * 10));
}

let made = 0;
const seen = new Set();
while (Date.now() < deadline) {
  engine.newGame();
  engine.setPosition(START);
  const noise = [pick([10, 30, 60, 120]), pick([10, 30, 60, 120])];
  const openingPlies = 2 + Math.floor(rand() * 6);
  let prevScore = null;
  const history = [];
  for (let ply = 0; ply < 140 && Date.now() < deadline; ply++) {
    const fenNow = engine.pos.fen();
    engine.setPosition(START, history);
    const legal = engine.pos.legalMoves();
    if (!legal.length || engine.pos.half >= 100 || engine.pos.isRepetition() || engine.pos.insufficient()) break;
    // How good is the position for the side to move?
    const quick = engine.bestMove({ depth: 4 });
    const score = quick.score;
    // The previous move was a mistake if it handed the side to move a big edge.
    if (prevScore !== null && ply > 6 && score >= 250 && -prevScore < score - 50 && score - (-prevScore) >= 250) {
      const before = history.length ? positionBefore(history) : null;
      if (before && !seen.has(before)) {
        seen.add(before);
        const v = verify(before, history[history.length - 1]);
        if (v) {
          const tags = themes(before, v.line, v.mate);
          const rating = rate(before, v.line, tags);
          appendFileSync(out, JSON.stringify({ fen: before, moves: v.line.join(' '), rating, themes: tags }) + '\n');
          made++;
          break; // one puzzle per game keeps the set varied
        }
      }
    }
    prevScore = score;
    let move;
    if (ply < openingPlies) {
      const scored = engine.scoreMoves({ depth: 1 }).slice(0, 5);
      move = pick(scored).move;
    } else if (rand() < 0.06) {
      const scored = engine.scoreMoves({ depth: 1 }).slice(0, 8);
      move = pick(scored).move; // an occasional human-like slip
    } else {
      engine.setPosition(START, history);
      move = engine.bestMove({ depth: 4, noise: noise[ply % 2] }).move;
    }
    history.push(move);
    void fenNow;
  }
}
console.log(`seed ${seedArg}: ${made} puzzles`);

function positionBefore(history) {
  const p = new Position(START);
  for (const u of history.slice(0, -1)) p.make(p.uciToMove(u));
  return p.fen();
}
