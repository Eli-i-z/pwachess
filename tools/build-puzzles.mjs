// Turns puzzle files from gen-puzzles.mjs into js/puzzle-data.js.
// Usage: node tools/build-puzzles.mjs out1.jsonl out2.jsonl ...
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';

const seen = new Set();
const out = [];
for (const file of process.argv.slice(2)) {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const p = JSON.parse(line);
    const key = p.fen.split(' ').slice(0, 4).join(' ');
    if (seen.has(key)) continue;
    const c = new Chess(p.fen);
    const ok = p.moves.split(' ').every((u) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return false; } });
    if (!ok) continue;
    const themes = Array.isArray(p.themes) ? p.themes : p.themes.split(',');
    if (themes.some((t) => t.startsWith('mateIn')) && !c.isCheckmate()) continue;
    seen.add(key);
    out.push([p.fen, p.moves, p.rating, themes.join(',')]);
  }
}
// Keep plain "take the free piece" puzzles to under half, so there is more variety.
const plain = (p) => p[1].split(' ').length === 2 && p[3] === 'hangingPiece' || p[3] === 'hangingPiece,endgame';
const others = out.filter((p) => !plain(p));
const plains = out.filter(plain).slice(0, Math.max(40, others.length));
const all = [...others, ...plains].sort((a, b) => a[2] - b[2]);
writeFileSync(new URL('../js/puzzle-data.js', import.meta.url),
  '// Puzzles made for this app from games the built-in engine played against itself.\n' +
  '// Each one: [position before the opponent\'s move, moves (opponent first, then the solution), rating, themes].\n' +
  'export const PUZZLES = [\n' + all.map((p) => '  ' + JSON.stringify(p)).join(',\n') + ',\n];\n');
console.log(`${all.length} puzzles (${out.length - all.length} plain captures left out)`);
