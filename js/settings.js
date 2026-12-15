// Appearance themes and preferences, saved on this device.
import { store } from './store.js';

export const APP_THEMES = [
  { id: 'forest', name: 'Forest', dark: true, c: ['#1f2421', '#2c332f', '#7fb069'] },
  { id: 'midnight', name: 'Midnight', dark: true, c: ['#12161f', '#1f2533', '#6c8cff'] },
  { id: 'charcoal', name: 'Charcoal', dark: true, c: ['#161616', '#262626', '#f0b429'] },
  { id: 'ocean', name: 'Ocean', dark: true, c: ['#0f2027', '#1b3440', '#2ec4b6'] },
  { id: 'plum', name: 'Plum', dark: true, c: ['#1d1424', '#2e2138', '#c77dff'] },
  { id: 'ember', name: 'Ember', dark: true, c: ['#221714', '#352420', '#ff7b54'] },
  { id: 'daylight', name: 'Daylight', dark: false, c: ['#f2f3f7', '#ffffff', '#2f6fed'] },
  { id: 'sand', name: 'Sand', dark: false, c: ['#f5efe4', '#fffaf2', '#c26a2e'] },
  { id: 'mint', name: 'Mint', dark: false, c: ['#eaf5ef', '#ffffff', '#1f9d63'] },
  { id: 'blossom', name: 'Blossom', dark: false, c: ['#fbeef3', '#ffffff', '#d6457a'] },
];

export const BOARD_THEMES = [
  { id: 'green', name: 'Green', light: '#eeeed2', dark: '#769656' },
  { id: 'brown', name: 'Brown', light: '#f0d9b5', dark: '#b58863' },
  { id: 'walnut', name: 'Walnut', light: '#e4c49a', dark: '#8a5a33' },
  { id: 'blue', name: 'Blue', light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'ocean', name: 'Ocean', light: '#d5e8f4', dark: '#4a7fa7' },
  { id: 'ice', name: 'Ice', light: '#f1f7fb', dark: '#a9c7dc' },
  { id: 'purple', name: 'Purple', light: '#ebe2f5', dark: '#8b6db3' },
  { id: 'coral', name: 'Coral', light: '#ffe6da', dark: '#e07a5f' },
  { id: 'candy', name: 'Candy', light: '#ffe0ee', dark: '#f06f9f' },
  { id: 'rose', name: 'Rose', light: '#f5e3e3', dark: '#b56576' },
  { id: 'sand', name: 'Sand', light: '#f6e8c3', dark: '#caa56c' },
  { id: 'emerald', name: 'Emerald', light: '#d8f3dc', dark: '#2d6a4f' },
  { id: 'gray', name: 'Gray', light: '#e2e2e2', dark: '#9a9a9a' },
  { id: 'night', name: 'Night', light: '#8a93a3', dark: '#454d5c' },
  { id: 'tournament', name: 'Tournament', light: '#f4f1e1', dark: '#5b8a5e' },
  { id: 'neon', name: 'Neon', light: '#c3f0ff', dark: '#7a3cff' },
  { id: 'cherry', name: 'Cherry', light: '#f3dcc8', dark: '#9b4a35' },
  { id: 'slate', name: 'Slate', light: '#cfd6dd', dark: '#56677a' },
  { id: 'lavender', name: 'Lavender', light: '#f1ecfb', dark: '#a493cf' },
  { id: 'olive', name: 'Olive', light: '#ecebd3', dark: '#8a8c4f' },
  { id: 'mono', name: 'Newsprint', light: '#fafafa', dark: '#b9b9b9' },
  { id: 'teal', name: 'Teal', light: '#e0f3f1', dark: '#3f9c94' },
];

// How the squares are drawn, on top of the board colours above.
export const BOARD_STYLES = [
  { id: 'flat', name: 'Flat' },
  { id: 'wood', name: 'Wood grain' },
  { id: 'marble', name: 'Marble' },
  { id: 'glass', name: 'Glass' },
  { id: 'raised', name: '3D tiles' },
  { id: 'diagram', name: 'Book diagram' },
  { id: 'neon', name: 'Neon grid' },
  { id: 'felt', name: 'Felt' },
];

export const PIECE_COLORS = [
  { id: 'classic', name: 'Classic', w: ['#ffffff', '#222222'], b: ['#262626', '#e8e8e8'] },
  { id: 'ivory', name: 'Ivory & Ebony', w: ['#f8edd3', '#4a3b2a'], b: ['#3a2a20', '#d9c4a0'] },
  { id: 'gold', name: 'Gold & Steel', w: ['#f2c94c', '#6b4f00'], b: ['#45505f', '#d6dde6'] },
  { id: 'redblue', name: 'Red & Blue', w: ['#e63946', '#ffffff'], b: ['#1d3557', '#a8dadc'] },
  { id: 'mint', name: 'Mint & Plum', w: ['#b8f2d0', '#1c4b36'], b: ['#5b2a6e', '#f1d6ff'] },
  { id: 'cream', name: 'Cream & Navy', w: ['#fff7e6', '#1f2a44'], b: ['#1f2a44', '#fff7e6'] },
  { id: 'sunset', name: 'Peach & Berry', w: ['#ffcfa8', '#7a3e18'], b: ['#8e244d', '#ffd1e0'] },
  { id: 'mono', name: 'Outline', w: ['#ffffff', '#000000'], b: ['#000000', '#000000'] },
];

// Piece sets: different shapes (js/pieces.js). Piece styles below change how any set is drawn.
export const PIECE_SETS = [
  { id: 'classic', name: 'Classic' },
  { id: 'geometric', name: 'Geometric' },
  { id: 'pixel', name: 'Pixel' },
  { id: 'letters', name: 'Letters' },
  { id: 'tokens', name: 'Tokens' },
  { id: 'chunky', name: 'Chunky' },
];

export const PIECE_STYLES = [
  { id: 'classic', name: 'Classic' },
  { id: 'bold', name: 'Bold' },
  { id: 'flat', name: 'Flat' },
  { id: 'shadow', name: 'Shadow' },
  { id: 'glow', name: 'Glow' },
];

const DEFAULTS = {
  appTheme: 'forest',
  boardTheme: 'green',
  pieceColors: 'classic',
  pieceStyle: 'classic',
  pieceSet: 'classic',
  boardStyle: 'flat',
  soundPack: 'classic',
  volume: 0.8,
  evalBar: false,
  premoves: true,
  teachHints: true, reviewEval: true,
  coords: true,
  legal: true,
  lastMove: true,
  animate: true,
  transitions: true,
  sound: true,
  autoQueen: false,
  passOrientation: 'rotate', // 'rotate' | 'facing' | 'fixed'
};

export const prefs = { ...DEFAULTS, ...(store.get('settings') || {}) };

export function setPref(key, value) {
  prefs[key] = value;
  store.set('settings', prefs);
  applyTheme();
}

export function applyTheme() {
  const root = document.documentElement;
  const app = APP_THEMES.find((t) => t.id === prefs.appTheme) || APP_THEMES[0];
  const board = BOARD_THEMES.find((t) => t.id === prefs.boardTheme) || BOARD_THEMES[0];
  const pc = PIECE_COLORS.find((t) => t.id === prefs.pieceColors) || PIECE_COLORS[0];
  const [bg, card, accent] = app.c;
  root.dataset.theme = app.dark ? 'dark' : 'light';
  root.dataset.pieces = prefs.pieceStyle;
  root.dataset.boardStyle = prefs.boardStyle;
  const set = (k, v) => root.style.setProperty(k, v);
  set('--bg', bg);
  set('--card', card);
  set('--accent', accent);
  set('--light', board.light);
  set('--dark', board.dark);
  set('--pw-fill', pc.w[0]); set('--pw-line', pc.w[1]);
  set('--pb-fill', pc.b[0]); set('--pb-line', pc.b[1]);
  root.classList.toggle('no-coords', !prefs.coords);
  root.classList.toggle('calm', prefs.transitions === false);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}
