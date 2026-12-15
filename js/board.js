// A touch chessboard: tap or drag to move, with highlights, arrows and animation.
import { Chess } from '../vendor/chess.js';
import { pieceSVG, PIECE_NAMES } from './pieces.js';
import { prefs } from './settings.js';

const FILES = 'abcdefgh';
// Drills use boards without kings, which chess.js only loads without validation.
const load = (fen) => { try { return new Chess(fen); } catch { return new Chess(fen, { skipValidation: true }); } };

export class Board {
  constructor(el, { onMove, onPremove, onSquare } = {}) {
    this.el = el;
    this.el.classList.add('board');
    this.el.innerHTML = '<div class="squares"></div><svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="promo" hidden></div>';
    this.squaresEl = this.el.querySelector('.squares');
    this.arrowsEl = this.el.querySelector('.arrows');
    this.promoEl = this.el.querySelector('.promo');
    this.onMove = onMove;
    this.onPremove = onPremove; // called with { from, to, promotion } for a move queued during the other side's turn
    this.onSquare = onSquare; // when set, every tap just reports its square (board editor)
    this.s = { fen: new Chess().fen(), orientation: 'w', movable: null, premove: null, lastMove: null, marks: {}, arrows: [], flipBlack: false };
    this.selected = null;
    this.drag = null;
    this.prevFen = null;
    this.el.addEventListener('pointerdown', (e) => this.down(e));
    this.move = (e) => this.pointerMove(e);
    this.up = (e) => this.pointerUp(e);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Update any of: fen, orientation, movable ('w'|'b'|'both'|null), premove ('w'|'b'|null: that side may queue a move
  // while it waits), lastMove, marks {sq: class}, arrows [[from,to,cls]], flipBlack.
  set(patch, { animate = true } = {}) {
    const fenChanged = patch.fen && patch.fen !== this.s.fen;
    Object.assign(this.s, patch);
    if (fenChanged) { this.selected = null; this.hidePromo(); }
    this.render(animate && fenChanged && !this.dropped);
    this.dropped = false;
  }

  get chess() { return load(this.s.fen); }

  canMove(color) {
    const m = this.s.movable;
    return m === 'both' || m === color;
  }

  // 'move' if the piece can move now, 'pre' if it can queue a premove, otherwise null.
  pick(chess, p) {
    if (!p) return null;
    if (p.color === chess.turn() && this.canMove(p.color)) return 'move';
    if (this.s.premove === p.color && p.color !== chess.turn() && this.onPremove) return 'pre';
    return null;
  }

  targets(chess, sq) {
    if (this.pick(chess, chess.get(sq)) === 'pre') return premoveTargets(this.s.fen, sq).map((to) => ({ to }));
    return chess.moves({ square: sq, verbose: true });
  }

  render(animate = false) {
    const { fen, orientation, lastMove, marks, flipBlack } = this.s;
    const chess = load(fen);
    const files = orientation === 'w' ? FILES : [...FILES].reverse().join('');
    const ranks = orientation === 'w' ? '87654321' : '12345678';
    const legal = this.selected ? this.targets(chess, this.selected) : [];
    const tset = new Set(legal.map((m) => m.to));
    let html = '';
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = files[f] + ranks[r];
        const p = chess.get(sq);
        const cls = ['sq', (files.charCodeAt(f) + Number(ranks[r])) % 2 ? 'light' : 'dark'];
        if (sq === this.selected) cls.push('selected');
        if (prefs.lastMove && lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
        if (prefs.legal && tset.has(sq)) cls.push(p ? 'capture' : 'target');
        if (p && p.type === 'k' && p.color === chess.turn() && chess.inCheck()) cls.push('check');
        if (marks && marks[sq]) cls.push(marks[sq]);
        const label = p ? `${sq} ${p.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[p.type]}` : sq;
        let piece = p ? pieceSVG(p.color, p.type) : '';
        if (p && flipBlack && p.color !== orientation) piece = piece.replace('class="piece', 'class="piece flip');
        html += `<button class="${cls.join(' ')}" data-sq="${sq}" aria-label="${label}">${piece}${
          f === 0 ? `<i class="rank">${ranks[r]}</i>` : ''}${r === 7 ? `<i class="file">${files[f]}</i>` : ''}</button>`;
      }
    }
    // The piece that was on the target square before this move, so a capture can fade out.
    const slide = animate && prefs.animate && lastMove;
    // Only when the board on screen is the position just before this move (its piece still stands on the from-square).
    const before = (sq) => this.squaresEl.querySelector(`[data-sq="${sq}"] .piece`);
    const side = (el) => (el?.classList.contains('w') ? 'w' : el?.classList.contains('b') ? 'b' : null);
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let victim = slide && !reduced ? before(lastMove.to) : null;
    const mover = slide ? side(before(lastMove.from)) : null;
    if (!mover || side(victim) === mover) victim = null;
    this.squaresEl.innerHTML = html;
    this.drawArrows();
    if (slide) this.animate(lastMove, victim);
  }

  coords(sq) {
    const f = sq.charCodeAt(0) - 97, r = Number(sq[1]) - 1;
    return this.s.orientation === 'w' ? [f, 7 - r] : [7 - f, r];
  }

  animate({ from, to }, victim = null) {
    const el = this.slide(from, to);
    if (!el) return;
    // Castling: the rook slides across too.
    const kingSide = { g1: ['h1', 'f1'], g8: ['h8', 'f8'], c1: ['a1', 'd1'], c8: ['a8', 'd8'] }[to];
    if (kingSide && from[0] === 'e' && el.parentNode.getAttribute('aria-label').endsWith('king')) this.slide(...kingSide);
    // Capture: the taken piece shrinks and fades as the attacker lands on it.
    if (victim && !victim.classList.contains(el.classList.contains('w') ? 'w' : 'b') && el.parentNode) {
      victim.classList.add('taken');
      victim.style.cssText = '';
      el.parentNode.insertBefore(victim, el);
      setTimeout(() => victim.remove(), 450);
    }
  }

  slide(from, to) {
    const el = this.squaresEl.querySelector(`[data-sq="${to}"] .piece`);
    if (!el) return null;
    const [fx, fy] = this.coords(from), [tx, ty] = this.coords(to);
    const k = 100 / 0.92;
    // The translate property (not transform) keeps rotated pieces in face-to-face mode turned while they slide.
    el.style.transition = 'none';
    el.style.translate = `${(fx - tx) * k}% ${(fy - ty) * k}%`;
    el.style.zIndex = 5;
    void el.getBoundingClientRect();
    el.style.transition = 'translate .2s cubic-bezier(.25, .8, .3, 1)';
    el.style.translate = '0 0';
    setTimeout(() => { el.style.zIndex = ''; }, 220);
    return el;
  }

  drawArrows() {
    const arrows = this.s.arrows || [];
    this.arrowsEl.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>${
      arrows.map(([from, to, cls = '']) => {
        const [fx, fy] = this.coords(from), [tx, ty] = this.coords(to);
        const dx = tx - fx, dy = ty - fy, len = Math.hypot(dx, dy) || 1;
        const ex = tx + 0.5 - (dx / len) * 0.32, ey = ty + 0.5 - (dy / len) * 0.32;
        return `<line class="arrow ${cls}" x1="${fx + 0.5}" y1="${fy + 0.5}" x2="${ex}" y2="${ey}" marker-end="url(#ah)"/>`;
      }).join('')}`;
  }

  squareAt(x, y) {
    const el = document.elementFromPoint?.(x, y);
    return el?.closest?.('[data-sq]')?.dataset.sq || null;
  }

  down(e) {
    const sqEl = e.target.closest?.('[data-sq]');
    if (!sqEl || !this.promoEl.hidden) return;
    const sq = sqEl.dataset.sq;
    if (this.onSquare) { this.onSquare(sq); return; }
    const chess = this.chess;
    const p = chess.get(sq);
    const wasSelected = this.selected;
    const mine = !!this.pick(chess, p);
    // Tapping a target of the selected piece moves there.
    if (this.selected && this.selected !== sq && this.tryMove(this.selected, sq, chess)) return;
    if (mine) {
      if (this.selected !== sq) { this.selected = sq; this.render(); }
      this.drag = { sq, x: e.clientX, y: e.clientY, moved: false, toggle: wasSelected === sq, ghost: null };
      window.addEventListener('pointermove', this.move);
      window.addEventListener('pointerup', this.up);
      window.addEventListener('pointercancel', this.up);
    } else if (this.selected) {
      this.selected = null;
      this.render();
    }
  }

  pointerMove(e) {
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    if (!d.moved) {
      d.moved = true;
      const src = this.squaresEl.querySelector(`[data-sq="${d.sq}"] .piece`);
      const size = this.squaresEl.getBoundingClientRect().width / 8;
      if (src) {
        d.ghost = src.cloneNode(true);
        d.ghost.classList.add('ghost');
        d.ghost.style.width = d.ghost.style.height = `${size * 1.15}px`;
        document.body.appendChild(d.ghost);
        src.style.opacity = '0.3';
      }
      d.size = size;
    }
    if (d.ghost) {
      const s = d.size * 1.15;
      d.ghost.style.transform = `translate(${e.clientX - s / 2}px, ${e.clientY - s * 0.75}px)`;
    }
    const over = this.squareAt(e.clientX, e.clientY);
    for (const el of this.squaresEl.querySelectorAll('.hover')) el.classList.remove('hover');
    if (over) this.squaresEl.querySelector(`[data-sq="${over}"]`)?.classList.add('hover');
  }

  pointerUp(e) {
    const d = this.drag;
    this.drag = null;
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.up);
    if (!d) return;
    d.ghost?.remove();
    if (d.moved) {
      const to = e.type === 'pointercancel' ? null : this.squareAt(e.clientX, e.clientY);
      if (to && to !== d.sq) {
        this.dropped = true;
        if (this.tryMove(d.sq, to, this.chess)) return;
        this.dropped = false;
      }
      this.render();
    } else if (d.toggle) {
      this.selected = null;
      this.render();
    }
  }

  // Tap equivalent, for keyboards and tests.
  tap(sq) {
    if (this.onSquare) { this.onSquare(sq); return; }
    const chess = this.chess;
    if (this.selected && this.selected !== sq && this.tryMove(this.selected, sq, chess)) return;
    const p = chess.get(sq);
    const mine = !!this.pick(chess, p);
    this.selected = mine && this.selected !== sq ? sq : null;
    this.render();
  }

  tryMove(from, to, chess) {
    const p = chess.get(from);
    const kind = this.pick(chess, p);
    if (!kind) return false;
    if (kind === 'pre') {
      if (!premoveTargets(this.s.fen, from).includes(to)) return false;
      this.selected = null;
      const promotion = p.type === 'p' && (to[1] === '8' || to[1] === '1') ? 'q' : undefined;
      this.onPremove({ from, to, promotion });
      this.render();
      return true;
    }
    const options = this.targets(chess, from).filter((m) => m.to === to);
    if (!options.length) return false;
    this.selected = null;
    if (options[0].promotion) {
      if (prefs.autoQueen) this.onMove?.({ from, to, promotion: 'q' });
      else this.askPromotion(from, to, p.color);
    } else this.onMove?.({ from, to });
    return true;
  }

  askPromotion(from, to, color) {
    this.render();
    this.promoEl.innerHTML = `<div class="promo-choices">${[...'qrbn']
      .map((t) => `<button data-piece="${t}" aria-label="${PIECE_NAMES[t]}">${pieceSVG(color, t)}</button>`).join('')}</div>`;
    this.promoEl.hidden = false;
    this.promoEl.onclick = (e) => {
      const b = e.target.closest('[data-piece]');
      this.hidePromo();
      if (b) this.onMove?.({ from, to, promotion: b.dataset.piece });
      else this.render();
    };
  }

  hidePromo() { this.promoEl.hidden = true; this.promoEl.innerHTML = ''; }

  clearSelection() { this.selected = null; this.render(); }
}

// Squares a piece could be premoved to: its moves as if it were its turn, plus every square it attacks
// (a piece there now may be gone, or be a piece of its own that gets taken). Checked for real when played.
export function premoveTargets(fen, sq) {
  const c = load(fen);
  const p = c.get(sq);
  if (!p) return [];
  const parts = fen.split(' ');
  parts[1] = p.color;
  parts[3] = '-';
  const out = new Set();
  try { for (const m of load(parts.join(' ')).moves({ square: sq, verbose: true })) out.add(m.to); } catch { /* odd position */ }
  for (const t of reach(c, sq, p)) out.add(t);
  return [...out];
}

function reach(c, sq, p) {
  const f0 = sq.charCodeAt(0) - 97, r0 = Number(sq[1]) - 1;
  const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const name = (f, r) => FILES[f] + (r + 1);
  const out = [];
  const steps = (list) => { for (const [df, dr] of list) if (on(f0 + df, r0 + dr)) out.push(name(f0 + df, r0 + dr)); };
  const rays = (list) => {
    for (const [df, dr] of list) {
      for (let f = f0 + df, r = r0 + dr; on(f, r); f += df, r += dr) {
        out.push(name(f, r));
        if (c.get(name(f, r))) break;
      }
    }
  };
  const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]], orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (p.type === 'p') steps([[1, p.color === 'w' ? 1 : -1], [-1, p.color === 'w' ? 1 : -1]]);
  else if (p.type === 'n') steps([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]);
  else if (p.type === 'k') steps([...diag, ...orth]);
  else rays(p.type === 'b' ? diag : p.type === 'r' ? orth : [...diag, ...orth]);
  return out;
}

// Material lead and captured pieces from a FEN, for the player bars.
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
export function captured(fen) {
  const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const ch of fen.split(' ')[0]) {
    const t = ch.toLowerCase();
    if (!(t in VAL)) continue;
    count[ch === t ? 'b' : 'w'][t]++;
  }
  // Pieces each side has taken from the other.
  const took = { w: [], b: [] };
  let score = 0;
  for (const t of 'qrbnp') {
    for (let i = count.b[t]; i < START_COUNT[t]; i++) took.w.push(t);
    for (let i = count.w[t]; i < START_COUNT[t]; i++) took.b.push(t);
    score += (count.w[t] - count.b[t]) * VAL[t];
  }
  return { took, lead: score };
}
