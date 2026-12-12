// App shell: tabs, settings and start-up.
import { APP_THEMES, BOARD_THEMES, PIECE_COLORS, PIECE_STYLES, prefs, setPref, applyTheme } from './settings.js';
import { $, esc, go, onShow, segmented } from './ui.js';
import { icon, fillIcons } from './icons.js';
import { Board } from './board.js';
import { pieceSVG } from './pieces.js';
import { initPlay, resumeLocal, savedLocalSummary, PASS_OPTIONS, passHint } from './play.js';
import { initPuzzles, renderPuzzleTab } from './puzzles.js';
import { initTrain, renderTrainStats } from './train.js';
import { initReview, openReview } from './review.js';

applyTheme();
fillIcons();

// ---------- navigation ----------
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('[data-go]');
  if (t) go(t.dataset.go);
  const tab = e.target.closest?.('[data-tab]');
  if (tab) go(tab.dataset.tab);
});

// ---------- Play tab ----------
function renderPlayTab() {
  const text = savedLocalSummary();
  $('resume-card').hidden = !text;
  if (text) $('resume-card').innerHTML = `<b class="with-icon">${icon('play')} ${esc(text)}</b><small>Tap to carry on where you left off.</small>`;
}
$('resume-card').onclick = () => resumeLocal();

// ---------- Settings tab ----------
const preview = new Board($('theme-preview'));
preview.set({ fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', lastMove: { from: 'd1', to: 'h5' }, arrows: [['h5', 'f7', 'hint']] }, { animate: false });

function swatches(el, items, key, draw) {
  el.innerHTML = items.map((t) => `<button class="swatch ${prefs[key] === t.id ? 'on' : ''}" data-id="${t.id}" aria-label="${esc(t.name)}">${draw(t)}<span>${esc(t.name)}</span></button>`).join('');
  el.onclick = (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    setPref(key, b.dataset.id);
    for (const x of el.children) x.classList.toggle('on', x === b);
    preview.render();
  };
}

function buildSettings() {
  swatches($('set-app'), APP_THEMES, 'appTheme', (t) => `<i class="sw-app" style="background:${t.c[0]}"><i style="background:${t.c[1]}"></i><i style="background:${t.c[2]}"></i></i>`);
  swatches($('set-board'), BOARD_THEMES, 'boardTheme', (t) => `<i class="sw-board" style="--l:${t.light};--d:${t.dark}"></i>`);
  swatches($('set-pieces'), PIECE_COLORS, 'pieceColors', (t) => `<i class="sw-pieces" style="--pw-fill:${t.w[0]};--pw-line:${t.w[1]};--pb-fill:${t.b[0]};--pb-line:${t.b[1]}">${pieceSVG('w', 'n')}${pieceSVG('b', 'n')}</i>`);
  segmented($('set-style'), PIECE_STYLES.map((s) => ({ value: s.id, label: s.name })), prefs.pieceStyle, (v) => { setPref('pieceStyle', v); preview.render(); });
  const passOpts = PASS_OPTIONS.map((o) => ({ value: o.value, label: o.label }));
  let markA = null, markB = null;
  const syncPass = (v) => {
    setPref('passOrientation', v);
    $('set-pass-hint').textContent = passHint(v);
    $('local-pass-hint').textContent = passHint(v);
  };
  markA = segmented($('set-pass'), passOpts, prefs.passOrientation, (v) => { syncPass(v); markB(v); });
  markB = segmented($('local-pass'), passOpts, prefs.passOrientation, (v) => { syncPass(v); markA(v); });
  $('set-pass-hint').textContent = $('local-pass-hint').textContent = passHint(prefs.passOrientation);

  const toggles = [
    ['coords', 'Coordinates', 'Show a–h and 1–8 on the board'],
    ['legal', 'Legal move dots', 'Show where a piece can go'],
    ['lastMove', 'Highlight last move', 'Colour the squares of the last move'],
    ['animate', 'Animate moves', 'Slide pieces into place'],
    ['transitions', 'Screen animations', 'Slide between screens and fade lists as you scroll'],
    ['sound', 'Sounds', 'Move, capture and check sounds'],
    ['autoQueen', 'Always promote to a queen', 'Skip the promotion picker'],
  ];
  $('set-toggles').innerHTML = toggles.map(([k, label, sub]) => `<label class="list-item toggle"><span><b>${label}</b><small>${sub}</small></span><input type="checkbox" data-pref="${k}" ${prefs[k] ? 'checked' : ''}></label>`).join('');
  $('set-toggles').onchange = (e) => {
    const k = e.target.dataset.pref;
    if (!k) return;
    setPref(k, e.target.checked);
    preview.render();
  };
}

// ---------- start ----------
initPlay({ openReview });
initPuzzles();
initTrain({ openReview, onShow });
initReview();
buildSettings();
onShow('tab-play', renderPlayTab);
onShow('tab-puzzles', renderPuzzleTab);
onShow('tab-train', renderTrainStats);
go('tab-play');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
