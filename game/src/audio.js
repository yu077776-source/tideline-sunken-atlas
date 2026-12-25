// Small synthesized sea: waves, wind, chimes. No files, no network.
import { G } from "./state.js";

let ctx = null, master = null, waveGain = null;

export function startAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = G.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Looping filtered noise reads as surf.
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 520;
    waveGain = ctx.createGain(); waveGain.gain.value = 0.16;
    src.connect(filter).connect(waveGain).connect(master);
    src.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(waveGain.gain); lfo.start();
  } catch { /* silence is also a sea */ }
}

export function setMuted(muted) {
  G.muted = muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function chime(freq = 880, dur = 0.5, vol = 0.16) {
  if (!ctx || G.muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = "sine"; osc.frequency.value = freq;
  const osc2 = ctx.createOscillator(); osc2.type = "sine"; osc2.frequency.value = freq * 2.01;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const gain2 = ctx.createGain(); gain2.gain.value = 0.35;
  osc.connect(gain); osc2.connect(gain2).connect(gain);
  gain.connect(master);
  osc.start(t); osc2.start(t); osc.stop(t + dur); osc2.stop(t + dur);
}

export function thud() {
  if (!ctx || G.muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = "triangle";
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.28, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.26);
}
