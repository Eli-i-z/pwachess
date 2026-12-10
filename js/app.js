import { Chess } from '../vendor/chess.js';
import { MODES, modeById } from './modes.js';
import { Game } from './game.js';
import { host, join } from './net.js';
import { pieceSVG, PIECE_NAMES } from './pieces.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'ipadchess.session';
const other = (c) => (c === 'w' ? 'b' : 'w');

// Storage can be unavailable (private browsing); the game still works without it.
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* ignore */ } },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } },
};

let role = null; // 'host' | 'guest'
let net = null;
let game = null; // host only
let guestToken = null;
let code = '';
let state = null; // latest snapshot, on both iPads
let stateAt = 0;
let connected = false;
let selected = null;
let pendingPly = null;
let confirmResign = false;

let modeId = 'normal10';
let colorChoice = 'random';
let entry = '';

const myColor = () => (role === 'host' ? state.hostColor : other(state.hostColor));

function show(screen) {
  for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== screen;
}

// ---------- menus ----------

function buildMenus() {
  const groups = [...new Set(MODES.map((m) => m.group))];
  $('modes').innerHTML = groups.map((g) => `<div class="mode-group"><h3>${g}</h3><div class="row">${
    MODES.filter((m) => m.group === g)
      .map((m) => `<button class="choice" data-mode="${m.id}">${m.label}</button>`).join('')
  }</div></div>`).join('');

  $('modes').onclick = (e) => { const m = e.target.dataset.mode; if (m) { modeId = m; markChoices(); } };
  $('colors').onclick = (e) => { const c = e.target.dataset.color; if (c) { colorChoice = c; markChoices(); } };
  markChoices();

  $('keys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'random', 0, 'del']
    .map((k) => `<button data-key="${k}">${k === 'del' ? '⌫' : k === 'random' ? 'Random' : k}</button>`).join('');
  $('keys').onclick = (e) => { const k = e.target.dataset.key; if (k !== undefined) press(k); };
  document.addEventListener('keydown', (e) => {
    if ($('code-screen').hidden) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
  });
}

function markChoices() {
  for (const b of document.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === modeId);
  for (const b of document.querySelectorAll('[data-color]')) b.classList.toggle('on', b.dataset.color === colorChoice);
}

function openCodeScreen(as) {
  role = as;
  entry = '';
  $('code-title').textContent = as === 'host' ? 'Choose a 4-digit code' : 'Enter the 4-digit code';
  $('code-help').textContent = as === 'host'
    ? 'Then type the same code on the other iPad.'
    : 'Use the code from the hosting iPad.';
  $('code-go').textContent = as === 'host' ? 'Create game' : 'Join game';
  $('keys').querySelector('[data-key="random"]').style.visibility = as === 'host' ? 'visible' : 'hidden';
  renderEntry('');
  show('code-screen');
}

function press(k) {
  if (k === 'del') entry = entry.slice(0, -1);
  else if (k === 'random') {
    if (role !== 'host') return;
    entry = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  } else if (entry.length < 4) entry += k;
  renderEntry('');
}

function renderEntry(error) {
  $('digits').innerHTML = [0, 1, 2, 3].map((i) => `<span>${entry[i] ?? ''}</span>`).join('');
  $('code-go').disabled = entry.length !== 4;
  $('code-error').textContent = error;
}

const ERRORS = {
  'unavailable-id': 'That code is already in use. Pick another.',
  'peer-unavailable': 'No game found with that code. Check the hosting iPad.',
  'browser-incompatible': 'This browser does not support WebRTC.',
};
const errorText = (type) => ERRORS[type] || 'Could not connect. Check that both iPads are online.';

// ---------- hosting ----------

function startHost(saved) {
  role = 'host';
  if (saved) {
    code = saved.code;
    guestToken = saved.guestToken;
    game = Game.restore(saved.snapshot);
  } else {
    code = entry;
    guestToken = null;
    const color = colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;
    game = new Game(modeId, color);
  }
  $('code-go').disabled = true;
  let ready = false;
  if (saved) {
    $('wait-code').textContent = code;
    $('wait-mode').textContent = 'Resuming…';
    show('wait-screen');
  }

  net = host(code, {
    onReady() {
      ready = true;
      $('wait-code').textContent = code;
      $('wait-mode').textContent = `${game.mode.group} · ${game.mode.label}`;
      publish();
      show('wait-screen');
    },
    accept(token) {
      if (!token || (guestToken && token !== guestToken)) return false;
      guestToken = token;
      return true;
    },
    onGuest() {
      connected = true;
      game.resume();
      publish();
      enterGame();
    },
    onMessage(msg) {
      const color = other(game.hostColor);
      if (msg.t === 'move') game.move(color, msg);
      else game.action(color, msg.t);
      publish();
    },
    onClose(lastSeen) {
      connected = false;
      game.pause(lastSeen);
      publish();
    },
    onError(type) {
      // Errors after the code is claimed are transient; the broker link retries itself.
      if (ready) return;
      if (saved) {
        // Keep the saved game and retry: the broker can hold a code briefly after a reload.
        const failed = net;
        failed.stop();
        setTimeout(() => { if (net === failed) startHost(saved); }, 3000);
        return;
      }
      leave();
      openCodeScreen('host');
      entry = code;
      renderEntry(errorText(type));
    },
  });
}

// Host: push the new state to both screens and save it.
function publish() {
  const snapshot = game.snapshot();
  net.send({ t: 'state', snapshot });
  store.set({ role: 'host', code, guestToken, snapshot });
  apply(snapshot);
}

// ---------- joining ----------

function startGuest(saved) {
  role = 'guest';
  code = saved ? saved.code : entry;
  const token = saved ? saved.token : Math.random().toString(36).slice(2) + Date.now().toString(36);
  $('code-go').disabled = true;
  $('code-error').textContent = 'Connecting…';

  // Either side may not be listening the instant the channel opens, so repeat
  // hello until the host answers with the game.
  let hello = null;

  net = join(code, token, {
    onOpen() {
      clearInterval(hello);
      const link = net;
      hello = setInterval(() => { if (net === link) link.send({ t: 'hello' }); else clearInterval(hello); }, 400);
      link.send({ t: 'hello' });
      store.set({ role: 'guest', code, token });
    },
    onMessage(msg) {
      clearInterval(hello);
      if (msg.t === 'state') {
        connected = true;
        const first = $('game-screen').hidden;
        apply(msg.snapshot);
        if (first) enterGame();
      } else if (msg.t === 'full') {
        leave();
        openCodeScreen('guest');
        renderEntry('That game already has two players.');
      }
    },
    onClose() {
      connected = false;
      render();
    },
    onError(type) {
      stopNet();
      openCodeScreen('guest');
      entry = code;
      renderEntry(errorText(type));
    },
  });
}

// ---------- shared ----------

function send(type, data = {}) {
  if (role === 'host') {
    if (type === 'move') game.move(game.hostColor, data);
    else game.action(game.hostColor, type);
    publish();
  } else if (connected) {
    net.send({ t: type, ...data });
  }
}

function apply(snapshot) {
  const moved = !state || snapshot.fen !== state.fen;
  state = snapshot;
  stateAt = Date.now();
  if (moved) {
    selected = null;
    pendingPly = null;
    $('promotion').hidden = true;
  }
  if (!$('game-screen').hidden) render();
}

function enterGame() {
  show('game-screen');
  keepAwake();
  render();
}

function stopNet() {
  net?.stop();
  net = null;
  connected = false;
}

function leave() {
  stopNet();
  store.clear();
  game = null;
  state = null;
  selected = null;
  confirmResign = false;
  show('home-screen');
  $('resume').hidden = true;
}

// ---------- board ----------

function render() {
  if (!state) return;
  const me = myColor();
  const chess = new Chess(state.fen);
  const files = me === 'w' ? 'abcdefgh' : 'hgfedcba';
  const ranks = me === 'w' ? '87654321' : '12345678';
  const targets = selected ? chess.moves({ square: selected, verbose: true }).map((m) => m.to) : [];

  let html = '';
  for (const [r, rank] of [...ranks].entries()) {
    for (const [f, file] of [...files].entries()) {
      const sq = file + rank;
      const p = chess.get(sq);
      const cls = ['square', (file.charCodeAt(0) + Number(rank)) % 2 ? 'light' : 'dark'];
      if (sq === selected) cls.push('selected');
      if (state.lastMove && (sq === state.lastMove.from || sq === state.lastMove.to)) cls.push('last');
      if (targets.includes(sq)) cls.push(p ? 'capture' : 'target');
      if (p && p.type === 'k' && p.color === chess.turn() && chess.inCheck()) cls.push('check');
      const label = p ? `${sq} ${p.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[p.type]}` : sq;
      html += `<button class="${cls.join(' ')}" data-sq="${sq}" aria-label="${label}">${
        p ? pieceSVG(p.color, p.type) : ''}${f === 0 ? `<i class="rank">${rank}</i>` : ''}${
        r === 7 ? `<i class="file">${file}</i>` : ''}</button>`;
    }
  }
  $('board').innerHTML = html;

  $('top-name').textContent = `Opponent · ${me === 'w' ? 'Black' : 'White'}`;
  $('bottom-name').textContent = `You · ${me === 'w' ? 'White' : 'Black'}`;
  $('game-info').textContent = `Code ${code} · ${modeById(state.mode).group} ${modeById(state.mode).label}`;

  const h = state.history;
  let moves = '';
  for (let i = 0; i < h.length; i += 2) moves += `<li><span>${h[i]}</span><span>${h[i + 1] ?? ''}</span></li>`;
  $('moves').innerHTML = moves;
  $('moves').scrollTop = $('moves').scrollHeight;

  const over = state.result;
  let status;
  if (!connected) status = role === 'host' ? 'Other iPad disconnected. Clocks paused.' : 'Reconnecting… keep the host iPad open.';
  else if (over) {
    status = over.winner ? `${over.winner === me ? 'You win' : 'You lose'} by ${over.reason}.` : `Draw by ${over.reason}.`;
  } else status = chess.turn() === me ? 'Your move' : "Opponent's move";
  $('status').textContent = status;

  const offered = state.drawOffer && state.drawOffer !== me;
  $('resign').hidden = !!over;
  $('draw').hidden = !!over;
  $('decline').hidden = !!over || !offered;
  $('rematch').hidden = !over;
  $('resign').textContent = confirmResign ? 'Tap again to resign' : 'Resign';
  $('draw').textContent = offered ? 'Accept draw' : state.drawOffer === me ? 'Draw offered' : 'Offer draw';
  $('draw').disabled = !connected || state.drawOffer === me;
  $('resign').disabled = !connected;
  $('decline').disabled = !connected;
  $('rematch').textContent = !over ? '' : state.rematchOffer === me ? 'Waiting for opponent…'
    : state.rematchOffer ? 'Accept rematch' : 'Rematch';
  $('rematch').disabled = !connected || state.rematchOffer === me;

  renderClocks();
}

function renderClocks() {
  if (!state) return;
  const me = myColor();
  const timed = modeById(state.mode).base > 0;
  for (const [id, color] of [['top-clock', other(me)], ['bottom-clock', me]]) {
    const el = $(id);
    let ms = state.clocks[color];
    const running = connected && state.running === color;
    if (running) ms = Math.max(0, ms - (Date.now() - stateAt));
    if (!timed) el.textContent = '∞';
    else if (ms < 20000) el.textContent = `0:${(ms / 1000).toFixed(1).padStart(4, '0')}`;
    else {
      const s = Math.ceil(ms / 1000);
      el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }
    el.classList.toggle('running', running);
    el.classList.toggle('low', timed && ms < 20000);
  }
}

function tap(sq) {
  if (!connected || state.result || pendingPly !== null) return;
  const me = myColor();
  const chess = new Chess(state.fen);
  if (chess.turn() !== me) return;

  const options = selected ? chess.moves({ square: selected, verbose: true }).filter((m) => m.to === sq) : [];
  if (options.length) {
    if (options[0].promotion) askPromotion(selected, sq, me);
    else sendMove({ from: selected, to: sq });
    return;
  }
  const p = chess.get(sq);
  selected = p && p.color === me && selected !== sq ? sq : null;
  render();
}

function sendMove(move) {
  pendingPly = state.history.length;
  selected = null;
  send('move', move);
}

function askPromotion(from, to, color) {
  $('promotion-choices').innerHTML = [...'qrbn']
    .map((t) => `<button data-piece="${t}" aria-label="${PIECE_NAMES[t]}">${pieceSVG(color, t)}</button>`).join('');
  $('promotion').hidden = false;
  $('promotion').onclick = (e) => {
    const b = e.target.closest('[data-piece]');
    $('promotion').hidden = true;
    if (b) sendMove({ from, to, promotion: b.dataset.piece });
  };
}

// Host referees the clock; both iPads redraw it.
setInterval(() => {
  if (role === 'host' && game && net && game.checkFlag()) publish();
  if (!$('game-screen').hidden) renderClocks();
}, 100);

// Stop the screen sleeping mid-game, which would drop the connection.
async function keepAwake() {
  try { await navigator.wakeLock?.request('screen'); } catch { /* not allowed */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('game-screen').hidden) keepAwake();
});

buildMenus();
$('setup-back').onclick = () => show('home-screen');
$('go-host').onclick = () => { role = 'host'; show('setup-screen'); };
$('go-join').onclick = () => openCodeScreen('guest');
$('setup-next').onclick = () => openCodeScreen('host');
$('code-back').onclick = () => { stopNet(); show(role === 'host' ? 'setup-screen' : 'home-screen'); };
$('code-go').onclick = () => (role === 'host' ? startHost() : startGuest());
for (const b of document.querySelectorAll('[data-leave]')) b.onclick = leave;
$('board').onclick = (e) => { const b = e.target.closest('[data-sq]'); if (b) tap(b.dataset.sq); };
$('draw').onclick = () => send('draw');
$('decline').onclick = () => send('declineDraw');
$('rematch').onclick = () => send('rematch');
$('resign').onclick = () => {
  if (!confirmResign) {
    confirmResign = true;
    setTimeout(() => { confirmResign = false; render(); }, 3000);
    render();
    return;
  }
  confirmResign = false;
  send('resign');
};

const saved = store.get();
if (saved) {
  $('resume').hidden = false;
  $('resume').textContent = `Resume game ${saved.code}`;
  $('resume').onclick = () => {
    $('resume').hidden = true;
    if (saved.role === 'host') startHost(saved);
    else { openCodeScreen('guest'); entry = saved.code; renderEntry(''); startGuest(saved); }
  };
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
