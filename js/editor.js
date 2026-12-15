// Board editor: set up any position, then play it or analyse it.
import { Board } from './board.js';
import { pieceSVG } from './pieces.js';
import { START, parseFen, buildFen, checkPosition, possibleCastling } from './position.js';
import { $, go, ask, toast, onShow, segmented } from './ui.js';
import { icon } from './icons.js';

const TOOLS = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];
let ed = { pieces: parseFen(START).pieces, turn: 'w', castling: 'KQkq', tool: 'P', orientation: 'w' };
let board = null;
let markTurn = null;

const fen = () => buildFen(ed);

function draw() {
  board.set({ fen: fen(), orientation: ed.orientation, movable: null, marks: {}, arrows: [], lastMove: null }, { animate: false });
  for (const b of $('ed-palette').children) b.classList.toggle('on', b.dataset.tool === ed.tool);
  const can = possibleCastling(ed.pieces);
  for (const box of $('ed-castle').querySelectorAll('input')) {
    box.disabled = !can.includes(box.value);
    box.checked = ed.castling.includes(box.value) && can.includes(box.value);
  }
  if (document.activeElement !== $('ed-fen')) $('ed-fen').value = fen();
  const problem = checkPosition(fen());
  $('ed-error').textContent = problem || 'Position is ready to play.';
  $('ed-error').className = `hint ${problem ? 'bad' : 'good'}`;
  for (const id of ['ed-bot-w', 'ed-bot-b', 'ed-local', 'ed-analyse']) $(id).disabled = !!problem;
  markTurn?.(ed.turn);
}

function tap(sq) {
  const t = ed.tool;
  if (t === 'x' || ed.pieces[sq] === t) delete ed.pieces[sq];
  else {
    // Only one king per side: moving it is easier than hunting for the old one.
    if (t === 'K' || t === 'k') for (const [s, p] of Object.entries(ed.pieces)) if (p === t) delete ed.pieces[s];
    ed.pieces[sq] = t;
  }
  // Placing a king or rook back home turns its castling right on again.
  ed.castling = [...'KQkq'].filter((c) => ed.castling.includes(c) || (t !== 'x' && ['e1', 'h1', 'a1', 'e8', 'h8', 'a8'].includes(sq))).join('');
  draw();
}

function loadFen(text) {
  try {
    const p = parseFen(text);
    ed = { ...ed, pieces: p.pieces, turn: p.turn, castling: p.castling };
    draw();
  } catch (e) {
    $('ed-error').textContent = e.message;
    $('ed-error').className = 'hint bad';
  }
}

export function openEditor(startFen = null) {
  if (startFen) loadFen(startFen);
  go('editor-screen');
}

export function initEditor({ onPlay, openReview }) {
  board = new Board($('ed-board'), { onSquare: tap });
  $('ed-palette').innerHTML = TOOLS.map((t) => {
    const color = t === t.toUpperCase() ? 'w' : 'b';
    return `<button data-tool="${t}" aria-label="${color === 'w' ? 'White' : 'Black'} ${{ k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }[t.toLowerCase()]}">${pieceSVG(color, t.toLowerCase())}</button>`;
  }).join('') + `<button data-tool="x" aria-label="Eraser">${icon('del')}</button>`;
  $('ed-palette').onclick = (e) => {
    const t = e.target.closest('[data-tool]')?.dataset.tool;
    if (t) { ed.tool = t; draw(); }
  };
  markTurn = segmented($('ed-turn'), [{ value: 'w', label: 'White to move' }, { value: 'b', label: 'Black to move' }], ed.turn, (v) => { ed.turn = v; draw(); });
  $('ed-castle').innerHTML = [['K', 'White O-O'], ['Q', 'White O-O-O'], ['k', 'Black O-O'], ['q', 'Black O-O-O']]
    .map(([v, l]) => `<label><input type="checkbox" value="${v}"> ${l}</label>`).join('');
  $('ed-castle').onchange = () => {
    ed.castling = [...$('ed-castle').querySelectorAll('input:checked')].map((b) => b.value).join('');
    draw();
  };
  $('ed-start').onclick = () => loadFen(START);
  $('ed-clear').onclick = () => { ed.pieces = {}; ed.castling = ''; draw(); };
  $('ed-flip').onclick = () => { ed.orientation = ed.orientation === 'w' ? 'b' : 'w'; draw(); };
  $('ed-fen').onchange = (e) => loadFen(e.target.value);
  $('ed-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(fen()); toast('FEN copied'); } catch { $('ed-fen').select(); toast('Select and copy the FEN'); }
  };
  $('ed-bot-w').onclick = () => onPlay(fen(), 'bot-w');
  $('ed-bot-b').onclick = () => onPlay(fen(), 'bot-b');
  $('ed-local').onclick = () => onPlay(fen(), 'local');
  $('ed-analyse').onclick = () => openReview({ kind: 'editor', white: 'White', black: 'Black', moves: [], startFen: fen(), result: null, you: ed.orientation }, 'editor-screen');
  onShow('editor-screen', draw);
  void ask;
}
