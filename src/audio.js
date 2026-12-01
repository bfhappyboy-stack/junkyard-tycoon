// Tiny WebAudio synth for SFX. Unlocked on first user gesture (iOS requirement).
let ctx = null, master = null;
export const audio = { muted: false };

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, { type = 'sine', vol = 0.5, slide = 0, delay = 0 } = {}) {
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.3, delay = 0) {
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

let combo = 0, lastPick = 0;
export const sfx = {
  pickup(rare) {
    const now = performance.now();
    combo = now - lastPick < 900 ? Math.min(combo + 1, 12) : 0; lastPick = now;
    tone(440 * Math.pow(1.06, combo), 0.09, { type: 'triangle', vol: 0.35, slide: 1.5 });
    if (rare) [0, 0.08, 0.16].forEach((d, i) => tone(1046 * (1 + i * 0.26), 0.25, { type: 'sine', vol: 0.3, delay: d }));
  },
  sell(i) { tone(880 + (i % 8) * 70, 0.07, { type: 'square', vol: 0.12 }); },
  cash() { tone(1318, 0.12, { type: 'triangle', vol: 0.3 }); tone(1760, 0.2, { type: 'triangle', vol: 0.3, delay: 0.08 }); },
  buy() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.3, delay: i * 0.05 })); },
  error() { tone(180, 0.18, { type: 'sawtooth', vol: 0.15, slide: 0.7 }); },
  full() { tone(300, 0.12, { type: 'square', vol: 0.12 }); tone(220, 0.16, { type: 'square', vol: 0.12, delay: 0.1 }); },
  blast() { noise(0.5, 0.5); tone(120, 0.5, { type: 'sine', vol: 0.5, slide: 0.3 }); },
  levelup() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.3, delay: i * 0.07 })); },
  star() { [1175, 1568].forEach((f, i) => tone(f, 0.16, { type: 'sine', vol: 0.22, delay: i * 0.07 })); },
  claim() { [659, 784, 988, 1318, 1568].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.28, delay: i * 0.055 })); tone(2093, 0.3, { type: 'sine', vol: 0.18, delay: 0.3 }); },
  tap() { tone(660, 0.04, { type: 'sine', vol: 0.15 }); },
};
