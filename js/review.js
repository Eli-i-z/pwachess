// Game review: the engine checks every move and marks mistakes with the better move.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { engine } from './engine/client.js';
import { MATE } from './engine/engine.js';
import { $, esc, go } from './ui.js';
import { side } from './icons.js';

const rvBoard = new Board($('rv-board'));
let rv = null;
let backTo = 'games-list';
const cache = new Map();

const LABELS = {
  best: ['', 'Best move', 'best'],
  good: ['', 'Good move', 'good'],
  inaccuracy: ['?!', 'Inaccuracy', 'inacc'],
  mistake: ['?', 'Mistake', 'mistake'],
  blunder: ['??', 'Blunder', 'blunder'],
};

// Score for White in centipawns, with mates squashed to a large number.
const whiteCp = (score, turn) => {
  let s = score;
  if (Math.abs(s) > MATE - 200) s = Math.sign(s) * (2000 - (MATE - Math.abs(s)));
  return turn === 'w' ? s : -s;
};
const winChance = (cp) => 1 / (1 + Math.exp(-0.004 * cp));
const fmt = (cp) => {
  if (Math.abs(cp) >= 1800) return cp > 0 ? 'White mates' : 'Black mates';
  return (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1);
};

export function openReview(g, from) {
  backTo = from;
  const start = g.startFen || new Chess().fen();
  const chess = new Chess(start);
  const fens = [start], moves = [];
  for (const san of g.moves) {
    const m = chess.move(san);
    moves.push({ san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, color: m.color });
    fens.push(chess.fen());
  }
  const key = start + g.moves.join(' ');
  rv = { g, fens, moves, idx: moves.length, evals: cache.get(key) || [], key, orientation: g.you || 'w' };
  go('review-screen');
  $('rv-top').innerHTML = rv.orientation === 'w' ? `${side('b')} ${esc(g.black)}` : `${side('w')} ${esc(g.white)}`;
  $('rv-bottom').innerHTML = rv.orientation === 'w' ? `${side('w')} ${esc(g.white)}` : `${side('b')} ${esc(g.black)}`;
  show();
  if (rv.evals.length < fens.length) analyse(rv);
}

async function analyse(r) {
  for (let i = r.evals.length; i < r.fens.length; i++) {
    if (rv !== r) return;
    $('rv-summary').innerHTML = `<p class="muted">Checking move ${Math.max(1, i)} of ${r.moves.length}…</p><div class="progress"><div style="width:${Math.round((i / r.fens.length) * 100)}%"></div></div>`;
    const c = new Chess(r.fens[i]);
    if (c.isGameOver()) {
      const cp = c.isCheckmate() ? (c.turn() === 'w' ? -2000 : 2000) : 0;
      r.evals.push({ cp, best: null });
      continue;
    }
    let res;
    try { res = await engine.best(r.fens[i], { timeMs: 300, depth: 14 }); } catch { return; }
    r.evals.push({ cp: whiteCp(res.score, c.turn()), best: res.move });
    if (rv === r && (i === r.idx || i === r.idx + 1)) show();
  }
  cache.set(r.key, r.evals);
  if (rv === r) { classify(r); show(); }
}

function classify(r) {
  r.marks = r.moves.map((m, i) => {
    const before = r.evals[i], after = r.evals[i + 1];
    if (!before || !after) return null;
    const sign = m.color === 'w' ? 1 : -1;
    const drop = winChance(sign * before.cp) - winChance(sign * after.cp);
    if (before.best === m.uci) return 'best';
    if (drop >= 0.2) return 'blunder';
    if (drop >= 0.1) return 'mistake';
    if (drop >= 0.05) return 'inaccuracy';
    return 'good';
  });
  const sides = { w: { acc: [], inacc: 0, mistake: 0, blunder: 0 }, b: { acc: [], inacc: 0, mistake: 0, blunder: 0 } };
  r.moves.forEach((m, i) => {
    const before = r.evals[i], after = r.evals[i + 1];
    if (!before || !after) return;
    const sign = m.color === 'w' ? 1 : -1;
    const drop = Math.max(0, winChance(sign * before.cp) - winChance(sign * after.cp));
    sides[m.color].acc.push(Math.max(0, 100 - drop * 250));
    const k = r.marks[i];
    if (k === 'inaccuracy') sides[m.color].inacc++;
    if (k === 'mistake') sides[m.color].mistake++;
    if (k === 'blunder') sides[m.color].blunder++;
  });
  r.summary = sides;
}

function show() {
  const r = rv;
  if (!r) return;
  if (r.evals.length === r.fens.length && !r.marks) classify(r);
  const i = r.idx;
  const move = r.moves[i - 1];
  const prevEval = r.evals[i - 1];
  const arrows = [];
  if (move && r.marks && ['inaccuracy', 'mistake', 'blunder'].includes(r.marks[i - 1]) && prevEval?.best) {
    arrows.push([prevEval.best.slice(0, 2), prevEval.best.slice(2, 4), 'best']);
  }
  rvBoard.set({ fen: r.fens[i], orientation: r.orientation, lastMove: move ? { from: move.from, to: move.to } : null, arrows, movable: null });

  // Eval bar (White's share)
  const ev = r.evals[i];
  const bar = $('rv-eval');
  if (ev) {
    const pct = Math.round(winChance(ev.cp) * 100);
    bar.firstElementChild.style.height = `${r.orientation === 'w' ? 100 - pct : pct}%`;
    bar.classList.toggle('flip', r.orientation === 'b');
    bar.lastElementChild.textContent = fmt(ev.cp);
  } else bar.lastElementChild.textContent = '…';

  // Comment
  let text = '';
  let cls = '';
  if (!move) text = 'Start of the game. Step through with the arrows.';
  else if (!r.marks) text = `${moveNo(i - 1)} ${move.san}`;
  else {
    const kind = r.marks[i - 1];
    const [sym, label, c] = LABELS[kind];
    cls = c;
    text = `${moveNo(i - 1)} ${move.san}${sym && kind !== 'best' ? sym : ''} · ${label}.`;
    if (['inaccuracy', 'mistake', 'blunder'].includes(kind) && prevEval?.best) {
      const san = new Chess(r.fens[i - 1]).move({ from: prevEval.best.slice(0, 2), to: prevEval.best.slice(2, 4), promotion: prevEval.best[4] }).san;
      text += ` Better was ${san} (green arrow).`;
    }
    if (ev) text += ` Evaluation: ${fmt(ev.cp)}.`;
  }
  $('rv-comment').className = `feedback ${cls}`;
  $('rv-comment').textContent = text;

  // Summary
  if (r.summary) {
    const row = (c, name) => {
      const s = r.summary[c];
      const acc = s.acc.length ? Math.round(s.acc.reduce((a, b) => a + b, 0) / s.acc.length) : 100;
      return `<div class="sum-row"><b>${side(c)} ${esc(name)}</b><span class="acc">${acc}%</span><span class="tag inacc">${s.inacc} ?!</span><span class="tag mistake">${s.mistake} ?</span><span class="tag blunder">${s.blunder} ??</span></div>`;
    };
    $('rv-summary').innerHTML = `<p class="muted">Accuracy and mistakes</p>${row('w', r.g.white)}${row('b', r.g.black)}`;
  }

  // Move list
  let html = '';
  for (let k = 0; k < r.moves.length; k += 2) {
    html += `<li>${[k, k + 1].map((j) => {
      const m = r.moves[j];
      if (!m) return '<span></span>';
      const mark = r.marks?.[j];
      const sym = mark && LABELS[mark][0] && mark !== 'best' ? LABELS[mark][0] : '';
      return `<span class="mv ${mark ? LABELS[mark][2] : ''} ${j === i - 1 ? 'cur' : ''}" data-i="${j + 1}">${m.san}${sym}</span>`;
    }).join('')}</li>`;
  }
  $('rv-moves').innerHTML = html;
  $('rv-moves').querySelector('.cur')?.scrollIntoView?.({ block: 'nearest' });
  $('rv-mistake').disabled = !r.marks;
}

const moveNo = (j) => `${Math.floor(j / 2) + 1}.${j % 2 ? '..' : ''}`;

function step(to) {
  if (!rv) return;
  rv.idx = Math.max(0, Math.min(rv.moves.length, to));
  show();
}

function nextMistake() {
  if (!rv?.marks) return;
  const mine = (j) => !rv.g.you || rv.moves[j].color === rv.g.you;
  for (let n = 1; n <= rv.moves.length; n++) {
    const j = (rv.idx - 1 + n) % rv.moves.length;
    if (['mistake', 'blunder'].includes(rv.marks[j]) && mine(j)) return step(j + 1);
  }
  $('rv-comment').textContent = 'No mistakes or blunders found. Nicely played!';
}

export function initReview() {
  $('rv-first').onclick = () => step(0);
  $('rv-prev').onclick = () => step(rv.idx - 1);
  $('rv-next').onclick = () => step(rv.idx + 1);
  $('rv-last').onclick = () => step(rv.moves.length);
  $('rv-mistake').onclick = nextMistake;
  $('rv-moves').onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i) step(Number(i)); };
  $('review-back').onclick = () => { rv = null; go(backTo); };
  document.addEventListener('keydown', (e) => {
    if ($('review-screen').hidden) return;
    if (e.key === 'ArrowLeft') step(rv.idx - 1);
    if (e.key === 'ArrowRight') step(rv.idx + 1);
  });
}
