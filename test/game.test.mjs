import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';

const setup = (mode = 'blitz3') => {
  let t = 0;
  const g = new Game(mode, 'w', () => t);
  g.resume();
  return { g, tick: (ms) => { t += ms; } };
};
const mv = (g, from, to) => g.move(g.chess.turn(), { from, to });

test('rejects wrong turn, illegal moves and moves while paused', () => {
  const { g } = setup();
  assert.equal(g.move('b', { from: 'e7', to: 'e5' }), false);
  assert.equal(g.move('w', { from: 'e2', to: 'e5' }), false);
  g.pause();
  assert.equal(g.move('w', { from: 'e2', to: 'e4' }), false);
});

test('clock starts after the first move and applies increment', () => {
  const { g, tick } = setup();
  tick(5000); mv(g, 'e2', 'e4');
  assert.equal(g.remaining('w'), 180000);
  tick(4000); mv(g, 'e7', 'e5');
  assert.equal(g.remaining('b'), 178000);
});

test('flag fall loses; disconnect time is not charged', () => {
  const { g, tick } = setup('bullet1');
  mv(g, 'e2', 'e4');
  tick(10000); g.pause(4000); tick(99999);
  assert.equal(g.remaining('b'), 56000);
  g.resume(); tick(60000);
  assert.equal(g.checkFlag(), true);
  assert.deepEqual(g.result, { winner: 'w', reason: 'time' });
});

test('unlimited never flags; checkmate, rematch swaps colours, restore works', () => {
  const { g, tick } = setup('unlimited');
  mv(g, 'f2', 'f3'); tick(1e9);
  assert.equal(g.checkFlag(), false);
  mv(g, 'e7', 'e5'); mv(g, 'g2', 'g4'); mv(g, 'd8', 'h4');
  assert.deepEqual(g.result, { winner: 'b', reason: 'checkmate' });
  assert.equal(Game.restore(g.snapshot()).chess.fen(), g.chess.fen());
  g.action('w', 'rematch'); g.action('b', 'rematch');
  assert.equal(g.hostColor, 'b');
  assert.equal(g.ply, 0);
});

test('draw needs both players', () => {
  const { g } = setup();
  g.action('w', 'draw');
  assert.equal(g.result, null);
  g.action('b', 'draw');
  assert.equal(g.result.reason, 'agreement');
});
