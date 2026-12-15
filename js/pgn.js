// PGN import and export: the standard text format every chess app and site reads.
import { Chess } from '../vendor/chess.js';
import { modeById } from './modes.js';

const KIND = { bot: 'Game vs computer', local: 'Pass and play', host: 'Online game', guest: 'Online game', import: 'Imported game', editor: 'Position from the board editor' };

const pad = (n) => String(n).padStart(2, '0');
const pgnDate = (t) => { const d = new Date(t); return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; };

export function resultCode(result) {
  if (!result) return '*';
  if (!result.winner) return '1/2-1/2';
  return result.winner === 'w' ? '1-0' : '0-1';
}

// A saved game ({ white, black, moves, startFen, result, date, kind, mode }) as PGN text.
export function gameToPgn(g) {
  const c = g.startFen ? new Chess(g.startFen) : new Chess();
  for (const san of g.moves || []) c.move(san);
  const headers = [
    ['Event', g.event || KIND[g.kind] || 'Casual game'],
    ['Site', 'iPad Chess'],
    ['Date', g.date ? pgnDate(g.date) : '????.??.??'],
    ['Round', g.round ? String(g.round) : '-'],
    ['White', g.white || 'White'],
    ['Black', g.black || 'Black'],
    ['Result', resultCode(g.result)],
  ];
  if (g.startFen) headers.push(['SetUp', '1'], ['FEN', g.startFen]);
  if (g.mode) {
    const m = modeById(g.mode);
    headers.push(['TimeControl', m.base ? `${m.base}${m.inc ? `+${m.inc}` : ''}` : '-']);
  }
  if (g.result?.reason) headers.push(['Termination', g.result.reason]);
  for (const [k, v] of headers) c.setHeader(k, v);
  return c.pgn({ maxWidth: 80 });
}

export const gamesToPgn = (games) => games.map(gameToPgn).join('\n\n') + '\n';

// Split a file that may hold several games.
export function splitPgn(text) {
  const clean = String(text || '').replace(/\r\n?/g, '\n').replace(/^﻿/, '').trim();
  if (!clean) return [];
  const parts = clean.split(/\n\s*\n(?=\s*\[)/).map((s) => s.trim()).filter(Boolean);
  // Headers and moves of one game are also separated by a blank line: glue a header-only part to what follows.
  const games = [];
  for (const p of parts) {
    const last = games[games.length - 1];
    if (last !== undefined && /^\s*(\[[^\]]*\]\s*)+$/.test(last)) games[games.length - 1] = `${last}\n\n${p}`;
    else games.push(p);
  }
  return games;
}

const RESULTS = { '1-0': 'w', '0-1': 'b', '1/2-1/2': null };

// PGN text to saved-game objects. Bad games are reported, not thrown.
export function parsePgn(text) {
  const games = [], errors = [];
  splitPgn(text).forEach((chunk, i) => {
    try {
      const c = new Chess();
      c.loadPgn(chunk);
      const h = c.getHeaders();
      const moves = c.history();
      const start = h.FEN || null;
      const res = h.Result in RESULTS ? { winner: RESULTS[h.Result], reason: h.Termination || 'the recorded result' } : null;
      const when = h.Date && /^\d{4}\.\d\d\.\d\d$/.test(h.Date) ? Date.parse(h.Date.replace(/\./g, '-')) : Date.now();
      games.push({ kind: 'import', white: h.White && h.White !== '?' ? h.White : 'White', black: h.Black && h.Black !== '?' ? h.Black : 'Black',
        event: h.Event && h.Event !== '?' ? h.Event : '', result: res, moves, startFen: start, you: null, date: Number.isFinite(when) ? when : Date.now() });
    } catch (e) {
      errors.push(`Game ${i + 1}: ${e?.message || e}`);
    }
  });
  return { games, errors };
}

// Hand PGN text to the user: the share sheet where there is one (iPad), else copy, else download.
// Resolves with what happened: 'shared', 'copied', 'downloaded' or 'cancelled'.
export async function sharePgn(text, filename = 'game.pgn') {
  const nav = globalThis.navigator;
  try {
    const file = typeof File !== 'undefined' ? new File([text], filename, { type: 'application/x-chess-pgn' }) : null;
    if (file && nav?.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: filename }); return 'shared'; }
    if (nav?.share) { await nav.share({ text, title: filename }); return 'shared'; }
  } catch (e) {
    if (e?.name === 'AbortError') return 'cancelled';
  }
  try { await nav.clipboard.writeText(text); return 'copied'; } catch { /* no clipboard */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'downloaded';
}

export const pgnFilename = (g) => `${(g.white || 'White').replace(/[^\w-]+/g, '_')}_vs_${(g.black || 'Black').replace(/[^\w-]+/g, '_')}${g.date ? `_${pgnDate(g.date).replace(/\./g, '-')}` : ''}.pgn`;
