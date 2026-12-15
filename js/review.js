// Game review: the engine checks every move, marks it from book move to blunder, says why,
// draws an evaluation graph, shows the best line, and lets you retry a mistake or play on from any position.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { analyst } from './engine/client.js';
import { LABELS, BAD, whiteCp, winChance, fmt, classifyMove } from './evaluation.js';
import { bookMoves } from './openings.js';
import { explainMove } from './teach.js';
import { gameToPgn, sharePgn, pgnFilename } from './pgn.js';
import { prefs, setPref } from './settings.js';
import { $, esc, go, ask, toast } from './ui.js';
import { side, icon } from './icons.js';
import { play as sound } from './sound.js';

const rvBoard = new Board($('rv-board'), { onMove: (m) => retryMove(m) });
let rv = null;
let backTo = 'games-list';
let playFrom = null; // (fen, color, how) => start a game from a position; set by app.js
const cache = new Map();

export { LABELS, whiteCp, winChance, fmt, classifyMove };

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
  const standard = !g.startFen || g.startFen === new Chess().fen();
  const book = moves.map((m, i) => standard && i < 24 && bookMoves(moves.slice(0, i).map((x) => x.san)).includes(m.san));
  // Book moves only count while every earlier move was a book move too.
  for (let i = 1; i < book.length; i++) if (!book[i - 1]) book[i] = false;
  const saved = cache.get(key);
  rv = { g, fens, moves, book, idx: moves.length, evals: saved?.evals || [], depth: saved?.depth || 300, key, orientation: g.you || 'w', retry: null };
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
      r.evals.push({ cp, best: null, pv: [] });
      continue;
    }
    let res;
    try { res = await analyst.best(r.fens[i], { timeMs: r.depth, depth: 18 }); } catch { return; }
    if (rv !== r) return;
    r.evals.push({ cp: whiteCp(res.score, c.turn()), best: res.move, pv: res.pv || [res.move] });
    if (i === r.idx || i === r.idx + 1) show();
  }
  cache.set(r.key, { evals: r.evals, depth: r.depth });
  if (rv === r) { classify(r); show(); }
}

function classify(r) {
  r.marks = r.moves.map((m, i) => classifyMove({ before: r.evals[i], after: r.evals[i + 1], uci: m.uci, color: m.color, inBook: r.book[i] }));
  const blank = () => ({ acc: [], counts: Object.fromEntries(Object.keys(LABELS).map((k) => [k, 0])) });
  const sides = { w: blank(), b: blank() };
  r.moves.forEach((m, i) => {
    const before = r.evals[i], after = r.evals[i + 1];
    if (!before || !after) return;
    const sign = m.color === 'w' ? 1 : -1;
    const drop = Math.max(0, winChance(sign * before.cp) - winChance(sign * after.cp));
    sides[m.color].acc.push(Math.max(0, 100 - drop * 250));
    if (r.marks[i]) sides[m.color].counts[r.marks[i]]++;
  });
  r.summary = sides;
}

const sanOf = (fen, uci) => {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return uci; }
};

// The engine's line from a position, in move notation.
function lineText(fen, pv, max = 6) {
  const c = new Chess(fen);
  const out = [];
  for (const u of (pv || []).slice(0, max)) {
    const n = c.moveNumber();
    const white = c.turn() === 'w';
    let m;
    try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    out.push(white ? `${n}. ${m.san}` : out.length ? m.san : `${n}… ${m.san}`);
  }
  return out.join(' ');
}

function drawEvalBar(ev) {
  const bar = $('rv-eval');
  bar.hidden = !prefs.reviewEval;
  $('rv-eval-toggle').classList.toggle('on', !!prefs.reviewEval);
  if (ev) {
    const pct = Math.round(winChance(ev.cp) * 100);
    bar.firstElementChild.style.height = `${rv.orientation === 'w' ? 100 - pct : pct}%`;
    bar.classList.toggle('flip', rv.orientation === 'b');
    bar.lastElementChild.textContent = fmt(ev.cp);
  } else bar.lastElementChild.textContent = '…';
}

// White's winning chances over the game, with dots on mistakes. Tap to jump.
function drawGraph(r) {
  const el = $('rv-graph');
  if (!r.evals.length) { el.innerHTML = ''; return; }
  const n = Math.max(1, r.fens.length - 1);
  const x = (i) => (i / n) * 100;
  const y = (cp) => (1 - winChance(cp)) * 40;
  const pts = r.evals.map((e, i) => `${x(i).toFixed(2)},${y(e.cp).toFixed(2)}`);
  const dots = (r.marks || []).map((k, j) => (['mistake', 'blunder'].includes(k) && r.evals[j + 1]
    ? `<circle class="g-${k}" cx="${x(j + 1).toFixed(2)}" cy="${y(r.evals[j + 1].cp).toFixed(2)}" r="1.4"/>` : '')).join('');
  el.innerHTML = `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-label="Evaluation graph">
    <path class="g-white" d="M0,40 L${pts.join(' L')} L${x(r.evals.length - 1).toFixed(2)},40 Z"/>
    <line class="g-mid" x1="0" y1="20" x2="100" y2="20"/>
    <line class="g-cur" x1="${x(r.idx)}" y1="0" x2="${x(r.idx)}" y2="40"/>${dots}</svg>`;
}

function show() {
  const r = rv;
  if (!r) return;
  if (r.evals.length === r.fens.length && !r.marks) classify(r);
  const i = r.idx;
  const move = r.moves[i - 1];
  const prevEval = r.evals[i - 1];
  const ev = r.evals[i];
  const kind = r.marks?.[i - 1];

  if (r.retry) return showRetry();

  const arrows = [];
  if (move && BAD.includes(kind) && prevEval?.best) arrows.push([prevEval.best.slice(0, 2), prevEval.best.slice(2, 4), 'best']);
  rvBoard.set({ fen: r.fens[i], orientation: r.orientation, lastMove: move ? { from: move.from, to: move.to } : null, arrows, movable: null, marks: {} });
  drawEvalBar(ev);

  // Comment: the mark, the reason and the better move.
  let text = '';
  let cls = '';
  if (!move) text = 'Start of the game. Step through with the arrows, or tap the graph.';
  else if (!r.marks) text = `${moveNo(i - 1)} ${move.san}`;
  else {
    const [sym, label, c] = LABELS[kind] || ['', '', ''];
    cls = c;
    text = `${moveNo(i - 1)} ${move.san}${sym && kind !== 'best' ? sym : ''} · ${label}.`;
    const why = kind === 'book' ? 'A known opening move.' : explainMove(r.fens[i - 1], move.uci, prevEval, ev, kind);
    if (why) text += ` ${why}`;
    if (BAD.includes(kind) && prevEval?.best) text += ` Better was ${sanOf(r.fens[i - 1], prevEval.best)} (green arrow).`;
    if (ev) text += ` Evaluation: ${fmt(ev.cp)}.`;
  }
  $('rv-comment').className = `feedback ${cls}`;
  $('rv-comment').textContent = text;

  // Best line from this position.
  const line = ev?.pv?.length && !new Chess(r.fens[i]).isGameOver() ? lineText(r.fens[i], ev.pv) : '';
  $('rv-line').innerHTML = line ? `<b>Best line</b> ${esc(line)}` : '';

  // Summary
  if (r.summary) {
    const row = (c, name) => {
      const s = r.summary[c];
      const acc = s.acc.length ? Math.round(s.acc.reduce((a, b) => a + b, 0) / s.acc.length) : 100;
      return `<div class="sum-row"><b>${side(c)} ${esc(name)}</b><span class="acc">${acc}%</span><span class="tag inacc">${s.counts.inaccuracy} ?!</span><span class="tag mistake">${s.counts.mistake} ?</span><span class="tag blunder">${s.counts.blunder} ??</span></div>`;
    };
    const counts = ['book', 'best', 'excellent', 'good'].map((k) =>
      `<span class="tag ${LABELS[k][2]}">${LABELS[k][1].replace(' move', '')} ${r.summary.w.counts[k]} | ${r.summary.b.counts[k]}</span>`).join('');
    $('rv-summary').innerHTML = `<p class="muted">Accuracy and mistakes</p>${row('w', r.g.white)}${row('b', r.g.black)}<div class="sum-counts">${counts}</div><div id="rv-graph" class="graph"></div>`;
    $('rv-graph').onclick = (e) => {
      const b = e.currentTarget.getBoundingClientRect();
      step(Math.round(((e.clientX - b.left) / b.width) * (r.fens.length - 1)));
    };
    drawGraph(r);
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
  $('rv-retry').hidden = !(r.marks && BAD.includes(kind));
  $('rv-retry').innerHTML = `${icon('undo')}Find a better move`;
  $('rv-deeper').hidden = !r.marks || r.depth >= 900;
}

const moveNo = (j) => `${Math.floor(j / 2) + 1}.${j % 2 ? '..' : ''}`;

function step(to) {
  if (!rv) return;
  rv.retry = null;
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

// ---------- retry a mistake ----------

function startRetry() {
  if (!rv?.marks) return;
  const j = rv.idx - 1;
  if (!BAD.includes(rv.marks[j])) return;
  rv.retry = { j, tries: 0, busy: false };
  showRetry();
}

function showRetry(feedback = null) {
  const r = rv;
  const { j } = r.retry;
  const color = r.moves[j].color;
  rvBoard.set({ fen: r.fens[j], orientation: r.orientation, lastMove: j ? { from: r.moves[j - 1].from, to: r.moves[j - 1].to } : null, arrows: [], marks: {}, movable: r.retry.busy ? null : color }, { animate: false });
  drawEvalBar(r.evals[j]);
  $('rv-comment').className = `feedback ${feedback?.cls || ''}`;
  $('rv-comment').textContent = feedback?.text || `${color === 'w' ? 'White' : 'Black'} to move. ${r.moves[j].san} was a ${LABELS[r.marks[j]][1].toLowerCase()}. Find something better on the board.`;
  $('rv-line').innerHTML = '';
  $('rv-retry').hidden = false;
  $('rv-retry').innerHTML = `${icon('next')}Show the answer`;
}

async function retryMove(m) {
  const r = rv;
  if (!r?.retry || r.retry.busy) return;
  const { j } = r.retry;
  const fen = r.fens[j];
  const before = r.evals[j];
  const played = new Chess(fen).move(m);
  const uci = played.from + played.to + (played.promotion || '');
  r.retry.tries++;
  if (uci === before.best) {
    sound('good');
    rvBoard.set({ fen: played.after, lastMove: { from: played.from, to: played.to }, movable: null });
    $('rv-comment').className = 'feedback good';
    $('rv-comment').textContent = `Yes! ${played.san} is the best move.`;
    return;
  }
  r.retry.busy = true;
  rvBoard.set({ fen: played.after, lastMove: { from: played.from, to: played.to }, movable: null });
  $('rv-comment').className = 'feedback';
  $('rv-comment').textContent = `Checking ${played.san}…`;
  let after = null;
  try {
    const c = new Chess(played.after);
    if (c.isCheckmate()) after = { cp: played.color === 'w' ? 2000 : -2000, pv: [] };
    else if (c.isGameOver()) after = { cp: 0, pv: [] };
    else {
      const res = await analyst.best(played.after, { timeMs: 400, depth: 16 });
      after = { cp: whiteCp(res.score, c.turn()), best: res.move, pv: res.pv };
    }
  } catch { /* cancelled */ }
  if (rv !== r || !r.retry) return;
  r.retry.busy = false;
  const kind = after ? classifyMove({ before, after, uci, color: played.color }) : null;
  if (kind && !BAD.includes(kind)) {
    sound('good');
    $('rv-comment').className = 'feedback good';
    $('rv-comment').textContent = `${played.san} works: ${LABELS[kind][1].toLowerCase()}.${kind !== 'best' ? ` The engine's top choice was ${sanOf(fen, before.best)}.` : ''}`;
    return;
  }
  sound('bad');
  const why = after ? explainMove(fen, uci, before, after, kind || 'mistake') : '';
  showRetry({ cls: 'bad', text: `${played.san} is not it either. ${why} Try again.` });
}

function revealAnswer() {
  const r = rv;
  const { j } = r.retry;
  const best = r.evals[j].best;
  rvBoard.set({ arrows: [[best.slice(0, 2), best.slice(2, 4), 'best']] });
  $('rv-comment').className = 'feedback';
  $('rv-comment').textContent = `The best move was ${sanOf(r.fens[j], best)}. ${lineText(r.fens[j], r.evals[j].pv)}`;
}

// ---------- play on, export, deeper check ----------

async function playOn() {
  if (!rv || !playFrom) return;
  const fen = rv.retry ? rv.fens[rv.retry.j] : rv.fens[rv.idx];
  const c = new Chess(fen);
  if (c.isGameOver()) { toast('The game is over in this position.'); return; }
  const turn = c.turn() === 'w' ? 'White' : 'Black';
  const how = await ask(`Play on from here (${turn} to move)`, [
    { label: 'Against the computer as White', value: 'bot-w' },
    { label: 'Against the computer as Black', value: 'bot-b' },
    { label: 'Pass and play', value: 'local' },
    { label: 'Cancel', value: null, style: 'quiet' },
  ]);
  if (how) playFrom(fen, how);
}

async function exportPgn() {
  if (!rv) return;
  const g = rv.g;
  const what = await sharePgn(gameToPgn(g), pgnFilename(g));
  if (what === 'copied') toast('PGN copied');
  else if (what === 'downloaded') toast('PGN saved');
}

function deeper() {
  if (!rv) return;
  rv.depth = 900;
  rv.evals = [];
  rv.marks = null;
  rv.summary = null;
  analyse(rv);
}

export function initReview({ onPlayFrom } = {}) {
  playFrom = onPlayFrom;
  $('rv-first').onclick = () => step(0);
  $('rv-prev').onclick = () => step(rv.idx - 1);
  $('rv-next').onclick = () => step(rv.idx + 1);
  $('rv-last').onclick = () => step(rv.moves.length);
  $('rv-mistake').onclick = nextMistake;
  $('rv-retry').onclick = () => (rv?.retry ? revealAnswer() : startRetry());
  $('rv-play').onclick = playOn;
  $('rv-export').onclick = exportPgn;
  $('rv-deeper').onclick = deeper;
  $('rv-eval-toggle').onclick = () => { setPref('reviewEval', !prefs.reviewEval); if (rv) drawEvalBar(rv.retry ? rv.evals[rv.retry.j] : rv.evals[rv.idx]); };
  $('rv-moves').onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i) step(Number(i)); };
  $('review-back').onclick = () => { rv = null; go(backTo); };
  document.addEventListener('keydown', (e) => {
    if ($('review-screen').hidden || !rv) return;
    if (e.key === 'ArrowLeft') step(rv.idx - 1);
    if (e.key === 'ArrowRight') step(rv.idx + 1);
  });
}
