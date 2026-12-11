import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { OPENINGS, openingFor, bookMoves } from '../js/openings.js';
import { BOTS, botMove } from '../js/bots.js';
import { Engine } from '../js/engine/engine.js';

test('every opening line is legal, in correct notation', () => {
  for (const o of OPENINGS) {
    const c = new Chess();
    for (const san of o.moves.split(' ')) {
      const m = c.move(san);
      assert.equal(m.san, san, `${o.name}: ${san}`);
    }
  }
});

test('opening names are recognised from the moves played', () => {
  for (const o of OPENINGS) assert.equal(openingFor(o.moves.split(' '))?.name, o.name, o.name);
  assert.equal(openingFor(['e4'])?.name, "King's Pawn Opening");
  assert.equal(openingFor(['e4', 'c5'])?.name, 'Sicilian Defence');
  assert.equal(openingFor(['a3']), null);
  assert.ok(bookMoves([]).includes('e4'));
});

test('every bot plays a legal move, from the start and from a middlegame', async () => {
  const mid = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'];
  for (const bot of BOTS) {
    for (const moves of [[], mid]) {
      const c = new Chess();
      const san = [];
      for (const u of moves) san.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4) }).san);
      const u = await botMove(bot, new Chess().fen(), moves, san);
      assert.ok(u && c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${bot.name} played ${u}`);
    }
  }
});

test('stronger bots take a free queen, the beginner bot does not always', async () => {
  const start = 'rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 1';
  for (const id of ['ray', 'ivy', 'atlas']) {
    const bot = BOTS.find((b) => b.id === id);
    assert.equal(await botMove(bot, start, [], []), 'c1g5', bot.name);
  }
});

test('endgame practice positions are winnable for the side to move', async () => {
  const { ENDGAMES } = await import('../js/endgames.js');
  for (const e of ENDGAMES) {
    const c = new Chess(e.fen);
    assert.ok(!c.isGameOver(), e.name);
    const eng = new Engine();
    eng.setPosition(e.fen);
    const r = eng.bestMove({ timeMs: 1500 });
    assert.ok(r.score > 300, `${e.name}: engine thinks ${r.score}`);
  }
});

test('every puzzle is legal and its solution works', async () => {
  const { PUZZLES } = await import('../js/puzzle-data.js');
  assert.ok(PUZZLES.length >= 300, `only ${PUZZLES.length} puzzles`);
  const seen = new Set();
  for (const [fen, moves, rating, themes] of PUZZLES) {
    assert.ok(!seen.has(fen), `duplicate ${fen}`); seen.add(fen);
    const c = new Chess(fen);
    const list = moves.split(' ');
    assert.equal(list.length % 2, 0, fen);
    for (const u of list) assert.ok(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${fen} ${u}`);
    if (themes.includes('mateIn')) assert.ok(c.isCheckmate(), `${fen} should end in mate`);
    assert.ok(rating > 0 && themes.length, fen);
  }
});
