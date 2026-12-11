// Page navigation, bottom sheets and toasts.
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const showHandlers = {};
const hideHandlers = {};
let current = null;
let lastTab = 'tab-play';

export const currentPage = () => current;
export const onShow = (id, fn) => { showHandlers[id] = fn; };
export const onHide = (id, fn) => { hideHandlers[id] = fn; };

export function go(id) {
  const target = $(id);
  if (!target) return;
  if (current && current !== id) hideHandlers[current]?.();
  for (const el of document.querySelectorAll('.page')) el.hidden = el.id !== id;
  const isTab = target.classList.contains('tab');
  if (isTab) lastTab = id;
  document.body.classList.toggle('in-tab', isTab);
  document.body.classList.toggle('in-game', target.classList.contains('game'));
  $('tabbar').hidden = !isTab;
  for (const b of document.querySelectorAll('#tabbar [data-tab]')) b.classList.toggle('on', b.dataset.tab === lastTab);
  current = id;
  window.scrollTo?.(0, 0);
  showHandlers[id]?.();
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
