// Small synthesized sounds, so nothing needs downloading.
import { prefs } from './settings.js';

let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.18, when = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const SOUNDS = {
  move: () => { tone(220, 0.08, 'triangle', 0.25); },
  capture: () => { tone(160, 0.1, 'square', 0.12); tone(110, 0.12, 'triangle', 0.2, 0.03); },
  check: () => { tone(660, 0.12, 'triangle', 0.15); tone(880, 0.14, 'triangle', 0.12, 0.08); },
  good: () => { tone(523, 0.12, 'sine', 0.18); tone(659, 0.12, 'sine', 0.18, 0.1); tone(784, 0.2, 'sine', 0.18, 0.2); },
  bad: () => { tone(220, 0.18, 'sawtooth', 0.08); tone(180, 0.22, 'sawtooth', 0.08, 0.12); },
  end: () => { tone(392, 0.2, 'sine', 0.18); tone(523, 0.3, 'sine', 0.18, 0.18); },
};

export function play(name) {
  if (!prefs.sound) return;
  try { SOUNDS[name]?.(); } catch { /* audio not allowed */ }
}

// For a chess.js move object.
export function playMove(m, chess) {
  if (chess?.isCheck?.()) play('check');
  else if (m?.captured) play('capture');
  else play('move');
}
