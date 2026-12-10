// Authoritative game state. Only the hosting iPad runs this.
import { Chess } from '../vendor/chess.js';
import { modeById } from './modes.js';

const other = (c) => (c === 'w' ? 'b' : 'w');

export class Game {
  constructor(modeId, hostColor, now = () => Date.now()) {
    this.mode = modeById(modeId);
    this.hostColor = hostColor;
    this.now = now;
    this.reset();
  }

  reset() {
    this.chess = new Chess();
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
  get ply() { return this.chess.history().length; }

  remaining(color) {
    let ms = this.clocks[color];
    if (this.turnStarted !== null && this.chess.turn() === color) ms -= this.now() - this.turnStarted;
    return Math.max(0, ms);
  }

  // Bank the running clock and stop it. `at` lets a lost connection refund dead time.
  stop(at = this.now()) {
    if (this.turnStarted === null) return;
    const c = this.chess.turn();
    this.clocks[c] = Math.max(0, this.clocks[c] - Math.max(0, at - this.turnStarted));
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

  snapshot() {
    return {
      mode: this.mode.id,
      hostColor: this.hostColor,
      fen: this.chess.fen(),
      history: this.chess.history(),
      lastMove: this.lastMove,
      clocks: { w: this.remaining('w'), b: this.remaining('b') },
      running: this.turnStarted === null ? null : this.chess.turn(),
      paused: this.paused,
      result: this.result,
      drawOffer: this.drawOffer,
      rematchOffer: this.rematchOffer,
    };
  }

  // Rebuild a saved game (host page was reloaded or closed by iPadOS).
  static restore(s, now) {
    const g = new Game(s.mode, s.hostColor, now);
    for (const san of s.history) g.chess.move(san);
    g.clocks = { ...s.clocks };
    g.lastMove = s.lastMove;
    g.result = s.result;
    g.drawOffer = s.drawOffer;
    g.rematchOffer = s.rematchOffer;
    return g;
  }
}
