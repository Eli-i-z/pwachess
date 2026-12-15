// Original piece sets, all drawn for this app on a 45x45 grid. Colours come from CSS (.piece.w / .piece.b),
// so every set works with every piece colour theme.
import { prefs } from './settings.js';

const base = '<path d="M10 39h25v-4H10z"/>';

// Classic: simple silhouettes.
const CLASSIC = {
  p: '<circle cx="22.5" cy="14" r="6"/><path d="M18 19h9l-1 4c0 5 3 8 5 12H14c2-4 5-7 5-12z"/>',
  r: '<path d="M12 9h5v4h3V9h5v4h3V9h5v9l-4 3v10l3 4H13l3-4V21l-4-3z"/>',
  n: '<path d="M14 35c0-8 6-11 7-15l-6 4-5-1-1-5 9-8 2-5 4 4c8 1 11 9 11 17v9z"/><circle class="eye" cx="19" cy="14" r="1.5"/>',
  b: '<circle cx="22.5" cy="7" r="3"/><path d="M22.5 10c6 5 9 9 9 14 0 4-2 6-4 7l3 4H14.5l3-4c-2-1-4-3-4-7 0-5 3-9 9-14z"/><path class="slit" d="M22.5 17v9M18.5 21h8"/>',
  q: '<circle cx="8" cy="12" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="28" cy="8" r="3"/><circle cx="37" cy="12" r="3"/><path d="M9 14l7 11 1-15 5.500 14L28 10l1 15 7-11-4 21H13z"/>',
  k: '<path d="M21 3h3v4h4v3h-4v5h-3v-5h-4V7h4z"/><path d="M22.500 15c3-4 15-3 14 6-1 6-6 8-6 10l2 4H12.500l2-4c0-2-5-4-6-10-1-9 11-10 14-6z"/>',
};

// Geometric: built from circles, triangles and squares.
const GEOMETRIC = {
  p: '<circle cx="22.5" cy="16" r="5.5"/><path d="M16 35l3.5-12h6L29 35z"/>',
  r: '<path d="M13 8h5v4h2V8h5v4h2V8h5v10h-2v14h2v3H13v-3h2V18h-2z"/>',
  n: '<path d="M14 35V23l9-14h4l7 7-3.5 4.5-6-2.5V35z"/><circle class="eye" cx="24" cy="14.5" r="1.4"/>',
  b: '<path d="M22.5 5l8.5 15-8.5 15L14 20z"/><path class="slit" d="M19 21h7"/>',
  q: '<circle cx="22.5" cy="7" r="3"/><path d="M9 14l6 21h15l6-21-7.5 8-6-12-6 12z"/>',
  k: '<path d="M21 3h3v4h4v3h-4v5h-3v-5h-4V7h4z"/><path d="M14 17h17l-2 18H16z"/>',
};

// Chunky: soft, rounded toy-like pieces.
const CHUNKY = {
  p: '<circle cx="22.5" cy="15" r="7.5"/><path d="M12 38c0-9 4-13 10.5-13S33 29 33 38z"/>',
  r: '<path d="M12 12a2 2 0 0 1 2-2h3v4h3.5v-4h4v4H28v-4h3a2 2 0 0 1 2 2v7l-3 3v9l3 6H12l3-6v-9l-3-3z"/>',
  n: '<path d="M12 38c0-10 4-13 6-16-3 1-6 1-8-1-2-3 2-7 6-10 3-3 6-5 9-5 7 0 13 7 13 17v15z"/><circle class="eye" cx="20" cy="13" r="2"/>',
  b: '<circle cx="22.5" cy="7.5" r="3.5"/><path d="M22.5 11C29 15 32 20 32 25c0 5-4 8-9.5 8S13 30 13 25c0-5 3-10 9.5-14z"/><path class="slit" d="M25.5 15l-5 6"/><path d="M13 38c1-3 4-5 9.5-5s8.5 2 9.5 5z"/>',
  q: '<circle cx="11" cy="11" r="3.5"/><circle cx="22.5" cy="7" r="3.5"/><circle cx="34" cy="11" r="3.5"/><path d="M11 15l5 7 6.5-11 6.5 11 5-7-2 15H13z"/><path d="M11 38c0-4 4-7 11.5-7S34 34 34 38z"/>',
  k: '<path d="M21 3h3v4h4v3.5h-4V14h-3v-3.5h-4V7h4z"/><path d="M22.5 14c7 0 12 4 12 10 0 4-3 6-5 7l2 7H13.5l2-7c-2-1-5-3-5-7 0-6 5-10 12-10z"/>',
};

// Pixel: 15x15 pixel art. 'o' is outline, '#' is fill.
export const PIXEL_ART = {
  p: ['...............', '......ooo......', '.....o###o.....', '.....o###o.....', '......o#o......', '.....oo#oo.....', '......o#o......', '.....o###o.....',
    '....o#####o....', '....o#####o....', '...o#######o...', '..ooooooooooo..', '..o#########o..', '..ooooooooooo..', '...............'],
  r: ['...............', '..ooo.ooo.ooo..', '..o#o.o#o.o#o..', '..o#ooo#ooo#o..', '..o#########o..', '...o#######o...', '...o#######o...', '...o#######o...',
    '...o#######o...', '...o#######o...', '..ooooooooooo..', '..o#########o..', '.o###########o.', '.ooooooooooooo.', '...............'],
  n: ['...............', '......o.o......', '.....o#o#o.....', '....o######o...', '...o##o#####o..', '..o##########o.', '..o###oo#####o.', '...ooo.o#####o.',
    '......o#####o..', '.....o######o..', '....o#######o..', '...ooooooooooo.', '...o#########o.', '...ooooooooooo.', '...............'],
  b: ['.......o.......', '......o#o......', '.......o.......', '......o#o......', '.....o##oo.....', '....o##o##o....', '....o#o###o....', '....o#####o....',
    '.....o###o.....', '....ooooooo....', '.....o###o.....', '....ooooooo....', '...o#######o...', '...ooooooooo...', '...............'],
  q: ['...............', '.o.....o.....o.', 'o#o...o#o...o#o', '.o#o..o#o..o#o.', '.o##o.o#o.o##o.', '..o##o###o##o..', '..o#########o..', '...o#######o...',
    '...o#######o...', '....ooooooo....', '....o#####o....', '...ooooooooo...', '..o#########o..', '..ooooooooooo..', '...............'],
  k: ['......ooo......', '.....oo#oo.....', '.....o###o.....', '.....oo#oo.....', '..oooo###oooo..', '.o###########o.', '.o#####o#####o.', '..o####o####o..',
    '...o#######o...', '...o#######o...', '....ooooooo....', '...o#######o...', '..o#########o..', '..ooooooooooo..', '...............'],
};

// One path of 3x3 squares for every run of a character in the rows.
function pixels(rows, ch) {
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== ch) continue;
      let w = 1;
      while (row[x + w] === ch) w++;
      d += `M${x * 3} ${y * 3}h${w * 3}v3h-${w * 3}z`;
      x += w - 1;
    }
  });
  return d;
}

const PIXEL = Object.fromEntries(Object.entries(PIXEL_ART).map(([t, rows]) =>
  [t, `<path class="px" d="${pixels(rows, '#')}"/><path class="ink" d="${pixels(rows, 'o')}"/>`]));

const LETTER = { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' };

export const PIECE_SET_IDS = ['classic', 'geometric', 'pixel', 'letters', 'tokens', 'chunky'];

function shape(set, type) {
  switch (set) {
    case 'geometric': return GEOMETRIC[type] + base;
    case 'chunky': return CHUNKY[type];
    case 'pixel': return PIXEL[type];
    case 'letters':
      return `<circle cx="22.5" cy="22.5" r="17"/><text class="ink" x="22.5" y="23.5" text-anchor="middle" dominant-baseline="central">${LETTER[type]}</text>`;
    case 'tokens':
      return `<circle cx="22.5" cy="22.5" r="18"/><circle class="ring" cx="22.5" cy="22.5" r="14.5"/><g class="ink" transform="translate(9.6 8.6) scale(.58)">${CLASSIC[type]}${base}</g>`;
    default: return CLASSIC[type] + base;
  }
}

export const pieceSVG = (color, type, set = prefs.pieceSet) => {
  const s = PIECE_SET_IDS.includes(set) ? set : 'classic';
  return `<svg class="piece ${color} set-${s}" viewBox="0 0 45 45" aria-hidden="true"${s === 'pixel' ? ' shape-rendering="crispEdges"' : ''}>${shape(s, type)}</svg>`;
};

export const PIECE_NAMES = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
