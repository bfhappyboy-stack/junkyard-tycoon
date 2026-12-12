import { MEDAL_IDS, OUTFITS } from './record.js';
import { SAVE_KEY, SAVE_VERSION, ITEMS, AREAS, STATIONS, OLD_PERMIT_PRICES, MINI } from './config.js';

// Phase 1 save. New key, so the old (pre-rebuild) save under 'junkyard-save-v1' is left untouched.
//   v1 (2026-12-01 eve): the rebuild. cleared[areaIdx] = list of cleared object ids; loose[] = items lying
//   in the yard that came out of dug/broken objects; belt[] = items riding the conveyor.
//   v2 (2026-12-01 night): Phase 2 (The Summit, area 4). Area arrays grow to AREAS.length (sanitize pads
//   them, so v1 progress in areas 1-3 is kept exactly), phase2Done, and legacySeen/vetGift for the
//   one-off welcome letter to players who still have a pre-rebuild save.
//   v3 (2026-12-01 late): cash permits removed. Refunds any already-paid permit fees, and opens the
//   next area if its wall was already cleared (so a stuck $0 player can walk through).
//   v4 (2026-12-02): Phase 3 adds three areas above the Summit (7 in total). sanitize() pads every area
//   array (areas/blockers/cleared/yp/segs) so money, tools, staff, open areas and belt are all kept.
//   v5 (2026-12-02): prestige. tier 0, no Merit Badges, no perks; everything else is kept.
//   v6 (2026-12-02): mini-game spots. spots {} (per-spot plays/cooldown/discovered) and boosts {} (active timed boosts); progress kept.
//   v7 (2026-12-03 pm): Service Record. record {} (medal id -> play-time earned), outfit 'std', recordSeen. Medals already
//   earned by an old save are awarded silently on first load (one summary toast); nothing else changes.
export function defaultState() {
  return {
    v: SAVE_VERSION, cash: 0, totalEarned: 0,
    tools: {}, shop: {}, staff: {}, stations: {}, beltSpeed: 0, segs: AREAS.map(() => 0),
    areas: AREAS.map((_, i) => i === 0), blockers: AREAS.map(() => false),
    cleared: AREAS.map(() => []), yp: AREAS.map(() => 0), loose: [], pack: [], stock: [], belt: [],
    story: 0, letters: [], phaseDone: false, phase2Done: false, stats: { picked: 0, sold: 0, served: 0, crafted: 0, finds: 0, dug: 0, lost: 0 }, t: 0,
    lastSeen: 0, muted: false, noChime: false, pos: null, legacySeen: false, vetGift: 0, permitRefund: 0, permitRefunded: false,
    // prestige (v5): difficulty tier (0 = first contract), Merit Badges, permanent perks, finished contracts
    tier: 0, badges: 0, perks: {}, prestiges: 0, runs: [], lifeEarned: 0,
    // mini-game spots (v6): spots['k:i'] = { u: plays used, cd: play-time when ready again, seen }, boosts[id] = { m: multiplier, left: seconds }
    spots: {}, boosts: {},
    // Service Record (v7): cosmetic medals + chosen outfit; kept across contracts
    record: {}, outfit: 'std', recordSeen: false,
    // 🏁 Certified Clean (2026-12-06, optional field, still v7): area indices already certified (flag planted, banner shown)
    clean: [],
    // 2026-12-07 eve (optional field, still v7): progress on each area's wall (0..1), so hand-work on a wall survives stepping away and reloads
    wallWork: AREAS.map(() => 0),
    // 2026-12-08 pm (optional field, still v7): part-done big yard objects [[area, object id, work 0..1], ...], so a half-lifted
    // container or half-broken bus survives a reload / iOS throwing the page away (like wallWork for walls)
    objWork: [],
  };
}
export function migrate(s) {
  s = { ...s };
  const from = +s.v || 1;
  if (from < 2) { s.phase2Done = false; } // v1 -> v2: new area arrays are padded by sanitize()
  if (from < 3) {
    // v2 -> v3: refund cash permits already paid; open any area whose wall is already down.
    if (!s.permitRefunded) {
      let refund = 0;
      const areas = s.areas || [];
      for (let k = 1; k < OLD_PERMIT_PRICES.length; k++) if (areas[k]) refund += OLD_PERMIT_PRICES[k];
      s.cash = (isFinite(+s.cash) ? +s.cash : 0) + refund;
      s.permitRefund = refund;
      s.permitRefunded = true;
    }
    if (s.blockers && Array.isArray(s.blockers)) {
      s.areas = Array.isArray(s.areas) ? s.areas.slice() : [];
      for (let k = 1; k < s.blockers.length; k++) if (s.blockers[k]) s.areas[k] = true;
    }
  }
  if (from < 4) { s.migratedV4 = true; } // v3 -> v4: new area arrays are padded by sanitize(); nothing is reset
  if (from < 5) { s.tier = 0; s.badges = 0; s.perks = {}; s.prestiges = 0; s.runs = []; } // v4 -> v5: prestige starts at tier 0
  if (from < 6) { s.spots = {}; s.boosts = {}; } // v5 -> v6: mini-game spots start undiscovered, no boosts
  if (from < 7) { s.record = {}; s.outfit = 'std'; s.recordSeen = false; } // v6 -> v7: Service Record starts empty, checked on load
  s.v = SAVE_VERSION; return s;
}
export function sanitize(s) {
  const d = defaultState();
  const out = { ...d, ...s };
  for (const k of ['tools', 'shop', 'staff', 'stations', 'perks']) out[k] = s[k] && typeof s[k] === 'object' ? { ...s[k] } : {};
  out.stats = { ...d.stats, ...(s.stats || {}) };
  out.areas = d.areas.map((v, i) => !!(s.areas && s.areas[i]) || v);
  out.blockers = d.blockers.map((_, i) => !!(s.blockers && s.blockers[i]));
  out.cleared = d.cleared.map((_, i) => (s.cleared && Array.isArray(s.cleared[i]) ? s.cleared[i].filter(Number.isInteger) : []));
  out.yp = d.yp.map((_, i) => (s.yp && s.yp[i] >= 0 ? Math.floor(s.yp[i]) : 0));
  out.segs = d.segs.map((_, i) => (s.segs && Number.isInteger(s.segs[i]) && s.segs[i] >= 0 ? s.segs[i] : 0));
  out.pack = Array.isArray(s.pack) ? s.pack.filter(t => ITEMS[t]) : [];
  out.loose = Array.isArray(s.loose) ? s.loose.filter(l => l && ITEMS[l.t] && isFinite(l.x) && isFinite(l.z)) : [];
  out.stock = Array.isArray(s.stock) ? s.stock.filter(x => x && isFinite(x.value) && x.name) : [];
  out.belt = Array.isArray(s.belt) ? s.belt.filter(x => x && isFinite(x.s) && isFinite(x.value)) : [];
  out.letters = Array.isArray(s.letters) ? s.letters : [];
  out.phaseDone = !!s.phaseDone; out.phase2Done = !!s.phase2Done; out.legacySeen = !!s.legacySeen; out.permitRefunded = !!s.permitRefunded;
  out.tier = Number.isInteger(s.tier) && s.tier >= 0 ? Math.min(s.tier, 50) : 0;
  out.badges = Number.isInteger(s.badges) && s.badges >= 0 ? s.badges : 0;
  out.prestiges = Number.isInteger(s.prestiges) && s.prestiges >= 0 ? s.prestiges : 0;
  out.runs = Array.isArray(s.runs) ? s.runs.slice(-20) : [];
  out.spots = {};
  if (s.spots && typeof s.spots === 'object') for (const [key, v] of Object.entries(s.spots)) {
    if (!/^\d{1,2}:\d{1,3}$/.test(key) || !v || typeof v !== 'object') continue;
    out.spots[key] = { u: Number.isInteger(v.u) && v.u >= 0 ? Math.min(v.u, MINI.uses) : 0, cd: isFinite(v.cd) && v.cd >= 0 ? +v.cd : 0, seen: v.seen ? 1 : 0 };
  }
  out.boosts = {};
  for (const id of Object.keys(MINI.boosts)) {
    const b = s.boosts && s.boosts[id];
    if (b && isFinite(b.m) && isFinite(b.left) && b.left > 0) out.boosts[id] = { m: Math.min(2, Math.max(1, +b.m)), left: Math.min(MINI.boosts[id].cap, +b.left) };
  }
  out.record = {};
  if (s.record && typeof s.record === 'object') for (const [id, t] of Object.entries(s.record)) if (MEDAL_IDS.has(id) && isFinite(t) && t > 0) out.record[id] = +t;
  out.outfit = OUTFITS.some(o => o.id === s.outfit) ? s.outfit : 'std';
  out.recordSeen = !!s.recordSeen;
  out.clean = Array.isArray(s.clean) ? [...new Set(s.clean.filter(k => Number.isInteger(k) && k >= 0 && k < AREAS.length))] : [];
  out.wallWork = d.wallWork.map((_, i) => { const w = s.wallWork && +s.wallWork[i]; return isFinite(w) && w > 0 ? Math.min(0.999, w) : 0; });
  out.objWork = Array.isArray(s.objWork) ? s.objWork.filter(e => Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 && e[0] < AREAS.length && Number.isInteger(e[1]) && e[1] >= 0 && isFinite(+e[2]) && +e[2] > 0.02)
    .slice(0, 200).map(e => [e[0], e[1], Math.min(0.999, +e[2])]) : [];
  for (const k of ['cash', 'totalEarned', 'beltSpeed', 'story', 't', 'vetGift', 'permitRefund', 'lifeEarned']) if (!isFinite(out[k]) || out[k] < 0) out[k] = 0;
  for (const st of STATIONS) if (out.stations[st.id] != null && !(out.stations[st.id] >= 0)) delete out.stations[st.id];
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
export function freezeSaves() { disabled = true; }

// The pre-rebuild game (zones + prestige) saved under 'junkyard-save-v1'. We never modify or delete it;
// we only read a few numbers for the one-off welcome letter. Returns null if there is no old save.
export const LEGACY_KEY = 'junkyard-save-v1';
export function readLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY); if (!raw) return null;
    const o = JSON.parse(raw) || {};
    const num = v => (isFinite(+v) && +v > 0 ? +v : 0);
    return { earned: num(o.totalEarned), items: num(o.lifetimeItems), prestiges: num(o.prestiges), certs: num(o.certsEarned || o.certs) };
  } catch (e) { return { earned: 0, items: 0, prestiges: 0, certs: 0 }; }
}

// ---- Backup codes (2026-12-03). iPhone Safari may clear a website's storage if it is not used for a while, so the
// player can copy their whole save as a text code (keep it in Notes) and paste it back later. The code is the save
// JSON, deflate-compressed when the browser supports CompressionStream ("JYT2."), else plain UTF-8 ("JYT1."),
// base64url encoded. Restoring keeps the replaced save under BEFORE_RESTORE_KEY, so nothing is ever lost.
export const BACKUP_AT_KEY = 'junkyard-backup-at';
export const BEFORE_RESTORE_KEY = SAVE_KEY + '-before-restore';
const b64e = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
export async function encodeBackup(json) {
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') { try { return 'JYT2.' + b64e(await pipe(raw, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ } }
  return 'JYT1.' + b64e(raw);
}
// Returns { ok, save, why }. save is the raw (un-migrated) object; it must look like a Junkyard yard save.
export async function decodeBackup(code) {
  const c = String(code || '').replace(/\s+/g, '');
  const m = /^JYT([12])\.([A-Za-z0-9_-]+)$/.exec(c);
  if (!m) return { ok: false, why: 'That doesn’t look like a Junkyard backup code (they start with JYT).' };
  let o;
  try {
    let bytes = b64d(m[2]);
    if (m[1] === '2') {
      if (typeof DecompressionStream !== 'function') return { ok: false, why: 'This browser can’t unpack that code. Try updating iOS / your browser.' };
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    o = JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return { ok: false, why: 'The code is damaged or incomplete. Copy the whole code and try again.' }; }
  if (!o || typeof o !== 'object' || !Array.isArray(o.areas) || !isFinite(+o.cash)) return { ok: false, why: 'The code opened, but it isn’t a yard save.' };
  if (+o.v > SAVE_VERSION) return { ok: false, why: 'That code comes from a newer version of the game. Close and reopen the game to update, then try again.' };
  return { ok: true, save: o };
}
// Writes a backup over the current save (keeping the old one aside) and stops further autosaves until reload.
export function writeRestored(o) {
  try {
    const cur = localStorage.getItem(SAVE_KEY); if (cur) localStorage.setItem(BEFORE_RESTORE_KEY, cur);
    disabled = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...o, lastSeen: Date.now() })); // no offline allowance for the time the code sat in Notes
    return true;
  } catch (e) { disabled = false; return false; }
}
export function rawSave() { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } }
