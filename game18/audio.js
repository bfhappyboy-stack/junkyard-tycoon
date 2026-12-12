// Tiny WebAudio synth for SFX. Unlocked on first user gesture (iOS requirement).
let ctx = null, master = null, sfxBus = null, ambBus = null;
// muted: everything off. ambient: the yard background loop (wind + distant clanks), separate from effects.
// haptics: short vibrations where the browser supports navigator.vibrate (Android Chrome; iPhone Safari has no web vibration).
export const audio = { muted: false, ambient: true, haptics: true, chime: true };

function wake() { if (!ctx || ctx.state === 'closed') return; try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!audio.muted) wake(); });
    // 2026-12-06 eve: iPhone Safari puts the context in 'interrupted' after a call, Siri or an app switch, and a resume() outside a
    // user gesture can fail. Retry on every tap end (touchend counts as a gesture on iOS, pointerdown doesn't always) and on statechange.
    ctx.onstatechange = () => { if (ctx.state !== 'running' && !document.hidden && !audio.muted) wake(); };
    const kick = () => { if (ctx && ctx.state !== 'running' && !document.hidden && !audio.muted) wake(); };
    window.addEventListener('pointerup', kick, { passive: true }); window.addEventListener('touchend', kick, { passive: true });
  }
  if (ctx.state !== 'running' && !document.hidden && !audio.muted) wake();
  startAmbient();
}
export const audioState = () => ({ ctx: ctx ? ctx.state : 'none', amb: !!ambSrc, ambGain: ambBus ? +ambBus.gain.value.toFixed(3) : 0, plays: playCount });
let playCount = 0;

function tone(freq, dur, { type = 'sine', vol = 0.5, slide = 0, delay = 0, bus } = {}) {
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02); playCount++;
}
// one shared second of white noise, reused for every noise burst (no per-hit buffer allocation)
let noiseBuf = null;
function getNoise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function noise(dur, vol = 0.3, delay = 0, { type = 'lowpass', freq = 900, q = 0.7, bus } = {}) {
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = getNoise();
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02); playCount++;
}

// ---- ambient yard loop: soft wind (filtered noise with a slow swell) plus the odd distant clank or gull.
// Windier the higher you climb. Very quiet, and it can be turned off on its own (🔊 → 🔉).
let ambSrc = null, ambFilter = null, ambLevel = 0.5, ambT = 0;
function startAmbient() {
  if (!ctx || ambSrc) return;
  ambSrc = ctx.createBufferSource(); ambSrc.buffer = getNoise(); ambSrc.loop = true;
  ambFilter = ctx.createBiquadFilter(); ambFilter.type = 'lowpass'; ambFilter.frequency.value = 380; ambFilter.Q.value = 0.4;
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.09; lfoG.gain.value = 160;
  lfo.connect(lfoG); lfoG.connect(ambFilter.frequency); lfo.start();
  const g = ctx.createGain(); g.gain.value = 0.22;
  ambSrc.connect(ambFilter); ambFilter.connect(g); g.connect(ambBus); ambSrc.start();
  setAmbientGain();
}
function setAmbientGain() {
  if (!ambBus) return;
  const v = audio.muted || !audio.ambient ? 0 : 0.18 + 0.32 * ambLevel;
  ambBus.gain.setTargetAtTime(v, ctx.currentTime, 0.6);
}
// called every frame-ish: k = area index (-1 hub). Higher terraces are windier; occasional distant yard sounds.
export function ambientTick(dt, k) {
  if (!ctx || !ambSrc) return;
  const lv = Math.max(0, Math.min(1, (k + 1) / 7));
  if (Math.abs(lv - ambLevel) > 0.01) { ambLevel += (lv - ambLevel) * Math.min(1, dt * 0.5); ambFilter.frequency.value = 300 + 260 * ambLevel; setAmbientGain(); }
  ambT -= dt;
  if (ambT > 0) return;
  ambT = 5 + Math.random() * 9;
  if (audio.muted || !audio.ambient) return;
  const r = Math.random();
  if (r < 0.45) { // distant metal clank
    const f = 180 + Math.random() * 220; tone(f, 0.5, { type: 'triangle', vol: 0.05, bus: ambBus }); tone(f * 2.76, 0.35, { type: 'sine', vol: 0.03, delay: 0.01, bus: ambBus });
  } else if (r < 0.75) { // gull
    const f = 1500 + Math.random() * 400; tone(f, 0.22, { type: 'sine', vol: 0.035, slide: 0.7, bus: ambBus }); tone(f * 0.95, 0.25, { type: 'sine', vol: 0.03, slide: 0.65, delay: 0.28, bus: ambBus });
  } else noise(1.2, 0.05, 0, { type: 'bandpass', freq: 220, q: 1.2, bus: ambBus }); // far-off rumble
}
export function setAudioPrefs({ muted, ambient, haptics, chime }) {
  if (chime != null) audio.chime = !!chime;
  if (muted != null) audio.muted = !!muted;
  if (ambient != null) audio.ambient = !!ambient;
  if (haptics != null) audio.haptics = !!haptics;
  if (ctx) { if (audio.muted) ctx.suspend(); else if (!document.hidden) ctx.resume(); }
  setAmbientGain();
}

// ---- haptics: Android/Chrome only (navigator.vibrate). iPhone Safari blocks scripted haptics, so this is a no-op there.
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
const HAPTIC = { light: 8, pick: 10, buy: [12, 30, 18], heavy: [30, 40, 60], error: [25, 40, 25], full: [15, 30, 15], rare: [10, 40, 10, 40, 30] };
export let hapticCount = 0;
export function haptic(kind) {
  if (!audio.haptics || !canVibrate()) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // before the first tap Chrome blocks it and logs a console error
  try { navigator.vibrate(HAPTIC[kind] || 10); hapticCount++; } catch (e) { /* ignored */ }
}

let combo = 0, lastPick = 0, lastLand = -1e9;
export const sfx = {
  pickup(rare) {
    haptic(rare ? 'rare' : 'pick');
    const now = performance.now();
    combo = now - lastPick < 900 ? Math.min(combo + 1, 12) : 0; lastPick = now;
    tone(440 * Math.pow(1.06, combo), 0.09, { type: 'triangle', vol: 0.35, slide: 1.5 });
    if (rare) [0, 0.08, 0.16].forEach((d, i) => tone(1046 * (1 + i * 0.26), 0.25, { type: 'sine', vol: 0.3, delay: d }));
  },
  // 2026-12-08 am: the toss landing was a 470 Hz low-passed thud, ~30 dB under the cash chime in the band an iPhone speaker plays
  // (inaudible on a phone). It now has a short mid "clack" (bandpass ~1–1.6 kHz) on top of the low body, so a phone plays it,
  // still ~15 dB under the cash chime. Heavier = lower and a bit longer. A dumped pack lands in a burst: at most one every 45 ms.
  land(w = 1) {
    const now = performance.now(); if (now - lastLand < 45) return; lastLand = now;
    const h = Math.min(w, 6);
    noise(0.06 + 0.02 * h, 0.05 + 0.025 * h, 0, { type: 'lowpass', freq: 520 - 40 * h });
    noise(0.035 + 0.006 * h, 0.42, 0, { type: 'bandpass', freq: 1650 - 110 * h + Math.random() * 160, q: 1.4 });
    tone(330 - 28 * h, 0.06 + 0.01 * h, { type: 'triangle', vol: 0.14, slide: 0.7 });
    if (w >= 3) tone(95, 0.12, { type: 'sine', vol: 0.18, slide: 0.6 });
  },
  sell(i) { tone(880 + (i % 8) * 70, 0.07, { type: 'square', vol: 0.12 }); },
  cash() { tone(1318, 0.12, { type: 'triangle', vol: 0.3 }); tone(1760, 0.2, { type: 'triangle', vol: 0.3, delay: 0.08 }); },
  buy() { haptic('buy'); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.3, delay: i * 0.05 })); },
  error() { haptic('error'); tone(180, 0.18, { type: 'sawtooth', vol: 0.15, slide: 0.7 }); },
  full() { haptic('full'); tone(300, 0.12, { type: 'square', vol: 0.12 }); tone(220, 0.16, { type: 'square', vol: 0.12, delay: 0.1 }); },
  blast() { haptic('heavy'); noise(0.5, 0.5); tone(120, 0.5, { type: 'sine', vol: 0.5, slide: 0.3 }); },
  levelup() { haptic('heavy'); [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.3, delay: i * 0.07 })); },
  star() { [1175, 1568].forEach((f, i) => tone(f, 0.16, { type: 'sine', vol: 0.22, delay: i * 0.07 })); },
  claim() { [659, 784, 988, 1318, 1568].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.28, delay: i * 0.055 })); tone(2093, 0.3, { type: 'sine', vol: 0.18, delay: 0.3 }); },
  medal() { haptic('rare'); [523, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.3, delay: i * 0.09 })); [1318, 1568, 2093].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.2, delay: 0.3 + i * 0.07 })); noise(0.25, 0.05, 0.3, { type: 'bandpass', freq: 5000, q: 1 }); },
  bell() { if (!audio.chime) return; audio.bells = (audio.bells || 0) + 1; [1568, 2093].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.18, delay: i * 0.12 })); },
  stamp() { haptic('heavy'); noise(0.12, 0.6, 0, { type: 'lowpass', freq: 400 }); tone(90, 0.25, { type: 'sine', vol: 0.55, slide: 0.5 });
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.24, delay: 0.25 + i * 0.03 })); [1318, 1568].forEach((f, i) => tone(f, 0.4, { type: 'sine', vol: 0.16, delay: 0.55 + i * 0.1 })); },
  tap() { tone(660, 0.04, { type: 'sine', vol: 0.15 }); },
  // a station finished one item: a soft mechanical clunk + ding; the refinery adds a molten shimmer
  craft() { noise(0.08, 0.12, 0, { freq: 700 }); tone(1046, 0.1, { type: 'triangle', vol: 0.1, delay: 0.05 }); },
  refine() { noise(0.35, 0.08, 0, { type: 'bandpass', freq: 2400, q: 2 }); [784, 1175, 1568].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.12, delay: 0.06 + i * 0.06 })); },
  // per-tool hit sounds while you work (called on a beat by the game; returns the seconds until the next hit)
  work(kind, heavy) {
    switch (kind) {
      case 'shovel': noise(0.12, 0.28, 0, { freq: 500 }); tone(140, 0.08, { type: 'sine', vol: 0.18, slide: 0.6 }); return 0.42;
      case 'vacuum': noise(0.34, 0.08, 0, { type: 'bandpass', freq: 1800 + Math.random() * 600, q: 0.8 }); return 0.3;
      case 'digger': case 'bulldozer': tone(kind === 'digger' ? 62 : 52, 0.36, { type: 'sawtooth', vol: 0.09 }); noise(0.18, 0.16, 0.05, { freq: 350 }); return 0.34;
      case 'hazmat': noise(0.3, 0.1, 0, { type: 'highpass', freq: 3200 }); return 0.36;
      case 'magnet': tone(110, 0.32, { type: 'sine', vol: 0.12 }); tone(220.5, 0.32, { type: 'sine', vol: 0.05 }); return 0.3;
      case 'jackhammer': for (let i = 0; i < 4; i++) noise(0.03, 0.22, i * 0.045, { type: 'bandpass', freq: 1400, q: 1.5 }); return 0.2;
      case 'torch': noise(0.24, 0.09, 0, { type: 'highpass', freq: 4500 }); if (Math.random() < 0.5) tone(2600 + Math.random() * 900, 0.03, { type: 'square', vol: 0.03, delay: 0.08 }); return 0.22;
      case 'hand': // tugging at a wall or lifting something heavy by hand
        noise(0.1, heavy ? 0.16 : 0.09, 0, { freq: heavy ? 380 : 650 }); return heavy ? 0.55 : 0.6;
      default: return 0.5;
    }
  },
};
