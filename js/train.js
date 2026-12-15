// Learn tab: opening trainer, endgame practice, board vision, tips and past games.
import { Chess } from '../vendor/chess.js';
import { OPENINGS, openingById } from './openings.js';
import { ENDGAMES } from './endgames.js';
import { Board } from './board.js';
import { startBot } from './play.js';
import { stats, saveStats, listGames } from './store.js';
import { PUZZLES } from './puzzles.js';
import { BOTS, botById } from './bots.js';
import { $, esc, go } from './ui.js';
import { icon, monogram } from './icons.js';
import { play as sound, playMove } from './sound.js';

const other = (c) => (c === 'w' ? 'b' : 'w');

// ================= Opening trainer =================

let op = null;
const opBoard = new Board($('op-board'), { onMove: (m) => opMove(m) });

function renderOpeningLists() {
  for (const side of ['w', 'b']) {
    $(`openings-${side}`).innerHTML = OPENINGS.filter((o) => o.side === side).map((o) => {
      const n = stats.openings[o.id] || 0;
      return `<button class="list-item row" data-opening="${o.id}"><span><b>${esc(o.name)}</b><small>${esc(o.moves.split(' ').slice(0, 6).join(' '))}…</small></span>${n ? `<span class="badge good">${icon('check')} ${n}</span>` : '<span class="chev">›</span>'}</button>`;
    }).join('');
  }
}

function startOpening(id) {
  const o = openingById(id);
  op = { o, line: o.moves.split(' '), step: 0, chess: new Chess(), mistakes: 0, done: false };
  go('opening-screen');
  $('op-title').textContent = o.name;
  $('op-idea').textContent = o.idea;
  opBoard.set({ fen: op.chess.fen(), orientation: o.side, lastMove: null, arrows: [], marks: {}, movable: null }, { animate: false });
  setOpFeedback('', '');
  $('op-play').hidden = true;
  opContinue();
}

function opContinue() {
  renderOpMoves();
  if (op.step >= op.line.length) {
    op.done = true;
    stats.openings[op.o.id] = (stats.openings[op.o.id] || 0) + 1;
    saveStats();
    sound('good');
    setOpFeedback('good', op.mistakes ? `Line complete with ${op.mistakes} slip${op.mistakes > 1 ? 's' : ''}. Run it again to lock it in.` : 'Perfect! You played the whole line.');
    $('op-prompt').textContent = 'Line complete';
    $('op-play').hidden = false;
    opBoard.set({ movable: null });
    return;
  }
  const turn = op.chess.turn();
  if (turn === op.o.side) {
    $('op-prompt').textContent = `Your move (${turn === 'w' ? 'White' : 'Black'})`;
    opBoard.set({ movable: op.o.side });
  } else {
    $('op-prompt').textContent = 'Opponent is moving…';
    opBoard.set({ movable: null });
    const cur = op;
    setTimeout(() => { if (op === cur) { opPlay(op.line[op.step]); opContinue(); } }, 500);
  }
  $('op-progress').textContent = `Move ${Math.min(op.step + 1, op.line.length)} of ${op.line.length}`;
}

function opPlay(san) {
  const m = op.chess.move(san);
  op.step++;
  opBoard.set({ fen: op.chess.fen(), lastMove: { from: m.from, to: m.to }, arrows: [], marks: {} });
  playMove(m, op.chess);
}

function opMove(m) {
  if (!op || op.done) return;
  const test = new Chess(op.chess.fen());
  const played = test.move(m);
  if (played.san === op.line[op.step]) {
    setOpFeedback('good', 'Book move');
    opPlay(played.san);
    opContinue();
  } else {
    op.mistakes++;
    sound('bad');
    setOpFeedback('bad', `${played.san} is playable, but this line goes another way. Try again.`);
    opBoard.set({ fen: test.fen(), lastMove: { from: played.from, to: played.to }, marks: { [played.to]: 'wrong' }, movable: null });
    const cur = op;
    setTimeout(() => { if (op === cur) { opBoard.set({ fen: op.chess.fen(), lastMove: null, marks: {}, movable: op.o.side }, { animate: false }); } }, 900);
  }
}

function renderOpMoves() {
  const h = op.chess.history();
  let html = '';
  for (let i = 0; i < h.length; i += 2) html += `<li><span>${h[i]}</span><span>${h[i + 1] ?? ''}</span></li>`;
  $('op-moves').innerHTML = html;
  $('op-moves').scrollTop = $('op-moves').scrollHeight;
}

function opHint() {
  if (!op || op.done || op.chess.turn() !== op.o.side) return;
  const m = new Chess(op.chess.fen()).move(op.line[op.step]);
  opBoard.set({ arrows: [[m.from, m.to, 'hint']] });
  setOpFeedback('', `The book move is ${m.san}.`);
  op.mistakes++;
}

const setOpFeedback = (kind, text) => { $('op-feedback').className = `feedback ${kind}`; $('op-feedback').textContent = text; };

// ================= Endgames =================


function renderEndgames() {
  $('endgames').innerHTML = ENDGAMES.map((e) => {
    const n = stats.endgames[e.id] || 0;
    return `<button class="list-item row" data-endgame="${e.id}"><span><b>${esc(e.name)}</b><small>${esc(e.tip)}</small></span>${n ? `<span class="badge good">${icon('check')} ${n}</span>` : '<span class="chev">›</span>'}</button>`;
  }).join('');
}

function startEndgame(id) {
  const e = ENDGAMES.find((x) => x.id === id);
  const side = new Chess(e.fen).turn();
  startBot('atlas', side, { startFen: e.fen, endgame: e, helpOverride: { hints: true, undo: true } });
}

// ================= Board vision =================

let co = null;
let coSide = 'w';
const coBoard = new Board($('co-board'));
coBoard.el.classList.add('hide-coords');

function coNewTarget() {
  let sq;
  do sq = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); while (sq === co.target);
  co.target = sq;
  $('co-target').textContent = sq;
}

function coStart() {
  co = { score: 0, misses: 0, end: Date.now() + 30000, target: null };
  coBoard.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', orientation: coSide, marks: {}, movable: null }, { animate: false });
  coNewTarget();
  $('co-start').hidden = true;
  setCoFeedback('', '');
  $('co-score').textContent = 'Score: 0';
  clearInterval(co.timer);
  co.timer = setInterval(coTick, 100);
}

function coTick() {
  if (!co) return;
  const left = Math.max(0, co.end - Date.now());
  $('co-clock').textContent = `0:${String(Math.ceil(left / 1000)).padStart(2, '0')}`;
  if (left > 0) return;
  clearInterval(co.timer);
  const best = stats.coordsBest[coSide] || 0;
  const record = co.score > best;
  if (record) { stats.coordsBest[coSide] = co.score; saveStats(); }
  setCoFeedback(record ? 'good' : '', `Time! You scored ${co.score}${co.misses ? ` with ${co.misses} miss${co.misses > 1 ? 'es' : ''}` : ''}.${record ? ' New best!' : ''}`);
  $('co-target').textContent = '';
  $('co-start').hidden = false;
  $('co-start').textContent = 'Play again';
  co = null;
  renderCoBest();
}

function coTap(e) {
  const sq = e.target.closest?.('[data-sq]')?.dataset.sq;
  if (!co || !sq) return;
  if (sq === co.target) {
    co.score++;
    coBoard.set({ marks: { [sq]: 'right' } }, { animate: false });
    coNewTarget();
  } else {
    co.misses++;
    coBoard.set({ marks: { [sq]: 'wrong' } }, { animate: false });
    sound('bad');
  }
  $('co-score').textContent = `Score: ${co.score}`;
}

const renderCoBest = () => { $('co-best').textContent = `Best: ${stats.coordsBest[coSide] || 0}`; };
const setCoFeedback = (kind, text) => { $('co-feedback').className = `feedback ${kind}`; $('co-feedback').textContent = text; };

// ================= Tips =================

const TIPS = [
  ['Opening', [
    'Put pawns and pieces in the centre (e4, d4, e5, d5). The centre is the high ground.',
    'Develop knights and bishops before moving the same piece twice.',
    'Castle early to tuck your king away and connect your rooks.',
    'Keep the queen home for the first few moves; it gets chased around.',
    'Don’t grab pawns if it leaves your pieces undeveloped.',
  ]],
  ['Every move', [
    'Ask: what does my opponent’s last move threaten?',
    'Look at checks, captures and threats, for both sides, before you move.',
    'Before letting go of a piece, check that it can’t simply be taken.',
    'Loose pieces drop off: make sure each piece is defended or safe.',
  ]],
  ['Middlegame', [
    'Put rooks on open files and knights on squares where pawns can’t chase them.',
    'When you are ahead in material, trade pieces (not pawns) to make the win easier.',
    'Attack where you have more pieces. Don’t open lines near your own king.',
    'Make a plan: find your worst piece and improve it.',
  ]],
  ['Endgame', [
    'Your king is a strong piece in the endgame. Bring it to the centre.',
    'Passed pawns must be pushed, and rooks belong behind passed pawns.',
    'With king and pawn against king, opposition decides: the side not to move often wins the face-off.',
    'Always check for stalemate when the other side has only a king.',
  ]],
  ['Tactics to know', [
    'Fork: one piece attacks two things at once. Knights are the classic forkers.',
    'Pin: a piece can’t move without exposing something more valuable behind it.',
    'Skewer: like a pin, but the more valuable piece is in front and must move.',
    'Discovered attack: moving one piece unmasks an attack by another.',
    'Back-rank mate: a king trapped behind its own pawns gets mated by a rook or queen.',
    'Remove the defender: capture or chase away the piece that guards something.',
  ]],
];

function renderTips() {
  $('tips').innerHTML = TIPS.map(([title, items]) => `<h2 class="section">${title}</h2><div class="list">${items.map((t) => `<p class="list-item">${esc(t)}</p>`).join('')}</div>`).join('');
}

// ================= Games list and stats =================

function resultText(g) {
  if (!g.result) return 'Unfinished';
  if (!g.result.winner) return `Draw · ${g.result.reason}`;
  const winner = g.result.winner === 'w' ? g.white : g.black;
  return `${winner} won · ${g.result.reason}`;
}

let openReviewFn = null;
function renderGames() {
  const games = listGames();
  $('games-empty').hidden = games.length > 0;
  $('games').innerHTML = games.map((g) => {
    const d = new Date(g.date);
    const bot = g.kind === 'bot' && botById(g.botId);
    const badge = bot ? monogram(bot, 'small') : icon({ local: 'users', import: 'upload', lesson: 'path' }[g.kind] || 'online');
    const extra = [g.kind === 'import' ? (g.event ? `Imported · ${g.event}` : 'Imported') : '', g.round > 1 ? `Rematch, game ${g.round}` : ''].filter(Boolean).join(' · ');
    return `<button class="list-item row" data-game="${g.id}"><span><b class="with-icon">${badge} ${esc(g.white)} vs ${esc(g.black)}</b><small>${esc(resultText(g))} · ${Math.ceil(g.moves.length / 2)} moves · ${d.toLocaleDateString()}${extra ? ` · ${esc(extra)}` : ''}</small></span><span class="chev">›</span></button>`;
  }).join('');
}

export { renderGames };

export function renderTrainStats() {
  const wins = Object.values(stats.bots).reduce((a, r) => a + r.w, 0);
  const beaten = BOTS.filter((b) => stats.bots[b.id]?.w).length;
  $('train-stats').innerHTML = [
    ['Puzzle rating', stats.puzzle.rating], ['Bots beaten', `${beaten}/${BOTS.length}`], ['Wins vs bots', wins],
    ['Openings learned', Object.keys(stats.openings).length], ['Endgames mastered', `${Object.keys(stats.endgames).length}/${ENDGAMES.length}`],
  ].map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  void PUZZLES;
}

export function initTrain({ openReview, onShow }) {
  openReviewFn = openReview;
  onShow('openings-list', renderOpeningLists);
  onShow('endgames-list', renderEndgames);
  onShow('games-list', renderGames);
  onShow('tips-screen', renderTips);
  onShow('coords-screen', () => {
    renderCoBest();
    if (!co) { coBoard.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', orientation: coSide, marks: {} }, { animate: false }); $('co-start').hidden = false; $('co-target').textContent = ''; $('co-clock').textContent = '0:30'; }
  });
  $('openings-w').onclick = $('openings-b').onclick = (e) => { const id = e.target.closest('[data-opening]')?.dataset.opening; if (id) startOpening(id); };
  $('op-hint').onclick = opHint;
  $('op-restart').onclick = () => op && startOpening(op.o.id);
  $('op-play').onclick = () => { if (op) startBot('ivy', op.o.side, { startMoves: op.chess.history() }); };
  $('endgames').onclick = (e) => { const id = e.target.closest('[data-endgame]')?.dataset.endgame; if (id) startEndgame(id); };
  $('games').onclick = (e) => {
    const id = e.target.closest('[data-game]')?.dataset.game;
    const g = listGames().find((x) => x.id === id);
    if (g) openReviewFn(g, 'games-list');
  };
  // Board vision
  const sideButtons = $('co-side');
  sideButtons.innerHTML = '<button data-v="w" class="on">White side</button><button data-v="b">Black side</button>';
  sideButtons.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b || co) return;
    coSide = b.dataset.v;
    for (const x of sideButtons.children) x.classList.toggle('on', x === b);
    coBoard.set({ orientation: coSide }, { animate: false });
    renderCoBest();
  };
  $('co-start').onclick = coStart;
  $('co-board').addEventListener('pointerdown', coTap);
  void other;
}
