// The newer features: clocks with delay, PGN, premoves, playstyle bots, teaching hints,
// move labels, the board editor's checks, piece sets and the lessons path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { Game } from '../js/game.js';
import { MODES, modeById, customMode, modeLabel } from '../js/modes.js';
import { gameToPgn, gamesToPgn, parsePgn } from '../js/pgn.js';
import { premoveTargets } from '../js/board.js';
import { BOTS, STYLE_BOTS, LADDER, styleBonus } from '../js/bots.js';
import { teachHint, explainMove } from '../js/teach.js';
import { classifyMove, whiteCp, fmt } from '../js/evaluation.js';
import { MATE } from '../js/engine/engine.js';
import { START, parseFen, buildFen, checkPosition } from '../js/position.js';
import { PIXEL_ART, PIECE_SET_IDS, pieceSVG } from '../js/pieces.js';
import { LESSONS, TIERS, tierLessons } from '../js/lessons-data.js';

test('clock presets have unique ids, and custom clocks round-trip through their id', () => {
  assert.equal(new Set(MODES.map((m) => m.id)).size, MODES.length);
  const id = customMode(7, 2, 3);
  const m = modeById(id);
  assert.deepEqual([m.base, m.inc, m.delay, m.group], [420, 2, 3, 'Custom']);
  assert.equal(modeLabel(m), '7 | 2, 3 s delay');
  assert.equal(modeLabel(modeById(customMode(2.5))), '2:30');
  assert.equal(modeById('nonsense').id, 'normal10');
});

test('delay: the first seconds of a turn are free, then the clock runs', () => {
  let t = 0;
  const g = new Game('delay5d', 'w', () => t);
  g.resume();
  g.move('w', { from: 'e2', to: 'e4' });
  t += 2000; g.move('b', { from: 'e7', to: 'e5' });
  assert.equal(g.remaining('b'), 5 * 60000, 'inside the 3 second delay nothing is charged');
  t += 7000; g.move('w', { from: 'g1', to: 'f3' });
  assert.equal(g.remaining('w'), 5 * 60000 - 4000);
});

test('PGN export and import keep the moves, players, result and start position', () => {
  const g = { kind: 'bot', white: 'You', black: 'Ivy', result: { winner: 'w', reason: 'checkmate' }, moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'], date: Date.UTC(2026, 11, 15), mode: 'blitz53' };
  const text = gameToPgn(g);
  assert.match(text, /\[White "You"\]/);
  assert.match(text, /\[TimeControl "300\+3"\]/);
  assert.match(text, /1-0\s*$/);
  const back = parsePgn(text).games[0];
  assert.deepEqual(back.moves, g.moves);
  assert.equal(back.result.winner, 'w');
  const fenGame = { white: 'A', black: 'B', result: null, moves: ['Kd2'], startFen: '4k3/8/8/8/8/8/8/4K2R w K - 0 1' };
  const two = parsePgn(gamesToPgn([g, fenGame]));
  assert.equal(two.games.length, 2);
  assert.equal(two.games[1].startFen, fenGame.startFen);
  const bad = parsePgn('1. e4 e5 2. Ke3 *');
  assert.equal(bad.games.length, 0);
  assert.equal(bad.errors.length, 1);
});

test('premove targets include squares a piece could reach after the other side moves', () => {
  const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'; // White just moved, so White premoves
  const pawn = premoveTargets(fen, 'd2');
  assert.ok(pawn.includes('d3') && pawn.includes('d4'));
  assert.ok(pawn.includes('c3') && pawn.includes('e3'), 'pawn captures are allowed in advance');
  const bishop = premoveTargets(fen, 'f1');
  assert.ok(bishop.includes('a6') && bishop.includes('e2'));
  assert.ok(!premoveTargets(fen, 'h1').includes('h3'), 'a rook still cannot pass through its own pawn');
});

test('there are eight playstyle bots alongside the ladder, and styles change the bonus', () => {
  assert.equal(STYLE_BOTS.length, 8);
  assert.equal(LADDER.length + STYLE_BOTS.length, BOTS.length);
  const c = new Chess();
  const q = c.moves({ verbose: true }).find((m) => m.san === 'e3');
  const castle = new Chess('r3k2r/pppq1ppp/2npbn2/4p3/2B1P3/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1').moves({ verbose: true }).find((m) => m.san === 'O-O');
  assert.ok(styleBonus('defensive', new Chess('r3k2r/pppq1ppp/2npbn2/4p3/2B1P3/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1'), castle, { ply: 12 }) > 0);
  assert.equal(typeof styleBonus('queen', c, q, { ply: 0 }), 'number');
});

test('teaching hints name the idea before the move', () => {
  const mate = teachHint('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { move: 'd1d8', score: MATE - 1, pv: ['d1d8'] });
  assert.match(mate.idea, /checkmate in one/);
  assert.equal(mate.san, 'Rd8#');
  const free = teachHint('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', { move: 'd1d5', score: 900, pv: ['d1d5'] });
  assert.doesNotMatch(free.idea, /Rxd5/, 'the first tap gives the idea, not the answer');
  assert.match(free.why, /queen/);
});

test('move labels and the reason given for a blunder', () => {
  assert.equal(classifyMove({ before: { cp: 30, best: 'e2e4' }, after: { cp: 30 }, uci: 'e2e4', color: 'w' }), 'best');
  assert.equal(classifyMove({ before: { cp: 30, best: 'e2e4' }, after: { cp: -600 }, uci: 'f2f3', color: 'w' }), 'blunder');
  assert.equal(classifyMove({ before: { cp: 0 }, after: { cp: 0 }, uci: 'e2e4', color: 'w', inBook: true }), 'book');
  assert.equal(whiteCp(100, 'b'), -100);
  assert.equal(fmt(whiteCp(MATE - 1, 'w')), 'White mates in 1');
  const why = explainMove('rnbqkbnr/ppppp2p/5p2/6p1/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 3'.replace('ppppp2p/5p2/6p1', 'ppppp1pp/5p2/8'), 'g7g5', { cp: 50, best: 'b8c6' }, { cp: 2000 }, 'blunder');
  assert.match(why, /mate/i);
});

test('board editor: building a FEN and checking the position', () => {
  assert.equal(buildFen(parseFen(START)), START);
  assert.equal(buildFen({ pieces: { e1: 'K', e8: 'k', a1: 'R' }, turn: 'b', castling: 'KQkq' }), '4k3/8/8/8/8/8/8/R3K3 b Q - 0 1');
  assert.match(checkPosition('8/8/8/8/8/8/8/8 w - - 0 1'), /white king/);
  assert.match(checkPosition('4k3/4R3/8/8/8/8/8/4K3 w - - 0 1'), /in check/);
  assert.match(checkPosition('4k3/8/8/8/8/8/8/P3K3 w - - 0 1'), /Pawns/);
  assert.equal(checkPosition('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), null);
});

test('every piece set draws every piece, and pixel art rows are 15 wide', () => {
  for (const set of PIECE_SET_IDS) for (const c of 'wb') for (const t of 'kqrbnp') {
    const svg = pieceSVG(c, t, set);
    assert.match(svg, new RegExp(`class="piece ${c} set-${set}"`));
    assert.ok(svg.length > 80, `${set} ${c}${t}`);
  }
  for (const [t, rows] of Object.entries(PIXEL_ART)) {
    assert.equal(rows.length, 15, t);
    for (const r of rows) assert.equal(r.length, 15, `${t}: ${r}`);
  }
});

// Lessons: stars can all be collected, and every scripted line is legal.
const load = (fen) => { try { return new Chess(fen); } catch { return new Chess(fen, { skipValidation: true }); } };
const sameSide = (fen, c) => fen.replace(/ [wb] /, ` ${c} `).replace(/ ([KQkq-]+) ([a-h][36]|-) /, ' $1 - ');

test('every lesson step can be completed', () => {
  assert.ok(LESSONS.length >= 20);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const l of LESSONS) {
    l.steps.forEach((st, i) => {
      const tag = `${l.id} step ${i + 1}`;
      load(st.fen); // loads
      if (st.type === 'stars') {
        const color = load(st.fen).turn();
        const lone = load(st.fen).board().flat().filter(Boolean).length === 1;
        let frontier = [{ fen: st.fen, got: [] }];
        const seen = new Set();
        let done = false;
        for (let d = 0; d < 12 && !done; d++) {
          const next = [];
          for (const n of frontier) {
            for (const m of load(n.fen).moves({ verbose: true })) {
              if (m.piece === 'k' && !lone) continue;
              const got = [...new Set([...n.got, ...(st.stars.includes(m.to) ? [m.to] : [])])].sort();
              if (got.length === st.stars.length) { done = true; break; }
              const f = sameSide(m.after, color);
              const key = f.split(' ')[0] + got.join();
              if (!seen.has(key)) { seen.add(key); next.push({ fen: f, got }); }
            }
            if (done) break;
          }
          frontier = next;
        }
        assert.ok(done, `${tag}: stars can't all be reached`);
      }
      if (st.type === 'move') {
        const g = new Chess(st.fen);
        for (const u of st.solution) assert.ok(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${tag}: ${u} is illegal`);
        if (st.goal === 'mate') assert.ok(g.isCheckmate(), `${tag}: solution is not mate`);
        for (const a of st.accept || []) assert.ok(new Chess(st.fen).move({ from: a.slice(0, 2), to: a.slice(2, 4) }), `${tag}: ${a}`);
      }
      if (st.type === 'quiz') {
        assert.ok(st.options.length >= 2, `${tag}: a quiz needs choices`);
        assert.equal(st.options.filter((o) => o.ok).length, 1, `${tag}: exactly one right answer`);
        for (const o of st.options) assert.ok(o.text && o.why, `${tag}: every answer explains itself`);
      }
      assert.ok(['info', 'stars', 'move', 'quiz'].includes(st.type), `${tag}: unknown step type`);
    });
  }
});

test('the lessons path has three tiers that each hold a full path', () => {
  assert.deepEqual(TIERS.map((t) => t.id), ['beginner', 'intermediate', 'advanced']);
  for (const t of TIERS) {
    assert.ok(t.units.length >= 4, `${t.id} has at least four units`);
    assert.ok(tierLessons(t.id).length >= 12, `${t.id} has at least twelve lessons`);
  }
  assert.equal(LESSONS.length, TIERS.reduce((n, t) => n + tierLessons(t.id).length, 0));
});
