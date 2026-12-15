// Building and checking positions for the board editor.
import { Chess, validateFen } from '../vendor/chess.js';

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FILES = 'abcdefgh';

// FEN -> { pieces: { e1: 'K', ... }, turn, castling: 'KQkq' }
export function parseFen(fen) {
  const [placement = '8/8/8/8/8/8/8/8', turn = 'w', castling = '-'] = fen.trim().split(/\s+/);
  const pieces = {};
  const rows = placement.split('/');
  if (rows.length !== 8) throw new Error('A FEN needs 8 ranks separated by /');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else if (/[prnbqkPRNBQK]/.test(ch)) { if (f < 8) pieces[FILES[f] + (8 - i)] = ch; f++; }
      else throw new Error(`Unexpected "${ch}" in the FEN`);
    }
    if (f !== 8) throw new Error(`Rank ${8 - i} doesn't have 8 squares`);
  });
  return { pieces, turn: turn === 'b' ? 'b' : 'w', castling: castling === '-' ? '' : castling };
}

// Only the castling rights whose king and rook are still on their starting squares.
export function possibleCastling(pieces) {
  let s = '';
  if (pieces.e1 === 'K' && pieces.h1 === 'R') s += 'K';
  if (pieces.e1 === 'K' && pieces.a1 === 'R') s += 'Q';
  if (pieces.e8 === 'k' && pieces.h8 === 'r') s += 'k';
  if (pieces.e8 === 'k' && pieces.a8 === 'r') s += 'q';
  return s;
}

export function buildFen({ pieces, turn = 'w', castling = '' }) {
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '', empty = 0;
    for (const f of FILES) {
      const p = pieces[f + r];
      if (p) { if (empty) row += empty; empty = 0; row += p; } else empty++;
    }
    rows.push(row + (empty || ''));
  }
  const ok = possibleCastling(pieces);
  const c = [...'KQkq'].filter((x) => castling.includes(x) && ok.includes(x)).join('') || '-';
  return `${rows.join('/')} ${turn} ${c} - 0 1`;
}

// A plain-language problem with the position, or null if it can be played.
export function checkPosition(fen) {
  let parsed;
  try { parsed = parseFen(fen); } catch (e) { return e.message; }
  const vals = Object.values(parsed.pieces);
  const count = (p) => vals.filter((x) => x === p).length;
  if (count('K') !== 1) return count('K') ? 'There can only be one white king.' : 'Put a white king on the board.';
  if (count('k') !== 1) return count('k') ? 'There can only be one black king.' : 'Put a black king on the board.';
  if (Object.entries(parsed.pieces).some(([sq, p]) => /p/i.test(p) && /[18]/.test(sq[1]))) return 'Pawns can\'t stand on the first or last rank.';
  if (count('P') > 8 || count('p') > 8) return 'A side can have at most 8 pawns.';
  if (vals.filter((x) => x === x.toUpperCase()).length > 16 || vals.filter((x) => x === x.toLowerCase()).length > 16) return 'A side can have at most 16 pieces.';
  const v = validateFen(fen);
  if (!v.ok) return v.error.replace(/^Invalid FEN: /, '');
  const c = new Chess(fen);
  // The side that just moved can't still be in check.
  const other = c.turn() === 'w' ? 'b' : 'w';
  const kingSq = Object.entries(parsed.pieces).find(([, p]) => p === (other === 'w' ? 'K' : 'k'))[0];
  if (c.isAttacked(kingSq, c.turn())) return `${other === 'w' ? 'White' : 'Black'} is in check but it's ${c.turn() === 'w' ? 'White' : 'Black'}'s move. Change who moves first.`;
  if (c.isGameOver()) return c.isCheckmate() ? 'That position is already checkmate.' : 'That position is already a draw.';
  return null;
}
