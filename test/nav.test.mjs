// Screen changes: which way each one animates, and that the page state stays right
// while a view transition is still waiting to draw. Runs on a tiny stand-in for the page.
import test from 'node:test';
import assert from 'node:assert/strict';

class El {
  constructor(id, classes = []) {
    this.id = id; this.hidden = true; this.dataset = {}; this.children = [];
    this.cls = new Set(classes);
    this.classList = {
      contains: (c) => this.cls.has(c), add: (...c) => c.forEach((x) => this.cls.add(x)),
      remove: (...c) => c.forEach((x) => this.cls.delete(x)),
      toggle: (c, on) => { if (on ?? !this.cls.has(c)) this.cls.add(c); else this.cls.delete(c); },
    };
    this.board = null;
  }
  querySelector(sel) { return sel.startsWith('.board') ? this.board : null; }
  querySelectorAll() { return []; }
  dispatchEvent() {}
  addEventListener() {}
  get offsetWidth() { return 0; }
}

const pages = {
  'tab-play': new El('tab-play', ['page', 'tab']),
  'tab-train': new El('tab-train', ['page', 'tab']),
  'bot-setup': new El('bot-setup', ['page', 'pushed']),
  'game-screen': new El('game-screen', ['page', 'pushed', 'game']),
  'review-screen': new El('review-screen', ['page', 'pushed', 'game']),
  'games-list': new El('games-list', ['page', 'pushed']),
};
pages['game-screen'].board = new El('board', ['board']);
pages['review-screen'].board = new El('rv-board', ['board']);
const all = { ...pages, tabbar: new El('tabbar') };
const root = new El('html');
let pending = [];
let vtCalls = [];

globalThis.document = {
  documentElement: root,
  body: new El('body'),
  getElementById: (id) => all[id] || null,
  querySelectorAll: (sel) => (sel === '.page' ? Object.values(pages) : []),
  startViewTransition(cb) {
    vtCalls.push(root.dataset.nav);
    pending.push(cb);
    const done = Promise.resolve();
    return { ready: done, finished: done };
  },
};
globalThis.window = { scrollTo() {} };
globalThis.matchMedia = () => ({ matches: false });

const { go, currentPage } = await import('../js/ui.js');
const { prefs } = await import('../js/settings.js');
const flush = () => { const p = pending; pending = []; p.forEach((cb) => cb()); };
const visible = () => Object.values(pages).filter((p) => !p.hidden).map((p) => p.id);

test('first screen appears at once, with no animation', () => {
  go('tab-play');
  assert.deepEqual(vtCalls, []);
  assert.deepEqual(visible(), ['tab-play']);
});

test('forward, back and tab changes each get their own direction', () => {
  go('bot-setup');
  assert.equal(currentPage(), 'bot-setup', 'current page changes straight away');
  assert.deepEqual(visible(), ['tab-play'], 'the old screen stays until the transition draws');
  flush();
  assert.deepEqual(visible(), ['bot-setup']);
  go('game-screen'); flush();
  go('tab-play'); flush();
  go('tab-train'); flush();
  assert.deepEqual(vtCalls, ['forward', 'forward', 'back', 'tab']);
});

test('a game and its review share a board, so it glides between them', () => {
  vtCalls = [];
  go('games-list'); flush();
  assert.equal(root.cls.has('vt-board'), false);
  go('review-screen');
  assert.equal(root.cls.has('vt-board'), false, 'no board on the games list');
  flush();
  go('game-screen');
  assert.equal(root.cls.has('vt-board'), true);
  flush();
  go('review-screen'); flush();
  assert.deepEqual(vtCalls, ['forward', 'forward', 'forward', 'back']);
});

test('two quick changes end on the last screen', () => {
  go('tab-play'); flush();
  go('bot-setup');
  go('game-screen');
  flush();
  assert.deepEqual(visible(), ['game-screen']);
});

test('re-showing the same screen and the setting being off skip the animation', () => {
  vtCalls = [];
  go('game-screen');
  prefs.transitions = false;
  go('tab-play');
  prefs.transitions = true;
  assert.deepEqual(vtCalls, []);
  assert.deepEqual(visible(), ['tab-play']);
});

test('reduced motion skips the animation', () => {
  globalThis.matchMedia = () => ({ matches: true });
  go('bot-setup');
  assert.deepEqual(vtCalls, []);
  assert.deepEqual(visible(), ['bot-setup']);
  globalThis.matchMedia = () => ({ matches: false });
});
