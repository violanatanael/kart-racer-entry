// Synthesized sound: engine hum that follows speed, item chimes, a crack
// for the lightning. No audio files, nothing to download.

let ctx = null;
let engine = null;
let engineGain = null;
let muted = false;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (engineGain) engineGain.gain.value = 0;
  return muted;
}

export function engineSound(speedRatio, boosting) {
  if (!ctx || !engine || muted) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(52 + speedRatio * 165 + (boosting ? 38 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(0.018 + speedRatio * 0.035, t, 0.09);
}

function tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export const sfx = {
  pickup: () => { tone(880, 0.14, 'triangle', 0.14); setTimeout(() => tone(1320, 0.18, 'triangle', 0.14), 70); },
  use: () => tone(520, 0.22, 'square', 0.07, 1040),
  boost: () => tone(220, 0.5, 'sawtooth', 0.1, 880),
  spin: () => tone(700, 0.55, 'triangle', 0.13, 140),
  lightning: () => { tone(1800, 0.3, 'sawtooth', 0.12, 120); tone(90, 0.6, 'triangle', 0.18, 45); },
  count: () => tone(440, 0.16, 'square', 0.09),
  go: () => tone(880, 0.42, 'square', 0.11),
  lap: () => { tone(660, 0.15, 'triangle', 0.13); setTimeout(() => tone(990, 0.22, 'triangle', 0.13), 110); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.14), i * 140)),
};
