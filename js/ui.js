// Page navigation, bottom sheets and toasts.
import { prefs } from './settings.js';

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const showHandlers = {};
const hideHandlers = {};
let current = null;
let lastTab = 'tab-play';
let trail = [];   // the tab and the pages pushed on top of it, to tell forward from back
let navToken = 0;

export const currentPage = () => current;
// Several parts of the app can listen for the same page.
export const onShow = (id, fn) => { (showHandlers[id] ||= []).push(fn); };
export const onHide = (id, fn) => { hideHandlers[id] = fn; };

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const screenMotion = () => prefs.transitions !== false && !reducedMotion();

// Which way the screen moves: forward (deeper), back (toward the tab), tab (side to side) or none.
function direction(from, to, isTab) {
  if (isTab) {
    const wasTab = !from || $(from)?.classList.contains('tab');
    trail = [to];
    return !from || from === to ? 'none' : wasTab ? 'tab' : 'back';
  }
  if (from === to) return 'none';
  const i = trail.indexOf(to);
  if (i >= 0) { trail = trail.slice(0, i + 1); return 'back'; }
  trail.push(to);
  return 'forward';
}

// Draws whichever page is current. Safe to run more than once.
function paint() {
  const target = $(current);
  if (!target) return;
  for (const el of document.querySelectorAll('.page')) el.hidden = el.id !== current;
  const isTab = target.classList.contains('tab');
  document.body.classList.toggle('in-tab', isTab);
  document.body.classList.toggle('in-game', target.classList.contains('game'));
  $('tabbar').hidden = !isTab;
  for (const b of document.querySelectorAll('#tabbar [data-tab]')) b.classList.toggle('on', b.dataset.tab === lastTab);
  window.scrollTo?.(0, 0);
  // Move lists filled in while their page was hidden can't scroll yet: show the latest move.
  for (const list of target.querySelectorAll('.moves')) {
    const cur = list.querySelector('.cur');
    list.scrollTop = cur ? cur.offsetTop - list.clientHeight / 2 : list.scrollHeight;
  }
}

const mainBoard = (page) => page?.querySelector('.board:not(#theme-preview)');

// Slide or fade between pages. Uses the View Transitions API where the browser has it
// (Safari 18+, Chrome, Edge), and a simpler CSS animation everywhere else.
function animatePage(dir, fromEl, toEl) {
  const root = document.documentElement;
  const token = ++navToken;
  root.dataset.nav = dir;
  // Both pages have a board (a game and its review, an opening and the game after it): the board glides across.
  root.classList.toggle('vt-board', !!(mainBoard(fromEl) && mainBoard(toEl)));
  const done = () => {
    if (token !== navToken) return;
    delete root.dataset.nav;
    root.classList.remove('vt-board');
  };
  if (document.startViewTransition) {
    try {
      const t = document.startViewTransition(paint);
      t.ready.catch(() => {});
      t.finished.then(done, done);
      return;
    } catch { /* fall through to the CSS version */ }
  }
  paint();
  done();
  toEl.classList.remove('enter-forward', 'enter-back', 'enter-tab');
  void toEl.offsetWidth;
  toEl.classList.add(`enter-${dir}`);
  const clear = () => toEl.classList.remove(`enter-${dir}`);
  toEl.addEventListener('animationend', clear, { once: true });
  setTimeout(clear, 600);
}

export function go(id) {
  const target = $(id);
  if (!target) return;
  const from = current;
  if (from && from !== id) hideHandlers[from]?.();
  const isTab = target.classList.contains('tab');
  const dir = direction(from, id, isTab);
  if (isTab) lastTab = id;
  current = id;
  if (dir !== 'none' && screenMotion()) animatePage(dir, $(from), target);
  else paint();
  for (const fn of showHandlers[id] || []) fn();
  target.dispatchEvent(new Event('show'));
}

export const goHome = () => go(lastTab);

// A small modal with buttons. Resolves with the chosen button's value (or null).
export function ask(text, buttons) {
  return new Promise((resolve) => {
    $('sheet-text').textContent = text;
    $('sheet-actions').innerHTML = buttons.map((b, i) => `<button data-i="${i}" class="${b.style || ''}">${esc(b.label)}</button>`).join('');
    $('sheet').hidden = false;
    $('sheet').onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b && e.target !== $('sheet')) return;
      $('sheet').hidden = true;
      resolve(b ? buttons[Number(b.dataset.i)].value : null);
    };
  });
}

let toastTimer = null;
export function toast(text, ms = 2200) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

// Segmented control helper: options [{value, label}], returns setter.
export function segmented(el, options, value, onChange) {
  el.innerHTML = options.map((o) => `<button data-v="${esc(o.value)}">${esc(o.label)}</button>`).join('');
  const mark = (v) => { for (const b of el.children) b.classList.toggle('on', b.dataset.v === String(v)); };
  mark(value);
  el.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    mark(b.dataset.v);
    onChange(b.dataset.v);
  };
  return mark;
}

// Keep the screen on during games.
export async function keepAwake() {
  try { await navigator.wakeLock?.request('screen'); } catch { /* not allowed */ }
}
