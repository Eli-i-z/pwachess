// Small synthesized sounds, so nothing needs downloading. Several packs to pick from in Settings.
import { prefs } from './settings.js';

let ctx = null;
let master = null;
let noiseBuf = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  master.gain.value = Math.max(0, Math.min(1, prefs.volume ?? 0.8));
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.18, when = 0, slideTo = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// A short burst of filtered noise: knocks, clacks and taps.
function noise(dur, freq, q = 1, gain = 0.4, when = 0) {
  const a = audio();
  if (!a) return;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime + when;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// A bell-like note: a sine with a quieter overtone.
const bell = (f, dur = 0.5, gain = 0.14, when = 0) => { tone(f, dur, 'sine', gain, when); tone(f * 2.76, dur * 0.5, 'sine', gain * 0.3, when); };

export const SOUND_PACKS = [
  { id: 'classic', name: 'Classic', sounds: {
    move: () => tone(220, 0.08, 'triangle', 0.25),
    capture: () => { tone(160, 0.1, 'square', 0.12); tone(110, 0.12, 'triangle', 0.2, 0.03); },
    check: () => { tone(660, 0.12, 'triangle', 0.15); tone(880, 0.14, 'triangle', 0.12, 0.08); },
    castle: () => { tone(220, 0.08, 'triangle', 0.25); tone(247, 0.08, 'triangle', 0.22, 0.09); },
    promote: () => { tone(523, 0.1, 'triangle', 0.16); tone(784, 0.18, 'triangle', 0.16, 0.08); },
    good: () => { tone(523, 0.12, 'sine', 0.18); tone(659, 0.12, 'sine', 0.18, 0.1); tone(784, 0.2, 'sine', 0.18, 0.2); },
    bad: () => { tone(220, 0.18, 'sawtooth', 0.08); tone(180, 0.22, 'sawtooth', 0.08, 0.12); },
    end: () => { tone(392, 0.2, 'sine', 0.18); tone(523, 0.3, 'sine', 0.18, 0.18); },
    low: () => tone(1000, 0.04, 'square', 0.05),
  } },
  { id: 'wood', name: 'Wooden board', sounds: {
    move: () => { noise(0.06, 1800, 6, 0.9); tone(180, 0.05, 'sine', 0.12); },
    capture: () => { noise(0.05, 1500, 5, 0.9); noise(0.08, 900, 4, 0.8, 0.05); tone(140, 0.07, 'sine', 0.14, 0.05); },
    check: () => { noise(0.06, 2200, 6, 0.9); tone(740, 0.15, 'triangle', 0.1, 0.04); },
    castle: () => { noise(0.05, 1800, 6, 0.8); noise(0.05, 1600, 6, 0.8, 0.11); },
    promote: () => { noise(0.06, 1800, 6, 0.8); bell(880, 0.4, 0.1, 0.05); },
    good: () => { bell(660, 0.4); bell(880, 0.5, 0.12, 0.12); },
    bad: () => { noise(0.12, 400, 2, 0.6); tone(150, 0.18, 'sine', 0.12); },
    end: () => { noise(0.07, 1200, 5, 0.8); noise(0.07, 1200, 5, 0.6, 0.15); bell(523, 0.6, 0.1, 0.3); },
    low: () => noise(0.03, 3000, 8, 0.4),
  } },
  { id: 'soft', name: 'Soft', sounds: {
    move: () => tone(392, 0.12, 'sine', 0.1),
    capture: () => { tone(330, 0.14, 'sine', 0.12); tone(262, 0.16, 'sine', 0.1, 0.05); },
    check: () => { tone(523, 0.16, 'sine', 0.1); tone(659, 0.18, 'sine', 0.08, 0.08); },
    castle: () => { tone(392, 0.1, 'sine', 0.09); tone(440, 0.12, 'sine', 0.09, 0.1); },
    promote: () => { tone(523, 0.15, 'sine', 0.1); tone(784, 0.25, 'sine', 0.1, 0.1); },
    good: () => { tone(587, 0.2, 'sine', 0.1); tone(880, 0.3, 'sine', 0.1, 0.12); },
    bad: () => tone(247, 0.3, 'sine', 0.1, 0, 196),
    end: () => { tone(440, 0.3, 'sine', 0.1); tone(587, 0.4, 'sine', 0.1, 0.2); },
    low: () => tone(880, 0.05, 'sine', 0.05),
  } },
  { id: 'retro', name: 'Retro 8-bit', sounds: {
    move: () => tone(440, 0.05, 'square', 0.07),
    capture: () => { tone(330, 0.05, 'square', 0.08); tone(165, 0.08, 'square', 0.08, 0.05); },
    check: () => { tone(880, 0.05, 'square', 0.07); tone(1175, 0.06, 'square', 0.07, 0.06); tone(880, 0.05, 'square', 0.07, 0.12); },
    castle: () => { tone(440, 0.05, 'square', 0.07); tone(554, 0.05, 'square', 0.07, 0.06); },
    promote: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.06, 'square', 0.07, i * 0.06)),
    good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.08, 'square', 0.07, i * 0.07)),
    bad: () => tone(300, 0.3, 'square', 0.07, 0, 90),
    end: () => [784, 659, 523, 392, 523].forEach((f, i) => tone(f, 0.1, 'square', 0.07, i * 0.1)),
    low: () => tone(1500, 0.03, 'square', 0.04),
  } },
  { id: 'chime', name: 'Chimes', sounds: {
    move: () => bell(784, 0.35, 0.09),
    capture: () => { bell(587, 0.4, 0.1); bell(440, 0.5, 0.08, 0.06); },
    check: () => { bell(988, 0.4, 0.1); bell(1319, 0.5, 0.08, 0.08); },
    castle: () => { bell(784, 0.3, 0.08); bell(880, 0.35, 0.08, 0.1); },
    promote: () => { bell(1047, 0.4, 0.09); bell(1568, 0.6, 0.08, 0.1); },
    good: () => [659, 784, 1047].forEach((f, i) => bell(f, 0.5, 0.09, i * 0.1)),
    bad: () => { bell(370, 0.5, 0.09); bell(349, 0.6, 0.08, 0.12); },
    end: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, 0.7, 0.08, i * 0.12)),
    low: () => bell(1760, 0.1, 0.04),
  } },
  { id: 'scifi', name: 'Sci-fi', sounds: {
    move: () => tone(300, 0.09, 'sine', 0.14, 0, 600),
    capture: () => { tone(900, 0.12, 'sawtooth', 0.06, 0, 120); noise(0.1, 600, 1, 0.3); },
    check: () => { tone(500, 0.1, 'triangle', 0.1, 0, 1000); tone(500, 0.1, 'triangle', 0.1, 0.12, 1000); },
    castle: () => { tone(300, 0.08, 'sine', 0.12, 0, 600); tone(400, 0.08, 'sine', 0.12, 0.1, 800); },
    promote: () => tone(200, 0.4, 'triangle', 0.12, 0, 1600),
    good: () => tone(400, 0.35, 'sine', 0.14, 0, 1200),
    bad: () => tone(400, 0.35, 'sawtooth', 0.06, 0, 100),
    end: () => { tone(200, 0.5, 'triangle', 0.12, 0, 800); tone(300, 0.6, 'sine', 0.1, 0.25, 1200); },
    low: () => tone(2000, 0.03, 'sine', 0.06),
  } },
];

const pack = () => SOUND_PACKS.find((p) => p.id === prefs.soundPack) || SOUND_PACKS[0];

export function play(name, force = false) {
  if (!prefs.sound && !force) return;
  try { (pack().sounds[name] || SOUND_PACKS[0].sounds[name])?.(); } catch { /* audio not allowed */ }
}

// Which sound a chess.js move makes.
export function moveSound(m, chess) {
  if (chess?.isCheck?.()) return 'check';
  if (m?.promotion) return 'promote';
  if (m?.flags && /[kq]/.test(m.flags)) return 'castle';
  if (m?.captured) return 'capture';
  return 'move';
}

// For a chess.js move object.
export function playMove(m, chess) {
  play(moveSound(m, chess));
}

// A quick sample of a pack, for Settings.
export function preview() {
  const s = pack().sounds;
  try { s.move(); setTimeout(() => s.capture(), 260); setTimeout(() => s.check(), 560); } catch { /* audio not allowed */ }
}
