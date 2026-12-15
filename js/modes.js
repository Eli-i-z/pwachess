// base = starting seconds per side, inc = seconds added after each move,
// delay = seconds each turn before the clock starts running (simple "US" delay). base 0 = no clock.
export const MODES = [
  { group: 'Bullet', id: 'bullet1', label: '1 min', base: 60, inc: 0 },
  { group: 'Bullet', id: 'bullet11', label: '1 | 1', base: 60, inc: 1 },
  { group: 'Bullet', id: 'bullet2', label: '2 | 1', base: 120, inc: 1 },
  { group: 'Blitz', id: 'blitz3z', label: '3 min', base: 180, inc: 0 },
  { group: 'Blitz', id: 'blitz3', label: '3 | 2', base: 180, inc: 2 },
  { group: 'Blitz', id: 'blitz5', label: '5 min', base: 300, inc: 0 },
  { group: 'Blitz', id: 'blitz53', label: '5 | 3', base: 300, inc: 3 },
  { group: 'Rapid', id: 'normal10', label: '10 min', base: 600, inc: 0 },
  { group: 'Rapid', id: 'rapid105', label: '10 | 5', base: 600, inc: 5 },
  { group: 'Rapid', id: 'normal15', label: '15 | 10', base: 900, inc: 10 },
  { group: 'Classical', id: 'classic30', label: '30 min', base: 1800, inc: 0 },
  { group: 'Classical', id: 'classic3020', label: '30 | 20', base: 1800, inc: 20 },
  { group: 'Classical', id: 'classic60', label: '60 min', base: 3600, inc: 0 },
  { group: 'Delay', id: 'delay5d', label: '5 min, 3 s delay', base: 300, inc: 0, delay: 3 },
  { group: 'Delay', id: 'delay15d', label: '15 min, 5 s delay', base: 900, inc: 0, delay: 5 },
  { group: 'Unlimited', id: 'unlimited', label: 'No clock', base: 0, inc: 0 },
];

// A custom clock is stored as an id like "c:300:2:0" (seconds, increment, delay),
// so it travels to the other iPad and into saved games without a lookup table.
export function customMode(minutes, inc = 0, delay = 0) {
  const base = Math.round(Math.max(0, Math.min(180, Number(minutes) || 0)) * 60);
  const i = Math.round(Math.max(0, Math.min(60, Number(inc) || 0)));
  const d = Math.round(Math.max(0, Math.min(30, Number(delay) || 0)));
  return `c:${base}:${i}:${d}`;
}

const fmtMin = (s) => (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`);

export function modeLabel(m) {
  if (!m.base) return 'No clock';
  let t = m.inc ? `${m.base % 60 ? fmtMin(m.base) : m.base / 60} | ${m.inc}` : fmtMin(m.base);
  if (m.delay) t += `, ${m.delay} s delay`;
  return t;
}

export const modeById = (id) => {
  const known = MODES.find((m) => m.id === id);
  if (known) return known;
  const c = /^c:(\d+):(\d+):(\d+)$/.exec(id || '');
  if (c) {
    const m = { group: 'Custom', id, base: Number(c[1]), inc: Number(c[2]), delay: Number(c[3]) };
    m.label = modeLabel(m);
    return m;
  }
  return MODES.find((m) => m.id === 'normal10');
};
