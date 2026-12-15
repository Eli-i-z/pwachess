// The game screen: online (two iPads), pass and play, and games against bots.
import { Chess } from '../vendor/chess.js';
import { MODES, modeById, customMode, modeLabel } from './modes.js';
import { Game } from './game.js';
import { host, join } from './net.js';
import { Board, captured } from './board.js';
import { pieceSVG } from './pieces.js';
import { LADDER, STYLE_BOTS, botById, botMove } from './bots.js';
import { engine, analyst } from './engine/client.js';
import { teachHint } from './teach.js';
import { whiteCp, winChance, fmt } from './evaluation.js';
import { openingFor } from './openings.js';
import { prefs, setPref } from './settings.js';
import { store, stats, saveStats, archiveGame } from './store.js';
import { $, esc, go, ask, toast, segmented, keepAwake, goHome, currentPage } from './ui.js';
import { icon, monogram } from './icons.js';
import { play as sound, playMove } from './sound.js';

const other = (c) => (c === 'w' ? 'b' : 'w');
const colorName = (c) => (c === 'w' ? 'White' : 'Black');

// ---------- session state ----------
let kind = null; // 'host' | 'guest' | 'local' | 'bot'
let net = null;
let game = null; // host, local and bot games
let guestToken = null;
let code = '';
let state = null; // latest snapshot
let stateAt = 0;
let connected = false;
let pendingPly = null;
let confirmResign = false;
let flipped = false;
let archived = false;
let thinking = 0; // token of the bot search in progress
let hintArrow = null;
let hint = null; // teaching hint for the current position: { fen, stage, data }
let premove = null; // a move queued during the other side's turn: { from, to, promotion }
let premoveJustSet = false;
let evalFor = null; // FEN the live eval bar is showing or working on
let onlineRound = 1;
let session = {}; // local/bot extras: names, bot, humanColor, help, endgame, round

// Online setup choices
let modeId = 'normal10';
let colorChoice = 'random';
let entry = '';

const board = new Board($('board'), { onMove: (m) => onBoardMove(m), onPremove: (m) => setPremove(m) });

const isOnline = () => kind === 'host' || kind === 'guest';
const myColor = () => {
  if (kind === 'host') return state.hostColor;
  if (kind === 'guest') return other(state.hostColor);
  if (kind === 'bot') return session.humanColor;
  return new Chess(state.fen).turn();
};

// ================= Clock picker (online, pass and play, bots) =================

// Draws the clock presets plus a custom clock (minutes, increment, delay) into `el`.
// Returns a function that re-marks the chosen clock.
export function clockPicker(el, get, set, { groups = null } = {}) {
  const list = groups ? MODES.filter((m) => groups.includes(m.group)) : MODES;
  const names = [...new Set(list.map((m) => m.group))];
  const saved = store.get('customClock') || { min: 7, inc: 2, delay: 0 };
  el.classList.add('clock-picker');
  el.innerHTML = names.map((g) => `<div class="mode-group"><h3>${g}</h3><div class="segmented">${
    list.filter((m) => m.group === g).map((m) => `<button data-clock="${m.id}">${m.label}</button>`).join('')}</div></div>`).join('') +
    `<div class="mode-group custom-clock"><h3>Custom</h3><div class="custom-row">
      <label><span>Minutes</span><input type="number" inputmode="decimal" min="0.25" max="180" step="0.25" data-c="min" value="${saved.min}"></label>
      <label><span>Increment (s)</span><input type="number" inputmode="numeric" min="0" max="60" data-c="inc" value="${saved.inc}"></label>
      <label><span>Delay (s)</span><input type="number" inputmode="numeric" min="0" max="30" data-c="delay" value="${saved.delay}"></label>
      <button data-clock="custom">Use</button></div><p class="hint" data-c="label"></p></div>`;
  const read = () => {
    const v = (k) => Number(el.querySelector(`[data-c="${k}"]`).value);
    const c = { min: Math.max(0.25, v('min') || 0), inc: Math.max(0, v('inc') || 0), delay: Math.max(0, v('delay') || 0) };
    return c;
  };
  const mark = () => {
    const id = get();
    for (const b of el.querySelectorAll('[data-clock]')) b.classList.toggle('on', b.dataset.clock === id || (b.dataset.clock === 'custom' && id.startsWith('c:')));
    el.querySelector('[data-c="label"]').textContent = id.startsWith('c:') ? `Using ${modeLabel(modeById(id))} each.` : 'Increment adds time after every move. Delay is a free pause at the start of each turn.';
  };
  el.onclick = (e) => {
    const id = e.target.closest('[data-clock]')?.dataset.clock;
    if (!id) return;
    if (id === 'custom') {
      const c = read();
      store.set('customClock', c);
      set(customMode(c.min, c.inc, c.delay));
    } else set(id);
    mark();
  };
  mark();
  return mark;
}

// ================= Online (two iPads) =================

function buildOnlineMenus() {
  clockPicker($('modes'), () => modeId, (v) => { modeId = v; });
  $('colors').onclick = (e) => { const c = e.target.closest('[data-color]')?.dataset.color; if (c) { colorChoice = c; markChoices(); } };
  markChoices();

  $('keys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'random', 0, 'del']
    .map((k) => `<button data-key="${k}"${k === 'del' ? ' aria-label="Delete"' : ''}>${k === 'del' ? icon('del') : k === 'random' ? 'Random' : k}</button>`).join('');
  $('keys').onclick = (e) => { const k = e.target.closest('[data-key]')?.dataset.key; if (k !== undefined) press(k); };
  document.addEventListener('keydown', (e) => {
    if (currentPage() !== 'code-screen') return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
  });

  $('go-host').onclick = () => { kind = 'host'; go('setup-screen'); };
  $('go-join').onclick = () => openCodeScreen('guest');
  $('setup-next').onclick = () => openCodeScreen('host');
  $('code-back').onclick = () => { stopNet(); go(kind === 'host' ? 'setup-screen' : 'online-home'); };
  $('code-go').onclick = () => (kind === 'host' ? startHost() : startGuest());
  for (const b of document.querySelectorAll('[data-leave]')) b.onclick = () => leave();

  const saved = store.get('session');
  if (saved) {
    $('resume').hidden = false;
    $('resume').textContent = `Resume online game ${saved.code}`;
    $('resume').onclick = () => {
      $('resume').hidden = true;
      if (saved.role === 'host') startHost(saved);
      else { openCodeScreen('guest'); entry = saved.code; renderEntry(''); startGuest(saved); }
    };
  }
}

function markChoices() {
  for (const b of document.querySelectorAll('[data-color]')) b.classList.toggle('on', b.dataset.color === colorChoice);
}

function openCodeScreen(as) {
  kind = as;
  entry = '';
  $('code-title').textContent = as === 'host' ? 'Choose a code' : 'Enter the code';
  $('code-help').textContent = as === 'host' ? 'Pick 4 digits, then type the same code on the other iPad.' : 'Use the 4-digit code from the hosting iPad.';
  $('code-go').textContent = as === 'host' ? 'Create game' : 'Join game';
  $('keys').querySelector('[data-key="random"]').style.visibility = as === 'host' ? 'visible' : 'hidden';
  renderEntry('');
  go('code-screen');
}

function press(k) {
  if (k === 'del') entry = entry.slice(0, -1);
  else if (k === 'random') {
    if (kind !== 'host') return;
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

function startHost(saved) {
  kind = 'host';
  archived = false;
  premove = null;
  if (!saved) onlineRound = 1;
  if (saved) {
    code = saved.code;
    guestToken = saved.guestToken;
    game = Game.restore(saved.snapshot);
    archived = !!saved.snapshot.result;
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
    go('wait-screen');
  }

  net = host(code, {
    onReady() {
      ready = true;
      $('wait-code').textContent = code;
      $('wait-mode').textContent = `${game.mode.group} · ${modeLabel(game.mode)}`;
      publish();
      go('wait-screen');
    },
    accept(token) {
      if (!token || (guestToken && token !== guestToken)) return false;
      guestToken = token;
      return true;
    },
    onGuest() {
      try {
        connected = true;
        game.resume();
        publish();
        enterGame();
      } catch (e) {
        showProblem(e);
      }
    },
    onMessage(msg) {
      try {
        const color = other(game.hostColor);
        if (msg.t === 'move') game.move(color, msg);
        else game.action(color, msg.t);
        publish();
      } catch (e) {
        showProblem(e);
      }
    },
    onClose(lastSeen) {
      connected = false;
      game.pause(lastSeen);
      publish();
    },
    onError(type) {
      if (ready) return; // transient: the broker link retries itself
      if (saved) {
        const failed = net;
        failed.stop();
        setTimeout(() => { if (net === failed) startHost(saved); }, 3000);
        return;
      }
      leave(false);
      openCodeScreen('host');
      entry = code;
      renderEntry(errorText(type));
    },
  });
}

function startGuest(saved) {
  kind = 'guest';
  archived = false;
  premove = null;
  if (!saved) onlineRound = 1;
  code = saved ? saved.code : entry;
  const token = saved ? saved.token : Math.random().toString(36).slice(2) + Date.now().toString(36);
  $('code-go').disabled = true;
  const status = (text) => { if (currentPage() === 'code-screen') $('code-error').textContent = text; };
  status('Connecting to the online service…');
  let hello = null;
  let quiet = null; // fires if the other iPad links up but never sends the game

  net = join(code, token, {
    onStage(stage) {
      if (stage === 'service') status('Looking for the other iPad…');
    },
    onOpen() {
      clearInterval(hello);
      const link = net;
      hello = setInterval(() => { if (net === link) link.send({ t: 'hello' }); else clearInterval(hello); }, 400);
      link.send({ t: 'hello' });
      store.set('session', { role: 'guest', code, token });
      status('Found the other iPad. Waiting for the game…');
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        if (net === link && !connected) status('The other iPad linked up but hasn’t sent the game. Close the app on both iPads, open it again, and try a new code.');
      }, 10000);
    },
    onMessage(msg) {
      clearInterval(hello);
      try {
        if (msg.t === 'state') {
          clearTimeout(quiet);
          connected = true;
          const first = currentPage() !== 'game-screen';
          apply(msg.snapshot);
          if (first) enterGame();
        } else if (msg.t === 'full') {
          leave(false);
          openCodeScreen('guest');
          renderEntry('That game already has two players.');
        }
      } catch (e) {
        showProblem(e);
      }
    },
    onClose() { connected = false; render(); },
    onError(type) {
      clearTimeout(quiet);
      stopNet();
      openCodeScreen('guest');
      entry = code;
      renderEntry(errorText(type));
    },
  });
}

// Show an unexpected error on screen, so it can be reported instead of failing silently.
function showProblem(e) {
  const text = `Something went wrong: ${e?.message || e}`;
  if (currentPage() === 'code-screen') $('code-error').textContent = text;
  else if (currentPage() === 'wait-screen') $('wait-mode').textContent = text;
  else toast(text, 6000);
  console.error(e);
}

function stopNet() {
  net?.stop();
  net = null;
  connected = false;
}

// ================= Local and bot games =================

let botChoice = store.get('lastBot') || 'ray';
let botColor = 'w';
let help = { hints: true, undo: true, ...(store.get('botHelp') || {}) };
let localMode = store.get('localClock') || 'unlimited';
let botClock = store.get('botClock') || 'unlimited';

function buildLocalMenus() {
  // Bots
  const list = $('bot-list');
  const card = (b) => {
    const r = stats.bots[b.id] || { w: 0, d: 0, l: 0 };
    const rec = r.w + r.d + r.l ? `<span class="record">You: ${r.w}W ${r.d}D ${r.l}L</span>` : '';
    return `<button class="bot ${b.id === botChoice ? 'on' : ''}" data-bot="${b.id}">
        ${monogram(b, 'bot-avatar')}
        <span class="bot-text"><b>${esc(b.name)}</b><span class="level" role="img" aria-label="Level ${b.level} of 6">${[1, 2, 3, 4, 5, 6].map((n) => `<i class="${n <= b.level ? 'on' : ''}"></i>`).join('')}</span><small>${esc(b.blurb)}</small>${rec}</span>
      </button>`;
  };
  const drawBots = () => {
    list.innerHTML = `<h3 class="bot-group">Strength ladder</h3>${LADDER.map(card).join('')}<h3 class="bot-group">Playstyles</h3>${STYLE_BOTS.map(card).join('')}`;
  };
  drawBots();
  list.onclick = (e) => {
    const b = e.target.closest('[data-bot]');
    if (!b) return;
    botChoice = b.dataset.bot;
    store.set('lastBot', botChoice);
    drawBots();
  };
  segmented($('bot-color'), [{ value: 'w', label: 'White' }, { value: 'random', label: 'Random' }, { value: 'b', label: 'Black' }], botColor, (v) => { botColor = v; });
  const drawHelp = () => {
    $('bot-help').innerHTML = [['hints', 'Hints', 'Tap once for the idea, again for the piece, again for the move'], ['undo', 'Take-backs', 'Undo a move you regret']]
      .map(([k, label, sub]) => `<label class="list-item toggle"><span><b>${label}</b><small>${sub}</small></span><input type="checkbox" data-help="${k}" ${help[k] ? 'checked' : ''}></label>`).join('');
  };
  drawHelp();
  $('bot-help').onchange = (e) => { const k = e.target.dataset.help; if (k) { help[k] = e.target.checked; store.set('botHelp', help); } };
  $('bot-start').onclick = () => {
    const color = botColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : botColor;
    startBot(botChoice, color, { mode: botClock });
  };
  $('bot-setup').addEventListener('show', drawBots);
  clockPicker($('bot-clock'), () => botClock, (v) => { botClock = v; store.set('botClock', v); }, { groups: ['Blitz', 'Rapid', 'Classical', 'Unlimited'] });

  // Pass and play
  clockPicker($('local-modes'), () => localMode, (v) => { localMode = v; store.set('localClock', v); });
  const names = store.get('names') || {};
  $('name-w').value = names.w || '';
  $('name-b').value = names.b || '';
  $('local-start').onclick = () => {
    const n = { w: $('name-w').value.trim(), b: $('name-b').value.trim() };
    store.set('names', n);
    startLocal(localMode, n);
  };
}

export const PASS_OPTIONS = [
  { value: 'rotate', label: 'Turn to mover', hint: 'The board turns so the player to move is always at the bottom.' },
  { value: 'facing', label: 'Face to face', hint: 'For sitting across a table: Black’s pieces and clock face the far side.' },
  { value: 'fixed', label: 'White at bottom', hint: 'The board never turns.' },
];

export function startLocal(mode, names = {}, { startFen = null, round = 1 } = {}) {
  resetSession();
  kind = 'local';
  session = { names: { w: names.w || 'White', b: names.b || 'Black' }, round };
  game = new Game(mode, 'w', undefined, startFen);
  game.resume();
  publish();
  enterGame();
}

export function startBot(botId, humanColor, { startFen = null, endgame = null, helpOverride = null, startMoves = [], mode = 'unlimited', round = 1 } = {}) {
  resetSession();
  kind = 'bot';
  session = { botId, humanColor, help: helpOverride || { ...help }, endgame, hintsUsed: 0, undos: 0, round };
  game = new Game(endgame ? 'unlimited' : mode, humanColor, undefined, startFen);
  game.resume();
  for (const san of startMoves) {
    const m = new Chess(game.chess.fen()).move(san);
    game.move(game.chess.turn(), { from: m.from, to: m.to, promotion: m.promotion });
  }
  engine.newGame().catch(() => {});
  publish();
  enterGame();
}

function resetSession() {
  cancelThinking();
  stopNet();
  game = null;
  state = null;
  flipped = false;
  archived = false;
  confirmResign = false;
  hintArrow = null;
  hint = null;
  premove = null;
  evalFor = null;
  pendingPly = null;
}

export function resumeLocal() {
  const saved = store.get('local');
  if (!saved) return false;
  resetSession();
  kind = saved.kind;
  session = saved.session;
  game = Game.restore(saved.snapshot);
  game.resume();
  archived = !!saved.snapshot.result;
  publish();
  enterGame();
  return true;
}

export function savedLocalSummary() {
  const saved = store.get('local');
  if (!saved || saved.snapshot.result) return null;
  const moves = saved.snapshot.history.length;
  if (saved.kind === 'bot') {
    const b = botById(saved.session.botId);
    return `Resume your game with ${b.name} · move ${Math.floor(moves / 2) + 1}`;
  }
  return `Resume pass and play: ${saved.session.names.w} vs ${saved.session.names.b} · move ${Math.floor(moves / 2) + 1}`;
}

// Start a game from any position (board editor, game review). how: 'bot-w', 'bot-b' or 'local'.
export function playFromPosition(fen, how, { botId = null, names = {} } = {}) {
  if (how === 'local') return startLocal(localMode, names, { startFen: fen });
  return startBot(botId || botChoice, how === 'bot-b' ? 'b' : 'w', { startFen: fen, mode: 'unlimited' });
}

// ================= Shared =================

function publish() {
  const snapshot = game.snapshot();
  if (kind === 'host') {
    net.send({ t: 'state', snapshot });
    store.set('session', { role: 'host', code, guestToken, snapshot });
  } else {
    store.set('local', { kind, session, snapshot });
  }
  apply(snapshot);
}

function apply(snapshot) {
  const prev = state;
  const moved = !prev || snapshot.fen !== prev.fen;
  state = snapshot;
  stateAt = Date.now();
  if (moved) {
    pendingPly = null;
    hintArrow = null;
    hint = null;
    if (prev && snapshot.history.length === prev.history.length + 1) {
      try { playMove(new Chess(prev.fen).move(snapshot.history[snapshot.history.length - 1]), new Chess(snapshot.fen)); } catch { /* ignore */ }
    }
  }
  // An online rematch starts a fresh game on the same connection: let it be saved too.
  if (prev?.result && !snapshot.result && snapshot.history.length === 0) {
    archived = false;
    premove = null;
    onlineRound++;
  }
  if (snapshot.result && !prev?.result) onGameOver();
  if (snapshot.result || snapshot.history.length < (prev?.history.length ?? 0)) premove = null;
  if (currentPage() === 'game-screen') render(moved);
  if (moved) playPremove();
  maybeBotTurn();
}

function enterGame() {
  go('game-screen');
  keepAwake();
  render(false);
  maybeBotTurn();
}

// A small king in a player's colour, for the player bars.
const king = (color) => pieceSVG(color, 'k');

function players() {
  if (kind === 'bot') {
    const b = botById(session.botId);
    return {
      [session.humanColor]: { name: 'You', avatar: king(session.humanColor) },
      [other(session.humanColor)]: { name: b.name, avatar: monogram(b, 'small') },
    };
  }
  if (kind === 'local') return { w: { name: session.names.w, avatar: king('w') }, b: { name: session.names.b, avatar: king('b') } };
  const me = myColor();
  return { [me]: { name: 'You', avatar: king(me) }, [other(me)]: { name: 'Opponent', avatar: king(other(me)) } };
}

function orientation() {
  let o;
  if (kind === 'local') {
    o = prefs.passOrientation === 'rotate' ? new Chess(state.fen).turn() : 'w';
  } else o = myColor();
  return flipped ? other(o) : o;
}

function render(animate = true) {
  if (!state) return;
  const chess = new Chess(state.fen);
  const me = myColor();
  const over = state.result;
  const o = orientation();
  const facing = kind === 'local' && prefs.passOrientation === 'facing' && !flipped;
  let movable = null;
  let pre = null;
  if (!over && pendingPly === null) {
    if (kind === 'local') movable = 'both';
    else if (kind === 'bot') movable = chess.turn() === me && !thinking ? me : null;
    else if (connected) movable = me;
    // While the other side thinks, you can queue your next move.
    if (prefs.premoves && kind !== 'local' && (kind === 'bot' || connected) && chess.turn() !== me) pre = me;
  }
  const marks = {};
  const arrows = [];
  if (hintArrow) arrows.push([hintArrow.slice(0, 2), hintArrow.slice(2, 4), 'hint']);
  if (hint?.fen === state.fen && hint.stage >= 2) marks[hint.data.from] = 'hint';
  if (premove) { marks[premove.from] = 'premove'; marks[premove.to] = 'premove'; }
  board.set({
    fen: state.fen, orientation: o, lastMove: state.lastMove, movable, premove: pre, flipBlack: facing, marks, arrows,
  }, { animate });
  renderEval(o, over);
  document.body.classList.toggle('facing', facing);

  const ps = players();
  const cap = captured(state.fen);
  for (const [pos, color] of [['top', other(o)], ['bottom', o]]) {
    $(`${pos}-name`).textContent = ps[color].name;
    $(`${pos}-avatar`).innerHTML = ps[color].avatar;
    const lead = color === 'w' ? cap.lead : -cap.lead;
    $(`${pos}-took`).innerHTML = cap.took[color].map((t) => pieceSVG(other(color), t)).join('') + (lead > 0 ? `<em>+${lead}</em>` : '');
    $(`${pos}-player`).classList.toggle('to-move', !over && chess.turn() === color);
  }

  const mode = modeById(state.mode);
  if (kind === 'bot') {
    const b = botById(session.botId);
    $('game-title').textContent = session.endgame ? session.endgame.name : `vs ${b.name}`;
    $('game-info').textContent = session.endgame ? `Goal: ${session.endgame.goalText}`
      : `Level ${b.level} · You play ${colorName(session.humanColor)}${mode.base ? ` · ${modeLabel(mode)}` : ''}${session.round > 1 ? ` · Game ${session.round}` : ''}`;
  } else if (kind === 'local') {
    $('game-title').textContent = 'Pass and play';
    $('game-info').textContent = `${mode.group} · ${modeLabel(mode)}${session.round > 1 ? ` · Game ${session.round}` : ''}`;
  } else {
    $('game-title').textContent = `Online · ${code}`;
    $('game-info').textContent = `Code ${code} · ${mode.group} ${modeLabel(mode)}${onlineRound > 1 ? ` · Game ${onlineRound}` : ''}`;
  }
  const op = !state.startFen ? openingFor(state.history) : null;
  $('opening-name').innerHTML = op ? `${icon('book')} ${esc(op.name)}` : '';

  const h = state.history;
  let moves = '';
  for (let i = 0; i < h.length; i += 2) moves += `<li><span>${h[i]}</span><span>${h[i + 1] ?? ''}</span></li>`;
  $('moves').innerHTML = moves;
  $('moves').scrollTop = $('moves').scrollHeight;

  $('status').textContent = hint?.fen === state.fen ? hintText() : statusText(chess, me, over);
  renderActions(chess, me, over);
  renderClocks();
}

// ---------- live eval bar ----------

// Shown in bot games, pass and play, and after an online game ends (never during one, to keep it fair).
function evalAllowed(over) {
  return prefs.evalBar && (kind === 'bot' || kind === 'local' || !!over);
}

function renderEval(o, over) {
  const bar = $('game-eval');
  const on = evalAllowed(over);
  bar.hidden = !on;
  document.querySelector('#game-screen .play').classList.toggle('with-eval', on);
  $('eval-toggle').classList.toggle('on', !!prefs.evalBar);
  if (!on) return;
  bar.classList.toggle('flip', o === 'b');
  if (evalFor?.fen === state.fen && evalFor.cp !== undefined) return drawEval(evalFor.cp, o);
  if (evalFor?.fen === state.fen) return; // still thinking
  const fen = state.fen;
  const chess = new Chess(fen);
  evalFor = { fen };
  if (chess.isGameOver()) {
    evalFor.cp = chess.isCheckmate() ? (chess.turn() === 'w' ? -2000 : 2000) : 0;
    return drawEval(evalFor.cp, o);
  }
  bar.lastElementChild.textContent = '…';
  analyst.best(fen, { timeMs: 350, depth: 14 }).then((r) => {
    if (evalFor?.fen !== fen || !state) return;
    evalFor.cp = whiteCp(r.score, chess.turn());
    if (state.fen === fen) drawEval(evalFor.cp, orientation());
  }).catch(() => {});
}

function drawEval(cp, o) {
  const bar = $('game-eval');
  const pct = Math.round(winChance(cp) * 100);
  bar.firstElementChild.style.width = `${o === 'w' ? pct : 100 - pct}%`;
  bar.lastElementChild.textContent = fmt(cp);
}

function toggleEval() {
  setPref('evalBar', !prefs.evalBar);
  if (state) render(false);
}

function statusText(chess, me, over) {
  if (isOnline() && !connected) return kind === 'host' ? 'Other iPad disconnected. Clocks paused.' : 'Reconnecting… keep the host iPad open.';
  const check = !over && chess.inCheck() ? ' Check!' : '';
  if (kind === 'local') {
    if (over) return over.winner ? `${session.names[over.winner]} wins by ${over.reason}.` : `Draw by ${over.reason}.`;
    return `${session.names[chess.turn()]} to move (${colorName(chess.turn())}).${check}`;
  }
  if (over) {
    if (!over.winner) return `Draw by ${over.reason}.`;
    const youWin = over.winner === me;
    if (session.endgame && kind === 'bot') return youWin ? `Goal reached! You win by ${over.reason}.` : `${botById(session.botId).name} wins by ${over.reason}. Take back and try again.`;
    return `${youWin ? 'You win' : 'You lose'} by ${over.reason}.`;
  }
  if (kind === 'bot' && chess.turn() !== me) return `${botById(session.botId).name} is thinking…`;
  return (chess.turn() === me ? 'Your move.' : "Opponent's move.") + check;
}

function renderActions(chess, me, over) {
  const show = (id, on) => { $(id).hidden = !on; };
  const ply = state.history.length;
  show('hint', kind === 'bot' && session.help.hints && !over);
  $('hint').disabled = chess.turn() !== me || !!thinking || (hint?.fen === state.fen && hint.stage >= 3);
  $('hint').lastChild.textContent = hint?.fen === state.fen && hint.stage < 3 ? 'More help' : 'Hint';
  show('undo', (kind === 'bot' && session.help.undo) || kind === 'local');
  $('undo').disabled = kind === 'bot' ? ply < (session.humanColor === 'w' || state.startFen ? 1 : 2) : ply === 0;
  const offered = isOnline() && state.drawOffer && state.drawOffer !== me;
  show('draw', !over && kind !== 'bot');
  show('decline', isOnline() && !over && offered);
  show('resign', !over);
  show('rematch', !!over);
  show('review-game', !!over && ply > 1);
  $('resign').innerHTML = confirmResign ? 'Tap again to resign' : `${icon('flag')}Resign`;
  if (isOnline()) {
    $('draw').textContent = offered ? 'Accept draw' : state.drawOffer === me ? 'Draw offered' : '½ Offer draw';
    $('draw').disabled = !connected || state.drawOffer === me;
    $('resign').disabled = !connected;
    $('decline').disabled = !connected;
    $('rematch').textContent = !over ? '' : state.rematchOffer === me ? 'Waiting for opponent…' : state.rematchOffer ? 'Accept rematch' : 'Rematch';
    $('rematch').disabled = !connected || state.rematchOffer === me;
  } else {
    $('draw').textContent = '½ Agree a draw';
    $('draw').disabled = false;
    $('resign').disabled = false;
    $('rematch').textContent = 'New game';
    $('rematch').disabled = false;
  }
}

function renderClocks() {
  if (!state) return;
  const timed = modeById(state.mode).base > 0;
  const o = orientation();
  for (const [id, color] of [['top-clock', other(o)], ['bottom-clock', o]]) {
    const el = $(id);
    el.hidden = !timed;
    if (!timed) continue;
    let ms = state.clocks[color];
    const running = (!isOnline() || connected) && state.running === color;
    let delayLeft = 0;
    if (running) {
      const passed = Date.now() - stateAt;
      delayLeft = Math.max(0, (state.delayLeft || 0) - passed);
      ms = Math.max(0, ms - Math.max(0, passed - (state.delayLeft || 0)));
    }
    if (ms < 20000) el.textContent = `0:${(ms / 1000).toFixed(1).padStart(4, '0')}`;
    else {
      const s = Math.ceil(ms / 1000);
      el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }
    el.classList.toggle('running', running);
    el.classList.toggle('low', ms < 20000);
    el.classList.toggle('delay', delayLeft > 0);
    el.title = delayLeft > 0 ? `Delay: ${Math.ceil(delayLeft / 1000)}s free` : '';
  }
}

function onBoardMove(move) {
  if (!state || state.result) return;
  premove = null;
  hint = null;
  const color = new Chess(state.fen).turn();
  if (isOnline()) {
    pendingPly = state.history.length;
    send('move', move);
    return;
  }
  if (kind === 'bot' && color !== session.humanColor) return;
  game.move(color, move);
  publish();
}

// ---------- premoves ----------

function setPremove(m) {
  if (!state || state.result) return;
  premove = { from: m.from, to: m.to, promotion: m.promotion || 'q' };
  premoveJustSet = true;
  render(false);
}

function clearPremove() {
  if (!premove) return false;
  premove = null;
  render(false);
  return true;
}

// Plays the queued move as soon as it's our turn, if it's still legal.
function playPremove() {
  if (!premove || !state || state.result) return;
  const chess = new Chess(state.fen);
  if (chess.turn() !== myColor() || pendingPly !== null) return;
  const pm = premove;
  premove = null;
  let legal = null;
  try { legal = chess.move(pm); } catch { /* no longer legal */ }
  if (!legal) { render(false); toast('Premove cancelled'); return; }
  setTimeout(() => {
    if (!state || new Chess(state.fen).turn() !== myColor()) return;
    onBoardMove({ from: pm.from, to: pm.to, promotion: legal.promotion });
  }, 60);
}

function send(type, data = {}) {
  if (kind === 'host') {
    if (type === 'move') game.move(game.hostColor, data);
    else game.action(game.hostColor, type);
    publish();
  } else if (connected) {
    net.send({ t: type, ...data });
  }
}

// ---------- bots ----------

function cancelThinking() {
  if (thinking) { thinking = 0; engine.cancel(); }
}

async function maybeBotTurn() {
  if (kind !== 'bot' || !state || state.result || thinking) return;
  const chess = new Chess(state.fen);
  if (chess.turn() === session.humanColor) return;
  const token = thinking = Date.now() + Math.random();
  render(false);
  const started = Date.now();
  const bot = botById(session.botId);
  let uci = null;
  try {
    uci = await botMove(bot, state.startFen || new Chess().fen(), game.uciHistory(), state.history, { maxMs: botTimeBudget() });
  } catch { /* cancelled */ }
  if (thinking !== token) return;
  // Short pause so the reply doesn't feel instant.
  const wait = Math.max(0, 450 + Math.random() * 400 - (Date.now() - started));
  await new Promise((r) => setTimeout(r, wait));
  if (thinking !== token) return;
  thinking = 0;
  if (!uci) return render();
  game.move(other(session.humanColor), { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  publish();
}

// In a clocked game the bot spends a share of its remaining time, so it never loses on time for no reason.
function botTimeBudget() {
  const mode = modeById(state.mode);
  if (!mode.base) return 0;
  const left = state.clocks[other(session.humanColor)];
  return Math.max(150, Math.min(4000, left / 30 + (mode.inc || 0) * 600 + (mode.delay || 0) * 800));
}

// Teaching hints: the first tap gives the idea, the second shows which piece, the third shows the move.
async function showHint() {
  if (kind !== 'bot' || thinking || !state) return;
  const fen = state.fen;
  if (hint?.fen === fen && hint.stage < 3) {
    hint.stage++;
    if (hint.stage === 3) hintArrow = hint.data.from + hint.data.to;
    render(false);
    return;
  }
  if (hint?.fen === fen) return;
  $('hint').disabled = true;
  $('status').textContent = 'Looking for a good move…';
  try {
    const r = await engine.best(state.startFen || new Chess().fen(), { timeMs: 900, depth: 14 }, game.uciHistory());
    if (!state || state.fen !== fen || !r?.move) return render(false);
    session.hintsUsed++;
    if (!prefs.teachHints) {
      hintArrow = r.move;
      const m = new Chess(fen).move({ from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4] });
      hint = { fen, stage: 3, data: { from: m.from, to: m.to, san: m.san, idea: `Try ${m.san}.`, why: '' } };
    } else {
      const data = teachHint(fen, r, state.history.length);
      if (!data) return render(false);
      hint = { fen, stage: 1, data };
    }
    render(false);
  } catch { render(false); }
}

function hintText() {
  const d = hint.data;
  if (hint.stage === 1) return `${d.idea} Tap Hint again to see which piece.`;
  if (hint.stage === 2) return `${d.idea} The highlighted piece is the one to move. Tap Hint once more for the move.`;
  return `Try ${d.san}. ${d.why || ''}`.trim();
}

function undo() {
  if (kind === 'local') { game.undo(1); publish(); return; }
  if (kind !== 'bot') return;
  const chess = new Chess(state.fen);
  if (thinking) { cancelThinking(); game.undo(1); }
  else game.undo(chess.turn() === session.humanColor ? 2 : 1);
  session.undos++;
  archived = false;
  publish();
}

// ---------- end of game ----------

function onGameOver() {
  sound('end');
  if (archived) return;
  archived = true;
  const ps = players();
  const r = state.result;
  const round = isOnline() ? onlineRound : session.round || 1;
  archiveGame({
    kind, white: ps.w.name, black: ps.b.name, result: r, moves: state.history, startFen: state.startFen || null,
    you: kind === 'local' ? null : myColor(), botId: kind === 'bot' ? session.botId : null,
    mode: state.mode, round, rematch: round > 1,
  });
  if (kind === 'bot') {
    if (session.endgame) {
      const g = session.endgame;
      const ok = g.goal === 'win' ? r.winner === session.humanColor : r.winner !== other(session.humanColor);
      if (ok) { stats.endgames[g.id] = (stats.endgames[g.id] || 0) + 1; saveStats(); toast('Endgame mastered!'); }
      return;
    }
    const rec = stats.bots[session.botId] || { w: 0, d: 0, l: 0 };
    if (!r.winner) rec.d++; else if (r.winner === session.humanColor) rec.w++; else rec.l++;
    stats.bots[session.botId] = rec;
    saveStats();
  }
}

async function newGame() {
  if (isOnline()) return send('rematch');
  const round = (session.round || 1) + 1;
  if (kind === 'local') return startLocal(state.mode, session.names, { startFen: state.startFen, round });
  if (session.endgame) return startBot(session.botId, session.humanColor, { startFen: state.startFen, endgame: session.endgame, helpOverride: session.help });
  const swap = await ask('Play again?', [
    { label: `Same colours (${colorName(session.humanColor)})`, value: 'same' },
    { label: 'Swap colours', value: 'swap' },
    { label: 'Cancel', value: null, style: 'quiet' },
  ]);
  if (!swap) return;
  startBot(session.botId, swap === 'swap' ? other(session.humanColor) : session.humanColor, { mode: state.mode, startFen: state.startFen, helpOverride: session.help, round });
}

async function resign() {
  if (kind === 'local') {
    const who = await ask('Who is resigning?', [
      { label: `${session.names.w} (White) resigns`, value: 'w' },
      { label: `${session.names.b} (Black) resigns`, value: 'b' },
      { label: 'Cancel', value: null, style: 'quiet' },
    ]);
    if (who) { game.action(who, 'resign'); publish(); }
    return;
  }
  if (kind === 'bot') {
    const ok = await ask('Resign this game?', [{ label: 'Resign', value: true, style: 'danger' }, { label: 'Keep playing', value: false, style: 'quiet' }]);
    if (ok) { cancelThinking(); game.action(session.humanColor, 'resign'); publish(); }
    return;
  }
  if (!confirmResign) {
    confirmResign = true;
    setTimeout(() => { confirmResign = false; render(false); }, 3000);
    render(false);
    return;
  }
  confirmResign = false;
  send('resign');
}

async function draw() {
  if (kind === 'local') {
    const ok = await ask('Do both players agree to a draw?', [{ label: 'Yes, draw', value: true }, { label: 'Keep playing', value: false, style: 'quiet' }]);
    if (ok) { game.action('w', 'draw'); game.action('b', 'draw'); publish(); }
    return;
  }
  send('draw');
}

export function leave(toHome = true) {
  const wasOnline = isOnline();
  cancelThinking();
  stopNet();
  if (wasOnline) store.remove('session');
  game = null;
  state = null;
  confirmResign = false;
  $('resume').hidden = true;
  if (toHome) go(wasOnline ? 'online-home' : 'tab-play');
}

async function leaveButton() {
  if (isOnline()) {
    if (state && !state.result) {
      const ok = await ask('Leave this online game? It ends for both iPads.', [{ label: 'Leave game', value: true, style: 'danger' }, { label: 'Stay', value: false, style: 'quiet' }]);
      if (!ok) return;
    }
    leave();
    return;
  }
  // Local and bot games stay saved, so they can be resumed from the Play tab.
  cancelThinking();
  if (state?.result) store.remove('local');
  state = null;
  game = null;
  goHome();
}

export function currentGameForReview() {
  if (!state) return null;
  const ps = players();
  return {
    kind, white: ps.w.name, black: ps.b.name, moves: state.history, startFen: state.startFen || null, result: state.result,
    you: kind === 'local' ? null : myColor(), mode: state.mode, date: Date.now(), botId: kind === 'bot' ? session.botId : null,
  };
}

// ---------- wiring ----------

export function initPlay({ openReview }) {
  buildOnlineMenus();
  buildLocalMenus();
  $('hint').onclick = showHint;
  $('undo').onclick = undo;
  $('draw').onclick = draw;
  $('decline').onclick = () => send('declineDraw');
  $('rematch').onclick = newGame;
  $('resign').onclick = resign;
  $('flip').onclick = () => { flipped = !flipped; render(false); };
  $('eval-toggle').onclick = toggleEval;
  // Tapping the board anywhere that isn't a premove target cancels a queued premove.
  $('board').addEventListener('pointerup', () => {
    if (premoveJustSet) { premoveJustSet = false; return; }
    setTimeout(() => { if (premove && !premoveJustSet) clearPremove(); premoveJustSet = false; }, 0);
  });
  $('game-back').onclick = leaveButton;
  $('leave-game').onclick = leaveButton;
  $('review-game').onclick = () => { const g = currentGameForReview(); if (g) openReview(g, 'game-screen'); };

  // Host referees online clocks; local games run their own.
  setInterval(() => {
    if (game && (kind === 'host' ? net : kind === 'local' || kind === 'bot') && game.checkFlag()) { cancelThinking(); publish(); }
    if (currentPage() === 'game-screen') renderClocks();
  }, 100);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && currentPage() === 'game-screen') keepAwake();
  });
}

export const passHint = (v) => PASS_OPTIONS.find((o) => o.value === v)?.hint || '';
export { board as gameBoard };
