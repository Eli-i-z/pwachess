import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { Engine, Position, perft } from '../js/engine/engine.js';

// Standard move-generation checks (node counts from the chess programming wiki).
const PERFT = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3, 8902],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
];

test('engine move generation matches the standard perft counts', () => {
  for (const [fen, depth, nodes] of PERFT) {
    const p = new Position(); p.load(fen);
    assert.equal(perft(p, depth), nodes, fen);
  }
});

test('engine legal moves agree with chess.js in random games', () => {
  for (let g = 0; g < 20; g++) {
    const c = new Chess();
    for (let ply = 0; ply < 80 && !c.isGameOver(); ply++) {
      const p = new Position(); p.load(c.fen());
      const mine = p.legalMoves().map((m) => p.moveToUci(m)).sort();
      const theirs = c.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || '')).sort();
      assert.deepEqual(mine, theirs, c.fen());
      const all = c.moves();
      c.move(all[Math.floor(Math.random() * all.length)]);
    }
  }
});

test('engine finds mate in one and in two', () => {
  const e = new Engine();
  e.setPosition('6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1');
  assert.equal(e.bestMove({ depth: 4 }).move, 'd1d8');
  // Two rooks against a bare king: the engine should mate at once.
  e.setPosition('6k1/8/6K1/8/8/8/8/R6R w - - 0 1');
  const r = e.bestMove({ depth: 6 });
  const c = new Chess('6k1/8/6K1/8/8/8/8/R6R w - - 0 1');
  c.move({ from: r.move.slice(0, 2), to: r.move.slice(2, 4) });
  assert.ok(c.isCheckmate() || r.score > 29000, `expected a quick mate, got ${r.move}`);
});

test('engine wins a hanging queen', () => {
  const e = new Engine();
  e.setPosition('rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 1');
  assert.equal(e.bestMove({ depth: 4 }).move, 'c1g5');
});
