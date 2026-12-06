// audio.js — tiny WebAudio blips for clicks, pickups and the bell.
// Fully guarded: with no AudioContext (headless runs) every call is a no-op.

let context = null;

function ensureContext() {
  if (context) return context;
  try {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type = "sine", gainValue = 0.06, delay = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds);
  } catch {
    // Sound is decoration; never let it break the game.
  }
}

export function blipClick() {
  tone(620, 0.07, "triangle", 0.05);
}

export function blipPickup() {
  tone(523, 0.09, "sine", 0.06);
  tone(784, 0.12, "sine", 0.06, 0.08);
}

export function blipBell() {
  tone(196, 1.4, "sine", 0.12);
  tone(392, 1.0, "sine", 0.05, 0.02);
  tone(587, 0.7, "sine", 0.03, 0.04);
}

export function blipWrong() {
  tone(180, 0.12, "square", 0.03);
}
