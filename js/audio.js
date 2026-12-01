// Sound effects (soft bells and marimba, synthesised) and the mascot's voice.
// The voice plays phrases pre-recorded by tools/voice.mjs; browser speech is
// only a fallback for text that has no recording.
import { clean } from './text.js';

let ctx = null;
let out = null; // master bus: dry + small echo
const cfg = { sound: true, voice: true };
export const audioCfg = cfg;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.9;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    // gentle room: a short feedback echo, mixed quietly
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.11;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    out.connect(lp).connect(ctx.destination);
    lp.connect(delay).connect(damp).connect(fb).connect(delay);
    damp.connect(wet).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// One soft note: a sine with a few decaying overtones (bell / marimba colour).
function note(freq, { when = 0, dur = 0.6, vol = 0.12, partials = [[1, 1]], attack = 0.006, glide = 0 } = {}) {
  if (!cfg.sound) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.01 + when;
  for (const [mult, amp, decay = 1] of partials) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * mult, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * mult * glide, t + dur * 0.6);
    const d = dur * decay;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.05);
  }
}

const MARIMBA = [[1, 1], [4, 0.18, 0.25], [9.9, 0.05, 0.1]];
const BELL = [[1, 1], [2.76, 0.35, 0.5], [5.4, 0.12, 0.25]];
const WOOD = [[1, 1], [2.6, 0.25, 0.3]];

export const sfx = {
  unlock() { ac(); },
  tap() { note(880, { dur: 0.09, vol: 0.08, partials: WOOD }); },
  pop() { note(420, { dur: 0.16, vol: 0.13, glide: 2.2, attack: 0.01 }); },
  nope() { note(330, { dur: 0.22, vol: 0.09, partials: MARIMBA }); note(262, { when: 0.13, dur: 0.3, vol: 0.09, partials: MARIMBA }); },
  fill() { note(392, { dur: 0.35, vol: 0.1, glide: 1.5, attack: 0.02 }); },
  star(i = 0) { note([1047, 1319, 1568][i % 3], { when: i * 0.16, dur: 0.9, vol: 0.08, partials: BELL }); },
  step() { [523, 659, 784].forEach((f, i) => note(f, { when: i * 0.09, dur: 0.5, vol: 0.1, partials: MARIMBA })); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => note(f, { when: i * 0.12, dur: 0.6, vol: 0.1, partials: MARIMBA }));
    [1047, 1319, 1568, 2093].forEach((f, i) => note(f, { when: 0.55 + i * 0.07, dur: 1.4, vol: 0.06, partials: BELL }));
  },
};

// ---- voice ----
const listeners = new Set();
const emit = (on) => listeners.forEach((fn) => fn(on));
export const onTalk = (fn) => listeners.add(fn);

let manifest = {};
fetch('audio/manifest.json').then((r) => (r.ok ? r.json() : {})).then((m) => { manifest = m; }).catch(() => {});

const buffers = new Map(); // file -> Promise<AudioBuffer>
function buffer(file) {
  if (!buffers.has(file)) {
    const c = ac();
    buffers.set(file, fetch(`audio/${file}`)
      .then((r) => r.arrayBuffer())
      .then((b) => new Promise((res, rej) => c.decodeAudioData(b, res, rej))));
  }
  return buffers.get(file);
}

export const hasRecording = (text) => !!manifest[clean(text)];

// Warm the cache so the next phrases start without a gap.
export function preload(texts) {
  if (!ctx) return;
  texts.forEach((t) => { const f = manifest[clean(t)]; if (f) buffer(f).catch(() => {}); });
}

const queue = [];
let playing = null; // { stop() }
let gen = 0;

export function speak(text, { queue: add = false } = {}) {
  if (!cfg.voice || !text) return;
  if (!add) stopSpeak(false);
  queue.push(clean(text));
  if (!playing) next(gen);
}

async function next(g) {
  if (g !== gen) return;
  const text = queue.shift();
  if (text === undefined) { playing = null; emit(false); return; }
  playing = { stop() {} };
  emit(true);
  const file = manifest[text];
  try {
    if (file) await playFile(file, g);
    else await tts(text, g);
  } catch { /* skip a broken clip */ }
  if (g === gen) next(g);
}

async function playFile(file, g) {
  const c = ac();
  const buf = await buffer(file);
  if (g !== gen) return;
  await new Promise((resolve) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.onended = resolve;
    playing = { stop() { try { src.stop(); } catch { /* already stopped */ } resolve(); } };
    src.start();
  });
}

let ruVoice = null;
if ('speechSynthesis' in window) {
  const pickVoice = () => {
    const vs = speechSynthesis.getVoices();
    ruVoice = vs.find((v) => v.lang === 'ru-RU' && /Milena|Google/i.test(v.name)) || vs.find((v) => v.lang?.toLowerCase().startsWith('ru')) || null;
  };
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

function tts(text, g) {
  if (!('speechSynthesis' in window)) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    if (ruVoice) u.voice = ruVoice;
    u.rate = 0.95;
    u.onend = u.onerror = resolve;
    playing = { stop() { speechSynthesis.cancel(); resolve(); } };
    if (g === gen) speechSynthesis.speak(u); else resolve();
  });
}

export function stopSpeak(notify = true) {
  gen++;
  queue.length = 0;
  const p = playing;
  playing = null;
  p?.stop();
  if (notify) emit(false);
}
