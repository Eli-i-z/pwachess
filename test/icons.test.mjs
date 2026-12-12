// The app uses its own line icons, not emoji.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { icon, monogram } from '../js/icons.js';
import { BOTS } from '../js/bots.js';

const files = ['index.html', ...readdirSync('js').filter((f) => f.endsWith('.js') && f !== 'puzzle-data.js').map((f) => `js/${f}`)];
const text = Object.fromEntries(files.map((f) => [f, readFileSync(f, 'utf8')]));

test('no emoji or pictographic symbols in the app', () => {
  const emoji = /[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{27BF}\u{FE0F}]/u;
  for (const [f, s] of Object.entries(text)) {
    const m = s.match(emoji);
    assert.equal(m, null, `${f} has ${m?.[0]}`);
  }
});

test('every icon the app asks for exists', () => {
  const names = new Set();
  for (const [f, s] of Object.entries(text)) {
    if (f === 'js/icons.js') continue;
    for (const m of s.matchAll(/data-icon="([a-z]+)"/g)) names.add(m[1]);
    for (const m of s.matchAll(/icon\('([a-z]+)'/g)) names.add(m[1]);
    for (const m of s.matchAll(/icon\(g\.kind === 'local' \? '([a-z]+)' : '([a-z]+)'\)/g)) { names.add(m[1]); names.add(m[2]); }
  }
  assert.ok(names.size > 15);
  for (const n of names) assert.match(icon(n), /<(path|rect|circle)/, n);
});

test('every bot has a colour badge', () => {
  for (const b of BOTS) {
    assert.match(b.color, /^#[0-9a-f]{6}$/, b.name);
    assert.ok(monogram(b).includes(`>${b.name[0]}<`));
  }
});
