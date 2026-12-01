import { SAVE_KEY, ZONES, ITEM_TYPES, CERT_SHOP } from './config.js';

// Save format history (the localStorage key stays 'junkyard-save-v1' for every version so
// existing players keep their progress; the `v` field inside the JSON is the real version):
//   v1 (2026-11-30): first build.
//   v2 (2026-12-01): prestige (certs, prestiges, runEarned, bestRunEarned) and per-zone
//                    helper bots (botZones[i] = zone index bot i works in).
//   v3 (2026-12-01 pm): Collection Book (found{type: count}, bookSeen), lifetime stats
//                    {sold, rares, blasts}, goal chain progress (goal{n, base, gen, ready}),
//                    4th zone (zone arrays grow to ZONES.length; sanitize pads them).
//   v4 (2026-12-01 eve): Certificate Shop: cshop{perkId: level}, cosm{id: equipped}, certsEarned
//                    (lifetime certificates; `certs` is now the UNSPENT balance), certsSpent.
export const SAVE_VERSION = 4;

export function defaultState() {
  return {
    v: SAVE_VERSION, cash: 0, totalEarned: 0, lifetimeItems: 0,
    up: {}, zones: ZONES.map((_, i) => i === 0), zoneCleared: ZONES.map(() => 0),
    pack: [], lastSeen: 0, muted: false, firstSell: false, firstBuy: false, pos: null,
    // v2
    certs: 0, prestiges: 0, runEarned: 0, bestRunEarned: 0, botZones: [], seenPrestige: false,
    // v3
    found: {}, bookSeen: 0, stats: { sold: 0, rares: 0, blasts: 0 },
    goal: { n: 0, base: 0, gen: null, skipTut: false },
    // v4
    cshop: {}, cosm: {}, certsEarned: 0, certsSpent: 0,
  };
}

// Upgrade any older save object to the current shape. Pure function (exported for tests).
export function migrate(s) {
  s = { ...s };
  const from = +s.v || 1;
  if (from < 2) {
    // v1 had no prestige, so everything earned so far belongs to the current run.
    s.certs = 0; s.prestiges = 0;
    s.runEarned = +s.totalEarned || 0;
    s.bestRunEarned = 0;
    // v1 bots followed the player; park them all in the best unlocked zone.
    let best = 0; (s.zones || []).forEach((open, i) => { if (open && i < ZONES.length) best = i; });
    s.botZones = Array.from({ length: (s.up && s.up.helper) || 0 }, () => best);
  }
  if (from < 3) {
    // Nothing was tracked per item before v3, so the book starts empty and fills as you play.
    s.found = {}; s.bookSeen = 0;
    s.stats = { sold: 0, rares: 0, blasts: 0 };
    // Players who already know the ropes skip the tutorial goals (and any goal already met).
    s.goal = { n: 0, base: 0, gen: null, skipTut: (+s.lifetimeItems || 0) >= 50 };
  }
  if (from < 4) {
    // Every certificate owned so far was earned and never spent.
    s.cshop = {}; s.cosm = {};
    s.certsEarned = +s.certs || 0; s.certsSpent = 0;
  }
  s.v = SAVE_VERSION;
  return s;
}

export function sanitize(s) {
  const d = defaultState();
  const out = { ...d, ...s, up: { ...(s.up || {}) } };
  out.zones = d.zones.map((v, i) => !!(s.zones && s.zones[i]) || v);
  out.zoneCleared = d.zoneCleared.map((v, i) => (s.zoneCleared && +s.zoneCleared[i]) || 0);
  if (!Array.isArray(out.pack)) out.pack = [];
  out.pack = out.pack.filter(t => typeof t === 'string' && ITEM_TYPES[t]);
  const f = {}; if (s.found && typeof s.found === 'object') for (const k in s.found) if (ITEM_TYPES[k] && +s.found[k] > 0) f[k] = Math.floor(+s.found[k]);
  out.found = f;
  out.stats = { ...d.stats }; if (s.stats) for (const k in d.stats) if (isFinite(s.stats[k]) && s.stats[k] > 0) out.stats[k] = +s.stats[k];
  const g = s.goal && typeof s.goal === 'object' ? s.goal : {};
  out.goal = { n: Number.isInteger(g.n) && g.n >= 0 ? g.n : 0, base: isFinite(g.base) ? +g.base : 0, gen: g.gen && typeof g.gen === 'object' ? g.gen : null, skipTut: !!g.skipTut };
  if (!isFinite(out.bookSeen) || out.bookSeen < 0) out.bookSeen = 0;
  const cs = {}; if (s.cshop && typeof s.cshop === 'object') for (const p of CERT_SHOP) { const L = Math.floor(+s.cshop[p.id] || 0); if (L > 0) cs[p.id] = Math.min(L, p.max); }
  out.cshop = cs;
  const cm = {}; if (s.cosm && typeof s.cosm === 'object') for (const p of CERT_SHOP) if (p.once && cs[p.id] && s.cosm[p.id]) cm[p.id] = true;
  out.cosm = cm;
  for (const k of ['cash', 'totalEarned', 'runEarned', 'bestRunEarned', 'certs', 'prestiges', 'lifetimeItems', 'certsEarned', 'certsSpent']) {
    if (!isFinite(out[k]) || out[k] < 0) out[k] = 0;
  }
  out.certs = Math.floor(out.certs);
  if (out.certsEarned < out.certs + out.certsSpent) out.certsEarned = out.certs + out.certsSpent;
  // one bot entry per Helper Bot level, each pointing at an unlocked zone
  const n = out.up.helper || 0;
  let best = 0; out.zones.forEach((o, i) => { if (o) best = i; });
  const bz = Array.isArray(out.botZones) ? out.botZones.slice(0, n) : [];
  while (bz.length < n) bz.push(best);
  out.botZones = bz.map(z => (Number.isInteger(z) && out.zones[z] ? z : best));
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    return sanitize(migrate(JSON.parse(raw)));
  } catch (e) { return defaultState(); }
}
let disabled = false;
export function saveState(s) {
  if (disabled) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* private mode / quota */ }
}
export function resetState() { disabled = true; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
export function freezeSaves() { disabled = true; } // debug/test hook
