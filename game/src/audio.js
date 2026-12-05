// Tiny WebAudio synth: no audio files, everything is oscillator blips.
// Created lazily on first user gesture; M toggles mute. Silent in shot mode.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.08, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, "triangle", 0.05),
  travel: () => { tone(220, 0.35, "sawtooth", 0.04); tone(440, 0.35, "sawtooth", 0.03, 0.08); },
  slingshot: () => { tone(330, 0.2, "sine", 0.07); tone(660, 0.25, "sine", 0.07, 0.12); tone(990, 0.3, "sine", 0.06, 0.24); },
  scan: () => { tone(880, 0.12, "sine", 0.06); tone(1174, 0.18, "sine", 0.06, 0.1); },
  mine: () => { tone(140, 0.15, "square", 0.05); tone(210, 0.12, "square", 0.04, 0.09); },
  buy: () => { tone(784, 0.1, "triangle", 0.07); tone(1046, 0.16, "triangle", 0.07, 0.09); },
  alarm: () => { tone(520, 0.16, "square", 0.05); tone(392, 0.2, "square", 0.05, 0.16); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.07, i * 0.16)),
};
