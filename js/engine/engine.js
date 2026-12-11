// Original chess engine for the offline bots, hints, puzzles and game review.
// 0x88 board, alpha-beta search with a transposition table. No dependencies.

export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
const WHITE = 0, BLACK = 8;
export const MATE = 30000;
const INF = 32000;
const MAX_PLY = 64;

const N = 16, S = -16, E = 1, W = -1;
const KNIGHT_DIRS = [33, 31, 18, 14, -33, -31, -18, -14];
const BISHOP_DIRS = [17, 15, -17, -15];
const ROOK_DIRS = [N, S, E, W];
const KING_DIRS = [17, 15, -17, -15, N, S, E, W];
const PIECE_CHARS = ' pnbrqk';
const VALUE = [0, 100, 320, 330, 500, 950, 0];

const sqName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const sqFrom = (n) => (n.charCodeAt(1) - 49) * 16 + (n.charCodeAt(0) - 97);
const on = (s) => (s & 0x88) === 0;

// ---------- piece-square tables, built from simple rules ----------

// 0 in the middle of the board, 3 in the corners.
const cdist = (f, r) => Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5)) - 0.5;
const MG = [], EG = [];
for (let t = 0; t <= 6; t++) { MG.push(new Int16Array(128)); EG.push(new Int16Array(128)); }
for (let r = 0; r < 8; r++) {
  for (let f = 0; f < 8; f++) {
    const s = r * 16 + f, c = cdist(f, r);
    const center = f >= 2 && f <= 5 && r >= 2 && r <= 5;
    MG[PAWN][s] = [0, 0, 4, 10, 20, 32, 55, 0][r] + ((f === 3 || f === 4) && (r === 3 || r === 4) ? 12 : 0)
      + ((f === 3 || f === 4) && r === 1 ? -8 : 0) + (f >= 5 && r === 1 ? 6 : 0);
    EG[PAWN][s] = [0, 0, 8, 18, 32, 55, 90, 0][r];
    MG[KNIGHT][s] = Math.round(18 - 14 * c) - (r === 0 ? 8 : 0);
    EG[KNIGHT][s] = Math.round(12 - 12 * c);
    MG[BISHOP][s] = Math.round(10 - 6 * c) - (r === 0 ? 6 : 0) + (f === r || f === 7 - r ? 6 : 0);
    EG[BISHOP][s] = Math.round(8 - 6 * c);
    MG[ROOK][s] = (r === 6 ? 18 : 0) + (f === 3 || f === 4 ? 6 : 0) - (f === 0 || f === 7 ? 3 : 0);
    EG[ROOK][s] = r === 6 ? 12 : 2;
    MG[QUEEN][s] = Math.round(4 - 3 * c) - (r >= 5 ? 0 : 0);
    EG[QUEEN][s] = Math.round(12 - 7 * c);
    MG[KING][s] = r === 0 ? [18, 26, 8, -6, -6, 8, 28, 18][f] : r === 1 ? [6, 6, -8, -16, -16, -8, 6, 6][f] : -22 - 10 * (r - 2);
    EG[KING][s] = Math.round(24 - 14 * c) + (center ? 6 : 0);
  }
}
const PHASE = [0, 0, 1, 1, 2, 4, 0];
const MG_VAL = [0, 90, 320, 335, 480, 960, 0];
const EG_VAL = [0, 120, 300, 320, 520, 960, 0];
const PASSED_MG = [0, 5, 8, 14, 24, 40, 60, 0];
const PASSED_EG = [0, 10, 16, 28, 48, 80, 125, 0];

// ---------- zobrist hashing (two 32-bit halves) ----------

let seed = 0x2f6b3c1d;
const rand32 = () => {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return seed | 0;
};
const Z_LO = new Int32Array(16 * 128), Z_HI = new Int32Array(16 * 128);
for (let i = 0; i < Z_LO.length; i++) { Z_LO[i] = rand32(); Z_HI[i] = rand32(); }
const Z_SIDE = [rand32(), rand32()];
const Z_CASTLE_LO = new Int32Array(16), Z_CASTLE_HI = new Int32Array(16);
for (let i = 0; i < 16; i++) { Z_CASTLE_LO[i] = rand32(); Z_CASTLE_HI[i] = rand32(); }
const Z_EP_LO = new Int32Array(8), Z_EP_HI = new Int32Array(8);
for (let i = 0; i < 8; i++) { Z_EP_LO[i] = rand32(); Z_EP_HI[i] = rand32(); }

const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[sqFrom('e1')] = 15 & ~3; CASTLE_MASK[sqFrom('h1')] = 15 & ~1; CASTLE_MASK[sqFrom('a1')] = 15 & ~2;
CASTLE_MASK[sqFrom('e8')] = 15 & ~12; CASTLE_MASK[sqFrom('h8')] = 15 & ~4; CASTLE_MASK[sqFrom('a8')] = 15 & ~8;

// Move = from | to << 7 | promo << 14 | flag << 17. Flags: 1 double push, 2 en passant, 3 castle.
const mFrom = (m) => m & 127;
const mTo = (m) => (m >> 7) & 127;
const mPromo = (m) => (m >> 14) & 7;
const mFlag = (m) => (m >> 17) & 3;
const enc = (from, to, promo = 0, flag = 0) => from | (to << 7) | (promo << 14) | (flag << 17);

export class Position {
  constructor(fen) {
    this.board = new Int8Array(128);
    this.moveBuf = new Int32Array(256 * (MAX_PLY + 8));
    this.scoreBuf = new Int32Array(256 * (MAX_PLY + 8));
    const H = 1024;
    this.hMove = new Int32Array(H); this.hCap = new Int8Array(H); this.hCastle = new Int8Array(H);
    this.hEp = new Int16Array(H); this.hHalf = new Int16Array(H);
    this.hLo = new Int32Array(H); this.hHi = new Int32Array(H);
    this.hCount = 0;
    this.load(fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  }

  load(fen) {
    const [placement, side, castle, ep, half, full] = fen.trim().split(/\s+/);
    this.board.fill(0);
    this.king = [0, 0];
    this.mg = [0, 0]; this.eg = [0, 0]; this.phase = 0;
    this.lo = 0; this.hi = 0;
    const rows = placement.split('/');
    for (let i = 0; i < 8; i++) {
      let f = 0;
      for (const ch of rows[i]) {
        if (ch >= '1' && ch <= '8') { f += Number(ch); continue; }
        const t = PIECE_CHARS.indexOf(ch.toLowerCase());
        const color = ch === ch.toUpperCase() ? WHITE : BLACK;
        this.put((7 - i) * 16 + f, t | color);
        f++;
      }
    }
    this.side = side === 'b' ? BLACK : WHITE;
    this.castle = 0;
    if (castle && castle !== '-') {
      if (castle.includes('K')) this.castle |= 1;
      if (castle.includes('Q')) this.castle |= 2;
      if (castle.includes('k')) this.castle |= 4;
      if (castle.includes('q')) this.castle |= 8;
    }
    this.ep = ep && ep !== '-' ? sqFrom(ep) : -1;
    this.half = Number(half) || 0;
    this.full = Number(full) || 1;
    this.hCount = 0;
    this.lo ^= Z_CASTLE_LO[this.castle]; this.hi ^= Z_CASTLE_HI[this.castle];
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7]; }
    if (this.side === BLACK) { this.lo ^= Z_SIDE[0]; this.hi ^= Z_SIDE[1]; }
  }

  put(s, p) {
    this.board[s] = p;
    const t = p & 7, c = p >> 3, rs = c ? (7 - (s >> 4)) * 16 + (s & 7) : s;
    this.mg[c] += MG_VAL[t] + MG[t][rs]; this.eg[c] += EG_VAL[t] + EG[t][rs]; this.phase += PHASE[t];
    this.lo ^= Z_LO[p * 128 + s]; this.hi ^= Z_HI[p * 128 + s];
    if (t === KING) this.king[c] = s;
  }

  take(s) {
    const p = this.board[s];
    this.board[s] = 0;
    const t = p & 7, c = p >> 3, rs = c ? (7 - (s >> 4)) * 16 + (s & 7) : s;
    this.mg[c] -= MG_VAL[t] + MG[t][rs]; this.eg[c] -= EG_VAL[t] + EG[t][rs]; this.phase -= PHASE[t];
    this.lo ^= Z_LO[p * 128 + s]; this.hi ^= Z_HI[p * 128 + s];
    return p;
  }

  fen() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[r * 16 + f];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        const ch = PIECE_CHARS[p & 7];
        out += p & 8 ? ch : ch.toUpperCase();
      }
      if (empty) out += empty;
      if (r) out += '/';
    }
    let c = '';
    if (this.castle & 1) c += 'K';
    if (this.castle & 2) c += 'Q';
    if (this.castle & 4) c += 'k';
    if (this.castle & 8) c += 'q';
    return `${out} ${this.side ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }

  attacked(s, by) {
    const b = this.board;
    // Pawns
    if (by === WHITE) {
      if (on(s - 15) && b[s - 15] === PAWN) return true;
      if (on(s - 17) && b[s - 17] === PAWN) return true;
    } else {
      if (on(s + 15) && b[s + 15] === (PAWN | BLACK)) return true;
      if (on(s + 17) && b[s + 17] === (PAWN | BLACK)) return true;
    }
    for (let i = 0; i < 8; i++) {
      const t = s + KNIGHT_DIRS[i];
      if (on(t) && b[t] === (KNIGHT | by)) return true;
      const k = s + KING_DIRS[i];
      if (on(k) && b[k] === (KING | by)) return true;
    }
    for (let i = 0; i < 4; i++) {
      let d = BISHOP_DIRS[i], t = s + d;
      while (on(t)) {
        const p = b[t];
        if (p) { if ((p & 8) === by && ((p & 7) === BISHOP || (p & 7) === QUEEN)) return true; break; }
        t += d;
      }
      d = ROOK_DIRS[i]; t = s + d;
      while (on(t)) {
        const p = b[t];
        if (p) { if ((p & 8) === by && ((p & 7) === ROOK || (p & 7) === QUEEN)) return true; break; }
        t += d;
      }
    }
    return false;
  }

  inCheck(side = this.side) { return this.attacked(this.king[side >> 3], side ^ 8); }

  // Pseudo-legal moves into moveBuf starting at `start`. Returns the end index.
  gen(start, capturesOnly = false) {
    const b = this.board, us = this.side, them = us ^ 8, buf = this.moveBuf;
    let n = start;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || (p & 8) !== us) continue;
      const t = p & 7;
      if (t === PAWN) {
        const fwd = us === WHITE ? 16 : -16;
        const startRank = us === WHITE ? 1 : 6, lastRank = us === WHITE ? 6 : 1;
        const rank = s >> 4;
        const one = s + fwd;
        if (rank === lastRank) {
          if (!b[one]) for (let pr = QUEEN; pr >= KNIGHT; pr--) { if (!capturesOnly || pr === QUEEN) buf[n++] = enc(s, one, pr); }
          for (const d of [fwd - 1, fwd + 1]) {
            const c = s + d;
            if (on(c) && b[c] && (b[c] & 8) === them) for (let pr = QUEEN; pr >= KNIGHT; pr--) buf[n++] = enc(s, c, pr);
          }
        } else {
          if (!capturesOnly && !b[one]) {
            buf[n++] = enc(s, one);
            if (rank === startRank && !b[one + fwd]) buf[n++] = enc(s, one + fwd, 0, 1);
          }
          for (const d of [fwd - 1, fwd + 1]) {
            const c = s + d;
            if (!on(c)) continue;
            if (b[c] && (b[c] & 8) === them) buf[n++] = enc(s, c);
            else if (c === this.ep) buf[n++] = enc(s, c, 0, 2);
          }
        }
      } else if (t === KNIGHT || t === KING) {
        const dirs = t === KNIGHT ? KNIGHT_DIRS : KING_DIRS;
        for (let i = 0; i < 8; i++) {
          const c = s + dirs[i];
          if (!on(c)) continue;
          const q = b[c];
          if (q ? (q & 8) === them : !capturesOnly) buf[n++] = enc(s, c);
        }
        if (t === KING && !capturesOnly) {
          if (us === WHITE && s === 4) {
            if ((this.castle & 1) && !b[5] && !b[6] && b[7] === ROOK && !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them)) buf[n++] = enc(4, 6, 0, 3);
            if ((this.castle & 2) && !b[3] && !b[2] && !b[1] && b[0] === ROOK && !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them)) buf[n++] = enc(4, 2, 0, 3);
          } else if (us === BLACK && s === 116) {
            if ((this.castle & 4) && !b[117] && !b[118] && b[119] === (ROOK | BLACK) && !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them)) buf[n++] = enc(116, 118, 0, 3);
            if ((this.castle & 8) && !b[115] && !b[114] && !b[113] && b[112] === (ROOK | BLACK) && !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them)) buf[n++] = enc(116, 114, 0, 3);
          }
        }
      } else {
        const dirs = t === BISHOP ? BISHOP_DIRS : t === ROOK ? ROOK_DIRS : KING_DIRS;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i];
          let c = s + d;
          while (on(c)) {
            const q = b[c];
            if (q) { if ((q & 8) === them) buf[n++] = enc(s, c); break; }
            if (!capturesOnly) buf[n++] = enc(s, c);
            c += d;
          }
        }
      }
    }
    return n;
  }

  // Plays a pseudo-legal move. Returns false (and takes it back) if it leaves the king in check.
  make(m) {
    const from = mFrom(m), to = mTo(m), promo = mPromo(m), flag = mFlag(m);
    const i = this.hCount++;
    this.hMove[i] = m; this.hCastle[i] = this.castle; this.hEp[i] = this.ep; this.hHalf[i] = this.half;
    this.hLo[i] = this.lo; this.hHi[i] = this.hi;
    const us = this.side;
    let cap = 0;
    if (flag === 2) cap = this.take(us === WHITE ? to - 16 : to + 16);
    else if (this.board[to]) cap = this.take(to);
    this.hCap[i] = cap;
    const p = this.take(from);
    this.put(to, promo ? promo | us : p);
    if (flag === 3) {
      if (to > from) this.put(from + 1, this.take(from + 3));
      else this.put(from - 1, this.take(from - 4));
    }
    this.lo ^= Z_CASTLE_LO[this.castle]; this.hi ^= Z_CASTLE_HI[this.castle];
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.lo ^= Z_CASTLE_LO[this.castle]; this.hi ^= Z_CASTLE_HI[this.castle];
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7]; }
    this.ep = flag === 1 ? (from + to) >> 1 : -1;
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7]; }
    this.half = (p & 7) === PAWN || cap ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.side ^= 8;
    this.lo ^= Z_SIDE[0]; this.hi ^= Z_SIDE[1];
    if (this.attacked(this.king[us >> 3], this.side)) { this.unmake(); return false; }
    return true;
  }

  unmake() {
    const i = --this.hCount;
    const m = this.hMove[i];
    const from = mFrom(m), to = mTo(m), promo = mPromo(m), flag = mFlag(m);
    this.side ^= 8;
    const us = this.side;
    if (us === BLACK) this.full--;
    if (flag === 3) {
      if (to > from) this.put(from + 3, this.take(from + 1));
      else this.put(from - 4, this.take(from - 1));
    }
    const p = this.take(to);
    this.put(from, promo ? PAWN | us : p);
    const cap = this.hCap[i];
    if (cap) this.put(flag === 2 ? (us === WHITE ? to - 16 : to + 16) : to, cap);
    this.castle = this.hCastle[i]; this.ep = this.hEp[i]; this.half = this.hHalf[i];
    this.lo = this.hLo[i]; this.hi = this.hHi[i];
  }

  makeNull() {
    const i = this.hCount++;
    this.hMove[i] = 0; this.hCastle[i] = this.castle; this.hEp[i] = this.ep; this.hHalf[i] = this.half;
    this.hLo[i] = this.lo; this.hHi[i] = this.hi; this.hCap[i] = 0;
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7]; }
    this.ep = -1;
    this.half++;
    this.side ^= 8;
    this.lo ^= Z_SIDE[0]; this.hi ^= Z_SIDE[1];
  }

  unmakeNull() {
    const i = --this.hCount;
    this.side ^= 8;
    this.ep = this.hEp[i]; this.half = this.hHalf[i]; this.lo = this.hLo[i]; this.hi = this.hHi[i];
  }

  legalMoves() {
    const end = this.gen(0);
    const out = [];
    for (let i = 0; i < end; i++) {
      const m = this.moveBuf[i];
      if (this.make(m)) { this.unmake(); out.push(m); }
    }
    return out;
  }

  isRepetition() {
    // Same position earlier with the same side to move, since the last irreversible move.
    for (let i = this.hCount - 2; i >= 0 && i >= this.hCount - this.half; i -= 2) {
      if (this.hLo[i] === this.lo && this.hHi[i] === this.hi) return true;
    }
    return false;
  }

  insufficient() {
    let minors = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const t = this.board[s] & 7;
      if (!t || t === KING) continue;
      if (t === KNIGHT || t === BISHOP) { if (++minors > 1) return false; } else return false;
    }
    return true;
  }

  evaluate() {
    const b = this.board;
    let mgW = this.mg[0], mgB = this.mg[1], egW = this.eg[0], egB = this.eg[1];
    const pawnFiles = [new Int8Array(10), new Int8Array(10)];
    let bishops = [0, 0], nonPawn = [0, 0], pawns = [0, 0];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p) continue;
      const t = p & 7, c = p >> 3;
      if (t === PAWN) { pawnFiles[c][(s & 7) + 1]++; pawns[c]++; } else if (t !== KING) nonPawn[c] += VALUE[t];
      if (t === BISHOP) bishops[c]++;
    }
    let mgS = [0, 0], egS = [0, 0];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p) continue;
      const t = p & 7, c = p >> 3, f = (s & 7) + 1, r = s >> 4;
      if (t === PAWN) {
        const own = pawnFiles[c], opp = pawnFiles[c ^ 1];
        if (own[f] > 1) { mgS[c] -= 10; egS[c] -= 16; }
        if (!own[f - 1] && !own[f + 1]) { mgS[c] -= 10; egS[c] -= 12; }
        // Passed: no enemy pawn ahead on this or adjacent files.
        let passed = true;
        const dir = c ? -16 : 16;
        for (let df = -1; df <= 1 && passed; df++) {
          if (!opp[f + df]) continue;
          for (let t2 = s + dir + df; on(t2); t2 += dir) if (b[t2] === (PAWN | ((c ^ 1) << 3))) { passed = false; break; }
        }
        if (passed) {
          const rr = c ? 7 - r : r;
          mgS[c] += PASSED_MG[rr]; egS[c] += PASSED_EG[rr];
        }
      } else if (t === ROOK) {
        if (!pawnFiles[c][f]) { const open = !pawnFiles[c ^ 1][f]; mgS[c] += open ? 20 : 10; egS[c] += open ? 10 : 5; }
      } else if (t === KNIGHT || t === BISHOP || t === QUEEN) {
        // Light mobility: count reachable squares.
        let mob = 0;
        const dirs = t === KNIGHT ? KNIGHT_DIRS : t === BISHOP ? BISHOP_DIRS : KING_DIRS;
        for (let i = 0; i < dirs.length; i++) {
          let x = s + dirs[i];
          while (on(x)) {
            const q = b[x];
            if (!q || (q & 8) !== (p & 8)) mob++;
            if (q || t === KNIGHT) break;
            x += dirs[i];
          }
        }
        const w = t === QUEEN ? 1 : 3;
        mgS[c] += w * (mob - 4); egS[c] += w * (mob - 4);
      } else if (t === KING) {
        // Pawn shield in front of a castled king.
        const dir = c ? -16 : 16;
        let shield = 0;
        for (let df = -1; df <= 1; df++) {
          const x = s + dir + df;
          if (on(x) && b[x] === (PAWN | (c << 3))) shield++;
          else if (on(x + dir) && b[x + dir] === (PAWN | (c << 3))) shield += 0.5;
        }
        mgS[c] += Math.round(shield * 10) - 15;
      }
    }
    if (bishops[0] >= 2) { mgS[0] += 25; egS[0] += 40; }
    if (bishops[1] >= 2) { mgS[1] += 25; egS[1] += 40; }
    const phase = Math.min(24, this.phase);
    let score = (((mgW - mgB + mgS[0] - mgS[1]) * phase) + ((egW - egB + egS[0] - egS[1]) * (24 - phase))) / 24;

    // Mop-up: help the stronger side drive a lone king to the edge.
    const diff = nonPawn[0] - nonPawn[1];
    if (Math.abs(diff) >= 300 && (pawns[0] === 0 || pawns[1] === 0)) {
      const strong = diff > 0 ? 0 : 1;
      if (pawns[strong ^ 1] === 0 && nonPawn[strong ^ 1] <= 330) {
        const wk = this.king[strong], lk = this.king[strong ^ 1];
        const lf = lk & 7, lr = lk >> 4;
        const edge = Math.round(cdist(lf, lr) * 2);
        const dist = Math.abs((wk & 7) - lf) + Math.abs((wk >> 4) - lr);
        const bonus = 10 * edge * 4 + (14 - dist) * 6;
        score += strong === 0 ? bonus : -bonus;
      }
    }
    // Drawish endings with no pawns and almost no material edge.
    if (!pawns[0] && !pawns[1] && Math.abs(diff) < 400) score /= 4;
    else if (!pawns[0] && diff > 0 && diff < 400) score = Math.min(score, score / 4);
    else if (!pawns[1] && diff < 0 && diff > -400) score = Math.max(score, score / 4);

    score = Math.round(score);
    return (this.side === WHITE ? score : -score) + 12;
  }

  moveToUci(m) {
    const p = mPromo(m);
    return sqName(mFrom(m)) + sqName(mTo(m)) + (p ? PIECE_CHARS[p] : '');
  }

  uciToMove(uci) {
    const from = sqFrom(uci.slice(0, 2)), to = sqFrom(uci.slice(2, 4));
    const promo = uci[4] ? PIECE_CHARS.indexOf(uci[4]) : 0;
    for (const m of this.legalMoves()) {
      if (mFrom(m) === from && mTo(m) === to && (!mPromo(m) || mPromo(m) === (promo || QUEEN))) return m;
    }
    return 0;
  }
}

// ---------- search ----------

const TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
const EXACT = 1, LOWER = 2, UPPER = 3;

export class Engine {
  constructor() {
    this.pos = new Position();
    this.ttKey = new Int32Array(TT_SIZE);
    this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int16Array(TT_SIZE);
    this.ttDepth = new Int8Array(TT_SIZE);
    this.ttFlag = new Int8Array(TT_SIZE);
    this.killers = new Int32Array(MAX_PLY * 2);
    this.history = new Int32Array(16 * 128);
    this.stop = false;
    this.nodes = 0;
  }

  // Load a start FEN plus moves played since (UCI), so repetitions are known.
  setPosition(fen, moves = []) {
    this.pos.load(fen);
    for (const u of moves) {
      const m = this.pos.uciToMove(u);
      if (!m) break;
      this.pos.make(m);
    }
  }

  newGame() {
    this.ttKey.fill(0); this.ttFlag.fill(0); this.history.fill(0);
  }

  ttProbe() {
    const i = this.pos.lo & TT_MASK;
    return this.ttFlag[i] && this.ttKey[i] === this.pos.hi ? i : -1;
  }

  ttStore(depth, score, flag, move, ply) {
    const i = this.pos.lo & TT_MASK;
    if (this.ttFlag[i] && this.ttKey[i] === this.pos.hi && this.ttDepth[i] > depth && flag !== EXACT) return;
    if (score > MATE - MAX_PLY) score += ply; else if (score < -MATE + MAX_PLY) score -= ply;
    this.ttKey[i] = this.pos.hi; this.ttMove[i] = move; this.ttScore[i] = score;
    this.ttDepth[i] = depth; this.ttFlag[i] = flag;
  }

  checkTime() {
    if ((++this.nodes & 1023) === 0) {
      if ((this.deadline && Date.now() > this.deadline) || (this.maxNodes && this.nodes > this.maxNodes)) this.stop = true;
    }
  }

  orderMoves(start, end, ttMove, ply) {
    const pos = this.pos, b = pos.board, buf = pos.moveBuf, sc = pos.scoreBuf;
    const k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    for (let i = start; i < end; i++) {
      const m = buf[i];
      let s;
      if (m === ttMove) s = 1 << 30;
      else {
        const victim = mFlag(m) === 2 ? PAWN : b[mTo(m)] & 7;
        if (victim || mPromo(m)) s = (1 << 24) + VALUE[victim] * 16 - (b[mFrom(m)] & 7) + (mPromo(m) === QUEEN ? 8000 : 0);
        else if (m === k1) s = (1 << 23);
        else if (m === k2) s = (1 << 23) - 1;
        else s = this.history[b[mFrom(m)] * 128 + mTo(m)];
      }
      sc[i] = s;
    }
  }

  pick(i, end) {
    const buf = this.pos.moveBuf, sc = this.pos.scoreBuf;
    let best = i;
    for (let j = i + 1; j < end; j++) if (sc[j] > sc[best]) best = j;
    if (best !== i) {
      const m = buf[i]; buf[i] = buf[best]; buf[best] = m;
      const s = sc[i]; sc[i] = sc[best]; sc[best] = s;
    }
    return buf[i];
  }

  quiesce(alpha, beta, ply, start) {
    this.checkTime();
    if (this.stop) return 0;
    const pos = this.pos;
    const stand = this.evalFn();
    if (ply >= MAX_PLY - 1) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const end = pos.gen(start, true);
    this.orderMoves(start, end, 0, ply);
    for (let i = start; i < end; i++) {
      const m = this.pick(i, end);
      // Delta pruning: skip captures that cannot raise alpha.
      const victim = mFlag(m) === 2 ? PAWN : pos.board[mTo(m)] & 7;
      if (!mPromo(m) && stand + VALUE[victim] + 200 < alpha) continue;
      if (!pos.make(m)) continue;
      const score = -this.quiesce(-beta, -alpha, ply + 1, end);
      pos.unmake();
      if (this.stop) return 0;
      if (score > alpha) {
        alpha = score;
        if (score >= beta) return score;
      }
    }
    return alpha;
  }

  search(depth, alpha, beta, ply, start, allowNull) {
    const pos = this.pos;
    if (ply > 0) {
      if (pos.half >= 100 || pos.isRepetition() || pos.insufficient()) return 0;
      // Mate distance pruning.
      alpha = Math.max(alpha, -MATE + ply);
      beta = Math.min(beta, MATE - ply - 1);
      if (alpha >= beta) return alpha;
    }
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply, start);
    this.checkTime();
    if (this.stop) return 0;
    if (ply >= MAX_PLY - 1) return this.evalFn();

    const pv = beta - alpha > 1;
    let ttMove = 0;
    const ti = this.ttProbe();
    if (ti >= 0) {
      ttMove = this.ttMove[ti];
      if (!pv && ply > 0 && this.ttDepth[ti] >= depth) {
        let s = this.ttScore[ti];
        if (s > MATE - MAX_PLY) s -= ply; else if (s < -MATE + MAX_PLY) s += ply;
        const f = this.ttFlag[ti];
        if (f === EXACT || (f === LOWER && s >= beta) || (f === UPPER && s <= alpha)) return s;
      }
    }

    // Null move pruning.
    if (allowNull && !pv && !inCheck && depth >= 3 && ply > 0) {
      const us = pos.side >> 3;
      let big = false;
      for (let s = 0; s < 120 && !big; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = pos.board[s];
        if (p && (p >> 3) === us && (p & 7) !== PAWN && (p & 7) !== KING) big = true;
      }
      if (big && this.evalFn() >= beta) {
        pos.makeNull();
        const score = -this.search(depth - 3, -beta, -beta + 1, ply + 1, start, false);
        pos.unmakeNull();
        if (this.stop) return 0;
        if (score >= beta) return score;
      }
    }

    const end = pos.gen(start);
    this.orderMoves(start, end, ttMove, ply);
    let best = -INF, bestMove = 0, legal = 0;
    const oldAlpha = alpha;
    for (let i = start; i < end; i++) {
      const m = this.pick(i, end);
      if (ply === 0 && this.exclude && this.exclude.has(m)) continue;
      const quiet = !pos.board[mTo(m)] && !mPromo(m) && mFlag(m) !== 2;
      if (!pos.make(m)) continue;
      legal++;
      let score;
      if (legal === 1) score = -this.search(depth - 1, -beta, -alpha, ply + 1, end, true);
      else {
        let r = 0;
        if (quiet && depth >= 3 && legal > 3 && !inCheck && !pos.inCheck()) r = legal > 8 ? 2 : 1;
        score = -this.search(depth - 1 - r, -alpha - 1, -alpha, ply + 1, end, true);
        if (score > alpha && (r || pv)) score = -this.search(depth - 1, -beta, -alpha, ply + 1, end, true);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) {
        best = score;
        bestMove = m;
        if (ply === 0) this.rootBest = m;
        if (score > alpha) {
          alpha = score;
          if (score >= beta) {
            if (quiet) {
              if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
              this.history[pos.board[mFrom(m)] * 128 + mTo(m)] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    this.ttStore(depth, best, best >= beta ? LOWER : best > oldAlpha ? EXACT : UPPER, bestMove, ply);
    return best;
  }

  pvLine(first, max = 12) {
    const pos = this.pos, line = [];
    let m = first, made = 0;
    while (m && line.length < max) {
      const legal = pos.legalMoves();
      if (!legal.includes(m) || !pos.make(m)) break;
      made++;
      line.push(pos.moveToUci(m));
      if (pos.isRepetition()) break;
      const ti = this.ttProbe();
      m = ti >= 0 ? this.ttMove[ti] : 0;
    }
    while (made--) pos.unmake();
    return line;
  }

  // Best move by iterative deepening. Options: depth, timeMs, nodes, noise (eval jitter in cp).
  bestMove({ depth = 64, timeMs = 0, nodes = 0, noise = 0, exclude = null } = {}) {
    const pos = this.pos;
    this.stop = false; this.nodes = 0;
    this.deadline = timeMs ? Date.now() + timeMs : 0;
    this.maxNodes = nodes;
    this.killers.fill(0);
    for (let i = 0; i < this.history.length; i++) this.history[i] >>= 2;
    this.exclude = exclude;
    this.evalFn = noise ? () => pos.evaluate() + jitter(pos, noise) : () => pos.evaluate();
    const legal = pos.legalMoves().filter((m) => !exclude || !exclude.has(m));
    if (!legal.length) return null;
    let result = { move: pos.moveToUci(legal[0]), score: 0, depth: 0, pv: [pos.moveToUci(legal[0])] };
    if (legal.length === 1 && !exclude) result.only = true;
    for (let d = 1; d <= depth; d++) {
      this.rootBest = 0;
      const score = this.search(d, -INF, INF, 0, 0, false);
      if (this.stop) {
        // A partial iteration's first move was fully searched only if it was the TT move; keep the last full result.
        break;
      }
      const best = this.rootBest || legal[0];
      result = { move: pos.moveToUci(best), score, depth: d, pv: this.pvLine(best), nodes: this.nodes };
      if (Math.abs(score) > MATE - MAX_PLY && d >= 2) {
        const mateIn = MATE - Math.abs(score);
        if (d > mateIn + 2) break;
      }
      if (result.only && d >= 2) break;
    }
    this.exclude = null;
    result.nodes = this.nodes;
    return result;
  }

  // Exact score of every legal root move at a fixed depth (for weak bots and analysis).
  scoreMoves({ depth = 2, timeMs = 0 } = {}) {
    const pos = this.pos;
    this.stop = false; this.nodes = 0;
    this.deadline = timeMs ? Date.now() + timeMs : 0;
    this.maxNodes = 0;
    this.evalFn = () => pos.evaluate();
    const out = [];
    for (const m of pos.legalMoves()) {
      pos.make(m);
      const score = depth <= 1 ? -this.quiesce(-INF, INF, 1, 0) : -this.search(depth - 1, -INF, INF, 1, 0, true);
      pos.unmake();
      out.push({ move: pos.moveToUci(m), score });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }
}

// Deterministic per-position noise, so a weak bot misjudges positions consistently.
function jitter(pos, amount) {
  let h = (pos.lo ^ Math.imul(pos.hi, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return Math.round(((h % 2001) / 1000 - 1) * amount);
}

export function perft(pos, depth) {
  if (depth === 0) return 1;
  const start = pos.hCount * 256;
  const end = pos.gen(start);
  let n = 0;
  for (let i = start; i < end; i++) {
    const m = pos.moveBuf[i];
    if (!pos.make(m)) continue;
    n += perft(pos, depth - 1);
    pos.unmake();
  }
  return n;
}

export const isMateScore = (s) => Math.abs(s) > MATE - MAX_PLY;
export const mateIn = (s) => (s > 0 ? Math.ceil((MATE - s) / 2) : -Math.ceil((MATE + s) / 2));
