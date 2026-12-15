// Authoritative game state. The hosting iPad runs this online; local and bot games run it too.
import { Chess } from '../vendor/chess.js';
import { modeById } from './modes.js';

const other = (c) => (c === 'w' ? 'b' : 'w');
const newChess = (fen) => (fen ? new Chess(fen) : new Chess());

export class Game {
  constructor(modeId, hostColor, now = () => Date.now(), startFen = null) {
    this.mode = modeById(modeId);
    this.hostColor = hostColor;
    this.now = now;
    this.startFen = startFen;
    this.reset();
  }

  reset() {
    this.chess = newChess(this.startFen);
    const ms = this.mode.base * 1000;
    this.clocks = { w: ms, b: ms };
    this.turnStarted = null; // null = clock not ticking
    this.paused = true; // true until both players are connected
    this.result = null; // { winner: 'w'|'b'|null, reason }
    this.drawOffer = null;
    this.rematchOffer = null;
    this.lastMove = null;
  }

  get timed() { return this.mode.base > 0; }
  get delayMs() { return (this.mode.delay || 0) * 1000; }
  // Time charged for the turn in progress: the first `delay` seconds of each turn are free.
  spent(at = this.now()) { return Math.max(0, at - this.turnStarted - this.delayMs); }
  get ply() { return this.chess.history().length; }

  remaining(color) {
    let ms = this.clocks[color];
    if (this.turnStarted !== null && this.chess.turn() === color) ms -= this.spent();
    return Math.max(0, ms);
  }

  // Bank the running clock and stop it. `at` lets a lost connection refund dead time.
  stop(at = this.now()) {
    if (this.turnStarted === null) return;
    const c = this.chess.turn();
    this.clocks[c] = Math.max(0, this.clocks[c] - this.spent(at));
    this.turnStarted = null;
  }

  // Clocks begin once White has made the first move.
  start() {
    if (this.timed && !this.paused && !this.result && this.ply > 0 && this.turnStarted === null) {
      this.turnStarted = this.now();
    }
  }

  pause(at) { this.stop(at); this.paused = true; }
  resume() { this.paused = false; this.start(); }

  finish(winner, reason) {
    this.stop();
    this.result = { winner, reason };
    this.drawOffer = null;
  }

  checkFlag() {
    if (this.result || !this.timed) return false;
    const c = this.chess.turn();
    if (this.remaining(c) > 0) return false;
    // A flag is only a loss if the opponent could still deliver mate.
    const pieces = this.chess.board().flat().filter((p) => p && p.color === other(c) && p.type !== 'k');
    const bare = pieces.length === 0 || (pieces.length === 1 && 'nb'.includes(pieces[0].type));
    this.finish(bare ? null : other(c), bare ? 'timeout vs insufficient material' : 'time');
    return true;
  }

  move(color, { from, to, promotion }) {
    if (this.result || this.paused || color !== this.chess.turn()) return false;
    if (this.checkFlag()) return false;
    const legal = this.chess.moves({ verbose: true })
      .some((m) => m.from === from && m.to === to && (!m.promotion || m.promotion === promotion));
    if (!legal) return false;

    const hadClock = this.turnStarted !== null;
    this.stop();
    this.chess.move({ from, to, promotion });
    if (hadClock) this.clocks[color] += this.mode.inc * 1000;
    this.lastMove = { from, to };
    if (this.drawOffer !== color) this.drawOffer = null;

    const c = this.chess;
    if (c.isCheckmate()) this.finish(color, 'checkmate');
    else if (c.isStalemate()) this.finish(null, 'stalemate');
    else if (c.isInsufficientMaterial()) this.finish(null, 'insufficient material');
    else if (c.isThreefoldRepetition()) this.finish(null, 'repetition');
    else if (c.isDraw()) this.finish(null, 'the fifty-move rule');
    else this.start();
    return true;
  }

  action(color, type) {
    if (type === 'resign' && !this.result) this.finish(other(color), 'resignation');
    else if (type === 'draw' && !this.result) {
      if (this.drawOffer === other(color)) this.finish(null, 'agreement');
      else this.drawOffer = color;
    } else if (type === 'declineDraw' && this.drawOffer === other(color)) this.drawOffer = null;
    else if (type === 'rematch' && this.result) {
      if (this.rematchOffer === other(color)) {
        this.hostColor = other(this.hostColor); // swap sides
        this.reset();
        this.resume();
      } else this.rematchOffer = color;
    }
  }

  // Take back moves (local and bot games only).
  undo(plies = 1) {
    plies = Math.min(plies, this.ply);
    if (!plies) return false;
    this.stop();
    for (let i = 0; i < plies; i++) this.chess.undo();
    this.result = null;
    this.drawOffer = null;
    this.rematchOffer = null;
    const h = this.chess.history({ verbose: true });
    const last = h[h.length - 1];
    this.lastMove = last ? { from: last.from, to: last.to } : null;
    this.start();
    return true;
  }

  uciHistory() {
    return this.chess.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion || ''));
  }

  snapshot() {
    return {
      startFen: this.startFen,
      mode: this.mode.id,
      hostColor: this.hostColor,
      fen: this.chess.fen(),
      history: this.chess.history(),
      lastMove: this.lastMove,
      clocks: { w: this.remaining('w'), b: this.remaining('b') },
      running: this.turnStarted === null ? null : this.chess.turn(),
      // Delay left on the running clock, so the other iPad shows the same pause.
      delayLeft: this.turnStarted === null ? 0 : Math.max(0, this.delayMs - (this.now() - this.turnStarted)),
      paused: this.paused,
      result: this.result,
      drawOffer: this.drawOffer,
      rematchOffer: this.rematchOffer,
    };
  }

  // Rebuild a saved game (host page was reloaded or closed by iPadOS).
  static restore(s, now) {
    const g = new Game(s.mode, s.hostColor, now, s.startFen || null);
    for (const san of s.history) g.chess.move(san);
    g.clocks = { ...s.clocks };
    g.lastMove = s.lastMove;
    g.result = s.result;
    g.drawOffer = s.drawOffer;
    g.rematchOffer = s.rematchOffer;
    return g;
  }
}
