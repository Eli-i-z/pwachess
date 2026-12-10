// Simple original piece silhouettes on a 45x45 grid.
const base = '<path d="M10 39h25v-4H10z"/>';
const SHAPES = {
  p: '<circle cx="22.5" cy="14" r="6"/><path d="M18 19h9l-1 4c0 5 3 8 5 12H14c2-4 5-7 5-12z"/>',
  r: '<path d="M12 9h5v4h3V9h5v4h3V9h5v9l-4 3v10l3 4H13l3-4V21l-4-3z"/>',
  n: '<path d="M14 35c0-8 6-11 7-15l-6 4-5-1-1-5 9-8 2-5 4 4c8 1 11 9 11 17v9z"/><circle class="eye" cx="19" cy="14" r="1.5"/>',
  b: '<circle cx="22.5" cy="7" r="3"/><path d="M22.5 10c6 5 9 9 9 14 0 4-2 6-4 7l3 4H14.5l3-4c-2-1-4-3-4-7 0-5 3-9 9-14z"/><path class="slit" d="M22.5 17v9M18.5 21h8"/>',
  q: '<circle cx="8" cy="12" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="28" cy="8" r="3"/><circle cx="37" cy="12" r="3"/><path d="M9 14l7 11 1-15 5.500 14L28 10l1 15 7-11-4 21H13z"/>',
  k: '<path d="M21 3h3v4h4v3h-4v5h-3v-5h-4V7h4z"/><path d="M22.500 15c3-4 15-3 14 6-1 6-6 8-6 10l2 4H12.500l2-4c0-2-5-4-6-10-1-9 11-10 14-6z"/>',
};

export const pieceSVG = (color, type) =>
  `<svg class="piece ${color}" viewBox="0 0 45 45" aria-hidden="true">${SHAPES[type]}${base}</svg>`;

export const PIECE_NAMES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
