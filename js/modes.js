// base = starting seconds per side, inc = seconds added after each move. base 0 = no clock.
export const MODES = [
  { group: 'Bullet', id: 'bullet1', label: '1 min', base: 60, inc: 0 },
  { group: 'Bullet', id: 'bullet2', label: '2 | 1', base: 120, inc: 1 },
  { group: 'Blitz', id: 'blitz3', label: '3 | 2', base: 180, inc: 2 },
  { group: 'Blitz', id: 'blitz5', label: '5 min', base: 300, inc: 0 },
  { group: 'Normal', id: 'normal10', label: '10 min', base: 600, inc: 0 },
  { group: 'Normal', id: 'normal15', label: '15 | 10', base: 900, inc: 10 },
  { group: 'Unlimited', id: 'unlimited', label: 'No clock', base: 0, inc: 0 },
];
export const modeById = (id) => MODES.find((m) => m.id === id) || MODES[4];
