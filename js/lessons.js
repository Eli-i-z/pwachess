// The lessons path: a locked-in-order path of short lessons, from the moves of the pieces to tactics.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { UNITS, LESSONS, lessonById } from './lessons-data.js';
import { stats, saveStats } from './store.js';
import { $, esc, go, onShow, toast } from './ui.js';
import { icon } from './icons.js';
import { play as sound, playMove } from './sound.js';

const load = (fen) => { try { return new Chess(fen); } catch { return new Chess(fen, { skipValidation: true }); } };
// Give the move back to the same side, so a lone piece can keep collecting stars.
const sameSide = (fen, color) => fen.replace(/ [wb] /, ` ${color} `).replace(/ ([KQkq-]+) ([a-h][36]|-) /, ' $1 - ');

let board = null;
let ls = null; // { lesson, i (step), fen, k (solution index), got (stars collected), mistakes, hint, busy }

export const lessonsDone = () => LESSONS.filter((l) => stats.lessons?.[l.id]).length;
const unlocked = (idx) => idx === 0 || !!stats.lessons?.[LESSONS[idx - 1].id];

function renderPath() {
  stats.lessons = stats.lessons || {};
  let n = 0;
  $('lessons-units').innerHTML = UNITS.map((u) => `<section class="unit"><h2 class="section">${esc(u.title)}</h2><div class="path">${
    u.lessons.map((l) => {
      const idx = n++;
      const got = stats.lessons[l.id] || 0;
      const open = unlocked(idx);
      const stars = [1, 2, 3].map((s) => `<span class="lstar ${s <= got ? 'on' : ''}">${icon('star')}</span>`).join('');
      return `<button class="node ${got ? 'done' : ''} ${open ? '' : 'locked'} ${open && !got ? 'next' : ''}" data-lesson="${l.id}" ${open ? '' : 'aria-disabled="true"'}>
        <span class="node-dot">${open ? (got ? icon('check') : String(idx + 1)) : icon('lock')}</span>
        <span class="node-text"><b>${esc(l.title)}</b><small>${esc(l.blurb)}</small><span class="lstars">${stars}</span></span></button>`;
    }).join('')}</div></section>`).join('');
  const done = lessonsDone();
  $('lessons-summary').textContent = done === LESSONS.length ? 'Every lesson done. Replay any of them for more stars.' : `${done} of ${LESSONS.length} lessons done. Each lesson unlocks the next.`;
  $('lessons-units').querySelector('.node.next')?.scrollIntoView?.({ block: 'center' });
}

export function renderLessonCard() {
  const el = $('lessons-progress');
  if (!el) return;
  const done = lessonsDone();
  el.textContent = done ? `${done} of ${LESSONS.length} lessons done. Pick up where you left off.` : 'Step-by-step lessons, from how the pieces move to winning tactics.';
}

function startLesson(id) {
  const lesson = lessonById(id);
  if (!lesson) return;
  ls = { lesson, i: 0, mistakes: 0 };
  go('lesson-screen');
  $('ls-title').textContent = lesson.title;
  startStep();
}

function startStep() {
  const st = ls.lesson.steps[ls.i];
  Object.assign(ls, { fen: st.fen, k: 0, got: [], hint: 0, busy: false, solved: false });
  $('ls-count').textContent = `Step ${ls.i + 1} of ${ls.lesson.steps.length}`;
  $('ls-progress').style.width = `${(ls.i / ls.lesson.steps.length) * 100}%`;
  $('ls-text').textContent = st.text;
  feedback('');
  draw();
}

function draw() {
  const st = ls.lesson.steps[ls.i];
  const color = load(st.fen).turn();
  const marks = {};
  const arrows = [];
  if (st.type === 'info') {
    for (const sq of st.marks || []) marks[sq] = 'spot';
    for (const [a, b] of st.arrows || []) arrows.push([a, b, 'hint']);
  }
  if (st.type === 'stars') for (const sq of st.stars) if (!ls.got.includes(sq)) marks[sq] = 'star';
  if (ls.hint && ls.nextHint) {
    marks[ls.nextHint.slice(0, 2)] = 'hint';
    if (ls.hint > 1) arrows.push([ls.nextHint.slice(0, 2), ls.nextHint.slice(2, 4), 'hint']);
  }
  const movable = st.type !== 'info' && !ls.solved && !ls.busy ? color : null;
  board.set({ fen: ls.fen, orientation: st.orientation || 'w', movable, marks, arrows, lastMove: ls.last || null }, { animate: true });
  $('ls-next').hidden = !(st.type === 'info' || ls.solved);
  $('ls-next').textContent = ls.i === ls.lesson.steps.length - 1 ? 'Finish lesson' : 'Next';
  $('ls-hint').hidden = st.type === 'info' || ls.solved;
  $('ls-retry').hidden = st.type === 'info' || (!ls.solved && ls.k === 0 && !ls.got.length);
}

function feedback(text, cls = '') {
  $('ls-feedback').className = `feedback ${cls}`;
  $('ls-feedback').textContent = text;
}

function onMove(m) {
  if (!ls || ls.busy || ls.solved) return;
  const st = ls.lesson.steps[ls.i];
  const c = load(ls.fen);
  let played;
  try { played = c.move(m); } catch { return draw(); }
  if (!played) return draw();
  ls.hint = 0;
  ls.nextHint = null;
  if (st.type === 'stars') {
    playMove(played, c);
    ls.fen = sameSide(played.after, played.color);
    ls.last = { from: played.from, to: played.to };
    if (st.stars.includes(played.to) && !ls.got.includes(played.to)) { ls.got.push(played.to); sound('good'); }
    if (ls.got.length === st.stars.length) {
      ls.solved = true;
      feedback('All stars collected!', 'good');
    } else feedback(`${ls.got.length} of ${st.stars.length} stars.`);
    return draw();
  }
  // A move to find.
  const uci = played.from + played.to + (played.promotion || '');
  const want = st.solution[ls.k];
  const isLast = ls.k === st.solution.length - 1;
  const ok = uci === want || (want.length === 4 && uci.slice(0, 4) === want) || (ls.k === 0 && (st.accept || []).includes(uci))
    || (isLast && st.goal === 'mate' && c.isCheckmate());
  if (!ok) {
    ls.mistakes++;
    sound('bad');
    feedback(wrongText(st, c, played), 'bad');
    ls.last = null;
    return draw(); // the board snaps back
  }
  playMove(played, c);
  ls.fen = played.after;
  ls.last = { from: played.from, to: played.to };
  ls.k++;
  if (ls.k >= st.solution.length) {
    ls.solved = true;
    sound('good');
    feedback(st.done || 'Well done!', 'good');
    return draw();
  }
  // The other side's scripted reply.
  feedback('Good! Now the reply…', 'good');
  ls.busy = true;
  draw();
  setTimeout(() => {
    if (!ls) return;
    const r = st.solution[ls.k];
    const cc = load(ls.fen);
    const rep = cc.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: r[4] });
    playMove(rep, cc);
    ls.fen = rep.after;
    ls.last = { from: rep.from, to: rep.to };
    ls.k++;
    ls.busy = false;
    feedback(`${rep.san}. Your move.`);
    draw();
  }, 550);
}

function wrongText(st, c, played) {
  if (st.goal === 'mate') return c.isStalemate() ? `${played.san} is stalemate, a draw! Look for a move that gives check.` : `${played.san} isn't checkmate. Try again.`;
  return `${played.san} isn't the move here. Try again, or tap Show me.`;
}

function showHint() {
  const st = ls.lesson.steps[ls.i];
  if (st.type === 'move') ls.nextHint = st.solution[ls.k];
  else if (st.type === 'stars') ls.nextHint = starHint(st);
  if (!ls.nextHint) return;
  ls.hint = Math.min(2, ls.hint + 1);
  if (ls.hint === 2 && st.type === 'move') ls.mistakes++;
  feedback(ls.hint === 1 ? 'Move the highlighted piece. Tap Show me again for the square.' : 'Follow the arrow.');
  draw();
}

// First move of a shortest route to the nearest star still to collect.
function starHint(st) {
  const color = load(ls.fen).turn();
  const left = st.stars.filter((s) => !ls.got.includes(s));
  const lonePiece = load(ls.fen).board().flat().filter(Boolean).length === 1;
  let frontier = [{ fen: ls.fen, first: null }];
  const seen = new Set([ls.fen.split(' ')[0]]);
  for (let d = 0; d < 8 && frontier.length; d++) {
    const next = [];
    for (const n of frontier) {
      for (const m of load(n.fen).moves({ verbose: true })) {
        if (m.piece === 'k' && !lonePiece) continue;
        const first = n.first || m.from + m.to;
        if (left.includes(m.to)) return first;
        const f = sameSide(m.after, color);
        const key = f.split(' ')[0];
        if (!seen.has(key)) { seen.add(key); next.push({ fen: f, first }); }
      }
    }
    frontier = next;
  }
  return null;
}

function next() {
  if (!ls) return;
  if (ls.i < ls.lesson.steps.length - 1) { ls.i++; ls.last = null; startStep(); return; }
  // Lesson finished.
  const stars = ls.mistakes === 0 ? 3 : ls.mistakes <= 2 ? 2 : 1;
  stats.lessons = stats.lessons || {};
  const before = stats.lessons[ls.lesson.id] || 0;
  stats.lessons[ls.lesson.id] = Math.max(before, stars);
  saveStats();
  $('ls-progress').style.width = '100%';
  const idx = LESSONS.findIndex((l) => l.id === ls.lesson.id);
  const following = LESSONS[idx + 1];
  ls.finished = { stars, following };
  $('ls-count').textContent = 'Lesson complete';
  $('ls-text').innerHTML = `<span class="lstars big">${[1, 2, 3].map((s) => `<span class="lstar ${s <= stars ? 'on' : ''}">${icon('star')}</span>`).join('')}</span>`;
  feedback(stars === 3 ? 'Perfect, no mistakes!' : `${stars} of 3 stars. Replay it any time to get all three.`, 'good');
  $('ls-next').hidden = true;
  $('ls-hint').hidden = true;
  $('ls-retry').hidden = true;
  $('ls-continue').hidden = !following;
  $('ls-continue').textContent = following ? `Next: ${following.title}` : '';
  $('ls-back-path').hidden = false;
  sound('end');
  if (!following) toast('You finished the whole lessons path!');
}

export function initLessons() {
  board = new Board($('ls-board'), { onMove });
  onShow('lessons-path', renderPath);
  onShow('tab-train', renderLessonCard);
  onShow('lesson-screen', () => { $('ls-continue').hidden = true; $('ls-back-path').hidden = true; });
  $('lessons-units').onclick = (e) => {
    const b = e.target.closest('[data-lesson]');
    if (!b) return;
    if (b.classList.contains('locked')) { toast('Finish the lesson before this one to unlock it'); return; }
    startLesson(b.dataset.lesson);
  };
  $('ls-next').onclick = next;
  $('ls-hint').onclick = showHint;
  $('ls-retry').onclick = () => startStep();
  $('ls-continue').onclick = () => { if (ls?.finished?.following) startLesson(ls.finished.following.id); };
  $('ls-back-path').onclick = () => go('lessons-path');
  $('ls-back').onclick = () => { ls = null; go('lessons-path'); };
}
