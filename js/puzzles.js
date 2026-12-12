// Puzzle mode: rated puzzles, streaks, a daily puzzle and themes.
import { Chess } from '../vendor/chess.js';
import { PUZZLES as RAW } from './puzzle-data.js';
import { Board } from './board.js';
import { stats, saveStats } from './store.js';
import { $, esc, go, toast, currentPage } from './ui.js';
import { icon, side } from './icons.js';
import { play as sound, playMove } from './sound.js';

export const THEMES = [
  ['mateIn1', 'Mate in 1'], ['mateIn2', 'Mate in 2'], ['mateIn3', 'Mate in 3+'], ['fork', 'Forks'],
  ['hangingPiece', 'Free pieces'], ['winMaterial', 'Win material'], ['sacrifice', 'Sacrifices'],
  ['promotion', 'Promotion'], ['backRankMate', 'Back-rank mate'], ['smotheredMate', 'Smothered mate'], ['endgame', 'Endgames'],
];
const themeName = (t) => (THEMES.find(([id]) => id === t) || [t, t])[1];

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export const PUZZLES = RAW.map(([fen, moves, rating, themes]) => {
  const t = themes ? themes.split(',') : [];
  if (t.includes('mateIn4')) t.push('mateIn3');
  return { id: hash(fen + moves), fen, moves: moves.split(' '), rating, themes: t };
});

let pz = null; // current attempt
let streak = { on: false, count: 0, used: new Set() };
const board = new Board($('pz-board'), { onMove: (m) => onMove(m) });
const other = (c) => (c === 'w' ? 'b' : 'w');
const toMove = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

function pickNear(list, rating) {
  for (let w = 100; w <= 3000; w += 100) {
    const near = list.filter((p) => Math.abs(p.rating - rating) <= w);
    if (near.length) return near[Math.floor(Math.random() * near.length)];
  }
  return list[Math.floor(Math.random() * list.length)];
}

function nextRated(theme) {
  let pool = theme ? PUZZLES.filter((p) => p.themes.includes(theme)) : PUZZLES;
  const fresh = pool.filter((p) => !stats.puzzle.done[p.id] && p.id !== pz?.p.id);
  if (fresh.length) pool = fresh;
  return pickNear(pool, stats.puzzle.rating);
}

export function dailyPuzzle(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const pool = PUZZLES.filter((p) => p.rating >= 900 && p.rating <= 1700);
  return pool[(day * 2654435761 >>> 0) % pool.length];
}
const todayKey = () => new Date().toDateString();

export function startPuzzles(mode, theme = null) {
  if (mode === 'streak') { streak = { on: true, count: 0, used: new Set() }; nextStreak(); return; }
  streak.on = false;
  if (mode === 'daily') return load(dailyPuzzle(), 'daily');
  load(nextRated(theme), mode, theme);
}

function nextStreak() {
  const target = 500 + streak.count * 70;
  const pool = PUZZLES.filter((p) => !streak.used.has(p.id));
  const p = pickNear(pool, target);
  streak.used.add(p.id);
  load(p, 'streak');
}

function load(p, mode, theme = null) {
  const chess = new Chess(p.fen);
  const solver = other(chess.turn());
  pz = { p, mode, theme, solver, step: 0, fen: p.fen, failed: false, hinted: 0, done: false, scored: false, busy: true };
  go('puzzle-screen');
  board.set({ fen: p.fen, orientation: solver, movable: null, lastMove: null, marks: {}, arrows: [] }, { animate: false });
  $('pz-title').textContent = mode === 'daily' ? 'Daily puzzle' : mode === 'streak' ? 'Puzzle streak' : theme ? themeName(theme) : 'Puzzle';
  $('pz-rating').textContent = mode === 'streak' ? '' : `Rating ${p.rating}`;
  $('pz-themes').textContent = '';
  $('pz-streak').innerHTML = mode === 'streak' ? `${icon('flame')} ${streak.count}` : '';
  $('pz-prompt').textContent = 'Watch your opponent’s move…';
  setFeedback('', '');
  buttons();
  setTimeout(() => { if (pz?.p === p) { playStep(); pz.busy = false; prompt(); buttons(); } }, 650);
}

function playStep() {
  const c = new Chess(pz.fen);
  const u = pz.p.moves[pz.step];
  const m = c.move(toMove(u));
  pz.fen = c.fen();
  pz.step++;
  board.set({ fen: pz.fen, lastMove: { from: m.from, to: m.to }, marks: {}, arrows: [], movable: null });
  playMove(m, c);
}

function prompt() {
  const name = pz.solver === 'w' ? 'White' : 'Black';
  $('pz-prompt').innerHTML = `${side(pz.solver)} Your turn: find the best move for ${name}`;
  board.set({ movable: pz.solver });
}

function onMove(m) {
  if (!pz || pz.done || pz.busy) return;
  const c = new Chess(pz.fen);
  const played = c.move(m);
  const uci = played.from + played.to + (played.promotion || '');
  const expected = pz.p.moves[pz.step];
  const correct = uci === expected || c.isCheckmate();
  if (!correct) {
    board.set({ fen: c.fen(), lastMove: { from: played.from, to: played.to }, movable: null, marks: { [played.to]: 'wrong' } });
    sound('bad');
    fail();
    pz.busy = true;
    const cur = pz;
    setTimeout(() => {
      if (pz !== cur) return;
      pz.busy = false;
      board.set({ fen: pz.fen, lastMove: null, marks: {}, movable: pz.done ? null : pz.solver }, { animate: false });
      buttons();
    }, 800);
    return;
  }
  pz.fen = c.fen();
  pz.step++;
  board.set({ fen: pz.fen, lastMove: { from: played.from, to: played.to }, marks: { [played.to]: 'right' }, arrows: [], movable: null });
  playMove(played, c);
  if (pz.step >= pz.p.moves.length || c.isCheckmate()) return solved();
  setFeedback('good', 'Good move! Keep going.');
  pz.busy = true;
  setTimeout(() => { if (!pz || pz.done) return; playStep(); pz.busy = false; prompt(); }, 450);
}

function updateRating(win) {
  if (pz.scored || pz.mode === 'streak') return 0;
  pz.scored = true;
  const s = stats.puzzle;
  const expected = 1 / (1 + 10 ** ((pz.p.rating - s.rating) / 400));
  const k = s.solved + s.failed < 20 ? 40 : 20;
  const delta = Math.round(k * ((win ? 1 : 0) - expected));
  s.rating = Math.max(100, s.rating + delta);
  return delta;
}

function fail() {
  if (!pz.failed) {
    pz.failed = true;
    const d = updateRating(false);
    stats.puzzle.failed++;
    stats.puzzle.done[pz.p.id] = 'x';
    saveStats();
    if (pz.mode === 'streak') {
      pz.done = true;
      const best = Math.max(stats.puzzle.streakBest, streak.count);
      const record = streak.count > stats.puzzle.streakBest;
      stats.puzzle.streakBest = best;
      saveStats();
      setFeedback('bad', `Streak over: you solved ${streak.count} in a row.${record ? ' New best!' : ''}`);
      buttons();
      return;
    }
    setFeedback('bad', `Not the best move. Try again.${d ? ` (${d})` : ''}`);
  } else setFeedback('bad', 'Still not it. Try again, or use a hint.');
  buttons();
}

function solved() {
  pz.done = true;
  board.set({ movable: null });
  sound('good');
  const clean = !pz.failed && !pz.hinted;
  let note = '';
  if (clean) {
    const d = updateRating(true);
    stats.puzzle.solved++;
    stats.puzzle.done[pz.p.id] = 'ok';
    if (d) note = ` +${d}`;
  }
  if (pz.mode === 'daily') stats.puzzle.dailyDone = todayKey();
  saveStats();
  $('pz-themes').textContent = pz.p.themes.filter((t) => THEMES.some(([id]) => id === t)).map(themeName).join(' · ');
  if (pz.mode === 'streak') {
    streak.count++;
    $('pz-streak').innerHTML = `${icon('flame')} ${streak.count}`;
    setFeedback('good', `Solved! Streak: ${streak.count}`);
    buttons();
    setTimeout(() => { if (pz?.done && streak.on && currentPage() === 'puzzle-screen') nextStreak(); }, 1100);
    return;
  }
  setFeedback('good', clean ? `Solved! Rating ${stats.puzzle.rating}${note}` : 'Solved! Try the next one without help.');
  $('pz-prompt').textContent = 'Puzzle complete';
  buttons();
}

function hint() {
  if (!pz || pz.done || pz.busy) return;
  const u = pz.p.moves[pz.step];
  pz.hinted++;
  if (pz.hinted === 1) {
    board.set({ marks: { [u.slice(0, 2)]: 'hint' } });
    setFeedback('', 'Move the highlighted piece.');
  } else {
    board.set({ arrows: [[u.slice(0, 2), u.slice(2, 4), 'hint']], marks: {} });
    setFeedback('', 'Play the arrow.');
  }
}

async function showSolution() {
  if (!pz || pz.busy || pz.step >= pz.p.moves.length) return;
  if (!pz.failed) fail();
  pz.done = true;
  pz.busy = true;
  buttons();
  const p = pz.p;
  while (pz && pz.p === p && pz.step < p.moves.length) {
    playStep();
    await new Promise((r) => setTimeout(r, 700));
  }
  if (pz?.p === p) {
    pz.busy = false;
    $('pz-themes').textContent = p.themes.filter((t) => THEMES.some(([id]) => id === t)).map(themeName).join(' · ');
    setFeedback('', pz.mode === 'streak' ? $('pz-feedback').textContent : 'That was the solution. Try it again or move on.');
    buttons();
  }
}

function retry() {
  if (!pz) return;
  const { p, mode, theme } = pz;
  load(p, mode, theme);
  pz.failed = true; // a retry never changes the rating
  pz.scored = true;
}

function next() {
  if (!pz) return startPuzzles('rated');
  if (pz.mode === 'streak') {
    if (pz.failed) return startPuzzles('streak');
    return nextStreak();
  }
  if (pz.mode === 'daily') return load(nextRated(null), 'rated');
  load(nextRated(pz.theme), pz.mode, pz.theme);
}

function buttons() {
  const done = pz?.done;
  $('pz-hint').hidden = done || pz?.mode === 'streak';
  $('pz-solution').hidden = done && !(pz.mode === 'streak' && pz.step < pz.p.moves.length);
  $('pz-retry').hidden = !done || pz.mode === 'streak';
  $('pz-next').hidden = !done;
  $('pz-next').textContent = pz?.mode === 'streak' && pz.failed ? 'New streak ›' : 'Next puzzle ›';
  for (const id of ['pz-hint', 'pz-solution']) $(id).disabled = !!pz?.busy;
}

function setFeedback(kind, text) {
  const el = $('pz-feedback');
  el.className = `feedback ${kind}`;
  el.textContent = text;
}

export function renderPuzzleTab() {
  const s = stats.puzzle;
  $('puzzle-stats').innerHTML = [
    ['Rating', s.rating], ['Solved', s.solved], ['Best streak', s.streakBest],
  ].map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  $('daily-sub').textContent = s.dailyDone === todayKey() ? 'Done for today. Tap to see it again.' : 'A new one every day.';
  $('puzzle-themes').innerHTML = THEMES.map(([id, name]) => {
    const n = PUZZLES.filter((p) => p.themes.includes(id)).length;
    return n ? `<button class="chip" data-theme="${id}">${esc(name)} <small>${n}</small></button>` : '';
  }).join('');
}

export function initPuzzles() {
  $('puzzle-rated').onclick = () => startPuzzles('rated');
  $('puzzle-streak').onclick = () => startPuzzles('streak');
  $('puzzle-daily').onclick = () => startPuzzles('daily');
  $('puzzle-themes').onclick = (e) => { const t = e.target.closest('[data-theme]')?.dataset.theme; if (t) startPuzzles('theme', t); };
  $('pz-hint').onclick = hint;
  $('pz-solution').onclick = showSolution;
  $('pz-retry').onclick = retry;
  $('pz-next').onclick = next;
  if (!PUZZLES.length) toast('No puzzles found.');
}
