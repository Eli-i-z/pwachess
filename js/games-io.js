// PGN import and export for My games.
import { parsePgn, gamesToPgn, sharePgn } from './pgn.js';
import { archiveGame, listGames } from './store.js';
import { $, go, toast, onShow } from './ui.js';

async function importText(text, openReview) {
  const out = $('pgn-result');
  if (!text.trim()) { out.textContent = 'Paste a game first, or open a .pgn file.'; return; }
  const { games, errors } = parsePgn(text);
  // Oldest first, so the newest ends up at the top of the list.
  const saved = games.slice().reverse().map((g) => archiveGame(g)).reverse();
  if (!saved.length) {
    out.textContent = errors.length ? `Couldn't read that PGN. ${errors.slice(0, 3).join(' ')}` : 'No games found in that text.';
    return;
  }
  const skipped = errors.length ? ` ${errors.length} could not be read: ${errors.slice(0, 2).join(' ')}` : '';
  out.textContent = `Imported ${saved.length} game${saved.length > 1 ? 's' : ''}.${skipped}`;
  $('pgn-text').value = '';
  toast(`Imported ${saved.length} game${saved.length > 1 ? 's' : ''}`);
  if (saved.length === 1 && !errors.length) openReview(saved[0], 'games-list');
  else if (!errors.length) go('games-list');
}

export function initGamesIO({ openReview }) {
  onShow('import-screen', () => { $('pgn-result').textContent = ''; });
  $('pgn-import').onclick = () => importText($('pgn-text').value, openReview);
  $('pgn-file').onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5e6) { $('pgn-result').textContent = 'That file is too big (5 MB at most).'; return; }
    const text = await f.text();
    e.target.value = '';
    $('pgn-text').value = text.length < 200000 ? text : '';
    importText(text, openReview);
  };
  $('games-export').onclick = async () => {
    const games = listGames();
    if (!games.length) { toast('No games to export yet'); return; }
    const what = await sharePgn(gamesToPgn(games), `my-chess-games-${new Date().toISOString().slice(0, 10)}.pgn`);
    if (what === 'copied') toast('PGN copied');
    else if (what === 'downloaded') toast('PGN saved');
  };
}
