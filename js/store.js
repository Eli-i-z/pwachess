// localStorage wrapper. Storage can be unavailable (private browsing); the app still works.
const PREFIX = 'ipadchess.';

export const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(PREFIX + key)); } catch { return null; } },
  set(key, v) { try { localStorage.setItem(PREFIX + key, JSON.stringify(v)); } catch { /* ignore */ } },
  remove(key) { try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ } },
};

// Progress across the app.
const DEFAULT_STATS = {
  puzzle: { rating: 800, solved: 0, failed: 0, done: {}, streakBest: 0, dailyDone: null },
  bots: {},
  coordsBest: { w: 0, b: 0 },
  openings: {},
  endgames: {},
  lessons: {}, // lesson id -> stars earned (1-3)
};

export const stats = (() => {
  const s = store.get('stats') || {};
  return {
    ...DEFAULT_STATS,
    ...s,
    puzzle: { ...DEFAULT_STATS.puzzle, ...(s.puzzle || {}) },
    coordsBest: { ...DEFAULT_STATS.coordsBest, ...(s.coordsBest || {}) },
  };
})();
export const saveStats = () => store.set('stats', stats);

// Finished games, newest first, for review.
const MAX_GAMES = 100;
let idSeq = 0;
export function archiveGame(g) {
  const games = store.get('games') || [];
  const game = { id: Date.now().toString(36) + (idSeq++).toString(36), date: Date.now(), ...g };
  games.unshift(game);
  games.sort((a, b) => b.date - a.date);
  store.set('games', games.slice(0, MAX_GAMES));
  return game;
}
export function deleteGame(id) {
  store.set('games', (store.get('games') || []).filter((g) => g.id !== id));
}
export const listGames = () => store.get('games') || [];
