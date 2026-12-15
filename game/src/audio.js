// Procedural WebAudio sounds: no audio files, nothing fetched.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playFound() {
  tone(880, 0, 0.18, 'sine', 0.14);
  tone(1318.5, 0.09, 0.28, 'sine', 0.12);
}
export function playWrong() {
  tone(160, 0, 0.22, 'sawtooth', 0.07);
  tone(120, 0.05, 0.24, 'sawtooth', 0.06);
}
export function playHint() {
  tone(1046.5, 0, 0.16, 'triangle', 0.1);
  tone(1568, 0.12, 0.22, 'triangle', 0.09);
}
export function playClick() { tone(660, 0, 0.08, 'triangle', 0.07); }
export function playFanfare() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone(f, i * 0.13, 0.42, 'triangle', 0.13));
}
