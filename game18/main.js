// Junkyard Tycoon: Phase 1 (The Foothills, The Slopes, The Ridge) + Phase 2 (The Summit).
// The yard climbs north in terraces. Junk never respawns; tools unlock what you can work on;
// drop junk on the conveyor anywhere along the built belt, stations craft goods, shops on the
// right of every area sell them, and hire / trade characters live on the left.
import * as THREE from '../vendor/three.module.min.js';
import {
  ITEMS, OBJECTS, AREAS, HUB, RAMP_HALF, RAMP_LEN, PHASES, TOOLS, vacuumRadius, magnetRadius, BELT, STATIONS, STATION_MAX,
  stationTime, stationMult, stationBuffer, stationTakes, chainOutName, SHOP, STAFF, HAND, HAULER, CUSTOMER, OFFLINE, cost,
  sideLots, WAYSIDE, droneRadius, PRESTIGE, PERKS, applyTier, ROMAN, MINI, boostMult, boostSecs,
} from './config.js';
import {
  mat, GEO, VC_MAT, CONTAINER_COLS, buildFast, buildItem, buildItemFast, buildPlayer, buildPerson, buildMoundObj, buildLitter, buildCarWreck, buildBale, buildBarrel,
  buildTrashWall, buildPileup, buildHopper, buildDepot, buildShop, buildMachine, buildRefinery, buildStationPad, buildGovGate,
  buildExcavator, buildShovel, buildVacPack, buildHazmat, buildJunkMountain, buildPalm,
  buildContainer, buildBeamStack, buildFallenCrane, buildMagnetCrane, buildKiosk, buildWayside,
  buildSlab, buildJunkHeap, buildBusHulk, buildBarrier, buildLandslide, buildBarricade, buildSpot, buildCleanFlag, waveFlag,
} from './meshes.js';
import { playMini, isMiniOpen } from './minigames.js';
import { audio, unlockAudio, sfx, setAudioPrefs, ambientTick, canVibrate, audioState, haptic } from './audio.js';
import { loadState, saveState, resetState, freezeSaves, migrate, sanitize, defaultState, readLegacy, encodeBackup, decodeBackup, writeRestored, rawSave, BACKUP_AT_KEY } from './save.js';
import { createUI, fmt } from './ui.js';
import { MEDALS, OUTFITS } from './record.js';
import { LETTERS, OBJECTIVES, veteranLetter, contractReadyLetter, contractStartLetter, CLEAN_QUIPS, caseClosedLetter } from './story.js';

const params = new URLSearchParams(location.search);
const AUTOPLAY = params.has('autoplay');
const SPEED = Math.max(1, Math.min(200, +params.get('speed') || 1));
const NORENDER = params.has('norender');
const NOINST = params.has('noinst'); // A/B switch: draw dense junk as one mesh per item (the pre-2026-12-02-eve path)
const NOSPOTS = params.has('nospots'); // autoplay bot ignores mini-game spots (baseline pacing runs)
const BOTTRADE = params.has('bottrade'); // 2026-12-07 pm: pacing bot also trades with the yard characters (some full packs) and hires one of every staff kind

const HINT = { hint: true }; // 2026-12-12 am: context hints may be merged / dropped while they wait behind a title card (ui.toast)
// ---------------------------------------------------------------- state
const state = loadState();
applyTier(state.tier); // prestige: a higher tier raises prices, junk, walls and (a little) item values
const TIER = state.tier;
const perkL = id => (state.perks && state.perks[id]) || 0;
const PK = Object.fromEntries(PERKS.map(q => [q.id, q]));
const perkV = id => PK[id].value(perkL(id));
// timed boosts from mini-game spots: speed (walk + pickup), strength (all breaking), lucky (sell value); 1 when inactive
const bm = id => { const b = state.boosts && state.boosts[id]; return b && b.left > 0 ? b.m : 1; };
setAudioPrefs({ muted: !!state.muted || AUTOPLAY, ambient: !state.ambientOff, haptics: !state.noHaptics && !AUTOPLAY, chime: !state.noChime });
const T = Object.fromEntries(TOOLS.map(t => [t.id, t]));
const ST = Object.fromEntries(STATIONS.map(s => [s.id, s]));
const CHAIN_SRC = Object.fromEntries(STATIONS.filter(s => s.chain).flatMap(s => s.chain).map(id => [id, true])); // goods a chain station may pull in
const SH = Object.fromEntries(SHOP.map(s => [s.id, s]));
const SF = Object.fromEntries(STAFF.map(s => [s.id, s]));
const tool = id => state.tools[id] || 0;
const tval = id => T[id].value(tool(id));
const shopL = id => state.shop[id] || 0;
const staffL = id => state.staff[id] || 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// short time text for labels: 45s, 3 min, 1h 05m
const fmtDur = s => { s = Math.max(1, Math.ceil(s)); if (s < 60) return s + 's'; const m = Math.ceil(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
const rand = (a, b) => a + Math.random() * (b - a);
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- renderer / scene
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const SKY = 0xa8dcf0;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 40, 85);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 220);
const CAM_OFFSET = new THREE.Vector3(0, 18, 13.5);
scene.add(new THREE.HemisphereLight(0xfff6e0, 0x7a6a50, 1.25));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const SUN_OFFSET = new THREE.Vector3(-12, 30, 14);
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 50 : 40; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- terrain
// hub (y 0, z 0..24) -> Foothills (y 0) -> ramp -> Slopes (y 3) -> ramp -> Ridge (y 6) -> ramp -> Summit (y 10) -> Phase 3 gate
const RAMPS = AREAS.map((A, k) => k === 0 ? null : { k, zTop: A.z1, zBot: AREAS[k - 1].z0, y0: AREAS[k - 1].y, y1: A.y });
function heightAt(x, z) {
  if (z >= AREAS[0].z0) return 0;
  for (let k = 1; k < AREAS.length; k++) {
    const R = RAMPS[k];
    if (z >= R.zTop && z < R.zBot) return Math.abs(x) < RAMP_HALF ? R.y0 + (R.zBot - z) / (R.zBot - R.zTop) * (R.y1 - R.y0) : R.y1;
    if (z >= AREAS[k].z0) return AREAS[k].y;
  }
  return AREAS[AREAS.length - 1].y;
}
// which area a point belongs to (ramps count as the upper area); -1 = hub
function areaAt(z) {
  if (z >= HUB.z0) return -1;
  for (let k = 0; k < AREAS.length; k++) if (z >= AREAS[k].z0) return k;
  return AREAS.length - 1;
}
const outer = new THREE.Mesh(new THREE.PlaneGeometry(700, 900), mat(0x8cc36b, { roughness: 1 }));
outer.rotation.x = -Math.PI / 2; outer.position.set(0, -0.03, -200); outer.receiveShadow = true; scene.add(outer);
const hubG = new THREE.Mesh(new THREE.PlaneGeometry(HUB.x1 - HUB.x0, HUB.z1 - HUB.z0), mat(0xbdb7a9, { roughness: 1 })); // textured below (groundMat)
hubG.rotation.x = -Math.PI / 2; hubG.position.set(0, 0.0, (HUB.z0 + HUB.z1) / 2); hubG.receiveShadow = true; scene.add(hubG);
// road for customers
const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 5), mat(0x4a4e57, { roughness: 1 }));
road.rotation.x = -Math.PI / 2; road.position.set(10, 0.005, 26.6); road.receiveShadow = true; scene.add(road);
for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(GEO.box, mat(0xf1faee)); d.scale.set(2, 0.02, 0.2); d.position.set(-18 + i * 5, 0.02, 26.6); scene.add(d); }
// 2026-12-07: ground texture (soft dirt patches, gravel speckle, tyre ruts, hairline cracks) so the big terraces don't read as
// flat colour. One 512² canvas, generated once; each area / ramp uses a copy with its own repeat (one tile = 10 m).
const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const GROUND_TEX = (() => {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(4242);
  g.fillStyle = 'rgb(238,238,238)'; g.fillRect(0, 0, S, S);
  const wrapped = (x, y, rad, fn) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const X = x + ox, Y = y + oy; if (X + rad < 0 || X - rad > S || Y + rad < 0 || Y - rad > S) continue; fn(X, Y); } };
  const blob = (x, y, rad, col, a) => wrapped(x, y, rad, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, rad); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2); });
  for (let i = 0; i < 36; i++) blob(r() * S, r() * S, 50 + r() * 120, r() < 0.5 ? '255,255,255' : '20,14,8', 0.07 + r() * 0.08);
  for (let i = 0; i < 170; i++) blob(r() * S, r() * S, 6 + r() * 22, r() < 0.45 ? '255,255,255' : '30,22,14', 0.06 + r() * 0.1);
  // tyre ruts: pairs of wavy lines that wrap seamlessly (period = tile)
  g.lineCap = 'round';
  for (const [vert, x0, amp, ph] of [[1, 130, 26, 0.3], [0, 360, 18, 2.1]]) {
    for (const off of [0, 22]) {
      g.strokeStyle = 'rgba(25,18,10,0.075)'; g.lineWidth = 7; g.beginPath();
      for (let t = 0; t <= S; t += 8) { const a = x0 + off + amp * Math.sin(ph + t / S * Math.PI * 2); vert ? g.lineTo(a, t) : g.lineTo(t, a); }
      g.stroke();
    }
  }
  // hairline cracks
  for (let i = 0; i < 9; i++) {
    let x = r() * S, y = r() * S, ang = r() * 6.28; const pts = [[x, y]];
    for (let j = 0; j < 7; j++) { ang += (r() - 0.5) * 1.3; x += Math.cos(ang) * (6 + r() * 12); y += Math.sin(ang) * (6 + r() * 12); pts.push([x, y]); }
    wrapped(pts[0][0], pts[0][1], 90, (X, Y) => { const dx = X - pts[0][0], dy = Y - pts[0][1]; g.strokeStyle = 'rgba(20,14,8,0.22)'; g.lineWidth = 1.2; g.beginPath(); for (const [px, py] of pts) g.lineTo(px + dx, py + dy); g.stroke(); });
  }
  // gravel speckle
  for (let i = 0; i < 6000; i++) { const v = r() < 0.5 ? 255 : 25; g.fillStyle = `rgba(${v},${v},${v},${0.08 + r() * 0.2})`; const z = 1 + r() * 2.4; g.fillRect(r() * S, r() * S, z, z); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; // linear (no colour space): it only darkens/lightens the area colour
  return t;
})();
function groundMat(color, rx, ry) {
  const t = GROUND_TEX.clone(); t.repeat.set(rx, ry); t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1.07), map: t, roughness: 1, metalness: 0.05, flatShading: true });
}
hubG.material = groundMat(0xbdb7a9, (HUB.x1 - HUB.x0) / 10, (HUB.z1 - HUB.z0) / 10);
for (let k = 0; k < AREAS.length; k++) {
  const A = AREAS[k];
  const w = A.x1 - A.x0, d = A.z1 - A.z0, h = A.y + 0.6;
  const box = new THREE.Mesh(GEO.box, [mat(A.cliff), mat(A.cliff), groundMat(A.ground, w / 10, d / 10), mat(A.cliff), mat(A.cliff), mat(A.cliff)]);
  box.scale.set(w, h, d); box.position.set((A.x0 + A.x1) / 2, A.y - h / 2, (A.z0 + A.z1) / 2); box.receiveShadow = true; scene.add(box);
  if (k > 0) {
    const R = RAMPS[k], P = AREAS[k - 1];
    const wide = Math.max(A.x1, P.x1);
    // cliff band either side of the ramp
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(GEO.box, mat(A.cliff, { roughness: 1 }));
      const cw = wide - RAMP_HALF; c.scale.set(cw, A.y + 0.6, R.zBot - R.zTop);
      c.position.set(s * (RAMP_HALF + cw / 2), (A.y - 0.6) / 2, (R.zBot + R.zTop) / 2); c.receiveShadow = true; c.castShadow = true; scene.add(c);
    }
    // ramp: a box whose top face slopes from y0 (south) to y1 (north)
    const rg = new THREE.BoxGeometry(RAMP_HALF * 2, 1, RAMP_LEN);
    const pos = rg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lz = pos.getZ(i), top = pos.getY(i) > 0;
      const t = (RAMP_LEN / 2 - lz) / RAMP_LEN; // 0 at south end, 1 at north
      pos.setY(i, top ? R.y0 + t * (R.y1 - R.y0) : -0.6);
    }
    rg.computeVertexNormals();
    const ramp = new THREE.Mesh(rg, groundMat(0x7f7a70, RAMP_HALF * 2 / 10, RAMP_LEN / 10));
    ramp.position.set(0, 0, (R.zBot + R.zTop) / 2); ramp.receiveShadow = true; scene.add(ramp);
    for (let i = 0; i < 6; i++) { // hazard stripes on the ramp
      const z = R.zBot - (i + 0.5) * RAMP_LEN / 6, y = heightAt(0, z);
      const st = new THREE.Mesh(GEO.box, mat(i % 2 ? 0x343a40 : 0xffd60a)); st.scale.set(0.3, 0.03, RAMP_LEN / 6);
      for (const x of [-RAMP_HALF + 0.3, RAMP_HALF - 0.3]) { const m = st.clone(); m.position.set(x, y + 0.02, z); m.rotation.x = Math.atan2(R.y1 - R.y0, RAMP_LEN); scene.add(m); }
    }
  }
}
// ground decor per area (instanced): stains, pebbles, little bits of paper; keeps big flat areas alive
{
  const r = rng(77);
  const pebG = new THREE.DodecahedronGeometry(0.16, 0), stainG = new THREE.CircleGeometry(1, 7), bitG = new THREE.BoxGeometry(0.18, 0.02, 0.12);
  const peb = new THREE.InstancedMesh(pebG, mat(0xffffff, { roughness: 1 }), 600);
  const stain = new THREE.InstancedMesh(stainG, new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.06, depthWrite: false }), 320);
  const bits = new THREE.InstancedMesh(bitG, mat(0xffffff), 500);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const cols = [0xf1faee, 0xe63946, 0x3a86ff, 0xffd166, 0x8ecae6];
  const pick = () => { const k = Math.floor(r() * AREAS.length); const A = AREAS[k]; return [A, A.x0 + r() * (A.x1 - A.x0), A.z0 + r() * (A.z1 - A.z0)]; };
  for (let i = 0; i < 600; i++) { const [A, x, z] = pick(); p.set(x, A.y + 0.03, z); e.set(r() * 3, r() * 3, 0); q.setFromEuler(e); const k = 0.6 + r(); s.set(k, k * 0.6, k); m.compose(p, q, s); peb.setMatrixAt(i, m); peb.setColorAt(i, c.setHex(A.cliff).offsetHSL(0, 0, (r() - 0.5) * 0.15)); }
  const tot = AREAS.reduce((a, A) => a + (A.x1 - A.x0) * (A.z1 - A.z0), 0);
  const pickBig = () => { let u = r() * tot; for (const A of AREAS) { u -= (A.x1 - A.x0) * (A.z1 - A.z0); if (u <= 0) return [A, A.x0 + r() * (A.x1 - A.x0), A.z0 + r() * (A.z1 - A.z0)]; } return pick(); };
  for (let i = 0; i < 320; i++) { const [A, x, z] = i < 120 ? pick() : pickBig(); p.set(x, A.y + 0.01, z); e.set(-Math.PI / 2, 0, r() * 3); q.setFromEuler(e); const k = 1 + r() * 2.5; s.set(k, k * (0.6 + r() * 0.4), 1); m.compose(p, q, s); stain.setMatrixAt(i, m); }
  for (let i = 0; i < 500; i++) { const [A, x, z] = pick(); p.set(x, A.y + 0.02, z); e.set(0, r() * 3, 0); q.setFromEuler(e); s.set(1, 1, 1); m.compose(p, q, s); bits.setMatrixAt(i, m); bits.setColorAt(i, c.setHex(cols[i % 5])); }
  peb.receiveShadow = true; scene.add(peb, stain, bits);
}
// the rest of the "massive" junkyard: heaps outside the fences and the mountain beyond the Ridge
{
  const r = rng(99);
  const heapCols = [0x6c757d, 0x5e5658, 0x7d6b5d, 0x495057, 0x8d6e4c];
  const N = 70 + 50; // more heaps for the Phase 3 terraces
  const heap = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { roughness: 1 }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, z = i < 70 ? 10 - r() * 225 : -212 - r() * (-212 - AREAS[AREAS.length - 1].z0);
    const k = areaAt(Math.min(z, -1)), A = AREAS[Math.max(0, k)];
    const x = side * (A.x1 + 5 + r() * 14), rr = 3 + r() * 6;
    p.set(x, A.y + rr * 0.2, z); e.set(0, r() * 3, 0); q.setFromEuler(e); s.set(rr * 2, rr * (0.9 + r() * 0.6), rr * 1.8); m.compose(p, q, s);
    heap.setMatrixAt(i, m); heap.setColorAt(i, c.setHex(heapCols[i % 5]));
  }
  heap.castShadow = false; heap.receiveShadow = true; scene.add(heap);
  // Beyond the Summit (Phase 3, not open yet): a higher terrace of junk behind the closed gate
  const AL = AREAS[AREAS.length - 1], sy = AL.y + 4;
  const stub = new THREE.Mesh(GEO.box, mat(AL.ground, { roughness: 1 })); stub.scale.set(RAMP_HALF * 2 + 2, AL.y + 0.6, 6);
  stub.position.set(0, (AL.y - 0.6) / 2, AL.z0 - 3); stub.receiveShadow = true; scene.add(stub);
  const beyond = new THREE.Mesh(GEO.box, [mat(0x5e5658), mat(0x5e5658), mat(0x77707a, { roughness: 1 }), mat(0x5e5658), mat(0x5e5658), mat(0x4a4448)]);
  beyond.scale.set(90, sy + 0.6, 60); beyond.position.set(0, (sy - 0.6) / 2, AL.z0 - 6 - 30); beyond.receiveShadow = true; beyond.castShadow = true; scene.add(beyond);
  const sh = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { roughness: 1 }), 26);
  for (let i = 0; i < 26; i++) {
    const rr = 1.5 + r() * 3.5; p.set(-38 + r() * 76, sy + rr * 0.2, AL.z0 - 8 - r() * 40); e.set(0, r() * 3, 0); q.setFromEuler(e); s.set(rr * 2, rr * (0.8 + r() * 0.6), rr * 1.8); m.compose(p, q, s);
    sh.setMatrixAt(i, m); sh.setColorAt(i, c.setHex(heapCols[i % 5]));
  }
  sh.receiveShadow = true; scene.add(sh);
  const mtn = buildJunkMountain(); mtn.position.set(0, sy, AL.z0 - 30); mtn.scale.set(1.3, 1.6, 1); scene.add(mtn);
  const mtn2 = buildJunkMountain(); mtn2.position.set(8, sy + 6, AL.z0 - 50); mtn2.scale.set(1.5, 2.4, 1.2); scene.add(mtn2);
  for (let i = 0; i < 14; i++) { const t = buildPalm(0.9 + r() * 0.5); t.position.set((i % 2 ? 1 : -1) * (22 + r() * 6), 0, 2 + r() * 20); t.rotation.y = r() * 6; scene.add(t); }
}
// fences along area sides (posts + rails, instanced)
{
  const segs = [];
  segs.push([HUB.x0, HUB.z1, HUB.x0, HUB.z0, 0], [HUB.x1, HUB.z0, HUB.x1, HUB.z1, 0], [HUB.x0, HUB.z1, 8, HUB.z1, 0]);
  for (const A of AREAS) { segs.push([A.x0, A.z0, A.x0, A.z1, A.y], [A.x1, A.z0, A.x1, A.z1, A.y]); }
  const posts = [];
  for (const [x0, z0, x1, z1, y] of segs) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.5); for (let i = 0; i <= n; i++) posts.push([x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n]); }
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 1.1, 0.18), mat(0x8d6e4c), posts.length);
  const m = new THREE.Matrix4();
  posts.forEach(([x, y, z], i) => { m.makeTranslation(x, y + 0.55, z); pm.setMatrixAt(i, m); });
  pm.castShadow = true; scene.add(pm);
  for (const [x0, z0, x1, z1, y] of segs) for (const h of [0.45, 0.9]) {
    const L = Math.hypot(x1 - x0, z1 - z0); const r = new THREE.Mesh(GEO.box, mat(0xa47148)); r.scale.set(0.08, 0.1, L);
    r.position.set((x0 + x1) / 2, y + h, (z0 + z1) / 2); r.rotation.y = Math.atan2(x1 - x0, z1 - z0); scene.add(r);
  }
}

// ---------------------------------------------------------------- yard objects (seeded, never respawn)
const RADIUS = { item: 0.35, mound: 1.25, litter: 1.25, wreck: 1.9, bale: 1.15, barrel: 0.55, container: 1.75, beams: 1.2, slab: 1.1, heap: 1.5, hulk: 2.0 };
const SPACING = { item: 1.0, mound: 3.0, litter: 3.0, wreck: 4.6, bale: 3.0, barrel: 1.9, container: 5.0, beams: 3.2, slab: 2.6, heap: 3.4, hulk: 4.8 };
const GRID = 5; // spatial hash for placement (max spacing pair (5+5)/2 = 5 m fits in neighbouring cells)
function generate(k) {
  const A = AREAS[k], g = A.gen, r = rng(1000 + k * 77 + TIER * 7919); // tier 0 keeps the original layouts
  const JM = PRESTIGE.junkMult(TIER), HM = PRESTIGE.heavyMult(TIER), cnt = (n, m) => Math.round(n * m);
  const list = [], grid = new Map(); let centresOut = [];
  const D = g.dense, L = sideLots(k);
  // keep clear of the right-hand shop and left-hand camp (dense areas only; older areas keep their exact layout)
  const inLot = (x, z) => D && ((x > A.x1 - 9 && Math.abs(z - L.shopZ) < 6.5) || (x < A.x0 + 9 && Math.abs(z - L.campZ) < 6.5));
  const okXZ = (x, z) => !(Math.abs(x) < 2.3 || (k === 0 && z > -3) || (Math.abs(x) < RAMP_HALF + 2 && (z < A.z0 + 4 || z > A.z1 - 4)) ||
    x < A.x0 + 1.4 || x > A.x1 - 1.4 || z < A.z0 + 1.4 || z > A.z1 - 1.4 || inLot(x, z));
  function clash(x, z, sp) {
    const gx = Math.floor(x / GRID), gz = Math.floor(z / GRID);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      const c = grid.get(i * 4096 + j); if (!c) continue;
      for (const p of c) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < ((sp + p[2]) / 2) ** 2) return true;
    }
    return false;
  }
  function put(x, z, sp) { const key = Math.floor(x / GRID) * 4096 + Math.floor(z / GRID); let c = grid.get(key); if (!c) grid.set(key, c = []); c.push([x, z, sp]); }
  function spot(kind, spOver) {
    for (let tries = 0; tries < 500; tries++) {
      const x = A.x0 + 1.4 + r() * (A.x1 - A.x0 - 2.8), z = A.z0 + 1.4 + r() * (A.z1 - A.z0 - 2.8);
      if (Math.abs(x) < 2.3) continue;                                    // keep the conveyor corridor clear
      if (k === 0 && z > -3) continue;                                     // and the yard entrance
      if (Math.abs(x) < RAMP_HALF + 2 && (z < A.z0 + 4 || z > A.z1 - 4)) continue; // and the ramp approaches
      if (inLot(x, z)) continue;
      const sp = spOver || SPACING[kind];
      if (clash(x, z, sp)) continue;
      put(x, z, sp); return [x, z];
    }
    return null;
  }
  const add = (kind, type, yields) => { const s = spot(kind); if (s) list.push({ id: list.length, k, kind, type, yields: yields || [], x: s[0], z: s[1], rot: r() * 6.28 }); };
  for (const [kind, n, ys] of g.heavy) for (let i = 0; i < cnt(n, HM); i++) add(kind, null, ys.slice());
  for (let i = 0; i < cnt(g.mounds, HM); i++) { const ys = []; for (let j = 0; j < g.moundYield; j++) ys.push(g.moundPool[Math.floor(r() * g.moundPool.length)]); add('mound', null, ys); }
  for (let i = 0; i < cnt(g.litter, HM); i++) { const ys = []; for (let j = 0; j < g.litterYield; j++) ys.push('litter'); ys.push(g.litterBonus[Math.floor(r() * g.litterBonus.length)]); add('litter', null, ys); }
  for (let i = 0; i < cnt(g.barrels || 0, HM); i++) add('barrel', null, []);
  if (D) {
    // Phase 3 density: most loose junk is packed into overlapping, stacked piles; the rest is strewn tightly.
    const bag = []; for (const [t, n] of g.loose) for (let i = 0; i < Math.round(n * (D.mult || 1) * JM); i++) bag.push(t);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const centres = [];
    for (let i = 0; i < D.piles; i++) {
      for (let tries = 0; tries < 200; tries++) {
        const x = A.x0 + 4 + r() * (A.x1 - A.x0 - 8), z = A.z0 + 5 + r() * (A.z1 - A.z0 - 10);
        if (!okXZ(x, z) || Math.abs(x) < D.pileR + 2.4) continue;
        if (centres.some(c => Math.hypot(c[0] - x, c[1] - z) < D.pileR * 1.6)) continue;
        centres.push([x, z]); break;
      }
    }
    centresOut = centres;
    const inPiles = Math.floor(bag.length * 0.72);
    let ci = 0;
    for (let b = 0; b < bag.length; b++) {
      const t = bag[b];
      let s = null, sy = 0;
      if (b < inPiles && centres.length) {
        for (let att = 0; att < centres.length && !s; att++) {
          const c = centres[(ci + att) % centres.length];
          for (let tries = 0; tries < 40; tries++) {
            const a = r() * 6.283, rr = Math.sqrt(r()) * D.pileR, x = c[0] + Math.cos(a) * rr, z = c[1] + Math.sin(a) * rr;
            if (!okXZ(x, z) || clash(x, z, D.spacing)) continue;
            put(x, z, D.spacing); s = [x, z]; sy = D.stack * Math.sqrt(Math.max(0, 1 - (rr / (1.1 * D.pileR)) ** 2)) * (0.85 + 0.1 * r()); break;
          }
        }
        ci++;
      }
      if (!s) s = spot('item', D.spacing * 1.35);
      if (s) list.push({ id: list.length, k, kind: 'item', type: t, yields: [], x: s[0], z: s[1], rot: r() * 6.28, sy: +sy.toFixed(2) });
    }
  } else for (const [t, n] of g.loose) for (let i = 0; i < cnt(n, JM); i++) add('item', t);
  for (const [t, kind] of g.finds) { const c = list.filter(o => o.kind === kind); if (c.length) c[Math.floor(r() * c.length)].yields.push(t); }
  const piles = D ? centresOut : [];
  const units = list.reduce((a, o) => a + 1 + o.yields.length, 0);
  const value = list.reduce((a, o) => a + (o.type ? ITEMS[o.type].value : 0) + o.yields.reduce((b, t) => b + ITEMS[t].value, 0) + (o.kind === 'barrel' ? OBJECTS.barrel.bounty : 0), 0);
  return { list, units, value, piles };
}
const AREA_GEN = AREAS.map((_, k) => generate(k));
// dirt mounds under the Phase 3 junk piles (decor only, not solid) so the piles read as heaps
for (let k = 0; k < AREAS.length; k++) {
  const ps = AREA_GEN[k].piles, D = AREAS[k].gen.dense; if (!ps || !ps.length) continue;
  const im = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { roughness: 1 }), ps.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps3 = new THREE.Vector3(), c = new THREE.Color();
  ps.forEach(([x, z], i) => { e.set(0, (i * 1.7) % 6.28, 0); q.setFromEuler(e); sc.set(D.pileR * 2.2, D.stack * 2, D.pileR * 2.2); ps3.set(x, AREAS[k].y - 0.04, z); m4.compose(ps3, q, sc); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHex(AREAS[k].ground2).offsetHSL(0, 0, -0.05 + (i % 3) * 0.03)); });
  im.receiveShadow = true; scene.add(im);
}
const objs = [];          // live objects in the yard
// [cache key, builder, shadow mode] for heavy objects in the dense areas (variants keep the piles from looking cloned)
const DENSE_FAST = {
  heap: (o, A, v) => ['heap:' + A.mound + ':' + (v % 4), () => buildJunkHeap(A.mound), 'cast'],
  hulk: (o, A, v) => ['hulk:' + (v % 3), () => buildBusHulk(v % 3), 'cast'],
  slab: () => ['slab', () => buildSlab(), 'cast'],
  container: (o, A, v) => ['container:' + (v % CONTAINER_COLS.length), () => buildContainer(v), 'cast'],
  mound: (o, A) => ['mound:' + A.mound + ':' + (o.yields[0] || 'bag'), () => buildMoundObj(A.mound, o.yields[0] || 'bag'), 'cast'],
  litter: (o, A, v) => ['litter:' + A.ground2 + ':' + (v % 3), () => buildLitter(A.ground2), 'recv'],
};
let looseUid = 0;
function objMesh(o) {
  const A = AREAS[o.k];
  let m;
  const vid = typeof o.id === 'number' ? o.id : looseUid;
  if (o.kind === 'item' && A.gen.dense && !ITEMS[o.type].find) {
    m = buildItemFast(o.type, vid % 3);
  } else if (A.gen.dense && !NOINST && DENSE_FAST[o.kind]) {
    // dense areas: heavy objects become one merged mesh per kind/variant too, then get instanced (see updateInstances)
    const F = DENSE_FAST[o.kind](o, A, vid);
    m = buildFast(F[0], F[1]); m.userData.instShadow = F[2];
  } else if (o.kind === 'item') {
    m = buildItem(o.type);
    if (ITEMS[o.type].find) { const g = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); g.rotation.x = -Math.PI / 2; g.position.y = 0.03; m.add(g); m.userData.glow = g; }
  } else if (o.kind === 'mound') m = buildMoundObj(A.mound, o.yields[0] || 'bag');
  else if (o.kind === 'litter') m = buildLitter(A.ground2);
  else if (o.kind === 'wreck') m = buildCarWreck();
  else if (o.kind === 'bale') m = buildBale();
  else if (o.kind === 'barrel') m = buildBarrel();
  else if (o.kind === 'container') m = buildContainer(o.id);
  else if (o.kind === 'beams') m = buildBeamStack();
  else if (o.kind === 'slab') m = buildSlab();
  else if (o.kind === 'heap') m = buildJunkHeap(A.mound);
  else if (o.kind === 'hulk') m = buildBusHulk();
  m.position.set(o.x, heightAt(o.x, o.z) + (o.sy || 0), o.z);
  if (o.kind !== 'wreck' && o.kind !== 'bale') m.rotation.y = o.kind === 'container' ? Math.round(o.rot / 1.571) * 1.571 + (o.rot % 0.3) - 0.15 : o.rot;
  const dense = !!(A.gen && A.gen.dense) && o.kind === 'item';
  m.traverse(c => { if (c.isMesh) c.castShadow = o.kind !== 'litter' && !dense; });
  if (!(m.userData.instKey && !NOINST)) scene.add(m); // instanced dense junk is drawn by updateInstances(), not as its own mesh
  return m;
}
function spawnObj(def) { const o = { ...def, work: 0, mesh: null }; o.r = RADIUS[o.kind]; o.mesh = objMesh(o); objs.push(o); if (o.mesh.userData.instKey && !NOINST) instObjs.add(o); return o; }
// ---- Instanced dense junk (2026-12-02 eve). The Phase 3 areas hold thousands of merged item meshes; each visible one was a
// draw call (200-240 in Contempt Peak). Now every item kind+variant is one InstancedMesh. Each item keeps a detached
// Object3D (o.mesh) for its position / culling flag, so all the game logic (pull, pop, cull, remove) is unchanged.
const instObjs = new Set(), INST = new Map();
let instDirty = true, instT = 0;
function instGroup(key, geo) {
  let G = INST.get(key);
  if (!G) { G = { im: null, cap: 0, n: 0, geo }; INST.set(key, G); }
  return G;
}
function instGrow(G, need, shadow) {
  const cap = Math.max(64, Math.ceil(need * 1.5));
  if (G.im) { scene.remove(G.im); G.im.dispose(); }
  G.im = new THREE.InstancedMesh(G.geo, VC_MAT, cap); G.im.frustumCulled = false; G.im.count = 0; G.cap = cap;
  G.im.castShadow = shadow === 'cast'; G.im.receiveShadow = shadow === 'recv' || shadow === 'cast';
  G.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(G.im);
}
// Rebuilt when something moved/was removed, when the camera has moved ~0.8 m, or every 0.5 s. Only instances inside the
// camera view (plus a 2.5 m margin, so nothing pops at the edges between rebuilds) are written, like normal frustum culling.
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), _lastCam = new THREE.Vector3(1e9, 0, 0);
const instVis = o => { if (!o.mesh.visible) return false; _sp.center.copy(o.mesh.position); _sp.radius = (o.r || 0.5) + 2.5; return _fr.intersectsSphere(_sp); };
function updateInstances(dt) {
  instT -= dt;
  if (camera.position.distanceToSquared(_lastCam) > 0.64) instDirty = true;
  if (!instDirty && instT > 0) return;
  instDirty = false; instT = 0.5; _lastCam.copy(camera.position);
  camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  const counts = new Map();
  for (const o of instObjs) { if (o.dead) { instObjs.delete(o); continue; } o._iv = instVis(o); if (o._iv) { const k = o.mesh.userData.instKey; counts.set(k, (counts.get(k) || 0) + 1); } }
  for (const [k, G] of INST) { G.n = 0; if (!counts.has(k) && G.im) G.im.count = 0; }
  for (const o of instObjs) {
    const m = o.mesh; if (!o._iv) continue;
    const G = instGroup(m.userData.instKey, m.geometry); if (!G.geo) G.geo = m.geometry;
    if (!G.im || G.cap < counts.get(m.userData.instKey)) instGrow(G, counts.get(m.userData.instKey), m.userData.instShadow);
    m.updateMatrix(); G.im.setMatrixAt(G.n++, m.matrix);
  }
  for (const G of INST.values()) if (G.im) { G.im.count = G.n; G.im.instanceMatrix.needsUpdate = true; }
}
function spawnLoose(t, x, z, k, opts = {}) {
  const o = spawnObj({ id: 'L' + (looseUid++), k, kind: 'item', type: t, yields: [], x, z, rot: Math.random() * 6.28, loose: true });
  if (opts.pop) { o.pop = { t: 0, x0: opts.from[0], z0: opts.from[1] }; o.mesh.position.set(opts.from[0], heightAt(x, z) + 0.6, opts.from[1]); }
  return o;
}
function removeObj(o) { scene.remove(o.mesh); if (instObjs.delete(o)) instDirty = true; const i = objs.indexOf(o); if (i >= 0) objs.splice(i, 1); }
for (let k = 0; k < AREAS.length; k++) {
  const cleared = new Set(state.cleared[k]);
  for (const d of AREA_GEN[k].list) if (!cleared.has(d.id)) spawnObj(d);
}
for (const l of state.loose) spawnLoose(l.t, l.x, l.z, l.k);
const areaPct = k => clamp((state.cleared[k].length + state.yp[k]) / AREA_GEN[k].units, 0, 1);

// ---------------------------------------------------------------- mini-game spots (v6)
// Broken machines hidden among the junk. Placed with their own seeded rng AFTER the yard is generated, so the junk layout,
// unit counts and every existing area are untouched. They are not objects of the yard: not counted in %, never cleared.
const spots = [];
function genSpots(k) {
  const A = AREAS[k], L = sideLots(k), list = AREA_GEN[k].list, n = MINI.counts[k] || 0, r = rng(7000 + k * 131 + TIER * 977);
  const nBuried = n ? Math.max(1, Math.round(n * MINI.buriedFrac)) : 0, R = MINI.coverR, R2 = R * R;
  const cell = new Map(), CS = 5;
  for (const o of list) { const key = Math.floor(o.x / CS) * 4096 + Math.floor(o.z / CS); let c = cell.get(key); if (!c) cell.set(key, c = []); c.push(o); }
  const near = (x, z, f) => { const gx = Math.floor(x / CS), gz = Math.floor(z / CS); for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) { const c = cell.get(i * 4096 + j); if (c) for (const o of c) f(o); } };
  const lots = [[L.shopX, L.shopZ], [L.serveX, L.serveZ], [L.campX, L.campZ]];
  const out = [];
  const valid = (x, z) => {
    if (x < A.x0 + 3 || x > A.x1 - 3 || z < A.z0 + 6 || z > A.z1 - 6 || Math.abs(x) < 3.6 || (k === 0 && z > -12)) return false;
    for (const [lx, lz] of lots) if (Math.hypot(x - lx, z - lz) < 7.5) return false;
    for (const q of out) if (Math.hypot(x - q.x, z - q.z) < 9) return false;
    let ok = true; near(x, z, o => { const sd = OBJECTS[o.kind] && OBJECTS[o.kind].solid; if (sd && Math.hypot(o.x - x, o.z - z) < sd + 1.1) ok = false; });
    return ok;
  };
  const coverAt = (x, z) => { let c = 0; near(x, z, o => { if ((o.x - x) ** 2 + (o.z - z) ** 2 < R2) c++; }); return c; };
  for (let i = 0; i < n; i++) {
    const buried = i >= n - nBuried;
    let best = null, tries = 0;
    for (let t = 0; t < 700 && tries < 160; t++) {
      const x = A.x0 + 3 + r() * (A.x1 - A.x0 - 6), z = A.z0 + 6 + r() * (A.z1 - A.z0 - 12);
      if (!valid(x, z)) continue;
      tries++;
      const cv = coverAt(x, z);
      if (!best || (buried ? cv > best.cv : cv < best.cv)) best = { x, z, cv };
      if (!buried && cv <= 1) break;
    }
    if (!best) continue;
    const pool = i === 0 ? SPOT_STRENGTH : i === 1 ? SPOT_SPEED : SPOT_KINDS;
    const kind = pool[Math.floor(r() * pool.length)];
    const isBuried = buried && best.cv >= 3;
    out.push({ i, k, kind, x: best.x, z: best.z, buried: isBuried, cover0: best.cv, allow: isBuried ? Math.floor(best.cv / 3) : 99, key: k + ':' + i, rot: (r() - 0.5) * 1.0, locked: isBuried, y: heightAt(best.x, best.z) });
  }
  return out;
}
const SPOT_KINDS = Object.keys(MINI.kinds);
const SPOT_STRENGTH = SPOT_KINDS.filter(q => MINI.kinds[q].boost === 'strength'), SPOT_SPEED = SPOT_KINDS.filter(q => MINI.kinds[q].boost === 'speed');
for (let k = 0; k < AREAS.length; k++) for (const sp of genSpots(k)) {
  sp.mesh = buildSpot(sp.kind); sp.mesh.position.set(sp.x, sp.y, sp.z); sp.mesh.rotation.y = sp.rot; scene.add(sp.mesh);
  spots.push(sp);
}

// blockers at the foot of each ramp
const blockers = [null];
for (let k = 1; k < AREAS.length; k++) {
  const type = AREAS[k].blocker, def = OBJECTS[type], R = RAMPS[k];
  const W = RAMP_HALF * 2;
  const mesh = type === 'wall' ? buildTrashWall(W) : type === 'crane' ? buildFallenCrane(W) : type === 'barrier' ? buildBarrier(W)
    : type === 'landslide' ? buildLandslide(W) : type === 'barricade' ? buildBarricade(W) : buildPileup(W);
  mesh.position.set(0, R.y0, R.zBot - 0.9); scene.add(mesh);
  const b = { kind: 'blocker', type, k, x: 0, z: R.zBot - 0.9, work: state.blockers[k] ? 0 : (state.wallWork[k] || 0), mesh, r: 1 };
  if (state.blockers[k]) mesh.visible = false;
  blockers.push(b);
}
// government gates at the top of each ramp, and the closed Phase 3 gate at the far end
const gates = [null];
for (let k = 1; k < AREAS.length; k++) {
  const g = buildGovGate(RAMP_HALF * 2); g.position.set(0, AREAS[k].y, RAMPS[k].zTop + 0.2); scene.add(g); gates.push(g);
  if (state.areas[k]) g.userData.bar.rotation.z = 1.45;
}
// 2026-12-06: 🏁 Certified Clean flags, one per area, just inside its entrance on the left of the ramp (hidden until certified)
const CLEAN_AT = 0.995; // same rule as the Spotless medals (shown as 100%)
const cleanFlags = AREAS.map((A, k) => {
  const f = buildCleanFlag(), z = k === 0 ? -1.6 : RAMPS[k].zTop - 1.6, x = -RAMP_HALF - 1.4;
  f.position.set(x, A.y, z); f.visible = (state.clean || []).includes(k); f.userData.rise = 1; scene.add(f); return f;
});
// 2026-12-06 pm: 🔍 Last bits finder. When an area is nearly spotless (≥95% and ≤20 pieces left) small green arrows bob over what's left
// and the area pill turns green: '🔍 3 left'. Tapping the pill walks you to the nearest one. The work itself is unchanged (same items, same tools).
// 2026-12-07 pm: in the big dense areas (980–2,105 pieces) "≤20 left" only came after 99% and certification (99.5%) followed a few pieces
// later, so the finder barely showed. It now starts at ≤3% of the area's pieces (Tip 30, Heights 46, Peak 64; the small areas keep 20).
// Arrows go on the nearest 20 (re-sorted every tick); the pill counts them all and a tap still walks to the nearest.
const FIND = { at: 0.95, max: 20, frac: 0.03, pieceFrac: 0.05 };
const findLimit = k => Math.max(FIND.max, Math.ceil(AREA_GEN[k].units * FIND.pieceFrac));
function findUnitsLeft(k) { let n = 0; for (const o of objs) if (!o.dead && o.k === k) n += 1 + o.yields.length; return n; }
const findGeo = new THREE.ConeGeometry(0.42, 0.95, 4), findMat = new THREE.MeshBasicMaterial({ color: 0x39e67f, transparent: true, opacity: 0.95, depthTest: false });
const beamGeo = new THREE.CylinderGeometry(0.07, 0.07, 7, 6), beamMat = new THREE.MeshBasicMaterial({ color: 0x80ed99, transparent: true, opacity: 0.35, depthWrite: false });
const findMarks = Array.from({ length: FIND.max }, () => { const m = new THREE.Group(); const c = new THREE.Mesh(findGeo, findMat); c.rotation.x = Math.PI; c.renderOrder = 5; m.add(c);
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.y = 4; m.add(beam); m.visible = false; scene.add(m); return m; });
// off-screen hint: a green arrow on the screen edge pointing at the nearest piece left
const findArrow = document.createElement('div'); findArrow.id = 'findArrow'; findArrow.innerHTML = '<i>➤</i>'; document.body.appendChild(findArrow);
let findList = [], findArea = -1;
function findLeft(k) { return objs.filter(o => o.k === k && !o.dead); }
function updateFinder() {
  const k = P.z < 0 ? areaAt(P.z) : -1; findList = []; findArea = -1;
  if (k >= 0 && state.areas[k] && !(state.clean || []).includes(k) && areaPct(k) >= FIND.at) {
    const left = findLeft(k);
    // 2026-12-08 pm: count pieces (units, including what heavy objects still hold), not objects. The limit is 3% of the area's
    // objects, which in the dense areas is fewer than the ~5% of pieces left at 95% cleared, so e.g. The Quarantine Tip only got
    // its finder at ~97.9%. Pieces left ≤ 5% of the area's pieces is exactly "≥95% cleared", so the finder now starts at 95%
    // in every area and for every clearing order. Same pieces, same tools: only the hint comes earlier.
    if (left.length && findUnitsLeft(k) <= findLimit(k)) {
      if (left.length > FIND.max) left.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
      findList = left; findArea = k;
    }
  }
  for (let i = 0; i < findMarks.length; i++) findMarks[i].visible = i < findList.length;
  if (!findList.length) findArrow.classList.remove('show');
}
function updateFindArrow() {
  if (!findList.length || ui.isModalOpen()) { findArrow.classList.remove('show'); return; }
  let best = null, bd = 1e9; for (const o of findList) { if (o.dead) continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; best = o; } }
  const sc = best && screenOf(best.x, heightAt(best.x, best.z), best.z), W = innerWidth, H = innerHeight;
  const L = 26, R = W - 26, T = 200, B = H - 120;
  if (!best || (sc && sc[0] > L && sc[0] < R && sc[1] > T && sc[1] < B)) { findArrow.classList.remove('show'); return; }
  const me = screenOf(P.x, P.y, P.z) || [W / 2, H / 2], tx = sc ? sc[0] : me[0] + (best.x - P.x) * 10, ty = sc ? sc[1] : me[1] + (best.z - P.z) * 10;
  const dx = tx - me[0], dy = ty - me[1], a = Math.atan2(dy, dx);
  // walk the ray from the player to the screen box edge
  const kx = dx > 0 ? (R - me[0]) / dx : dx < 0 ? (L - me[0]) / dx : 1e9, ky = dy > 0 ? (B - me[1]) / dy : dy < 0 ? (T - me[1]) / dy : 1e9, k = Math.min(kx, ky);
  findArrow.style.transform = `translate(${me[0] + dx * k - 21}px, ${me[1] + dy * k - 21}px)`;
  findArrow.firstChild.style.transform = `rotate(${a}rad)`;
  findArrow.classList.add('show');
}
// 2026-12-09 pm: ⏸️ off-screen pointer for part-done big objects. The ⏸️ label only shows within 16 m, and in the big dense
// areas (up to 88×84 m) walking off to sell or to a character left the half-done container / bus out of sight with no hint.
// When no ⏸️ label is on screen but a part-done big object exists in this area, a yellow edge badge "⏸️ NN%" points at the
// nearest one; tap it to walk back. Pointer only: the work itself is unchanged.
const pauseArrow = document.createElement('button'); pauseArrow.id = 'pauseArrow'; pauseArrow.type = 'button';
pauseArrow.innerHTML = '<i>➤</i><b></b>'; document.body.appendChild(pauseArrow);
let pauseArrowObj = null;
pauseArrow.addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const o = pauseArrowObj; if (!o || o.dead) return;
  input.joy = false; walkTarget(o.x, o.z);
  tapMarker.position.set(o.x, heightAt(o.x, o.z) + 0.04, o.z); tapT = 0; sfx.tap(); lastTap = 'paused:' + o.kind;
});
function pausedLabelOnScreen() {
  for (const e of document.querySelectorAll('.wlabel.paused')) {
    if (e.style.display === 'none' || e.style.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width > 0 && r.bottom > 0 && r.top < innerHeight) return true;
  }
  return false;
}
// 2026-12-09 eve: vertical safe band for the ⏸️ edge pointer (see updatePauseArrow)
function pauseArrowBand() {
  const H = innerHeight; let top = 150, bottom = H - 130; const bottomRects = [];
  const vis = e => { if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return null; const r = e.getBoundingClientRect(); return r.height > 2 ? r : null; };
  const hud = vis(document.getElementById('hud')); if (hud) top = Math.max(top, hud.bottom);
  const toast = document.getElementById('toast'); if (toast && toast.classList.contains('show')) { const r = vis(toast); if (r) top = Math.max(top, r.bottom); }
  const at = vis(document.getElementById('atitle')); if (at) top = Math.max(top, at.bottom);
  top += 6;
  for (const id of ['storeBtn', 'bellBtn', 'clearBtn']) { const r = vis(document.getElementById(id)); if (r) { bottom = Math.min(bottom, r.top - 6); bottomRects.push([r.left, r.top, r.right, r.bottom]); } }
  if (bottom - top < 120) { top = Math.min(top, H * 0.45); bottom = Math.max(bottom, top + 120); }
  return { top, bottom, bottomRects };
}
function updatePauseArrow() {
  pauseArrowObj = null;
  if (ui.isModalOpen() || isMiniOpen()) { pauseArrow.classList.remove('show'); return; }
  const k = P.z < 0 ? areaAt(P.z) : -1;
  let best = null, bd = 1e9;
  for (const o of pausedJobs) {
    if (o.dead || o === target || o.work <= 0.02 || o.work >= 1) continue;
    if (k >= 0 && o.k !== k) continue;
    const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; best = o; }
  }
  if (!best || pausedLabelOnScreen()) { pauseArrow.classList.remove('show'); return; }
  const sc = screenOf(best.x, heightAt(best.x, best.z), best.z), W = innerWidth, H = innerHeight;
  // 2026-12-09 eve: the badge used a fixed top limit (210 px), so when the part-done object was ahead of you it sat right under
  // the HUD, where the 🗺️ area title card is drawn (z-index 6 over the badge's 5): the badge was hidden behind the card.
  // The safe band now starts under whatever is showing at the top (HUD, toast, title card) and ends above the bottom buttons.
  const band = pauseArrowBand();
  const L = 30, R = W - 30, T = band.top + 27, B = band.bottom - 27;
  if (sc && sc[0] > L && sc[0] < R && sc[1] > T && sc[1] < B) { pauseArrow.classList.remove('show'); return; }
  const me = screenOf(P.x, P.y, P.z) || [W / 2, H / 2], tx = sc ? sc[0] : me[0] + (best.x - P.x) * 10, ty = sc ? sc[1] : me[1] + (best.z - P.z) * 10;
  const dx = tx - me[0], dy = ty - me[1], a = Math.atan2(dy, dx);
  const kx = dx > 0 ? (R - me[0]) / dx : dx < 0 ? (L - me[0]) / dx : 1e9, ky = dy > 0 ? (B - me[1]) / dy : dy < 0 ? (T - me[1]) / dy : 1e9, kk = Math.min(kx, ky);
  const bx = me[0] + dx * kk, by = me[1] + dy * kk;
  // side edges: slide the badge down past a top overlay (title card / toast) it would otherwise sit under
  let px = bx, py = by;
  if (Math.abs(bx - L) < 1 || Math.abs(bx - R) < 1) py = Math.max(py, T);
  // bottom edge: slide it sideways clear of the 🛒 Upgrades button / 🛎️ bell pill
  if (Math.abs(by - B) < 1) for (const r of band.bottomRects) if (px + 27 > r[0] - 6 && px - 27 < r[2] + 6) px = r[0] - 6 - 27;
  px = Math.max(L, Math.min(R, px));
  pauseArrow.style.transform = 'translate(' + (px - 27) + 'px, ' + (py - 27) + 'px)';
  pauseArrow.dataset.band = Math.round(band.top) + ',' + Math.round(band.bottom);
  pauseArrow.firstChild.style.transform = 'rotate(' + a + 'rad)';
  const pc = Math.min(99, Math.floor(best.work * 100)), txt = '⏸️ ' + pc + '%';
  const bb = pauseArrow.lastChild; if (bb.textContent !== txt) bb.textContent = txt;
  pauseArrowObj = best;
  pauseArrow.classList.add('show');
}
function findGo() {
  if (!findList.length) return false;
  let best = null, bd = 1e9; for (const o of findList) { const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; best = o; } }
  input.joy = false; walkVia(best.x, best.z);
  tapMarker.position.set(best.x, heightAt(best.x, best.z) + 0.04, best.z); tapT = 0;
  sfx.tap(); lastTap = 'find:' + best.id;
  return true;
}
const LAST = AREAS.length - 1;
const END_Z = AREAS[LAST].z0 + 0.4;
const endGate = buildGovGate(RAMP_HALF * 2); endGate.position.set(0, AREAS[LAST].y, END_Z); scene.add(endGate);

// ---------------------------------------------------------------- conveyor, depot, stations, shop
const DEPOT_Z = 19.7;
const SEG_MAX = [8, 10, 10, 11, 15, 15, 17];
const segTotal = () => state.segs.reduce((a, b) => a + b, 0);
const beltEnd = () => BELT.startEnd - BELT.segLen * segTotal();
const beltLen = () => DEPOT_Z - beltEnd();
const MAX_BELT = Math.ceil(DEPOT_Z + SEG_MAX.reduce((a, b) => a + b) * BELT.segLen) + 1;
const beltFrame = new THREE.InstancedMesh(GEO.box, mat(0x495057, { metalness: 0.5, roughness: 0.4 }), MAX_BELT);
const beltTop = new THREE.InstancedMesh(GEO.box, mat(0x212529, { roughness: 0.9 }), MAX_BELT);
const beltRail = new THREE.InstancedMesh(GEO.box, mat(0xffd60a), MAX_BELT * 2);
const beltLeg = new THREE.InstancedMesh(GEO.box, mat(0x6c757d, { metalness: 0.6 }), MAX_BELT);
const CLEAT_GAP = 0.9, MAX_CLEATS = Math.ceil(MAX_BELT / CLEAT_GAP) + 2;
const beltCleat = new THREE.InstancedMesh(GEO.box, mat(0x6c757d), MAX_CLEATS);
[beltFrame, beltRail, beltLeg].forEach(m => { m.castShadow = true; });
beltTop.receiveShadow = true;
scene.add(beltFrame, beltTop, beltRail, beltLeg, beltCleat);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const beltSlope = z => (heightAt(0, z - 0.5) - heightAt(0, z + 0.5));
function beltPose(z, y, sx, sy, sz, x = 0) {
  _p.set(x, heightAt(0, z) + y, z); _e.set(Math.atan(beltSlope(z)), 0, 0); _q.setFromEuler(_e); _s.set(sx, sy, sz); return _m.compose(_p, _q, _s);
}
function rebuildBelt() {
  const n = Math.ceil(beltLen());
  for (let i = 0; i < n; i++) {
    const z = DEPOT_Z - i - 0.5;
    beltFrame.setMatrixAt(i, beltPose(z, 0.42, 1.3, 0.12, 1.02));
    beltTop.setMatrixAt(i, beltPose(z, 0.5, 1.1, 0.06, 1.02));
    beltRail.setMatrixAt(i * 2, beltPose(z, 0.55, 0.08, 0.14, 1.02, -0.62));
    beltRail.setMatrixAt(i * 2 + 1, beltPose(z, 0.55, 0.08, 0.14, 1.02, 0.62));
    beltLeg.setMatrixAt(i, beltPose(z, 0.2, 1.0, 0.4, 0.12));
  }
  beltFrame.count = beltTop.count = beltLeg.count = n; beltRail.count = n * 2;
  [beltFrame, beltTop, beltRail, beltLeg].forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  hopper.position.set(0, heightAt(0, beltEnd()), beltEnd() - 0.4);
}
let cleatOff = 0;
function updateCleats(dt) {
  cleatOff = (cleatOff + dt * BELT.speed.value(state.beltSpeed)) % CLEAT_GAP;
  const L = beltLen(), n = Math.min(MAX_CLEATS, Math.floor(L / CLEAT_GAP));
  for (let i = 0; i < n; i++) { const z = beltEnd() + cleatOff + i * CLEAT_GAP; beltCleat.setMatrixAt(i, beltPose(z, 0.535, 1.08, 0.03, 0.08)); }
  beltCleat.count = n; beltCleat.instanceMatrix.needsUpdate = true;
  if (!beltCleat.boundingSphere || n !== beltCleat.userData.n) { beltCleat.computeBoundingSphere(); beltCleat.userData.n = n; }
}
const hopper = buildHopper(); scene.add(hopper);
const hopperRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.3, 32), new THREE.MeshBasicMaterial({ color: 0x80ed99, transparent: true, opacity: 0.75 }));
hopperRing.rotation.x = -Math.PI / 2; scene.add(hopperRing);
const depot = buildDepot(); depot.position.set(0, 0, DEPOT_Z + 1.8); scene.add(depot);
rebuildBelt();

const stations = STATIONS.map(s => {
  const x = s.side * 2.75;
  const pad = buildStationPad(); pad.position.set(x, 0, s.z); scene.add(pad);
  const o = { def: s, x, z: s.z, pad, mesh: null, queue: [], t: 0, busy: false };
  return o;
});
function syncStations() {
  for (const st of stations) {
    const L = state.stations[st.def.id] || 0;
    if (L && !st.mesh) { st.mesh = st.def.chain ? buildRefinery(st.def.color) : buildMachine(st.def.color); st.mesh.position.set(st.x, 0, st.z); scene.add(st.mesh); }
    if (st.mesh) st.mesh.scale.setScalar(1 + 0.04 * (L - 1));
  }
}
syncStations();

const SHOP_POS = { x: 13, z: 11 };
const shop = buildShop(); shop.position.set(SHOP_POS.x, 0, SHOP_POS.z); scene.add(shop);
const TILL = { x: SHOP_POS.x + 1.6, z: SHOP_POS.z + 3.6 };
const QUEUE = [0, 1, 2, 3].map(i => ({ x: TILL.x, z: TILL.z + 1.3 + i * 1.25 }));
const tillRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 28), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.7 }));
const SERVE_SPOT = { x: TILL.x + 2.1, z: TILL.z - 0.1 };
tillRing.rotation.x = -Math.PI / 2; tillRing.position.set(SERVE_SPOT.x, 0.03, SERVE_SPOT.z); scene.add(tillRing);
const rackSlots = [];
{
  const rack = shop.userData.rack;
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Mesh(GEO.box, mat(0xffffff)); const row = Math.floor(i / 4), col = i % 4;
    c.scale.set(0.42, 0.34, 0.42); c.position.set(-0.8 + col * 0.53, 0.62 + row * 0.6, 0); c.castShadow = true; c.visible = false; rack.add(c); rackSlots.push(c);
  }
}
const STOCK_COL = { find: 0xffd60a, kiln: 0x8ecae6, shredder: 0x6c584c, bench: 0x4361ee, forge: 0xc1121f, crusher: 0x8d99ae, refinery: 0xd4a017 };
function syncRack() {
  rackSlots.forEach((c, i) => {
    const s = state.stock[i]; c.visible = !!s;
    if (s) c.material = mat(STOCK_COL[s.src] || 0xdda15e, s.src === 'find' ? { metalness: 0.8, roughness: 0.3, emissive: 0x554400 } : {});
  });
}
syncRack();
const shopCap = () => SH.shelves.value(shopL('shelves')) + SH.warehouse.value(shopL('warehouse'));

// Hub HQ shop plus a branch kiosk on the RIGHT of every area (shared stock).
const shops = [{
  id: 'hub', k: -1, y: 0, mesh: shop,
  till: TILL, serve: SERVE_SPOT, queue: QUEUE,
  spawn: { x: 34, z: 26.6 }, corner: { x: TILL.x + 3, z: 26.6 }, exitZ: 26.6,
  ring: tillRing,
}];
const folk = [];
function buildSideLots() {
  for (let k = 0; k < AREAS.length; k++) {
    const A = AREAS[k], L = sideLots(k), open = !!state.areas[k];
    const mesh = buildKiosk();
    mesh.position.set(L.shopX, A.y, L.shopZ);
    mesh.rotation.y = -Math.PI / 2; // front (+z) faces west, into the yard
    mesh.visible = open;
    scene.add(mesh);
    const till = { x: L.shopX - 1.85, z: L.shopZ };
    const serve = { x: L.serveX, z: L.serveZ };
    const queue = [0, 1, 2, 3].map(i => ({ x: serve.x, z: serve.z + 1.15 + i * 1.15 }));
    const spawn = { x: serve.x, z: Math.min(A.z1 - 2.2, L.shopZ + 10) };
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 28), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.7 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(serve.x, A.y + 0.04, serve.z);
    scene.add(ring);
    const clerk = buildPerson({ shirt: 0x2a9d8f, legs: 0x264653, hat: 0xe76f51 });
    clerk.position.set(till.x, A.y, till.z);
    clerk.rotation.y = Math.PI / 2;
    clerk.visible = false;
    scene.add(clerk);
    // 2026-12-03 pm: the Shop Assistant also works every branch kiosk (beside the queue, facing the customers)
    const helper = buildPerson({ shirt: 0x9d4edd, legs: 0x264653, hair: 0x4a2c1a });
    helper.position.set(serve.x + 1.25, A.y, serve.z + 2.3);
    helper.rotation.y = -Math.PI / 2;
    helper.visible = false;
    scene.add(helper);
    shops.push({ id: 'branch' + k, k, y: A.y, mesh, till, serve, queue, spawn, corner: spawn, exitZ: spawn.z, ring, clerk, helper });
    RECTS.push([L.shopX - 1.55, L.shopZ - 2.15, L.shopX + 1.55, L.shopZ + 2.15]);
    RECTS.push([L.shopX - 2.2, L.shopZ - 1.15, L.shopX - 1.4, L.shopZ + 1.15]);

    const camp = buildWayside();
    camp.position.set(L.campX, A.y, L.campZ);
    camp.visible = open;
    scene.add(camp);
    RECTS.push([L.campX - 1.5, L.campZ - 1.5, L.campX + 1.5, L.campZ + 1.5]);
    const here = WAYSIDE.filter(w => w.k === k);
    here.forEach((w, i) => {
      const m = buildPerson({ shirt: w.shirt, legs: w.legs, hat: w.hat, hair: w.hair });
      const fx = L.campX + 1.7, fz = L.campZ + (i === 0 ? -2.35 : 2.35);
      m.position.set(fx, A.y, fz);
      m.rotation.y = Math.PI / 2;
      m.visible = open;
      scene.add(m);
      folk.push({ def: w, k, m, x: fx, z: fz, y: A.y, camp, cool: 0 });
    });
  }
}

function nudgeFromLots() {
  for (const o of objs) {
    const A = AREAS[o.k], L = sideLots(o.k);
    let nx = o.x, hit = false;
    if (o.x > A.x1 - 8.2 && Math.abs(o.z - L.shopZ) < 6) { nx = A.x1 - 8.7; hit = true; }
    if (o.x < A.x0 + 8.2 && Math.abs(o.z - L.campZ) < 6) { nx = A.x0 + 8.7; hit = true; }
    if (!hit) continue;
    if (Math.abs(nx) < 2.5) nx = Math.sign(nx || 1) * 2.6;
    o.x = nx;
    o.mesh.position.set(o.x, heightAt(o.x, o.z), o.z);
  }
}

function syncLots() {
  for (const sh of shops) {
    if (sh.k < 0) continue;
    const open = !!state.areas[sh.k];
    sh.mesh.visible = open;
    if (sh.clerk) sh.clerk.visible = open && staffL('cashier') > 0;
    if (sh.helper) sh.helper.visible = open && staffL('assistant') > 0;
  }
  for (const f of folk) {
    const open = !!state.areas[f.k];
    f.m.visible = open;
    if (f.camp) f.camp.visible = open;
  }
}

// colliders: rectangles [x0, z0, x1, z1] and circles [x, z, r]
const RECTS = [
  [SHOP_POS.x - 3.5, SHOP_POS.z - 2.7, SHOP_POS.x + 3.5, SHOP_POS.z + 2.7],
  [TILL.x - 1.2, TILL.z - 0.4, TILL.x + 1.2, TILL.z + 0.4],
  [SHOP_POS.x - 3.5, SHOP_POS.z + 3.05, SHOP_POS.x - 1.1, SHOP_POS.z + 3.75],
  [-3, DEPOT_Z, 3, DEPOT_Z + 3.6],
];
buildSideLots();
nudgeFromLots();
syncLots();

// ---------------------------------------------------------------- player + tool props
const player = buildPlayer(); scene.add(player);
// prestige cosmetics
const PU = player.userData;
// 2026-12-03: x-ray silhouette. In the dense areas buses, heaps, shops and walls often stand between the camera and you,
// so the parts of you that are hidden draw as a soft blue outline on top. The real body writes 1 to the stencil buffer
// where it is visible, and the silhouette only draws where the body was hidden (depth GREATER) and the stencil is not 1,
// so your own arms and hat never tint the rest of you. One extra draw per body part, no extra shadow casters.
const XRAY = new THREE.MeshBasicMaterial({ color: 0x3ec5f0, transparent: true, opacity: 0.6, depthWrite: false, depthFunc: THREE.GreaterDepth,
  stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
const xrayParts = [];
function bodyMat(m0) { const m = m0.clone(); Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); return m; }
function addXray(root) {
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.userData.xray) meshes.push(o); });
  for (const m of meshes) {
    m.material = bodyMat(m.material);
    const x = new THREE.Mesh(m.geometry, XRAY); x.userData.xray = true; x.renderOrder = 20; x.raycast = () => {};
    m.add(x); xrayParts.push(x);
  }
}
addXray(PU.body);
// outfits (Service Record) + prestige cosmetics. 'std' shows the gold hat / blue vest perks if bought.
function applyOutfit() {
  const O = OUTFITS.find(o => o.id === state.outfit && medalCount() >= o.need) || OUTFITS[0];
  const metal = O.metal ? { metalness: 0.7, roughness: 0.3 } : {};
  const hat = O.hat != null ? mat(O.hat, metal) : perkL('goldhat') ? mat(0xd4af37, { metalness: 0.75, roughness: 0.3, emissive: 0x3a2a00 }) : mat(0xffd60a);
  const vest = O.vest != null ? mat(O.vest) : perkL('vest') ? mat(0x1e6fd9) : mat(0xff7b00);
  for (const m of PU.hat) m.material = bodyMat(hat);
  for (const m of PU.vest) m.material = bodyMat(vest);
}
applyOutfit();
const P = { x: 3, z: -6, y: 0, rot: Math.PI, walkT: 0, moving: false };
if (state.pos && isFinite(state.pos.x) && isFinite(state.pos.z)) { P.x = state.pos.x; P.z = state.pos.z; }
const shovelProp = buildShovel(); shovelProp.position.set(-0.45, 0.95, 0.25); shovelProp.rotation.x = 0.5; PU.body.add(shovelProp);
const vacProp = buildVacPack(); vacProp.position.set(0.32, 1.05, -0.45); PU.body.add(vacProp);
const helmet = buildHazmat(); helmet.position.set(0, 1.6, 0); PU.body.add(helmet);
addXray(helmet);
const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xbde0fe, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
nozzle.rotation.x = -Math.PI / 2; nozzle.visible = false; PU.body.add(nozzle);
const excavator = buildExcavator(); excavator.visible = false; scene.add(excavator);
const magCrane = buildMagnetCrane(); magCrane.visible = false; scene.add(magCrane);
const magRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.3 }));
magRing.rotation.x = -Math.PI / 2; scene.add(magRing);
const stack = new THREE.Group(); stack.position.set(0, 2.15, 0); PU.body.add(stack);
function syncProps() {
  shovelProp.visible = tool('shovel') > 0;
  vacProp.visible = tool('vacuum') > 0;
  const hz = tool('hazmat') > 0 && areaAt(P.z) >= 2;
  helmet.visible = hz; PU.hat.forEach(h => { h.visible = !hz; });
  PU.pack.visible = !vacProp.visible;
}
function syncStack() {
  while (stack.children.length) stack.remove(stack.children[0]);
  let y = 0;
  state.pack.slice(-8).forEach((t, i) => {
    const m = buildItem(t); const sc = 0.55; m.scale.setScalar(sc); m.position.set((i % 2 ? 0.08 : -0.08), y, 0); m.rotation.y = i * 0.9;
    y += 0.22 + 0.06 * ITEMS[t].w; stack.add(m);
  });
}
syncProps(); syncStack();
const capacity = () => tval('carry');
const packWeight = () => state.pack.reduce((a, t) => a + ITEMS[t].w, 0);
// you can always carry one thing, however heavy, if your hands are empty
const canCarry = t => state.pack.length === 0 || packWeight() + ITEMS[t].w <= capacity();

// guide arrow (points to the hopper when the pack is full) + goal arrow
function makeGroundArrow(color, size) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.55 * size); sh.lineTo(0.5 * size, -0.2 * size); sh.lineTo(0.18 * size, -0.2 * size); sh.lineTo(0.18 * size, -0.55 * size);
  sh.lineTo(-0.18 * size, -0.55 * size); sh.lineTo(-0.18 * size, -0.2 * size); sh.lineTo(-0.5 * size, -0.2 * size); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false }));
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1b263b, transparent: true, opacity: 0.6, depthWrite: false }));
  o.scale.setScalar(1.25); o.position.y = -0.005; m.add(o); m.renderOrder = 2;
  return m;
}
const arrow = makeGroundArrow(0x80ed99, 0.9);
const arrowPivot = new THREE.Group(); arrowPivot.add(arrow); arrow.position.z = 1.6; arrowPivot.visible = false; scene.add(arrowPivot);
const gArrow = makeGroundArrow(0xffd60a, 1.0);
const gArrowPivot = new THREE.Group(); gArrowPivot.add(gArrow); gArrow.position.z = 1.9; gArrowPivot.visible = false; scene.add(gArrowPivot);
const reachRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 }));
reachRing.rotation.x = -Math.PI / 2; scene.add(reachRing);
const vacRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 48), new THREE.MeshBasicMaterial({ color: 0x8ecae6, transparent: true, opacity: 0.35 }));
vacRing.rotation.x = -Math.PI / 2; scene.add(vacRing);

// ---------------------------------------------------------------- particles
const partGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
const parts = [];
for (let i = 0; i < 140; i++) { const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); parts.push({ m, v: new THREE.Vector3(), t: 1, life: 1 }); }
let partIdx = 0;
function burst(x, y, z, n, colors, power = 4) {
  if (NORENDER) return;
  for (let i = 0; i < n; i++) {
    const p = parts[partIdx++ % parts.length];
    p.m.position.set(x, y, z); p.m.visible = true; p.m.material.color.setHex(colors[i % colors.length]);
    p.v.set(rand(-1, 1) * power, rand(0.5, 1.5) * power, rand(-1, 1) * power); p.t = 0; p.life = rand(0.45, 0.9);
  }
}
function updateParticles(dt) {
  for (const p of parts) {
    if (p.t >= p.life) continue;
    p.t += dt; p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 8;
    const s = 1 - p.t / p.life; p.m.scale.setScalar(Math.max(0.01, s));
    if (p.t >= p.life) p.m.visible = false;
  }
}

// ---------------------------------------------------------------- movement + collision
const PR = 0.45;
function walkable(x, z) {
  if (z >= HUB.z0) return x > HUB.x0 + PR && x < HUB.x1 - PR && z < HUB.z1 - PR;
  const k = areaAt(z), A = AREAS[k];
  const inRamp = Math.abs(x) < RAMP_HALF - PR;
  if (k > 0 && z >= A.z1) return inRamp && state.blockers[k] && (state.areas[k] || z > A.z1 + 0.7); // on the ramp
  if (!state.areas[k]) return false;
  if (x <= A.x0 + PR || x >= A.x1 - PR) return false;
  if (k === LAST && z < END_Z + 0.7) return false;
  if (z < A.z0 + PR && !inRamp) return false;              // cliff to the next terrace
  if (k > 0 && z > A.z1 - PR && !inRamp) return false;      // edge drop to the ramp band
  return true;
}
function circlesNear(x, z) {
  const out = [];
  for (const st of stations) if (st.mesh && Math.abs(st.z - z) < 4) out.push([st.x, st.z, 1.45]);
  out.push([hopper.position.x, hopper.position.z, 0.95]);
  for (const o of objs) {
    const s = OBJECTS[o.kind] && OBJECTS[o.kind].solid;
    if (s && Math.abs(o.x - x) < 4 && Math.abs(o.z - z) < 4) out.push([o.x, o.z, s + 0.1]);
  }
  return out;
}
function pushOut(x, z, mx, mz) {
  for (const [cx, cz, r0] of circlesNear(x, z)) {
    const r = r0 + PR; let dx = x - cx, dz = z - cz; const d = Math.hypot(dx, dz);
    if (d < r && d > 1e-4) {
      dx /= d; dz /= d;
      let tx = -dz, tz = dx; if (tx * mx + tz * mz < 0) { tx = -tx; tz = -tz; }
      const pen = r - d; x = cx + dx * r + tx * pen * 0.8; z = cz + dz * r + tz * pen * 0.8;
    }
  }
  for (const [x0, z0, x1, z1] of RECTS) {
    if (x > x0 - PR && x < x1 + PR && z > z0 - PR && z < z1 + PR) {
      const dl = x - (x0 - PR), dr = (x1 + PR) - x, du = z - (z0 - PR), dd = (z1 + PR) - z, m = Math.min(dl, dr, du, dd);
      if (m === dl) x = x0 - PR; else if (m === dr) x = x1 + PR; else if (m === du) z = z0 - PR; else z = z1 + PR;
    }
  }
  return [x, z];
}
function moveBody(obj, mx, mz, dist) {
  // obj has x,z. returns true if it moved
  const nx = obj.x + mx * dist, nz = obj.z + mz * dist;
  let tx = obj.x, tz = obj.z;
  if (walkable(nx, nz)) { tx = nx; tz = nz; }
  else if (walkable(nx, obj.z)) tx = nx;
  else if (walkable(obj.x, nz)) tz = nz;
  else {
    // ramp assist: steer toward the ramp centre line when pushing into a cliff next to it
    const sx = Math.sign(-obj.x) * Math.min(Math.abs(obj.x), dist);
    if (Math.abs(obj.x) < RAMP_HALF + 1.5 && walkable(obj.x + sx, obj.z + mz * dist * 0.5)) { tx = obj.x + sx; tz = obj.z + mz * dist * 0.5; }
  }
  const [px, pz] = pushOut(tx, tz, mx, mz);
  if (walkable(px, pz)) { tx = px; tz = pz; }
  const moved = tx !== obj.x || tz !== obj.z;
  obj.x = tx; obj.z = tz;
  return moved;
}

// ---------------------------------------------------------------- input
const input = { jx: 0, jz: 0, joy: false, target: null, keys: {} };
const joyEl = document.getElementById('joy'), knobEl = document.getElementById('knob');
let ptr = null;
const raycaster = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const tapMarker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
tapMarker.rotation.x = -Math.PI / 2; scene.add(tapMarker);
let tapT = 1;
// Pointer: a drag that starts anywhere (the canvas OR a world label such as a station, stall or character name)
// is the floating joystick; a short tap on a label fires that label, a short tap on the canvas walks / talks / serves.
let lastJoyEnd = -1e9;
function startPtr(e, onTap) {
  unlockAudio();
  if (ptr) return;
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), joy: false, onTap: onTap || null };
  (e.currentTarget && e.currentTarget.setPointerCapture ? e.currentTarget : canvas).setPointerCapture?.(e.pointerId);
}
canvas.addEventListener('pointerdown', e => startPtr(e, null));
window.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0, d = Math.hypot(dx, dy);
  if (!ptr.joy && d > 12) {
    ptr.joy = true; input.joy = true; input.target = null;
    joyEl.style.display = 'block'; joyEl.style.left = ptr.x0 + 'px'; joyEl.style.top = ptr.y0 + 'px';
  }
  if (ptr.joy) {
    const R = 55, k = Math.min(d, R) / (d || 1);
    knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const mag = Math.min(d / R, 1);
    input.jx = dx / (d || 1) * mag; input.jz = dy / (d || 1) * mag;
  }
});
function endPtr(e) {
  if (!ptr || e.pointerId !== ptr.id) return;
  const held = performance.now() - ptr.t0;
  if (ptr.joy) lastJoyEnd = performance.now();
  else if (ptr.onTap) { if (held < 900 && e.type !== 'pointercancel') ptr.onTap(); }
  else if (held < 350) tapAt(e.clientX, e.clientY);
  ptr = null; input.joy = false; input.jx = input.jz = 0;
  joyEl.style.display = 'none'; knobEl.style.transform = '';
}
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);
function screenOf(x, y, z) {
  const [sx, sy, sz] = ui.project(new THREE.Vector3(x, y, z));
  return sz <= 1 ? [sx, sy] : null;
}
function folkAtTap(cx, cy, wx, wz) {
  let best = null, bestD = 1e9;
  const consider = (f, d) => { if (d < bestD) { bestD = d; best = f; } };
  for (const f of folk) {
    if (!state.areas[f.k] || !f.m.visible) continue;
    const sc = screenOf(f.x, f.y + 1.35, f.z);
    if (sc && Math.hypot(cx - sc[0], cy - sc[1]) < 72) consider(f, Math.hypot(cx - sc[0], cy - sc[1]) / 80);
    if (wx != null) {
      const dw = Math.hypot(wx - f.x, wz - f.z);
      if (dw < 2.3) consider(f, dw);
    }
    const L = sideLots(f.k);
    const camp = screenOf(L.campX, f.y + 1.1, L.campZ);
    if (camp && Math.hypot(cx - camp[0], cy - camp[1]) < 80) consider(f, Math.hypot(cx - camp[0], cy - camp[1]) / 80 + 0.15);
    if (wx != null && Math.hypot(wx - L.campX, wz - L.campZ) < 2.4) consider(f, Math.hypot(wx - L.campX, wz - L.campZ) + 0.1);
  }
  return best;
}
function tillAtTap(cx, cy, wx, wz) {
  for (const sh of shops) {
    if (sh.k >= 0 && !state.areas[sh.k]) continue;
    const sc = screenOf(sh.serve.x, sh.y + 1.2, sh.serve.z);
    if (sc && Math.hypot(cx - sc[0], cy - sc[1]) < 64) return sh;
    if (wx != null && Math.hypot(wx - sh.serve.x, wz - sh.serve.z) < 1.8) return sh;
  }
  // 2026-12-04: a tap on the shop itself (roof, walls, counter, display rack) also means "go to the till". The hub roof
  // hides the counter from the default camera, so taps on it used to walk you into the wall behind the shop.
  const hit = shopMeshAtTap();
  return hit;
}
function shopMeshAtTap() {
  const meshes = []; for (const sh of shops) if (sh.mesh.visible && (sh.k < 0 || state.areas[sh.k])) meshes.push(sh.mesh);
  const h = raycaster.intersectObjects(meshes, true)[0];
  if (!h) return null;
  for (let o = h.object; o; o = o.parent) { const sh = shops.find(s => s.mesh === o); if (sh) return sh; }
  return null;
}
// 2026-12-04: tap-to-walk steers round buildings (hub shop, counter, rack, kiosks, depot) instead of walking into
// their wall and stopping. One or two corner waypoints, only when the straight line crosses a building.
function segHitsRect(ax, az, bx, bz, r, pad) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.25));
  for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) return true; }
  return false;
}
const segClear = (ax, az, bx, bz) => !RECTS.some(r => segHitsRect(ax, az, bx, bz, r, PR * 0.9));
function routeTo(tx, tz) {
  if (segClear(P.x, P.z, tx, tz)) return [];
  const hit = RECTS.filter(r => segHitsRect(P.x, P.z, tx, tz, r, PR * 0.9));
  const pts = []; for (const r of hit) { const g = PR + 0.75; pts.push([r[0] - g, r[1] - g], [r[2] + g, r[1] - g], [r[0] - g, r[3] + g], [r[2] + g, r[3] + g]); }
  const ok = ([x, z]) => walkable(x, z), L = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
  let best = null, bl = 1e9;
  for (const a of pts) if (ok(a) && segClear(P.x, P.z, a[0], a[1])) {
    if (segClear(a[0], a[1], tx, tz)) { const l = L(P.x, P.z, a[0], a[1]) + L(a[0], a[1], tx, tz); if (l < bl) { bl = l; best = [a]; } }
    else for (const b of pts) if (b !== a && ok(b) && segClear(a[0], a[1], b[0], b[1]) && segClear(b[0], b[1], tx, tz)) {
      const l = L(P.x, P.z, a[0], a[1]) + L(a[0], a[1], b[0], b[1]) + L(b[0], b[1], tx, tz); if (l < bl) { bl = l; best = [a, b]; } }
  }
  return best ? best.map(([x, z]) => ({ x, z })) : [];
}
function walkTarget(x, z) { input.target = { x, z, via: routeTo(x, z) }; }
// 2026-12-04 pm: walk to a shop in the next terrace up/down. Tap-to-walk is a straight line, so it would stop at the
// cliff; go via the middle of each ramp (the ramps sit on x = 0) and round the kiosk at the end.
function walkVia(x, z) {
  const a = areaAt(P.z), b = areaAt(z), via = [];
  if (a !== b && a >= 0 && b >= 0) {
    const dir = b > a ? 1 : -1;
    for (let k = a; k !== b; k += dir) {
      const R = RAMPS[dir > 0 ? k + 1 : k]; // the ramp between area k and its neighbour
      const near = dir > 0 ? R.zBot + 1.2 : R.zTop - 1.2, far = dir > 0 ? R.zTop - 1.2 : R.zBot + 1.2;
      via.push({ x: 0, z: near }, { x: 0, z: far });
    }
  }
  if (!via.length) return walkTarget(x, z);
  const sx = P.x, sz = P.z, last = via[via.length - 1];
  P.x = last.x; P.z = last.z; const tail = routeTo(x, z); P.x = sx; P.z = sz; // corner waypoints from the last ramp point
  input.target = { x, z, via: via.concat(tail) };
}
function walkToTill(sh) {
  walkTarget(sh.serve.x, sh.serve.z);
  tapMarker.position.set(sh.serve.x, heightAt(sh.serve.x, sh.serve.z) + 0.04, sh.serve.z); tapT = 0;
  sfx.tap(); lastTap = 'till:' + sh.id;
}
let lastTap = null;
function tapAt(cx, cy) {
  lastTap = null;
  const ndc = new THREE.Vector2(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  groundPlane.constant = -P.y;
  const hit = new THREE.Vector3();
  const onGround = raycaster.ray.intersectPlane(groundPlane, hit);
  const wx = onGround ? hit.x : null, wz = onGround ? hit.z : null;
  const f = folkAtTap(cx, cy, wx, wz);
  if (f) {
    input.target = null;
    talkFolk(f, true);
    sfx.tap();
    return lastTap = 'folk:' + f.def.id;
  }
  const sh = tillAtTap(cx, cy, wx, wz);
  if (sh) {
    walkTarget(sh.serve.x, sh.serve.z);
    tapMarker.position.set(sh.serve.x, heightAt(sh.serve.x, sh.serve.z) + 0.04, sh.serve.z); tapT = 0;
    sfx.tap();
    return lastTap = 'till:' + sh.id;
  }
  const spt = spotAtTap(cx, cy, wx, wz);
  if (spt) {
    if (spotReady(spt)) { sfx.tap(); tapSpot(spt); return lastTap = 'spot:' + spt.key; }
    if (performance.now() - spotToastT > 2500) { spotToastT = performance.now(); ui.toast(spotWhy(spt), 2200, HINT); } // not playable now: say why, and the tap still walks
  }
  if (onGround) {
    walkTarget(hit.x, hit.z);
    tapMarker.position.set(hit.x, heightAt(hit.x, hit.z) + 0.04, hit.z); tapT = 0;
    sfx.tap();
    return lastTap = 'walk';
  }
  return lastTap = null;
}
window.addEventListener('keydown', e => { if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return; input.keys[e.key.toLowerCase()] = true; unlockAudio(); });
window.addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; });
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- money
let depotAcc = 0, depotAccT = 0;
function earn(n, where, cls = 'cash') {
  state.cash += n; state.totalEarned += n;
  if (where) ui.float('+$' + fmt(n), where, cls);
  ui.bumpCash();
}
const allowance = () => { let k = 0; for (let i = 0; i < AREAS.length; i++) if (state.areas[i]) k = i; return AREAS[k].allowance; };

// ---------------------------------------------------------------- working on the yard
const REACH = 1.25;
const reach = () => (tool('reach') ? T.reach.value(tool('reach')) : REACH);
const defOf = o => (o.kind === 'blocker' ? OBJECTS[o.type] : OBJECTS[o.kind]);
const needTool = o => (o.kind === 'item' ? null : defOf(o).tool);
function distTo(o) {
  if (o.kind === 'blocker') return Math.abs(P.x) < RAMP_HALF + 0.8 && P.z > o.z ? Math.max(0, P.z - (o.z + 1.0)) : 99;
  return Math.hypot(o.x - P.x, o.z - P.z) - o.r;
}
// Speed boost: pickup. Strength boost: everything breakable (walls by tool or by hand, heavy objects, piles, slabs, buses...).
const workRate = o => workRate0(o) * (o.kind === 'item' ? bm('speed') : bm('strength'));
function workRate0(o) { // fraction of the job per second
  if (o.kind === 'item') return 1 / ((0.35 + 0.22 * ITEMS[o.type].w) * tval('gloves') * PRESTIGE.workMult(TIER));
  const d = defOf(o), L = tool(d.tool);
  if (o.kind === 'blocker') {
    // Right tool (and higher levels) is many times faster; bare hands are slow but always possible.
    if (L) return T[d.tool].value(L) / d.work;
    return 1 / ((d.handWork || 240) * Math.max(d.handFloor || 0, tval('gloves')) * perkV('callous'));
  }
  return L ? T[d.tool].value(L) / d.work : 0;
}
const workable = o => (o.kind === 'item' ? canCarry(o.type) && !o.claim && !o.pop : o.kind === 'blocker' || tool(needTool(o)) > 0);
const pausedJobs = new Set(); // big objects left part-done (shown with a ⏸ label; progress kept; saved in objWork since 2026-12-08 pm)
// 2026-12-08 pm: restore part-done big objects saved in objWork (progress kept + ⏸ label)
for (const [k, id, w] of state.objWork || []) { const o = objs.find(o => o.k === k && o.id === id && !o.loose && o.kind !== 'item'); if (o && !o.dead) { o.work = Math.max(o.work, w); pausedJobs.add(o); } }
let target = null, lastHinted = null, hintT = 0, fullHinted = false, workAnim = 0, workSndT = 0, sndTarget = null;
// per-tool hit sounds on a beat while you work. Light junk is quiet (the pickup chime is enough); heavy lifts and walls by hand thud.
function workSound(o) {
  if (o.kind === 'item') { const w = ITEMS[o.type].w; return w >= 3 ? sfx.work('hand', true) : 9; }
  const t = o.kind === 'blocker' ? OBJECTS[o.type].tool : needTool(o);
  if (o.kind === 'blocker' && !tool(t)) return sfx.work('hand', true);
  return sfx.work(t);
}
const TOOL_ICON = { shovel: '🪏', vacuum: '🌀', digger: '🚜', hazmat: '☣️', magnet: '🧲', jackhammer: '🔨', bulldozer: '🛻', torch: '⚡' };
function nearbyTargets() {
  let best = null, bestD = 1e9, blocked = null, blockedD = 1e9;
  for (const o of objs) {
    if (Math.abs(o.x - P.x) > 5.5 || Math.abs(o.z - P.z) > 5.5) continue;
    const d = distTo(o); if (d > reach()) continue;
    if (workable(o)) { if (d < bestD) { bestD = d; best = o; } } else if (d < blockedD) { blockedD = d; blocked = o; }
  }
  for (let k = 1; k < blockers.length; k++) {
    const b = blockers[k]; if (state.blockers[k]) continue;
    const d = distTo(b); if (d > reach()) continue;
    if (workable(b)) { if (d < bestD) { bestD = d; best = b; } } else if (d < blockedD) { blockedD = d; blocked = b; }
  }
  return { best, blocked };
}
function updateWork(dt) {
  hintT -= dt;
  if (target && (target.dead || distTo(target) > reach() + 0.3 || !workable(target))) {
    // 2026-12-07 eve: walls keep their progress when you step away (they take minutes by hand; a letter, the shop bell or a
    // customer used to halve it). Other jobs are short and still lose half.
    // 2026-12-08 am: big yard objects (containers, buses, heaps, slabs, wrecks...) keep their progress too. In the dense areas a
    // tap-walk brushes past other big objects and starts on them, which silently halved the one you were on (18–60 s jobs).
    // The work needed is unchanged (same rate, same total); a ⏸ label marks the job so you can tap back to it. Loose items still lose half.
    if (target.kind === 'item') target.work *= 0.5;
    else if (target.kind !== 'blocker' && !target.dead && target.work > 0.02) pausedJobs.add(target);
    // 2026-12-08 pm: no instant drop here any more; the magnet-lift height eases down in updateLiftVis() (render)
    if (!target.dead && isMagnetObj(target)) liftedVis.add(target);
    target = null;
  }
  const { best, blocked } = nearbyTargets();
  if (!target) target = best;
  if (target) {
    target.work += workRate(target) * dt;
    workAnim += dt;
    if (target !== sndTarget) { sndTarget = target; workSndT = 0; } // a new job starts on the beat
    workSndT -= dt;
    if (workSndT <= 0 && !AUTOPLAY) workSndT = workSound(target);
    if (target.work >= 1) finishWork(target);
  } else workAnim = 0;
  if (!target && blocked && (hintT <= 0 && blocked !== lastHinted || hintT <= -6)) {
    hintT = 2.5; lastHinted = blocked;
    if (blocked.kind === 'item') {
      if (!fullHinted) { packFullToast(); sfx.full(); fullHinted = true; }
    } else if (blocked.kind === 'blocker') {
      const t = needTool(blocked), d = defOf(blocked);
      if (!tool(t)) ui.toast(`${d.emoji} ${d.name}: tough by hand. A ${TOOL_ICON[t]} <b>${T[t].name}</b> is much faster.`, 2200, HINT);
    } else {
      const t = needTool(blocked), d = defOf(blocked);
      ui.toast(`${d.emoji} ${d.name}: needs the ${TOOL_ICON[t]} <b>${T[t].name}</b> (🛒 Tools)`, 2200, HINT);
    }
  }
  if (state.pack.length === 0) fullHinted = false;
}
function finishWork(o) {
  o.dead = true; target = null;
  const y = heightAt(o.x, o.z);
  if (o.kind === 'item') {
    removeObj(o);
    collect(o);
    multiGrab(o);
    return;
  }
  if (o.kind === 'blocker') {
    state.blockers[o.k] = true; o.mesh.visible = false;
    if (!tool(OBJECTS[o.type].tool)) state.stats.handWalls = (state.stats.handWalls || 0) + 1;
    burst(0, o.mesh.position.y + 1, o.z, 40, [0x6c757d, 0xffd60a, 0xe63946, 0xffffff], 7);
    const ys = OBJECTS[o.type].yields || [];
    ys.forEach((t, i) => {
      let x = (i % 2 ? 1 : -1) * (1.2 + (i % 5) * 0.55), z = o.z + 2.2 + (i % 3) * 0.7;
      for (let tries = 0; tries < 14; tries++) {
        const a = (i / Math.max(1, ys.length)) * 6.28 + tries * 0.7, r = 1.6 + Math.random() * 1.4;
        const tx = Math.max(-RAMP_HALF + 0.8, Math.min(RAMP_HALF - 0.8, 0)) + Math.cos(a) * r;
        const tz = o.z + 2.0 + Math.abs(Math.sin(a)) * r;
        if (walkable(tx, tz) || areaAt(tz) === o.k - 1) { x = tx; z = tz; break; }
      }
      const l = spawnLoose(t, x, z, Math.max(0, o.k - 1), { pop: true, from: [0, o.z] });
    });
    openArea(o.k);
    sfx.levelup(); ui.toast(`💥 ${OBJECTS[o.type].name} cleared! The way to ${AREAS[o.k].name} is open.`, 3200);
    save(); return;
  }
  removeObj(o);
  state.cleared[o.k].push(o.id);
  const d = OBJECTS[o.kind];
  burst(o.x, y + 0.6, o.z, o.kind === 'container' ? 30 : 18, o.kind === 'barrel' ? [0x80ff72, 0xffd60a, 0x38b000] : o.kind === 'container' ? [o.mesh.userData.color || 0xe76f51, 0x6c757d, 0xffffff] : [0x8d6e4c, 0x6c757d, 0xffffff], 5);
  sfx.blast();
  if (o.kind === 'mound') state.stats.dug = (state.stats.dug || 0) + 1;
  if (o.kind === 'slab' || o.kind === 'heap' || o.kind === 'hulk') state.stats.broke = (state.stats.broke || 0) + 1;
  if (o.kind === 'container' || o.kind === 'beams') state.stats.lifted = (state.stats.lifted || 0) + 1;
  if (d.bounty) earn(d.bounty, new THREE.Vector3(o.x, y + 1.5, o.z), 'rare');
  o.yields.forEach((t, i) => {
    let x = o.x, z = o.z;
    for (let tries = 0; tries < 12; tries++) {
      const a = (i / Math.max(1, o.yields.length)) * 6.28 + tries * 0.7 + Math.random() * 0.5, r = (o.r * 0.6) + 0.5 + Math.random() * 0.8;
      const tx = o.x + Math.cos(a) * r, tz = o.z + Math.sin(a) * r;
      if (walkable(tx, tz) && areaAt(tz) === o.k) { x = tx; z = tz; break; }
    }
    const l = spawnLoose(t, x, z, o.k, { pop: true, from: [o.x, o.z] });
    if (ITEMS[t].find) { ui.toast(`✨ You found a <b>${ITEMS[t].emoji} ${ITEMS[t].name}</b>! Put it in your shop.`, 3200); sfx.star(); }
  });
}
// Multi-Grab Rake: one grab also scoops up to (N-1) more nearby items that fit in the pack
function multiGrab(first) {
  const n = tool('multigrab') ? T.multigrab.value(tool('multigrab')) - 1 : 0;
  if (n <= 0) return 0;
  const R = reach() + 0.6, near = [];
  for (const o of objs) {
    if (o.kind !== 'item' || o.claim || o.pop || o.dead || ITEMS[o.type].find) continue;
    if (Math.abs(o.x - P.x) > R + 0.5 || Math.abs(o.z - P.z) > R + 0.5) continue;
    const d = Math.hypot(o.x - P.x, o.z - P.z); if (d <= R) near.push([d, o]);
  }
  near.sort((a, b) => a[0] - b[0]);
  let got = 0;
  for (const [, o] of near) {
    if (got >= n) break;
    if (!canCarry(o.type) || state.pack.length === 0) break;
    o.dead = true; removeObj(o); collect(o); got++;
  }
  if (got) { state.stats.multi = (state.stats.multi || 0) + got; ui.float('🤲 +' + got, new THREE.Vector3(P.x, P.y + 2.8, P.z), 'item'); }
  return got;
}
// Auto-Grab Drone: grabs light/medium junk (w <= 3) near you into the pack on its own
let droneT = 0, droneMesh = null;
function updateDrone(dt) {
  const L = tool('drone');
  if (!L) { if (droneMesh) droneMesh.visible = false; return; }
  if (!droneMesh) {
    droneMesh = new THREE.Group();
    const body = new THREE.Mesh(GEO.cyl, mat(0x3a86ff, { metalness: 0.5, roughness: 0.3 })); body.scale.set(0.7, 0.2, 0.7); droneMesh.add(body);
    for (const [x, z] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { const r = new THREE.Mesh(GEO.cyl, mat(0x212529)); r.scale.set(0.45, 0.03, 0.45); r.position.set(x, 0.12, z); droneMesh.add(r); }
    const eye = new THREE.Mesh(GEO.sph, mat(0x80ed99, { emissive: 0x38b000, emissiveIntensity: 0.8 })); eye.scale.setScalar(0.2); eye.position.y = -0.12; droneMesh.add(eye);
    scene.add(droneMesh);
  }
  const t = performance.now() / 1000;
  droneMesh.visible = true;
  droneMesh.position.set(P.x + Math.cos(t * 1.3) * 1.2, P.y + 3 + Math.sin(t * 2.1) * 0.2, P.z + Math.sin(t * 1.3) * 1.2);
  droneMesh.rotation.y = t * 3;
  droneT += dt * T.drone.value(L);
  if (droneT < 1) return;
  droneT = Math.min(droneT, 2);
  const R = droneRadius(L);
  let best = null, bd = 1e9;
  for (const o of objs) {
    if (o.kind !== 'item' || o.claim || o.pop || o.dead || ITEMS[o.type].find || ITEMS[o.type].w > 3) continue;
    if (Math.abs(o.x - P.x) > R || Math.abs(o.z - P.z) > R) continue;
    const d = Math.hypot(o.x - P.x, o.z - P.z); if (d > R || !canCarry(o.type) || Math.abs(heightAt(o.x, o.z) - P.y) > 1) continue;
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  droneT -= 1;
  best.dead = true; removeObj(best); collect(best);
  state.stats.droned = (state.stats.droned || 0) + 1;
  burst(best.x, P.y + 0.5, best.z, 6, [0x3a86ff, 0xffffff], 2);
}
// Wading: dense Phase 3 junk piles slow you down (Boots help, clearing helps more)
let wadeT = 0, wadeF = 1;
function wade(dt) {
  wadeT -= dt;
  if (wadeT > 0) return wadeF;
  wadeT = 0.2; wadeF = 1;
  const k = areaAt(P.z); if (k < 0 || !AREAS[k].gen.dense) return wadeF;
  let n = 0;
  for (const o of objs) {
    if (o.k !== k || o.kind !== 'item' || o.pop) continue;
    const dx = o.x - P.x, dz = o.z - P.z; if (dx * dx + dz * dz < 1.44) n++;
  }
  wadeF = Math.max(0.45, 1 - 0.09 * n);
  return wadeF;
}
// Distance culling: thousands of junk meshes, only the ones near the camera are drawn
let cullT = 0;
function cullObjs(dt) {
  cullT -= dt; if (cullT > 0) return; cullT = 0.25;
  for (const o of objs) {
    if (!o.mesh) continue;
    const dz = o.z - P.z, dx = o.x - P.x;
    o.mesh.visible = dz > -40 && dz < 24 && Math.abs(dx) < 34;
  }
  instDirty = true;
}
// an item leaves the yard into the player's pack
function collect(o, byHand) {
  if (o.loose) state.yp[o.k]++; else state.cleared[o.k].push(o.id);
  state.stats.picked++;
  if (byHand) return;
  state.pack.push(o.type);
  const it = ITEMS[o.type];
  if (it.find) state.stats.finds++;
  sfx.pickup(!!it.find);
  ui.float(it.emoji, new THREE.Vector3(P.x, P.y + 2.2, P.z), it.find ? 'rare' : 'item');
  syncStack();
  if (packWeight() >= capacity() && !fullHinted) { fullHinted = true; packFullToast(); sfx.full(); }
}
// 2026-12-06: the very first time, the objective card already says "Drop it on the conveyor" (and so does the belt label),
// so the toast only repeated it on top. Skip it then; later it says "them" when you carry more than one.
// 2026-12-12 am: deep in the big upper areas the belt can be 100+ m behind you, and "Drop them on the conveyor" didn't say
// where it was or that the walk can be cut. Past 30 m the toast gives the distance (the green ground arrow points the way), and
// at most every 3 minutes, when the conveyor can be extended, points at 🛒 Conveyor.
let extendTipAt = -1e9;
function packFullToast() {
  if (state.stats.sold < 1) return;
  const them = state.pack.length > 1 ? 'them' : 'it';
  const far = Math.round(beltEnd() - P.z);
  if (far < 30) { ui.toast(`🎒 Pack full! Drop ${them} on the ♻️ conveyor`, 2200, HINT); return; }
  let tip = '';
  const si = segInfo();
  if (si.ok && performance.now() - extendTipAt > 180000) { extendTipAt = performance.now(); tip = `<br><small>🛤️ Extend it in 🛒 Upgrades → Conveyor to cut the walk</small>`; }
  ui.toast(`🎒 Pack full! The ♻️ conveyor is <b>${far} m</b> back: follow the green arrow${tip}`, tip ? 3400 : 2400, HINT);
}
// vacuum pulls light junk into the pack
// the crane magnet pulls metal junk of any weight
function updateVacuum(dt) {
  pullJunk(dt, vacuumRadius(tool('vacuum')), 5 * tval('vacuum'), I => I.w <= 1);
  pullJunk(dt, magnetRadius(tool('magnet')), 4 * tval('magnet'), I => I.mat === 'metal');
}
function pullJunk(dt, R, sp, ok) {
  if (!R) return;
  for (let i = objs.length - 1; i >= 0; i--) {
    const o = objs[i];
    if (o.kind !== 'item' || o.claim || o.pop || ITEMS[o.type].find || !ok(ITEMS[o.type])) continue;
    const dx = P.x - o.x, dz = P.z - o.z; if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
    const d = Math.hypot(dx, dz); if (d > R || !canCarry(o.type) || Math.abs(heightAt(o.x, o.z) - P.y) > 1) continue;
    if (d < 0.6) { o.dead = true; removeObj(o); collect(o); continue; }
    const step = Math.min(d, sp * dt); o.x += dx / d * step; o.z += dz / d * step;
    o.mesh.position.set(o.x, heightAt(o.x, o.z) + 0.3, o.z); o.mesh.rotation.y += dt * 8; instDirty = true;
    o.sucked = 0.2;
  }
}

// ---------------------------------------------------------------- hopper -> belt -> stations -> depot
const beltItems = [];
let dropT = 0;
function beltItem(it, s) {
  const mesh = it.src === 'raw' || it.src === 'find' ? buildItem(it.t) : buildItem('goods');
  mesh.scale.setScalar(it.src === 'raw' || it.src === 'find' ? 0.8 : 0.9);
  scene.add(mesh);
  const b = { ...it, s, mesh }; beltItems.push(b); placeBeltItem(b); return b;
}
function rawBeltItem(t) { const I = ITEMS[t]; return { t, name: I.name, emoji: I.emoji, value: I.value, mat: I.mat || null, src: I.find ? 'find' : 'raw' }; }
function placeBeltItem(b) {
  const z = beltEnd() + b.s, x = b.lx || 0, y = heightAt(0, z) + 0.58;
  if (b.fly) { // 2026-12-07 eve: dropped junk arcs from your stack onto the belt, then lands with a little squash
    const F = b.fly, u = Math.min(1, F.t / F.dur), e = u * (2 - u);
    b.mesh.position.set(F.x + (x - F.x) * e, F.y + (y - F.y) * u + F.h * 4 * u * (1 - u), F.z + (z - F.z) * e);
    b.mesh.rotation.x = F.spin * u;
    if (u >= 1) { b.fly = null; b.land = 0.22; b.mesh.rotation.x = 0; if (Math.hypot(x - P.x, z - P.z) < 14) { burst(x, y - 0.25, z, F.w >= 3 ? 6 : 3, [0xadb5bd, 0x6c757d], F.w >= 3 ? 1.6 : 1.1); sfx.land(F.w); } }
    return;
  }
  b.mesh.position.set(x, y, z);
  if (b.land > 0) { const q = b.land / 0.22, sq = Math.sin(q * Math.PI) * 0.28; b.mesh.scale.set(b.sc * (1 + sq), b.sc * (1 - sq), b.sc * (1 + sq)); }
}
// throw a belt item from the player's stack: ~0.3 s arc, a lane offset so a dumped pack spreads across the belt instead of one blob
let tossN = 0;
function tossOnto(b, w, from) {
  b.lx = [-0.22, 0.12, -0.05, 0.22, -0.14, 0.05][tossN++ % 6];
  b.sc = b.mesh.scale.x;
  if (NORENDER) return;
  const f = from || { x: P.x, y: P.y + 2.15 + Math.min(1.6, stack.children.length * 0.25), z: P.z };
  b.fly = { t: 0, dur: 0.26 + Math.min(0.12, w * 0.02), x: f.x, y: f.y, z: f.z, h: 0.7, spin: (Math.random() < 0.5 ? -1 : 1) * 2.4, w };
  placeBeltItem(b);
}
// Drop onto any built segment, including the hopper just north of beltEnd. Unbuilt belt (z < beltEnd) is ignored.
function nearestBeltZ(z) { return Math.max(beltEnd() + 0.2, Math.min(DEPOT_Z - 0.15, z)); }
function onBuiltBelt(x, z) { return Math.abs(x) < 2.55 && z >= beltEnd() - 1.15 && z <= DEPOT_Z + 0.7; }
function dropPointNear(z) { const dz = nearestBeltZ(z); return { x: 1.5, z: dz, s: dz - beltEnd() }; }
function updateHopper(dt) {
  dropT -= dt;
  if (onBuiltBelt(P.x, P.z) && state.pack.length && dropT <= 0) {
    dropT = 0.07;
    const t = state.pack.shift();
    const bi = beltItem(rawBeltItem(t), nearestBeltZ(P.z) - beltEnd());
    tossOnto(bi, ITEMS[t].w);
    state.stats.sold++;
    sfx.sell(state.stats.sold);
    syncStack();
  }
}
function updateBelt(dt) {
  const v = BELT.speed.value(state.beltSpeed), L = beltLen(), e = beltEnd();
  for (let i = beltItems.length - 1; i >= 0; i--) {
    const b = beltItems[i];
    const z0 = e + b.s; b.s += v * dt; const z1 = e + b.s;
    if ((b.src === 'raw' && b.mat) || CHAIN_SRC[b.src]) {
      for (const st of stations) {
        const Lv = state.stations[st.def.id] || 0;
        if (Lv && z0 < st.z && z1 >= st.z && stationTakes(st.def, b) && st.queue.length < stationBuffer(Lv, st.def)) {
          st.queue.push(b); scene.remove(b.mesh); beltItems.splice(i, 1); b.mesh = null; break;
        }
      }
      if (!b.mesh) continue;
    }
    if (b.s >= L) { arrive(b); scene.remove(b.mesh); beltItems.splice(i, 1); continue; }
    if (b.fly) b.fly.t += dt;
    if (b.land > 0) { b.land -= dt; if (b.land <= 0) { b.land = 0; b.mesh.scale.setScalar(b.sc); } }
    placeBeltItem(b); b.mesh.rotation.y += dt * 0.5;
  }
  depotAccT -= dt;
  if (depotAcc > 0 && depotAccT <= 0) { ui.float('+$' + fmt(depotAcc), new THREE.Vector3(0, 4.2, DEPOT_Z + 1), 'cash'); depotAcc = 0; depotAccT = 0.5; sfx.cash(); }
}
function arrive(b) {
  state.stats.depot = (state.stats.depot || 0) + 1;
  if (b.src !== 'raw' && (b.src === 'find' || b.goods)) {
    if (state.stock.length < shopCap()) {
      state.stock.push({ t: b.t, name: b.name, emoji: b.emoji, value: b.value, src: b.src });
      syncRack();
      ui.float(b.emoji + ' → 🏪', new THREE.Vector3(SHOP_POS.x, 4.5, SHOP_POS.z + 2), 'item');
      return;
    }
    if (!shelfHinted) { shelfHinted = true; ui.toast('🏪 Shop shelves are full! Extra goods are sold at scrap price. Buy more 🗄️ Shelves.'); }
  }
  const v = Math.round((b.src === 'raw' ? b.value * SF.sorter.value(staffL('sorter')) : b.value) * perkV('haggler') * bm('lucky'));
  state.cash += v; state.totalEarned += v; depotAcc += v; ui.bumpCash();
}
let shelfHinted = false;
const PAD_OPEN_R = 2.6; // stand this close to an unbuilt station pad (and still) for its label to open the station card
const nearP = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r;
function updateStations(dt) {
  for (const st of stations) {
    const L = state.stations[st.def.id] || 0;
    if (!L || !st.mesh) continue;
    const U = st.mesh.userData;
    if (st.queue.length) {
      st.t += dt; U.gear.rotation.z += dt * 6; U.light.material = mat(0xffd60a, { emissive: 0xffd60a, emissiveIntensity: 0.9 });
      st.mesh.position.y = Math.sin(st.t * 30) * 0.03;
      if (st.t >= stationTime(L, st.def)) {
        st.t = 0; const inp = st.queue.shift();
        const out = {
          t: inp.t, name: st.def.chain ? chainOutName(st.def, inp.t) : st.def.id === 'bench' ? 'Refurbished ' + inp.name : st.def.out, emoji: st.def.outEmoji,
          value: Math.round(inp.value * stationMult(st.def, L)), mat: null, src: st.def.id, goods: st.def.goods,
        };
        const ob = beltItem(out, st.z - beltEnd() + 0.7); ob.sc = ob.mesh.scale.x; ob.land = 0.22; // pops out of the station with a squash
        state.stats.crafted++;
        if (st.def.chain) { state.stats.refined = (state.stats.refined || 0) + 1; if (nearP(st.x, st.z, 14)) sfx.refine(); }
        else if (nearP(st.x, st.z, 10)) sfx.craft();
        burst(0, 1.2, st.z + 0.7, 6, [st.def.color, 0xffffff], 2.5);
      }
    } else { st.t = 0; U.light.material = mat(0x80ed99, { emissive: 0x80ed99, emissiveIntensity: 0.3 }); st.mesh.position.y = 0; }
  }
}

// ---------------------------------------------------------------- shop customers + staff
const customers = [];
let custTimer = 4, custUid = 0;
const SHIRTS = [0xe63946, 0x3a86ff, 0x8338ec, 0xffbe0b, 0x2a9d8f, 0xf72585, 0x6a994e, 0xfb8500];
const markup = () => SH.display.value(shopL('display')) * perkV('haggler') * bm('lucky');
function openShops() { return shops.filter(sh => sh.k < 0 || state.areas[sh.k]); }
function shopOf(c) { return c.shop || shops[0]; }
function queued(sh) {
  if (sh) return customers.filter(c => shopOf(c) === sh && (c.st === 'in' || c.st === 'wait'));
  return customers.filter(c => c.st === 'in' || c.st === 'wait');
}
function playerAtTill() {
  for (const sh of openShops()) if (Math.hypot(P.x - sh.serve.x, P.z - sh.serve.z) < 1.6) return sh;
  return null;
}
function leavePath(c) {
  const sh = shopOf(c);
  if (sh.k < 0) return [{ x: c.x, z: sh.exitZ }, { x: sh.spawn.x, z: sh.exitZ }];
  return [{ x: sh.spawn.x, z: sh.spawn.z }];
}
// 2026-12-04: each area's kiosk draws its own crowd (looks only; prices and patience are the same everywhere).
// k = -1 is the hub shop, which keeps the mixed town crowd.
const CROWDS = {
  1: { name: 'bikers',     shirt: [0x343a40, 0x212529, 0x6c584c], legs: [0x1d3557, 0x212529], hat: [0x212529, null] },
  2: { name: 'mechanics',  shirt: [0x1d3557, 0x264653], legs: [0x1d3557, 0x264653], hat: [0xd62828, 0xf77f00] },
  3: { name: 'hikers',     shirt: [0xe63946, 0x3a86ff, 0xffbe0b, 0x2a9d8f], legs: [0x495057, 0x6c584c], hat: [0x8338ec, 0xf72585, 0x80ed99] },
  4: { name: 'clinic',     shirt: [0xf1faee, 0x8ecae6], legs: [0xf1faee, 0x8ecae6], hat: [0xffffff, 0x8ecae6] },
  5: { name: 'demolition', shirt: [0xa7c957, 0x4361ee], legs: [0x343a40, 0x1d3557], hat: [0xffffff, 0xd62828] }, // not orange/yellow: that's you
  6: { name: 'suits',      shirt: [0x2b2d42, 0x495057, 0x14213d], legs: [0x2b2d42, 0x14213d], hat: [null, null, 0x111111] },
};
function crowdLook(sh, n) {
  const C = CROWDS[sh.k], pick = (a, j) => a[(n + j) % a.length];
  if (!C) return { shirt: SHIRTS[n % SHIRTS.length], legs: [0x264653, 0x1d3557, 0x495057][n % 3], hair: [0x4a2c1a, 0x111111, 0xe9c46a, 0x9c6644][n % 4] };
  return { shirt: pick(C.shirt, 0), legs: pick(C.legs, 1), hat: pick(C.hat, 2), hair: [0x4a2c1a, 0x111111, 0xe9c46a, 0x9c6644, 0xadb5bd][n % 5] };
}
// 2026-12-04: half of all walk-ins head for the open shop nearest you, so the kiosk you are working beside gets
// customers you can actually serve (before, 6 of 7 went to kiosks far away and most walked off). Others pick at random.
const NEAR_BIAS = 0.5;
function nearestShop(opts) {
  let best = null, bd = 1e9;
  for (const sh of opts) { const d = Math.hypot(P.x - sh.serve.x, P.z - sh.serve.z) + Math.abs(P.y - sh.y) * 3; if (d < bd) { bd = d; best = sh; } }
  return best;
}
function spawnCustomer(to) {
  const opts = openShops();
  const sh = (to && opts.includes(to) && to) || (Math.random() < NEAR_BIAS && nearestShop(opts)) || opts[Math.floor(Math.random() * opts.length)] || shops[0];
  const m = buildPerson(crowdLook(sh, custUid));
  m.position.set(sh.spawn.x, heightAt(sh.spawn.x, sh.spawn.z), sh.spawn.z); scene.add(m);
  const c = { id: custUid++, m, x: sh.spawn.x, z: sh.spawn.z, st: 'in', path: sh.k < 0 ? [sh.corner] : [], patience: CUSTOMER.patience + 8 * SH.billboard.value(shopL('billboard')) + ASSIST.patience * staffL('assistant'), serve: 0, walkT: 0, shop: sh, want: rollWish() };
  c.pat0 = c.patience;
  assistWish(c);
  customers.push(c);
}
// 🛎️ Kiosk queue cue (2026-12-04 pm). Without a Cashier, customers only get served while you stand at a till. When
// people are queueing at a shop you can't see, a bell pill (bottom left) says where and how long they'll wait;
// tap it to walk there (round the shop, and via the ramp if it's one terrace up or down). Looks/help only: prices,
// patience and how often customers come are unchanged.
const BELL = { near: 9, far: 75 };
// 2026-12-05 eve: short names so the pill never cuts them off ("Junk & Treasu…", "Condemned Heights ki…" used to be clipped at 390 px)
const SHOP_SHORT = ['Foothills', 'Slopes', 'Ridge', 'Summit', 'Quarantine', 'Heights', 'Contempt'];
const shopName = sh => sh.k < 0 ? 'Hub shop' : (SHOP_SHORT[sh.k] || AREAS[sh.k].name.replace(/^The /, '')) + ' kiosk';
let bellT = 0, bellShop = null, bellDing = {};
function bellTarget() {
  if (staffL('cashier') > 0 || !state.stock.length) return null;
  const at = playerAtTill(), pa = areaAt(P.z);
  let best = null, bd = 1e9;
  for (const sh of openShops()) {
    if (sh === at) continue;
    const q = queued(sh).filter(c => c.st === 'wait' || c.path.length === 0); if (!q.length) continue;
    const d = Math.hypot(P.x - sh.serve.x, P.z - sh.serve.z);
    if (d < BELL.near || d > BELL.far) continue;
    const sa = sh.k < 0 ? -1 : sh.k;
    if (Math.abs(Math.max(sa, 0) - Math.max(pa, 0)) > 1) continue; // more than one terrace away: too far to make it in time
    if (d < bd) { bd = d; best = { sh, n: q.length, d, pat: Math.min(...q.map(c => c.patience / (c.pat0 || CUSTOMER.patience))) }; }
  }
  return best;
}
// 2026-12-05 pm: the pill also gets an arrow pointing at that till (8 directions; the camera never turns, so world +x is right, +z is down).
function updateBell(dt) {
  bellT -= dt; if (bellT > 0) return; bellT = 0.25;
  if (AUTOPLAY) return;
  const b = bellTarget();
  bellShop = b ? b.sh : null;
  if (b && !(bellDing[b.sh.id] > state.t)) { bellDing[b.sh.id] = state.t + 25; sfx.bell(); }
  ui.setBell(b ? { name: shopName(b.sh), n: b.n, d: Math.round(b.d), pat: Math.max(0, b.pat), dir: Math.round(Math.atan2(b.sh.serve.z - P.z, b.sh.serve.x - P.x) / (Math.PI / 4)) * 45 } : null);
}
function bellGo() {
  const sh = bellShop; if (!sh) return false;
  input.joy = false; walkVia(sh.serve.x, sh.serve.z);
  tapMarker.position.set(sh.serve.x, heightAt(sh.serve.x, sh.serve.z) + 0.04, sh.serve.z); tapT = 0;
  sfx.tap(); lastTap = 'bell:' + sh.id;
  return true;
}
// Customer wishes (2026-12-02 pm): some customers come in for something specific (a find or one kind of crafted good).
// A thought bubble shows it; if it's on your shelves they take it and add a tip. Otherwise they buy any item as before,
// so wishes never make a sale worse, they just reward stocking a mix (crafting with several stations, keeping finds).
const WISH = { chance: 0.45, tip: 1.3 };
const wishEmoji = src => src === 'find' ? '💎' : (ST[src] && ST[src].outEmoji) || '📦';
const wishName = src => src === 'find' ? 'a rare find' : (ST[src] && ST[src].out) || 'goods';
function rollWish() {
  if (Math.random() > WISH.chance) return null;
  const opts = [...new Set(['find', ...STATIONS.filter(d => d.goods && ((state.stations[d.id] || 0) > 0 || state.stock.some(it => it.src === d.id))).map(d => d.id)])];
  if (opts.length < 2 && Math.random() < 0.5) return null; // with no goods stations yet, fewer collectors
  return opts[Math.floor(Math.random() * opts.length)];
}
const hasWish = c => c.want && state.stock.some(it => it.src === c.want);
// 🛍️ Shop Assistant (2026-12-03): when a collector wants something you don't stock, the assistant may show them a kind
// of good or find you DO have (30% per level), so the wish is met and they tip. It never invents stock or raises prices.
const ASSIST = { steer: 0.3, patience: 5 };
const wishable = () => [...new Set(state.stock.map(it => it.src).filter(src => src === 'find' || (ST[src] && ST[src].goods)))];
function assistWish(c) {
  const L = staffL('assistant');
  if (!L || !c.want || hasWish(c) || Math.random() >= ASSIST.steer * L) return;
  const opts = wishable(); if (!opts.length) return;
  c.want = opts[Math.floor(Math.random() * opts.length)]; c.steered = true;
  state.stats.steered = (state.stats.steered || 0) + 1;
  const who = c.shop && c.shop.helper ? c.shop.helper : assistant;
  if (who.visible) { ui.float('🛍️ ' + wishEmoji(c.want) + '?', new THREE.Vector3(who.position.x, who.position.y + 2.7, who.position.z), 'item'); who.userData.wave = 0.9; }
}
function custWalk(c, tx, tz, dt) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const s = Math.min(d, CUSTOMER.speed * dt); c.x += dx / d * s; c.z += dz / d * s;
  c.m.rotation.y = Math.atan2(dx, dz); c.walkT += dt * 9;
  return d - s < 0.05;
}
function waveHelpers(dt) { // the assistant raises an arm while pitching an item to a customer
  for (const h of [assistant, ...shops.map(sh => sh.helper).filter(Boolean)]) {
    const u = h.userData; if (!u.armR) continue;
    if (u.wave > 0) { u.wave -= dt; u.armR.rotation.x = -2.4 + Math.sin(u.wave * 18) * 0.35; } else if (u.armR.rotation.x) u.armR.rotation.x = 0;
  }
}
// 2026-12-12 eve: store timing. With several shops open, a player who stocked up and stood at a till often waited a minute
// or more for anyone (one walk-in per ~20 s spread over up to 8 shops, half of them at random). Now, when you step up to a
// till with stock on the shelves and nobody is queueing or walking to it, the next walk-in comes within ~3–5 s and heads for
// your till. At most once per normal walk-in interval, so stepping on and off a till can't call extra customers; the overall
// rate and prices are unchanged. The first stock after empty shelves also brings the first walk-in soon (shelves were empty,
// so the timer had been ticking for nobody).
let tillWas = null, tillNudgeT = -1e9, stockWas = 0, steerTo = null;
function updateCustomers(dt) {
  waveHelpers(dt);
  custTimer -= dt;
  const atNow = playerAtTill(), adsT = SH.ads.value(shopL('ads'));
  if (atNow && atNow !== tillWas && state.stock.length && !staffL('cashier') && !queued(atNow).length && state.t - tillNudgeT > adsT) {
    tillNudgeT = state.t; steerTo = atNow; custTimer = Math.min(custTimer, rand(3, 5));
  }
  if (state.stock.length && !stockWas) custTimer = Math.min(custTimer, rand(3, 6));
  tillWas = atNow; stockWas = state.stock.length;
  if (custTimer <= 0) {
    custTimer = adsT * rand(0.75, 1.25);
    if (state.stock.length > 0 && queued().length < CUSTOMER.maxQueue + SH.billboard.value(shopL('billboard'))) spawnCustomer(steerTo && playerAtTill() === steerTo ? steerTo : null);
    steerTo = null;
  }
  const cashierT = staffL('cashier') ? SF.cashier.value(staffL('cashier')) : 0;
  const at = playerAtTill();
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    const sh = shopOf(c);
    const q = queued(sh);
    let moving = false;
    if (c.st === 'in' || c.st === 'wait') {
      const slot = sh.queue[Math.min(Math.max(0, q.indexOf(c)), sh.queue.length - 1)];
      if (c.path.length) { moving = true; if (custWalk(c, c.path[0].x, c.path[0].z, dt)) c.path.shift(); }
      else { moving = !custWalk(c, slot.x, slot.z, dt); if (!moving) { c.st = 'wait'; c.m.rotation.y = sh.k < 0 ? Math.PI : Math.PI / 2; } }
      c.patience -= dt * (state.stock.length ? 1 : 4);
      if (c.st === 'wait' && q[0] === c && state.stock.length) {
        const t = Math.min(cashierT || 1e9, at === sh ? CUSTOMER.playerServe : 1e9);
        if (t < 1e9) { c.serve += dt; if (c.serve >= t) sell(c); }
      }
      if (c.patience <= 0 && c.st !== 'out') {
        c.st = 'out'; c.path = leavePath(c); state.stats.lost = (state.stats.lost || 0) + 1;
        ui.float('😠', new THREE.Vector3(c.x, 2.6, c.z), 'item'); ui.setLabel('cust' + c.id, null, '');
      }
    } else if (c.st === 'out') {
      moving = true;
      if (custWalk(c, c.path[0].x, c.path[0].z, dt)) { c.path.shift(); if (!c.path.length) { scene.remove(c.m); customers.splice(i, 1); continue; } }
    }
    const b = c.m.userData;
    if (moving) { const s = Math.sin(c.walkT); b.armL.rotation.x = s * 0.6; b.armR.rotation.x = -s * 0.6; b.body.position.y = Math.abs(s) * 0.05; }
    else { b.armL.rotation.x = b.armR.rotation.x = 0; b.body.position.y = 0; }
    c.m.position.set(c.x, heightAt(c.x, c.z), c.z);
  }
}
function sell(c) {
  const wi = c.want ? state.stock.findIndex(it => it.src === c.want) : -1;
  const i = wi >= 0 ? wi : Math.floor(Math.random() * state.stock.length);
  const it = state.stock.splice(i, 1)[0];
  const price = Math.round(it.value * markup() * (wi >= 0 ? WISH.tip : 1));
  const sh = shopOf(c);
  earn(price, new THREE.Vector3(sh.till.x, sh.y + 2.8, sh.till.z), it.src === 'find' || wi >= 0 ? 'rare' : 'cash');
  if (wi >= 0) { state.stats.wishes = (state.stats.wishes || 0) + 1; ui.float(c.steered ? '🛍️🤩 +30% tip' : '🤩 +30% tip', new THREE.Vector3(c.x, 3.0, c.z), 'rare'); }
  sfx.cash(); state.stats.served++;
  c.st = 'out'; c.path = leavePath(c);
  if (state.stock.length && Math.random() < SH.vip.value(shopL('vip'))) {
    const j = Math.floor(Math.random() * state.stock.length), it2 = state.stock.splice(j, 1)[0], p2 = Math.round(it2.value * markup());
    earn(p2, new THREE.Vector3(sh.till.x, sh.y + 3.4, sh.till.z), 'rare'); state.stats.served++; state.stats.vip = (state.stats.vip || 0) + 1;
  }
  const crate = buildItem(it.src === 'find' ? it.t || 'watch' : 'goods'); crate.scale.setScalar(0.7); c.m.userData.carry.add(crate);
  ui.float(it.emoji, new THREE.Vector3(c.x, 2.4, c.z), 'item');
  ui.setLabel('cust' + c.id, null, '');
  syncRack();
}
// cashier (behind the till) and yard hands
const cashier = buildPerson({ shirt: 0x2a9d8f, legs: 0x264653, hat: 0xe76f51 }); cashier.position.set(TILL.x, 0, TILL.z - 0.75); cashier.visible = false; scene.add(cashier);
// the Shop Assistant stands beside the hub queue, facing the customers
const assistant = buildPerson({ shirt: 0x9d4edd, legs: 0x264653, hair: 0x4a2c1a }); assistant.position.set(TILL.x - 1.35, 0, TILL.z + 1.9); assistant.rotation.y = Math.PI / 2; assistant.visible = false; scene.add(assistant);
const hands = [];
function syncStaff() {
  cashier.visible = staffL('cashier') > 0;
  assistant.visible = staffL('assistant') > 0;
  syncLots();
  while (hands.filter(h => !h.heavy).length < staffL('hand')) {
    const m = buildPerson({ shirt: 0xff7b00, legs: 0x264653, hat: 0xffd60a }); scene.add(m);
    const h = { m, x: 2.5 + hands.length, z: 2, carry: [], st: 'seek', tgt: null, t: 0, stuck: 0, lx: 0, lz: 0, walkT: 0, heavy: false };
    m.position.set(h.x, 0, h.z); hands.push(h);
  }
  while (hands.filter(h => h.heavy).length < staffL('hauler')) {
    const m = buildPerson({ shirt: 0xffb703, legs: 0x1d3557, hat: 0x023047 }); m.scale.setScalar(1.15); scene.add(m);
    const h = { m, x: -2.5 - hands.length, z: 2, carry: [], st: 'seek', tgt: null, t: 0, stuck: 0, lx: 0, lz: 0, walkT: 0, heavy: true };
    m.position.set(h.x, 0, h.z); hands.push(h);
  }
}
function band(z) { const k = areaAt(z); return k < 0 ? 0 : k; }
// next point to walk to on the way to (tx, tz): routes through the ramp centre lines
function waypoint(x, z, tx, tz) {
  const b0 = band(z), b1 = band(tz);
  if (b0 === b1) return [tx, tz];
  if (b1 > b0) { const R = RAMPS[b0 + 1]; return (Math.abs(x) > RAMP_HALF - 1.2 || z > R.zBot + 1.5) ? [0, R.zBot + 0.8] : [0, R.zTop - 1.6]; }
  const R = RAMPS[b0]; return (Math.abs(x) > RAMP_HALF - 1.2 || z < R.zTop - 1.5) ? [0, R.zTop - 0.8] : [0, R.zBot + 1.6];
}
function handWeight(h) { return h.carry.reduce((a, t) => a + ITEMS[t].w, 0); }
// Yard Hands and Heavy Haulers; the Foreman makes both faster (+20%/lv) and carry more (+1/lv)
function crewStats(h) {
  const B = h.heavy ? HAULER : HAND, f = staffL('foreman');
  return { speed: B.speed * (1 + 0.2 * f), carry: B.carry + f, maxW: B.maxW, pickTime: B.pickTime };
}
function updateHands(dt) {
  for (const h of hands) {
    let tx = null, tz = null;
    const C = crewStats(h);
    if (h.st === 'seek') {
      if (!h.tgt || h.tgt.dead || !objs.includes(h.tgt)) {
        if (h.tgt) h.tgt.claim = null;
        h.tgt = null; let bd = 1e9;
        const room = C.carry - handWeight(h);
        for (const o of objs) {
          if (o.kind !== 'item' || o.claim || o.pop || ITEMS[o.type].w > Math.min(C.maxW, room) || ITEMS[o.type].find) continue;
          if (!state.areas[o.k]) continue;
          const d = Math.abs(o.x - h.x) + Math.abs(o.z - h.z) + Math.abs(o.k - band(h.z)) * 30 + (h.heavy && ITEMS[o.type].w < 3 ? 25 : 0); // haulers prefer heavy junk
          if (d < bd) { bd = d; h.tgt = o; }
        }
        if (h.tgt) h.tgt.claim = h; else if (h.carry.length) h.st = 'drop';
      }
      if (h.tgt) {
        tx = h.tgt.x; tz = h.tgt.z;
        if (Math.hypot(tx - h.x, tz - h.z) < 0.9) {
          tx = null; h.t += dt;
          if (h.t >= C.pickTime) {
            h.t = 0; const o = h.tgt; o.dead = true; removeObj(o); collect(o, true); h.carry.push(o.type); h.tgt = null;
            if (handWeight(h) >= C.carry) h.st = 'drop';
          }
        }
      }
    }
    if (h.st === 'drop') {
      const dp = dropPointNear(h.z);
      tx = dp.x; tz = dp.z;
      if (Math.hypot(tx - h.x, tz - h.z) < 1.3) {
        tx = null;
        for (const t of h.carry) { const bi = beltItem(rawBeltItem(t), dp.s + Math.random() * 0.3); tossOnto(bi, ITEMS[t].w, { x: h.x, y: heightAt(h.x, h.z) + 1.9, z: h.z }); state.stats.sold++; }
        h.carry = []; h.st = 'seek';
      }
    }
    const ud = h.m.userData;
    if (tx != null) {
      const [wx, wz] = waypoint(h.x, h.z, tx, tz);
      const dx = wx - h.x, dz = wz - h.z, d = Math.hypot(dx, dz) || 1;
      moveBody(h, dx / d, dz / d, Math.min(d, C.speed * dt));
      h.m.rotation.y = Math.atan2(dx, dz); h.walkT += dt * 9;
      const s = Math.sin(h.walkT); ud.armL.rotation.x = s * 0.6; ud.armR.rotation.x = -s * 0.6;
      if (Math.hypot(h.x - h.lx, h.z - h.lz) < 0.02 * dt * 60) { h.stuck += dt; if (h.stuck > 3) { h.stuck = 0; if (h.tgt) { h.tgt.claim = 'skip'; setTimeout(((o) => () => { if (o.claim === 'skip') o.claim = null; })(h.tgt), 20000); h.tgt = null; } h.x += rand(-1, 1); } }
      else h.stuck = 0;
      h.lx = h.x; h.lz = h.z;
    } else { ud.armL.rotation.x = ud.armR.rotation.x = 0; }
    while (ud.carry.children.length > h.carry.length) ud.carry.remove(ud.carry.children[ud.carry.children.length - 1]);
    while (ud.carry.children.length < h.carry.length) { const m = buildItem(h.carry[ud.carry.children.length]); m.scale.setScalar(0.5); m.position.y = ud.carry.children.length * 0.25; ud.carry.add(m); }
    h.m.position.set(h.x, heightAt(h.x, h.z), h.z);
  }
}

// ---------------------------------------------------------------- wayside hire + trade (left of each area)
// Trading is always worse than the proper craft + shop path, and never auto-fires just by walking past.
function folkNear(f) { return Math.hypot(P.x - f.x, P.z - f.z) < 1.85; }
const rateOf = f => Math.round((f.def.rate + perkV('friends')) * 100) / 100; // Old Friends perk
function tradeBuy(f) {
  if (!state.pack.length) { ui.toast(f.def.icon + ' ' + f.def.name.split(' ')[0] + ' needs junk in your pack to trade', 2200, HINT); return false; }
  const t = state.pack.shift();
  const I = ITEMS[t];
  const price = Math.round(I.value * rateOf(f));
  earn(price, new THREE.Vector3(f.x, f.y + 2.4, f.z), I.find ? 'rare' : 'cash');
  state.stats.sold++;
  state.stats.traded = (state.stats.traded || 0) + 1;
  syncStack();
  ui.toast(`${f.def.icon} ${f.def.name.split(' ')[0]} paid $${fmt(price)} (×${rateOf(f)} depot)`);
  sfx.cash();
  return true;
}
function tradeCraft(f) {
  if (!state.pack.length) { ui.toast(f.def.icon + ' ' + f.def.name.split(' ')[0] + ' needs matching junk in your pack (same material) to trade', 2200, HINT); return false; }
  const counts = {};
  for (const t of state.pack) {
    const I = ITEMS[t];
    if (!I.mat || I.find) continue;
    counts[I.mat] = (counts[I.mat] || 0) + 1;
  }
  const mat = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  if (!mat) { ui.toast(f.def.icon + ' ' + f.def.name.split(' ')[0] + ' needs matching raw junk in your pack (same material) to trade', 2200, HINT); return false; }
  const stDef = STATIONS.find(st => st.mat === mat);
  let value = 0, n = 0, last = null;
  const keep = [];
  for (const t of state.pack) {
    const I = ITEMS[t];
    if (I.mat === mat && !I.find && n < 4) { value += I.value; n++; last = t; }
    else keep.push(t);
  }
  state.pack = keep;
  const good = {
    t: last, name: stDef ? stDef.out : 'Salvaged goods', emoji: stDef ? stDef.outEmoji : '📦',
    value: Math.round(value * rateOf(f)), src: stDef ? stDef.id : 'goods',
  };
  if (state.stock.length < shopCap()) {
    state.stock.push(good); syncRack();
    ui.toast(`${f.def.icon} ${n} ${mat} → ${good.emoji} ${good.name} ($${fmt(good.value)}) on the shelves`);
  } else {
    earn(good.value, new THREE.Vector3(f.x, f.y + 2.4, f.z), 'cash');
    ui.toast(`${f.def.icon} Shelves are full — sold the goods at scrap ($${fmt(good.value)})`);
  }
  state.stats.crafted++;
  state.stats.traded = (state.stats.traded || 0) + 1;
  syncStack();
  sfx.buy();
  burst(f.x, f.y + 1.4, f.z, 10, [0x2a9d8f, 0xffd60a], 2.5);
  return true;
}
function tradePawn(f) {
  let i = state.pack.findIndex(t => ITEMS[t].find);
  let it = null, from = '';
  if (i >= 0) {
    const t = state.pack.splice(i, 1)[0];
    const I = ITEMS[t];
    it = { t, name: I.name, emoji: I.emoji, value: I.value, src: 'find' };
    from = 'pack';
    syncStack();
  } else if (state.stock.length) {
    it = state.stock.pop();
    from = 'shelf';
    syncRack();
  }
  if (!it) { ui.toast(f.def.icon + ' Bring a rare find, or have a shop good on the shelves', 2200, HINT); return false; }
  const price = Math.round(it.value * rateOf(f));
  earn(price, new THREE.Vector3(f.x, f.y + 2.4, f.z), it.src === 'find' ? 'rare' : 'cash');
  state.stats.traded = (state.stats.traded || 0) + 1;
  ui.toast(`${f.def.icon} Pawned ${it.emoji} ${it.name} for $${fmt(price)} (×${rateOf(f)}, from the ${from})`);
  sfx.cash();
  return true;
}
function hireFolk(f) {
  const id = f.def.hire;
  const lv = staffL(id);
  const st = SF[id];
  if (lv >= st.max) { ui.toast(`${f.def.icon} ${st.name} crew is already maxed`); return false; }
  const price = priceOf('staff', id);
  if (price == null) { ui.toast(`${f.def.icon} ${upLock(st) || 'Not available yet'}`); return false; }
  if (state.cash < price) { ui.shakeCash(); ui.toast(`Need $${fmt(price)} to hire`); sfx.error(); return false; }
  const ok = buy('staff', id);
  if (ok) ui.toast(`${f.def.icon} ${lv ? 'Trained' : 'Hired'} ${f.def.name.split(' ')[0]} — ${st.name} Lv ${staffL(id)}`);
  return ok;
}
// A tap on a hire character opens a hire card first (a stray tap near the left lot used to spend $600+ at once).
// Trades never spend cash, so they stay one tap.
function askHire(f) {
  const w = f.def, id = w.hire, st = SF[id], lv = staffL(id), price = priceOf('staff', id);
  if (lv >= st.max || price == null || state.cash < price) return hireFolk(f); // explains why (maxed / locked / cash)
  ui.modal({
    title: `${w.icon} ${w.name}`,
    html: `<div class="hirecard"><i>${w.title}</i><br>${st.desc}<div class="hlv">${st.icon} ${st.name} <b>Lv ${lv} → ${lv + 1}</b><br><small>${st.fmt(st.value(lv))} → <b>${st.fmt(st.value(lv + 1))}</b></small></div></div>`,
    buttons: [{ label: 'Not now', cls: 'ghost' }, { label: `${lv ? 'Train' : 'Hire'} · $${fmt(price)}`, cls: 'go', onClick: () => { f.cool = 0; if (hireFolk(f)) f.cool = 0.35; } }],
  });
  return true;
}
function talkFolk(f, ask) {
  if (f.cool > 0) return false;
  const w = f.def;
  let ok = false;
  if (w.role === 'hire') { if (ask) return askHire(f); ok = hireFolk(f); }
  else if (w.role === 'buy') ok = tradeBuy(f);
  else if (w.role === 'craft') ok = tradeCraft(f);
  else if (w.role === 'pawn') ok = tradePawn(f);
  if (ok) f.cool = 0.35;
  return ok;
}
function folkPrompt(f) {
  const w = f.def;
  if (w.role === 'hire') {
    const id = w.hire, st = SF[id], lv = staffL(id);
    if (lv >= st.max) return `${w.icon} <b>${w.name}</b><br>${st.name} crew maxed`;
    const price = priceOf('staff', id);
    if (price == null) return `${w.icon} <b>${w.name}</b><br>${upLock(st) || st.name}`;
    return `${w.icon} <b>${w.name}</b><br>${lv ? 'Train' : 'Hire'} ${st.name} — $${fmt(price)}`;
  }
  if (w.role === 'buy') return `${w.icon} <b>${w.name}</b><br>Sells your pack at ×${rateOf({ def: w })} depot — tap to trade`;
  if (w.role === 'craft') return `${w.icon} <b>${w.name}</b><br>Crafts matching junk at ×${rateOf({ def: w })} — tap to trade`;
  if (w.role === 'pawn') return `${w.icon} <b>${w.name}</b><br>Pawns finds & shop goods at ×${rateOf({ def: w })} — tap to trade`;
  return `${w.icon} <b>${w.name}</b>`;
}
function updateFolk(dt) {
  for (const f of folk) {
    if (f.cool > 0) f.cool -= dt;
    const ud = f.m.userData;
    const t = performance.now() / 1000 + f.x;
    f.m.position.y = f.y + Math.sin(t * 2) * 0.03;
    if (ud.body) ud.body.rotation.y = Math.sin(t * 0.6) * 0.15;
  }
}

// ---------------------------------------------------------------- purchases
const LOCKED_STATIONS = { bench: 1, forge: 1, refinery: 3 }; // bench/forge need The Slopes open (Trash Wall down); the refinery needs The Summit
function toolLock(id) { const k = T[id].needArea; return k && !state.areas[k] ? `Reach ${AREAS[k].name} first` : ''; }
function stationLock(id) { const k = LOCKED_STATIONS[id]; return k && !state.areas[k] ? `Open ${AREAS[k].name} first` : ''; }
function segsNeededTo(z) {
  const need = Math.max(0, Math.ceil((-z) / BELT.segLen - 1e-9));
  return Math.max(0, need - segTotal());
}
function reachInfo() {
  let k = -1;
  for (let i = 1; i < AREAS.length; i++) {
    if (state.areas[i] && segsNeededTo(AREAS[i].z1) > 0) k = i;
  }
  if (k < 0) return null;
  const n = segsNeededTo(AREAS[k].z1);
  return { k, n, cost: Math.max(1, Math.ceil(BELT.catchup[k] * n)), name: AREAS[k].name };
}
function applySegs(n) {
  for (let i = 0; i < n; i++) {
    let k = 0; while (k < AREAS.length && state.segs[k] >= SEG_MAX[k]) k++;
    if (k >= AREAS.length) break;
    state.segs[k]++;
  }
  rebuildBelt();
}
function segInfo() {
  let k = 0; while (k < AREAS.length && state.segs[k] >= SEG_MAX[k]) k++;
  const total = segTotal(), dist = -beltEnd();
  if (k >= AREAS.length) return { done: true, ok: false, reach: false, n: 0, total, dist, why: `The conveyor reaches the top of ${AREAS[LAST].name}`, cost: 0, areaName: '' };
  const reach = reachInfo();
  if (reach) {
    return { k: reach.k, ok: true, why: '', total, dist, cost: reach.cost, n: reach.n, reach: true, reachName: reach.name, areaName: 'the start of ' + reach.name };
  }
  let why = '';
  if (k > 0 && !state.areas[k]) why = `Open ${AREAS[k].name} first (break the ${OBJECTS[AREAS[k].blocker].name})`;
  else if (k > 0 && !state.blockers[k]) why = `Clear the ${OBJECTS[AREAS[k].blocker].name} first`;
  return { k, ok: !why, why, total, dist, cost: Math.ceil(BELT.segBase[k] * Math.pow(BELT.segGrowth, state.segs[k])), n: 1, reach: false, areaName: k > 0 && state.segs[k] === 0 ? 'up the ramp to ' + AREAS[k].name : AREAS[k].name };
}
function permitInfo(k) {
  const g = AREA_GEN[k]; const done = Math.min(state.cleared[k].length + state.yp[k], g.units);
  const counts = `${fmt(done)} / ${fmt(g.units)} pieces of junk cleared`;
  if (state.areas[k]) return { ok: false, why: '', counts };
  if (!state.areas[k - 1]) return { ok: false, why: `Open ${AREAS[k - 1].name} first`, counts };
  const wall = AREAS[k].blocker && OBJECTS[AREAS[k].blocker];
  if (wall && !state.blockers[k]) return { ok: false, why: `Break the ${wall.name} to go up`, counts };
  return { ok: false, why: '', counts };
}
function openArea(k) {
  if (!k || state.areas[k]) return;
  state.areas[k] = true;
  if (gates[k]) gates[k].userData.opening = 0;
  letter(AREA_LETTER[AREAS[k].id] || 'summit');
  sfx.levelup(); burst(0, AREAS[k].y + 2, RAMPS[k].zTop, 40, [0xe63946, 0xffffff, 0x1d3557], 6);
  syncLots();
  ui.toast('🏪 A shop opened on the right — traders and hireable help are on the left.');
}
const AREA_LETTER = { slopes: 'slopes', ridge: 'ridge', summit: 'summit', quarantine: 'quarantine', condemned: 'condemned', contempt: 'contempt' };
// Phase 3 shop/staff upgrades unlock once you reach the right area
function upLock(u) { const k = u && u.needArea; return k && !state.areas[k] ? `Reach ${AREAS[k].name} first` : ''; }
// ---------------------------------------------------------------- prestige: new contracts
function yardPct() {
  let done = 0, all = 0;
  for (let k = 0; k < AREAS.length; k++) { all += AREA_GEN[k].units; done += Math.min(AREA_GEN[k].units, state.cleared[k].length + state.yp[k]); }
  return all ? done / all : 0;
}
function prestigeInfo() {
  const P0 = PRESTIGE, A = AREAS[P0.area], pct = areaPct(P0.area), open = !!state.areas[P0.area];
  const bonds = (state.phaseDone ? 1 : 0) + (state.phase2Done ? 1 : 0), yp = yardPct();
  const badges = P0.badges(yp, TIER, bonds);
  let why = '';
  if (!open) why = `Open ${A.name} and clear ${Math.round(P0.clear * 100)}% of it`;
  else if (pct < P0.clear) why = `Clear ${Math.round(P0.clear * 100)}% of ${A.name} (now ${Math.floor(pct * 100)}%)`;
  const nt = TIER + 1;
  return { ok: !why, why, badges, yardPct: yp, bonds, pct, tier: TIER, next: nt,
    nextScale: { price: P0.priceMult(nt), value: P0.valueMult(nt), junk: P0.junkMult(nt), heavy: P0.heavyMult(nt), wall: P0.wallMult(nt), work: P0.workMult(nt) } };
}
function perkPrice(id) { const q = PK[id], L = perkL(id); return L >= q.max ? null : q.cost[L]; }
function buyPerk(id) {
  const price = perkPrice(id);
  if (price == null || state.badges < price) { sfx.error(); if (price != null) ui.toast(`Need ${price} 🎖️ Merit Badges`); return false; }
  state.badges -= price; state.perks[id] = perkL(id) + 1;
  sfx.claim(); ui.toast(`${PK[id].icon} <b>${PK[id].name}</b> Lv ${perkL(id)} — ${PK[id].fmt(perkV(id))}`);
  if (id === 'goldhat' || id === 'vest') applyOutfit();
  save(); ui.refresh(true);
  return true;
}
const pctx = v => '+' + Math.round((v - 1) * 100) + '%';
function confirmPrestige() {
  const I = prestigeInfo();
  if (!I.ok) { sfx.error(); ui.toast('🔒 ' + I.why); return; }
  ui.closeStore();
  const N = I.nextScale;
  ui.modal({
    title: `⚠️ Sign Contract ${ROMAN(I.next + 1)}?`,
    html: `<div class="letter prestige-confirm">
      <b>You earn ${I.badges} 🎖️ Merit Badges</b> <small>(4 + ${Math.round(10 * I.yardPct)} for ${Math.round(I.yardPct * 100)}% of the yard cleared + ${2 * TIER} tier bonus + ${I.bonds} bonds)</small><hr>
      <b>✅ You keep</b>: Merit Badges (${state.badges} → ${state.badges + I.badges}), every perk and cosmetic, letters you have read, and your lifetime earnings.<br>
      <b>❌ You lose</b>: $${fmt(state.cash)} cash, all tools, stations, shop upgrades, staff, the conveyor, open areas, shop stock and this yard's progress.
      You start again with one pickup at a time.<br>
      <b>📈 Tier ${ROMAN(I.next + 1)} difficulty</b> (vs Tier I): prices ${pctx(N.price)} · junk ${pctx(N.junk)} (heavy objects ${pctx(N.heavy)}) ·
      walls ${pctx(N.wall)} work · pickup/break time ${pctx(N.work)} · item values only ${pctx(N.value)}.<br>
      <label class="ack"><input type="checkbox" id="prestigeAck"> I understand this yard resets and cannot be undone.</label></div>`,
    buttons: [{ label: 'Cancel' }, { label: 'Sign & start over', cls: 'danger', onClick: () => {
      const ack = document.getElementById('prestigeAck');
      if (!ack || !ack.checked) { sfx.error(); ui.toast('Tick “I understand” to sign the new contract'); setTimeout(confirmPrestige, 200); return; }
      doPrestige();
    } }],
  });
}
function doPrestige() {
  const I = prestigeInfo(); if (!I.ok) return false;
  const runs = (state.runs || []).concat([{ tier: TIER, t: Math.round(state.t), earned: Math.round(state.totalEarned), yard: +I.yardPct.toFixed(3), badges: I.badges }]).slice(-20);
  const keep = {
    tier: TIER + 1, badges: state.badges + I.badges, perks: { ...state.perks }, prestiges: (state.prestiges || 0) + 1, runs,
    lifeEarned: (state.lifeEarned || 0) + state.totalEarned, muted: state.muted, ambientOff: state.ambientOff, noHaptics: state.noHaptics, noChime: !!state.noChime, letters: state.letters.slice(), legacySeen: true,
    permitRefunded: true, vetGift: state.vetGift, record: { ...state.record }, outfit: state.outfit, recordSeen: true, stats: { ...defaultState().stats, finds: 0 },
  };
  const s = Object.assign(defaultState(), keep);
  s.cash = PK.cushion.value(perkL('cushion'));
  s.beltSpeed = PK.belt.value(perkL('belt'));
  s.lastGot = I.badges;
  saveState(s); freezeSaves();
  if (!window.__noReload) location.reload();
  return s;
}
function phaseDone(n) { return n === 1 ? !!state.phaseDone : n === 2 ? !!state.phase2Done : false; }
function certInfo(n) {
  const ph = PHASES[n - 1], k = ph.area, A = AREAS[k], done = phaseDone(n);
  let why = '';
  if (n > 1 && !phaseDone(n - 1)) why = `Certify Phase ${n - 1} first`;
  else if (!state.areas[k]) why = `Open ${A.name} first`;
  else if (areaPct(k) < ph.clear) why = `Clear ${Math.round(ph.clear * 100)}% of ${A.name} first (now ${Math.floor(areaPct(k) * 100)}%)`;
  return { bond: ph.bond, done, ok: !done && !why, why: done ? '' : why };
}
function priceOf(act, id) {
  if (act === 'tool') { const t = T[id]; return tool(id) >= t.max || toolLock(id) ? null : cost(t, tool(id)); }
  if (act === 'seg') { const si = segInfo(); return si.ok ? si.cost : null; }
  if (act === 'speed') return state.beltSpeed >= BELT.speed.max ? null : cost(BELT.speed, state.beltSpeed);
  if (act === 'station') { const L = state.stations[id] || 0; return L >= STATION_MAX || stationLock(id) ? null : cost({ base: ST[id].cost, growth: ST[id].growth }, L); }
  if (act === 'shop') { const u = SH[id]; return shopL(id) >= u.max || upLock(u) ? null : cost(u, shopL(id)); }
  if (act === 'staff') { const u = SF[id]; return staffL(id) >= u.max || upLock(u) ? null : cost(u, staffL(id)); }
  if (act === 'permit') return null;
  if (act === 'certify') { const C = certInfo(+id || 1); return C.ok ? C.bond : null; }
  return null;
}
function buy(act, id, quiet) {
  if (act === 'reset') { confirmReset(); return false; }
  if (act === 'backup') { showBackup(); return false; }
  if (act === 'restore') { askRestore(); return false; }
  if (act === 'prestige') { confirmPrestige(); return false; }
  if (act === 'perk') return buyPerk(id);
  if (act === 'outfit') return setOutfit(id);
  const price = priceOf(act, id);
  if (price == null) { if (!quiet) { sfx.error(); } return false; }
  if (state.cash < price) { if (!quiet) { sfx.error(); ui.shakeCash(); } return false; }
  state.cash -= price;
  if (act === 'tool') { state.tools[id] = tool(id) + 1; syncProps(); if (state.tools[id] === 1 && T[id].tier == null) ui.toast(`${T[id].icon} <b>${T[id].name}</b> unlocked!`); }
  else if (act === 'seg') { const si = segInfo(); applySegs(si.n || 1); if (!quiet) ui.toast(si.reach ? `🛤️ Conveyor reached the start of ${si.reachName}` : '🛤️ Conveyor extended — drop junk anywhere along the new stretch'); }
  else if (act === 'speed') state.beltSpeed++;
  else if (act === 'station') { state.stations[id] = (state.stations[id] || 0) + 1; syncStations(); }
  else if (act === 'shop') { state.shop[id] = shopL(id) + 1; syncRack(); if (id === 'shelves') shelfHinted = false; }
  else if (act === 'staff') { state.staff[id] = staffL(id) + 1; syncStaff(); }
  else if (act === 'permit') {
    const k = +id; state.areas[k] = true; gates[k].userData.opening = 0;
    letter(AREA_LETTER[AREAS[k].id] || 'summit');
    sfx.levelup(); burst(0, AREAS[k].y + 2, RAMPS[k].zTop, 40, [0xe63946, 0xffffff, 0x1d3557], 6);
  }
  else if (act === 'certify') {
    const ph = PHASES[(+id || 1) - 1];
    if (ph.n === 1) state.phaseDone = true; else state.phase2Done = true;
    letter(ph.letter); sfx.claim();
    burst(P.x, P.y + 2, P.z, 60, [0xffd60a, 0xe63946, 0x3a86ff, 0x80ed99], 8);
  }
  if (act !== 'permit' && act !== 'certify') sfx.buy();
  burst(P.x, P.y + 1.2, P.z, 18, [0x80ed99, 0xffd60a, 0xffffff]);
  save(); ui.refresh(true);
  return true;
}
function allOffers() {
  const o = [];
  for (const t of TOOLS) o.push(['tool', t.id]);
  o.push(['seg', ''], ['speed', '']);
  for (const s of STATIONS) o.push(['station', s.id]);
  for (const s of SHOP) o.push(['shop', s.id]);
  for (const s of STAFF) o.push(['staff', s.id]);
  for (let k = 1; k < AREAS.length; k++) o.push(['permit', String(k)]);
  for (const ph of PHASES) o.push(['certify', String(ph.n)]);
  return o;
}
function anyAffordable() { return allOffers().some(([a, i]) => { const p = priceOf(a, i); return p != null && p <= state.cash; }); }
function confirmReset() {
  ui.closeStore();
  ui.modal({ title: '⚠️ Reset progress?', html: 'This wipes this yard, your tools, shop and cash. It cannot be undone.', buttons: [
    { label: 'Cancel' }, { label: 'Reset', cls: 'danger', onClick: () => { resetState(); location.reload(); } }] });
}

// ---------------------------------------------------------------- save backup codes (2026-12-03)
// iPhone Safari can clear a website's storage after a few weeks without a visit (less likely once it is on the
// Home Screen). A backup code is the whole save as text: copy it into Notes, paste it back to restore.
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function backupAge() { const t = +localStorage.getItem(BACKUP_AT_KEY) || 0; if (!t) return 'never'; const d = (Date.now() - t) / 86400000; return d < 1 / 24 ? 'just now' : d < 1 ? Math.round(d * 24) + ' h ago' : Math.round(d) + ' day' + (Math.round(d) === 1 ? '' : 's') + ' ago'; }
function saveSummary(o) {
  const s = sanitize(migrate(o)); let top = 0; for (let k = 0; k < AREAS.length; k++) if (s.areas[k]) top = k;
  return `$${fmt(s.cash)} · up to <b>${AREAS[top].name}</b> · Tier ${ROMAN(s.tier + 1)} · earned $${fmt(s.totalEarned)}`;
}
async function copyText(t) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; } } catch (e) { /* fall back */ }
  try { const ta = document.getElementById('bkCode'); if (ta) { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); return document.execCommand('copy'); } } catch (e) { /* ignore */ }
  return false;
}
async function showBackup() {
  if (ui.isModalOpen()) return;
  save();
  const code = await encodeBackup(rawSave() || JSON.stringify(state));
  ui.closeStore();
  ui.modal({ title: '💾 Save backup', html: `<p>This code is your whole yard: cash, tools, belt, shop and every area. Keep it somewhere safe, like the Notes app.</p>
    <textarea id="bkCode" class="bkcode" readonly rows="4">${code}</textarea>
    <button id="bkCopy" class="bkcopy">📋 Copy code</button><div id="bkMsg" class="bkmsg">${fmt(code.length)} characters</div>
    <p class="bknote">To restore: 🛒 Upgrades → 🗺️ Yard → <b>Restore from code</b>. Adding the game to your Home Screen also keeps iPhone from clearing it.</p>`,
    buttons: [{ label: 'Done' }] });
  const btn = document.getElementById('bkCopy'), msg = document.getElementById('bkMsg');
  btn.addEventListener('click', async () => {
    const ok = await copyText(code);
    if (ok) { localStorage.setItem(BACKUP_AT_KEY, String(Date.now())); msg.textContent = '✅ Copied. Paste it into Notes.'; sfx.buy(); }
    else { const ta = document.getElementById('bkCode'); ta.focus(); ta.select(); msg.textContent = 'Couldn’t copy automatically: the code is selected, use Copy from the menu.'; }
  });
  document.getElementById('bkCode').addEventListener('focus', e => e.target.select());
}
function askRestore() {
  if (ui.isModalOpen()) return;
  ui.closeStore();
  ui.modal({ title: '📥 Restore from code', html: `<p>Paste a backup code. You’ll see what’s in it before anything changes.</p>
    <textarea id="bkIn" class="bkcode" rows="4" placeholder="JYT2.…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>`,
    buttons: [{ label: 'Cancel' }, { label: 'Check code', cls: 'go', onClick: () => checkRestore((document.getElementById('bkIn') || {}).value) }] });
}
async function checkRestore(code) {
  const r = await decodeBackup(code);
  if (!r.ok) { sfx.error(); ui.modal({ title: '❌ Can’t restore', html: esc(r.why), buttons: [{ label: 'OK' }] }); return; }
  ui.modal({ title: '⚠️ Replace this yard?', html: `<p><b>Backup:</b> ${saveSummary(r.save)}</p><p><b>Now:</b> ${saveSummary(state)}</p>
    <p class="bknote">Your current yard is kept aside on this phone, but it will no longer be the one you play.</p>`,
    buttons: [{ label: 'Keep current' }, { label: 'Restore backup', cls: 'danger', onClick: () => {
      if (writeRestored(r.save)) location.reload();
      else ui.modal({ title: '❌ Can’t restore', html: 'This phone’s storage is full or blocked (private browsing?). Nothing was changed.', buttons: [{ label: 'OK' }] });
    } }] });
}
// one gentle reminder (never a popup): once The Ridge is open and there is no backup yet
function backupHint() {
  if (AUTOPLAY || !state.areas[2] || ui.isModalOpen()) return;
  try { if (localStorage.getItem(BACKUP_AT_KEY) || localStorage.getItem('junkyard-backup-hint')) return; localStorage.setItem('junkyard-backup-hint', '1'); } catch (e) { return; }
  ui.toast('💾 Tip: keep a backup code of your yard. 🛒 Upgrades → 🗺️ Yard → <b>Copy backup code</b>', 5000);
}
// ask the browser to keep our storage (Safari 17+, Chrome); harmless where unsupported
try { if (navigator.storage && navigator.storage.persist && !AUTOPLAY) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ }

// ---------------------------------------------------------------- story + objectives
function letter(id) {
  if (state.letters.includes(id)) return;
  state.letters.push(id); save();
  if (AUTOPLAY) { botLog.push([Math.round(state.t), 'letter:' + id]); return; }
  const L = LETTERS[id];
  ui.modal({ title: L.title, html: L.html, buttons: [{ label: L.btn }] });
  sfx.levelup();
}
const objCtx = { s: state, tool, st: id => state.stations[id] || 0, shop: shopL, staff: staffL, pct: areaPct };
function currentObjective() { const o = OBJECTIVES.find(o => !o.done(objCtx)) || OBJECTIVES[OBJECTIVES.length - 1]; return brokeHint(o) || o; }
// 2026-12-03 eve: a broke player whose open areas hold nothing they can work any more used to see only the purchase
// they can't afford ("Buy the Mini Digger"). Walls are never cash-gated, so point at the free way up instead.
const WALL_OF = [null, 'wall', 'pileup', 'crane', 'barrier', 'landslide', 'barricade'];
let brokeT = 0, brokeMemo = null;
function brokeHint(o) {
  if (!o.buy) return null;
  const price = priceOf(o.buy[0], o.buy[1]);
  if (price == null || state.cash >= price || state.pack.length || beltItems.length) return null;
  const k = state.areas.lastIndexOf(true), w = k + 1;
  if (w >= WALL_OF.length || state.blockers[w]) return null;
  const W = OBJECTS[WALL_OF[w]];
  if (tool(W.tool) > 0) return null;
  if (state.t < brokeT) return brokeMemo; // the scan below runs at most once every 3 s
  brokeT = state.t + 3;
  let left = 0;
  for (const q of objs) if (!q.dead && q.kind !== 'blocker' && state.areas[q.k] && (q.kind === 'item' || tool(needTool(q)) > 0)) { left++; break; }
  brokeMemo = left ? null : { icon: W.emoji, text: `Short of $${fmt(price)}? Break the ${W.name} by hand: slow, but free (it spills scrap)` };
  return brokeMemo;
}
// 2026-12-06: 🏁 Certified Clean. When an open area is spotless, the inspector stamps it: a stamp banner, confetti, a flag at
// its entrance and a ✅ in the area pill. No cash: it's a story beat, not a reward. All 7 = the story's ending (case closed).
// Old saves that already have spotless areas get their flags silently on load (no banner storm).
let cleanInit = false;
function certifyTick() {
  if (!state.clean) state.clean = [];
  for (let k = 0; k < AREAS.length; k++) {
    if (!state.areas[k] || state.clean.includes(k) || areaPct(k) < CLEAN_AT) continue;
    if (!cleanInit) { state.clean.push(k); cleanFlags[k].visible = true; continue; }
    if (!AUTOPLAY && (ui.isModalOpen() || isMiniOpen())) return; // wait until the letter / mini-game is closed
    certify(k); return; // one at a time
  }
  if (!cleanInit) { cleanInit = true; save(); }
}
// 2026-12-07: 🗺️ area title card. Walking into an open area shows a short, non-blocking card: "AREA 3 / 7 · ▲ 6 m", the name,
// cleared % and pieces left, and the tools this area's remaining junk needs (✓ owned / 🔒 not yet). In the dense areas it also
// lists the pickup helpers (Grabber Arm, Multi-Grab, Drone, Carrying) because those are what make them manageable.
// Not on load (the player knows where they are), at most once a minute per area, and it waits for letters / mini-games.
let titleArea = null, titlePend = null, titleUp = null; const titleSeen = {};
function areaCard(k) {
  const A = AREAS[k], clean = (state.clean || []).includes(k);
  // 2026-12-09 am: "pieces left" counts pieces (units, including what heavy objects still hold), like the cleared % next to it.
  // It used to count objects, so a fresh Quarantine Tip said "980 pieces left" while the Yard tab said 1,406 pieces.
  let left = 0; const need = new Set();
  for (const o of objs) { if (o.dead || o.k !== k) continue; left += 1 + o.yields.length; const t = o.kind === 'item' ? null : needTool(o); if (t) need.add(t); }
  const tools = [...need];
  if (A.gen.dense) for (const t of ['reach', 'multigrab', 'drone']) if (!tools.includes(t)) tools.push(t);
  const chips = tools.map(id => TOOLS.find(t => t.id === id)).filter(Boolean).map(t => ({ icon: t.icon, name: t.name, have: tool(t.id) > 0 }));
  if (A.gen.dense) { const c = capacity(); chips.push(c >= 12 ? { icon: '🎒', name: `Pack ${c}`, have: true } : { icon: '🎒', name: 'Bigger pack', have: false }); }
  return { n: k + 1, of: AREAS.length, y: A.y, name: A.name, pct: areaPct(k), left, clean, dense: !!A.gen.dense, chips };
}
let titleLastK = -1;
const titleElShown = () => { const e = document.getElementById('atitle'); return !!e && e.classList.contains('show'); };
// 2026-12-09 pm: keep the card's "% cleared · N pieces left" in step with the HUD pill while it is on screen.
// 2026-12-09 eve: done every rendered frame (it only ran on the 0.5 s story tick, so the card lagged behind the pill, and on a
// slow phone, where game time runs slower than real time, the ~4 s card could fade before the update came).
let titleStatusT = -1e9;
function updateTitleStatus() {
  const now = performance.now(); if (now - titleStatusT < 150) return; titleStatusT = now; // ~7×/s is plenty and keeps it cheap in the dense areas
  if (titleLastK >= 0 && titleElShown()) {
    const k = titleLastK, clean = (state.clean || []).includes(k);
    let left = 0; for (const o of objs) if (!o.dead && o.k === k) left += 1 + o.yields.length;
    const c = { clean, left, pct: areaPct(k) };
    ui.areaTitleUpdate(c.clean ? '✅ Certified clean' : Math.round(c.pct * 100) + '% cleared · ' + fmt(c.left) + ' piece' + (c.left === 1 ? '' : 's') + ' left');
  }
}
function areaTitleTick() {
  if (AUTOPLAY) return;
  const k = P.z >= 0 ? -1 : areaAt(P.z);
  const key = k >= 0 && !state.areas[k] ? -2 : k; // a locked area (standing at its wall) doesn't count until it opens
  const now = performance.now();
  if (titleArea === null) { titleArea = key; return; }
  // 2026-12-10 am: the 0.4 s wait before the card and the once-a-minute rule run on real time (they used game time, which on a
  // slow phone runs slower than real time, so the card could arrive seconds late), and this runs every frame, not on the 0.5 s tick.
  if (key !== titleArea) { titleArea = key; titlePend = key >= 0 ? { k: key, at: now + 400 } : null; if (titleUp) { ui.areaTitle(null); titleUp = null; } }
  // a letter that opens while the card is up would hide it: take it down and show it again once the letter is closed
  if (titleUp && (ui.isModalOpen() || isMiniOpen())) {
    ui.areaTitle(null);
    if (titleUp.k === titleArea && !titlePend) { titlePend = { k: titleUp.k, at: now + 400 }; delete titleSeen[titleUp.k]; }
    titleUp = null;
  }
  // 2026-12-10 am: 3600 → 4200 ms: the card is drawn for 4.2 s, and a letter opening in the last 0.6 s used to leave it up behind the letter
  if (titleUp && now - titleUp.at > 4200) titleUp = null;
  const blocked = ui.isModalOpen() || isMiniOpen();
  // 2026-12-10 am: tell the toast queue whether a title card is on its way, so a toast fired in the gap before the card
  // waits for it instead of popping up and stepping aside (and a toast held by the previous area's card doesn't come back
  // in the gap between two cards).
  const coming = !!titlePend && !titleUp && !(titleSeen[titlePend.k] != null && now - titleSeen[titlePend.k] < 60000);
  if (ui.titleComing) ui.titleComing(coming);
  if (!titlePend || now < titlePend.at || blocked) return;
  const kk = titlePend.k; titlePend = null;
  if (kk !== titleArea) return; // walked (or was moved) somewhere else meanwhile
  if (titleSeen[kk] != null && now - titleSeen[kk] < 60000) return;
  titleSeen[kk] = now; titleUp = { k: kk, at: now }; titleLastK = kk;
  ui.areaTitle(areaCard(kk));
}
function certify(k) {
  state.clean.push(k); save();
  const f = cleanFlags[k]; f.visible = true; f.userData.rise = 0;
  const n = state.clean.length, all = n >= AREAS.length;
  if (AUTOPLAY) { botLog.push([Math.round(state.t), 'clean:' + k]); }
  else {
    sfx.stamp();
    burst(P.x, P.y + 2, P.z, 60, [0x2d9a5f, 0xffffff, 0xffd60a, 0x80ed99], 8);
    burst(f.position.x, f.position.y + 2.5, f.position.z, 30, [0x2d9a5f, 0xffffff, 0xffd60a], 5);
    ui.stamp(AREAS[k].name, CLEAN_QUIPS[k] || '', n, AREAS.length);
  }
  if (all) {
    const id = 'closed' + (TIER ? TIER : '');
    if (!state.letters.includes(id)) {
      state.letters.push(id); save();
      if (AUTOPLAY) botLog.push([Math.round(state.t), 'letter:' + id]);
      else setTimeout(() => { const L = caseClosedLetter(TIER, state.t); ui.modal({ title: L.title, html: L.html, buttons: [{ label: L.btn }] }); sfx.claim(); }, 3900);
    }
  }
}
let storyT = 0;
function updateStory(dt) {
  storyT -= dt; if (storyT > 0) return; storyT = 0.5;
  if (state.t > 0.6) letter('intro');
  if (state.permitRefund > 0 && !state.letters.includes('refund')) {
    state.letters.push('refund');
    const L = LETTERS.refund;
    const html = L.html.replace('have been <b>refunded</b>.', 'have been refunded:<div class="big">+$' + fmt(state.permitRefund) + '</div>');
    if (AUTOPLAY) botLog.push([Math.round(state.t), 'letter:refund $' + state.permitRefund]);
    else { ui.modal({ title: L.title, html, buttons: [{ label: L.btn, onClick: () => ui.bumpCash() }] }); sfx.claim(); }
    save();
  }
  if (state.stats.depot >= 1) letter('allowance');
  if (areaPct(0) >= 0.3 || P.z < -33) letter('wall');
  if (state.areas[1] && (areaPct(1) >= 0.4 || P.z < -83)) letter('digger');
  if (state.areas[2] && areaPct(2) >= PHASES[0].clear) letter('bond');
  if (state.areas[3] && areaPct(3) >= PHASES[1].clear) letter('bond2');
  if (state.areas[3] && (areaPct(3) >= 0.5 || P.z < RAMPS[4].zBot + 14)) letter('barrier');
  // prestige letters: one when a new contract becomes available, one at the start of each new contract
  if (TIER > 0 && !state.letters.includes('contract' + TIER) && state.t > 0.6) {
    state.letters.push('contract' + TIER);
    const L = contractStartLetter(TIER, state.lastGot || 0, state.badges);
    if (AUTOPLAY) botLog.push([Math.round(state.t), 'letter:contract' + TIER]); else ui.modal({ title: L.title, html: L.html, buttons: [{ label: L.btn }] });
    save();
  }
  if (!state.letters.includes('ready' + TIER) && state.areas[PRESTIGE.area] && areaPct(PRESTIGE.area) >= PRESTIGE.clear) {
    state.letters.push('ready' + TIER);
    const L = contractReadyLetter(TIER, prestigeInfo().badges);
    if (AUTOPLAY) botLog.push([Math.round(state.t), 'letter:ready' + TIER]); else { ui.modal({ title: L.title, html: L.html, buttons: [{ label: L.btn }] }); sfx.claim(); }
    save();
  }
  if (state.t > 0.6 && !state.legacySeen && !AUTOPLAY) veteran();
  updateFinder();
  certifyTick(); // after the letters, so a letter opened this tick goes first and the stamp waits for it
  areaTitleTick();
  const o = currentObjective(); ui.setObjective(o, o.prog ? o.prog(objCtx) : null);
  const k = Math.max(0, areaAt(P.z)); ui.setArea(P.z >= 0 ? 'Yard Entrance' : AREAS[k].name, P.z >= 0 ? null : areaPct(k), P.z < 0 && (state.clean || []).includes(k), findArea === k ? findUnitsLeft(k) : 0); // 2026-12-09 am: pieces, not objects (a heavy object left holds several pieces)
  syncProps();
}

// One-off welcome letter for players who still have a save from the old game (never touched).
const VET_GIFT = 150;
function veteran() {
  state.legacySeen = true;
  const old = readLegacy();
  if (old) {
    state.cash += VET_GIFT; state.totalEarned += VET_GIFT; state.vetGift = VET_GIFT;
    const L = veteranLetter(old, VET_GIFT, fmt);
    ui.modal({ title: L.title, html: L.html, buttons: [{ label: L.btn, onClick: () => { sfx.claim(); ui.bumpCash(); } }] });
  }
  save();
}

// ---------------------------------------------------------------- world labels
function updateLabels() {
  const near = (x, z, r) => Math.abs(P.x - x) < r && Math.abs(P.z - z) < r * 1.4;
  for (let k = 1; k < AREAS.length; k++) {
    const gp = new THREE.Vector3(0, AREAS[k].y + 3.2, RAMPS[k].zTop);
    if (!state.areas[k] && near(0, RAMPS[k].zTop, 22)) {
      const wall = AREAS[k].blocker && OBJECTS[AREAS[k].blocker];
      ui.setLabel('gate' + k, gp, `🔒 <b>${AREAS[k].name}</b><br>${wall ? 'Break the ' + wall.name + ' below' : 'Locked'}`, 'lock');
    } else ui.setLabel('gate' + k, null, '');
    const b = blockers[k];
    if (!state.blockers[k] && near(0, b.z, 18)) {
      const d = OBJECTS[b.type], t = d.tool, has = tool(t) > 0;
      // 2026-12-07 eve: progress bar + time left, so a slow hand-dig shows it is moving (and that it is kept)
      const pct = b.work >= 0.01 ? ` ${Math.floor(b.work * 100)}%` : '';
      const rate = workRate(b), left = rate > 0 ? (1 - Math.min(1, b.work)) / rate : 0;
      const bar = b.work >= 0.01 ? `<span class="wbar"><i style="width:${Math.min(100, Math.floor(b.work * 100))}%"></i></span>` : '';
      const toolT = T[t].value(1) > 0 ? d.work / T[t].value(1) : 0;
      const txt = has
        ? `${d.emoji} ${d.name}${pct || ': walk up & dig!'}${bar}${b.work >= 0.01 ? `<span class="weta">~${fmtDur(left)} left</span>` : ''}`
        : `${d.emoji} ${d.name}${pct}${bar}<span class="weta">${b.work >= 0.01 ? `~${fmtDur(left)} left by hand · progress kept` : `~${fmtDur(left)} by hand · it's free, just slow`}</span>`
          + `${TOOL_ICON[t]} ${T[t].name}: ~${fmtDur(toolT * (1 - Math.min(1, b.work)))} — much faster`;
      ui.setLabel('blk' + k, new THREE.Vector3(0, b.mesh.position.y + 3, b.z), txt, 'go', has ? null : () => ui.openStore('tools', t));
    } else ui.setLabel('blk' + k, null, '');
  }
  ui.setLabel('p3', near(0, END_Z, 20) ? new THREE.Vector3(0, AREAS[LAST].y + 3.2, END_Z) : null, `🌋 Beyond ${AREAS[LAST].name}<br>coming soon`, 'lock');
  for (const st of stations) {
    const L = state.stations[st.def.id] || 0;
    if (!L && near(st.x, st.z, 9)) {
      const lock = stationLock(st.def.id), price = cost({ base: st.def.cost, growth: st.def.growth }, 0);
      ui.setLabel('st' + st.def.id, new THREE.Vector3(st.x, 1.4, st.z), `${st.def.icon} ${st.def.name}<br>${lock ? '🔒' : '$' + fmt(price)}`, !lock && state.cash >= price ? 'go small' : 'small',
        // carrying junk: the pad label lets taps through, so tapping the belt walks you there to drop (it used to open Upgrades)
        // tapped from afar it walks you to the pad (a stray walk-tap used to pop Upgrades open); up close it opens the station card
        // 2026-12-02 eve: the big pad labels sit over the belt where you walk and drop junk all the time, so a label tap is a
        // ground tap (walk to the point under your finger) unless you are standing still on/next to that pad.
        state.pack.length ? null : ev => {
          const d = Math.hypot(P.x - st.x, P.z - st.z), idle = !input.target && !input.joy;
          if (d <= PAD_OPEN_R && idle) { ui.openStore('belt', 'st-' + st.def.id); lastTap = 'pad:' + st.def.id; return; }
          const r = ev && isFinite(ev.clientX) ? tapAt(ev.clientX, ev.clientY) : null;
          if (!r || !input.target) { input.target = { x: st.x, z: st.z + 1.6 }; tapMarker.position.set(st.x, heightAt(st.x, st.z + 1.6) + 0.04, st.z + 1.6); tapT = 0; sfx.tap(); }
          lastTap = 'walk-pad';
        });
    } else ui.setLabel('st' + st.def.id, null, '');
  }
  const showDrop = state.stats.sold < 3 || (state.pack.length && packWeight() >= capacity());
  if (showDrop) {
    const along = onBuiltBelt(P.x, P.z) || (state.pack.length && Math.abs(P.x) < 5 && P.z >= beltEnd() - 2 && P.z <= DEPOT_Z + 1);
    const dz = along ? nearestBeltZ(P.z) : hopper.position.z;
    const dy = heightAt(0, dz) + 3.3;
    // 2026-12-12 eve: while the goal card already says "Drop it on the ♻️ conveyor (anywhere along the belt)", the world label
    // only names the belt, so the same sentence isn't printed twice on a phone screen.
    const goalSays = OBJECTIVES.find(o => !o.done(objCtx)) === OBJECTIVES[1];
    ui.setLabel('hopper', new THREE.Vector3(0, dy, dz), goalSays ? '♻️ Conveyor' : along ? '♻️ Drop junk on the conveyor' : '♻️ Drop junk on the conveyor (anywhere along the belt)', 'go');
  } else ui.setLabel('hopper', null, '');
  for (const sh of shops) {
    const open = sh.k < 0 || state.areas[sh.k];
    const q = open ? queued(sh) : [];
    const needServe = open && q.length && !staffL('cashier') && state.stock.length;
    const close = open && Math.hypot(P.x - sh.serve.x, P.z - sh.serve.z) < 8;
    ui.setLabel('till-' + sh.id, needServe ? new THREE.Vector3(sh.serve.x, sh.y + 2.4, sh.serve.z) : null,
      `🛎️ ${q.length} customer${q.length > 1 ? 's' : ''} — stand here to serve`, 'go small', () => walkToTill(sh));
    if (sh.ring) sh.ring.visible = !!(needServe || close);
    if (open) {
      const y = sh.y + (sh.k < 0 ? 4.4 : 3.6);
      if (Math.hypot(P.x - (sh.mesh.position.x), P.z - (sh.k < 0 ? SHOP_POS.z : sh.mesh.position.z)) < 11)
        ui.setLabel('shop-' + sh.id, new THREE.Vector3(sh.k < 0 ? SHOP_POS.x : sh.mesh.position.x, y, sh.k < 0 ? SHOP_POS.z : sh.mesh.position.z),
          sh.k < 0 ? '🏪 Junk & Treasure' : '🏪 Shop', 'small', () => walkToTill(sh));
      else ui.setLabel('shop-' + sh.id, null, '');
    } else ui.setLabel('shop-' + sh.id, null, '');
  }
  for (const c of queued()) {
    if (c.st === 'wait') {
      // patience bar quantised to 5% steps so the label's HTML (and layout) only changes a few times a second
      const pp = Math.round(Math.max(0, c.patience / (CUSTOMER.patience + 8 * SH.billboard.value(shopL('billboard')))) * 20) / 20;
      const w = c.want ? `<span class="want">${wishEmoji(c.want)}</span>` : '';
      ui.setLabel('cust' + c.id, new THREE.Vector3(c.x, heightAt(c.x, c.z) + 2.5, c.z), `${w}<span class="pat" style="--p:${pp}"></span>`, 'bubble' + (c.want ? hasWish(c) ? ' wish ok' : ' wish' : ''));
    }
  }
  spotLabels();
  pausedLabels();
  for (const f of folk) {
    if (!state.areas[f.k]) { ui.setLabel('folk-' + f.def.id, null, ''); continue; }
    if (folkNear(f) || Math.hypot(P.x - f.x, P.z - f.z) < 6) {
      ui.setLabel('folk-' + f.def.id, new THREE.Vector3(f.x, f.y + 2.55, f.z), folkPrompt(f), folkNear(f) ? 'go small' : 'small', () => talkFolk(f, true));
    } else ui.setLabel('folk-' + f.def.id, null, '');
  }
  ui.layoutLabels();
}

// 2026-12-08 am: a big object you walked away from mid-job keeps its progress; up to 3 nearby ones get a small ⏸ label
// (progress bar) that walks you back when tapped.
const PAUSE_SHOW = 3;
function pausedLabels() {
  const list = [];
  for (const o of pausedJobs) {
    if (o.dead || o.work <= 0.02 || o.work >= 1) { pausedJobs.delete(o); continue; }
    if (o === target) continue;
    const d = Math.hypot(o.x - P.x, o.z - P.z);
    if (d < 16) list.push([d, o]);
  }
  list.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < PAUSE_SHOW; i++) {
    const o = list[i] && list[i][1];
    if (!o) { ui.setLabel('pause' + i, null, ''); continue; }
    const d = defOf(o), pc = Math.min(99, Math.floor(o.work * 100));
    ui.setLabel('pause' + i, new THREE.Vector3(o.x, heightAt(o.x, o.z) + 2.2, o.z),
      `⏸️ ${d.emoji} ${pc}%<span class="wbar sm"><i style="width:${pc}%"></i></span>`, 'small paused', () => {
        input.joy = false; walkTarget(o.x, o.z);
        tapMarker.position.set(o.x, heightAt(o.x, o.z) + 0.04, o.z); tapT = 0; sfx.tap(); lastTap = 'paused:' + o.kind;
      });
  }
}

// ---------------------------------------------------------------- mini-game spots: status, boosts, playing
const spotRec = sp => state.spots[sp.key] || (state.spots[sp.key] = { u: 0, cd: 0, seen: 0 });
const spotCd = sp => Math.max(0, ((state.spots[sp.key] && state.spots[sp.key].cd) || 0) - state.t);
const spotUses = sp => MINI.uses - ((state.spots[sp.key] && state.spots[sp.key].u) || 0);
const spotReady = sp => !!state.areas[sp.k] && !sp.locked && spotUses(sp) > 0 && spotCd(sp) <= 0;
const mmss = n => { n = Math.max(0, Math.ceil(n)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
function coverNow(sp) {
  let c = 0; const R2 = MINI.coverR * MINI.coverR;
  for (const o of objs) { if (Math.abs(o.x - sp.x) > MINI.coverR || Math.abs(o.z - sp.z) > MINI.coverR) continue; if ((o.x - sp.x) ** 2 + (o.z - sp.z) ** 2 < R2) c++; }
  return c;
}
function spotWhy(sp) { // why a spot can't be played right now (null = playable)
  if (sp.locked) return `🔒 The ${MINI.kinds[sp.kind].name} is buried: clear the junk on top first`;
  if (spotUses(sp) <= 0) return `🛠️ The ${MINI.kinds[sp.kind].name} is worn out`;
  if (spotCd(sp) > 0) return `⏳ The ${MINI.kinds[sp.kind].name} needs ${mmss(spotCd(sp))} to cool down`;
  return null;
}
function grantBoost(id, score) {
  if (!(score >= MINI.minScore)) return null;
  const m = Math.round(boostMult(id, score) * 100) / 100, secs = boostSecs(id, score), cap = MINI.boosts[id].cap, cur = state.boosts[id];
  const extended = !!(cur && cur.left > 0);
  if (extended) { cur.left = Math.min(cap, cur.left + secs); cur.m = Math.max(cur.m, m); }
  else state.boosts[id] = { m, left: Math.min(cap, secs) };
  return { id, m: state.boosts[id].m, secs, left: state.boosts[id].left, extended };
}
const boostList = () => Object.keys(MINI.boosts).filter(id => state.boosts[id] && state.boosts[id].left > 0).map(id => ({ id, ...MINI.boosts[id], m: state.boosts[id].m, left: state.boosts[id].left }));
function tickBoosts(dt) { for (const id of Object.keys(state.boosts)) { const b = state.boosts[id]; b.left -= dt; if (!(b.left > 0)) delete state.boosts[id]; } }
function useSpot(sp) { const r = spotRec(sp); r.u++; r.cd = state.t + MINI.cooldown; state.stats.mini = (state.stats.mini || 0) + 1; }
function boostSummary(sp, g) {
  const K = MINI.kinds[sp.kind], B = MINI.boosts[K.boost];
  const left = spotUses(sp), when = left > 0 ? `ready again in ${mmss(MINI.cooldown)}` : 'now worn out';
  const tail = `<br><small>${left > 0 ? left + ' play' + (left > 1 ? 's' : '') + ' left here, ' : ''}${when}</small>`;
  if (!g) return `The machine just sputters. No boost this time.${tail}`;
  return `${B.icon} <b>${B.name} ×${g.m.toFixed(2)}</b> for <b>${g.secs}s</b>${g.extended ? ` (now <b>${mmss(g.left)}</b> left)` : ''}<br><small>${B.desc}</small>${tail}`;
}
function openSpot(sp) {
  const why = spotWhy(sp);
  if (why) { ui.toast(why, 2200, HINT); sfx.error(); return false; }
  const K = MINI.kinds[sp.kind], B = MINI.boosts[K.boost];
  input.target = null; input.joy = false; input.jx = input.jz = 0; ptr = null; joyEl.style.display = 'none'; pendingSpot = null;
  playMini({
    game: K.game, title: K.name, icon: K.icon, boostLine: `${B.icon} ${B.name} boost: ${B.desc}`,
    onStart: () => { useSpot(sp); save(); },
    onFinish: score => { const g = grantBoost(K.boost, score); if (g) sfx.levelup(); else sfx.error(); save(); return boostSummary(sp, g); },
    onClose: () => { ui.refresh(true); },
  });
  return true;
}
let pendingSpot = null, spotToastT = 0;
function tapSpot(sp) {
  const d = Math.hypot(P.x - sp.x, P.z - sp.z);
  if (d <= MINI.near) { input.target = null; return openSpot(sp); }
  if (spotWhy(sp)) { ui.toast(spotWhy(sp), 2200, HINT); return false; }
  const a = Math.atan2(P.x - sp.x, P.z - sp.z), tx = sp.x + Math.sin(a) * 1.9, tz = sp.z + Math.cos(a) * 1.9;
  input.target = { x: tx, z: tz }; pendingSpot = sp;
  tapMarker.position.set(tx, heightAt(tx, tz) + 0.04, tz); tapT = 0;
  return true;
}
function spotAtTap(cx, cy, wx, wz) {
  let best = null, bd = 1e9;
  for (const sp of spots) {
    if (!state.areas[sp.k] || Math.abs(sp.x - P.x) > 40 || Math.abs(sp.z - P.z) > 40) continue;
    const rad = spotReady(sp) ? 54 : 36;
    const sc = screenOf(sp.x, sp.y + 0.9, sp.z);
    if (sc) { const d = Math.hypot(cx - sc[0], cy - sc[1]); if (d < rad && d < bd) { bd = d; best = sp; } }
    if (wx != null) { const dw = Math.hypot(wx - sp.x, wz - sp.z); if (dw < 1.4 && dw * 30 < bd) { bd = dw * 30; best = sp; } }
  }
  return best;
}
let spotT = 0;
function updateSpots(dt) {
  if (pendingSpot) { // 2026-12-06: a spot you walked to waits for an open letter to close before its prompt shows
    if (input.joy || !state.areas[pendingSpot.k]) pendingSpot = null;
    else if (Math.hypot(P.x - pendingSpot.x, P.z - pendingSpot.z) <= MINI.near - 0.2) { if (ui.isModalOpen()) return; const sp = pendingSpot; pendingSpot = null; input.target = null; openSpot(sp); return; }
    else if (!input.target) pendingSpot = null;
  }
  spotT -= dt; if (spotT > 0) return; spotT = 0.25;
  const t = performance.now() / 1000;
  for (const sp of spots) {
    const dx = sp.x - P.x, dz = sp.z - P.z, d = Math.hypot(dx, dz), open = !!state.areas[sp.k];
    sp.mesh.visible = open && dz > -40 && dz < 24 && Math.abs(dx) < 34;
    if (!open || !sp.mesh.visible) continue;
    if (sp.buried && d < 16) sp.locked = coverNow(sp) > sp.allow;
    else if (!sp.buried) sp.locked = false;
    const U = sp.mesh.userData, ready = spotReady(sp), close = d < MINI.seeR;
    U.body.position.y = sp.locked ? -0.32 : 0; U.body.scale.y = sp.locked ? 0.72 : 1;
    U.ring.visible = close && ready; U.beacon.visible = close && ready;
    if (close && !state.spots[sp.key]?.seen && d < MINI.seeR) {
      spotRec(sp).seen = 1; const K = MINI.kinds[sp.kind];
      ui.toast(`🎮 You found a <b>${K.icon} ${K.name}</b>! ${MINI.boosts[K.boost].icon} ${MINI.boosts[K.boost].name} boost${sp.locked ? ' (buried: clear the junk on top)' : ' — tap to play'}`, 3400);
      sfx.star();
    }
  }
}
function animateSpots() {
  const t = performance.now() / 1000;
  for (const sp of spots) {
    const U = sp.mesh.userData;
    if (U.ring.visible) { U.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08); U.beacon.position.y = 2.5 + Math.sin(t * 3) * 0.2; U.beacon.rotation.y = t * 2; }
  }
}
function spotLabels() {
  for (const sp of spots) {
    const key = 'spot' + sp.key, d = Math.hypot(P.x - sp.x, P.z - sp.z);
    if (!state.areas[sp.k] || d > 8 || !sp.mesh.visible) { ui.setLabel(key, null, ''); continue; }
    const K = MINI.kinds[sp.kind], B = MINI.boosts[K.boost], pos = new THREE.Vector3(sp.x, sp.y + 2.4, sp.z);
    if (sp.locked) ui.setLabel(key, pos, `${K.icon} ${K.name}<br>🔒 buried: clear the junk on top`, 'lock small');
    else if (spotUses(sp) <= 0) ui.setLabel(key, pos, `${K.icon} ${K.name}<br>🛠️ worn out`, 'small');
    else if (spotCd(sp) > 0) ui.setLabel(key, pos, `${K.icon} ${K.name}<br>⏳ ${mmss(spotCd(sp))}`, 'small');
    else ui.setLabel(key, pos, `${K.icon} ${K.name}<br>${B.icon} ${B.name} · tap to play`, 'go small', () => tapSpot(sp));
  }
}

// ---------------------------------------------------------------- UI
const ui = createUI({
  state, camera, tool, staff: staffL, toolLock, stationLock, segInfo, permitInfo, pct: areaPct,
  pctSig: () => AREAS.map((_, k) => Math.floor(areaPct(k) * 100)).join(','),
  upLock, prestigeInfo, perkL, perkPrice, boostList, medalInfo, medalCount, outfits: OUTFITS, bellGo: () => bellGo(), findGo: () => findGo(),
  shopInfo: () => ({ cap: shopCap(), worth: state.stock.reduce((a, s) => a + s.value * markup(), 0), queue: queued().length, wants: queued().filter(c => c.want).map(c => ({ e: wishEmoji(c.want), n: wishName(c.want), ok: hasWish(c) })) }),
  capacity, packWeight, anyAffordable, allowance,
  certInfo,
  // 🔊 all sound → 🔉 effects only (ambient off) → 🔇 muted → 🔊
  onMute: () => {
    if (state.muted) { state.muted = false; state.ambientOff = false; }
    else if (!state.ambientOff) state.ambientOff = true;
    else state.muted = true;
    setAudioPrefs({ muted: state.muted, ambient: !state.ambientOff }); unlockAudio(); save(); ui.refresh(true);
    ui.toast(state.muted ? '🔇 Sound off' : state.ambientOff ? '🔉 Effects only (yard ambience off)' : '🔊 Sound on: effects + yard ambience', 1600);
  },
  onPref: id => {
    if (id === 'sfx') state.muted = !state.muted;
    else if (id === 'ambient') state.ambientOff = !state.ambientOff;
    else if (id === 'chime') { state.noChime = !state.noChime; setAudioPrefs({ chime: !state.noChime }); if (!state.noChime) { unlockAudio(); sfx.bell(); } }
    else if (id === 'haptics') { state.noHaptics = !state.noHaptics; setAudioPrefs({ haptics: !state.noHaptics }); if (!state.noHaptics) haptic('buy'); }
    setAudioPrefs({ muted: state.muted, ambient: !state.ambientOff }); unlockAudio(); save(); ui.refresh(true);
  },
  canVibrate,
  onObjective: () => { const o = currentObjective(); if (o.open) ui.openStore(o.open); else ui.toast(o.icon + ' ' + o.text); },
  onDenied: why => { sfx.error(); if (why === 'cash') { ui.shakeCash(); ui.toast('Not enough cash yet'); } else if (why === 'badges') ui.toast('Not enough 🎖️ Merit Badges yet — sign a new contract to earn more'); else if (why) ui.toast('🔒 ' + why); },
  onAct: (act, id) => buy(act, id),
  backupAge: () => backupAge(),
  labelDown: (e, fire) => startPtr(e, fire), // drags that start on a world label still move the joystick
  recentDrag: () => performance.now() - lastJoyEnd < 500,
});

// ---------------------------------------------------------------- save / load / offline
let saveT = 0;
function snapshot() {
  state.pos = { x: +P.x.toFixed(2), z: +P.z.toFixed(2) };
  state.wallWork = blockers.map((b, k) => (b && !state.blockers[k] ? +Math.min(0.999, b.work).toFixed(4) : 0));
  // 2026-12-08 pm: part-done big objects (paused or the one you're working on) are saved too
  { const seen = new Set(), list = [];
    for (const o of pausedJobs) if (!o.dead && o.kind !== 'item' && typeof o.id === 'number' && o.work > 0.02 && o.work < 1) { seen.add(o); list.push([o.k, o.id, +Math.min(0.999, o.work).toFixed(4)]); }
    if (target && !target.dead && target.kind !== 'item' && target.kind !== 'blocker' && typeof target.id === 'number' && target.work > 0.02 && target.work < 1 && !seen.has(target)) list.push([target.k, target.id, +Math.min(0.999, target.work).toFixed(4)]);
    state.objWork = list.slice(0, 200); }
  state.loose = objs.filter(o => o.loose).map(o => ({ t: o.type, x: +o.x.toFixed(2), z: +o.z.toFixed(2), k: o.k }));
  const b = beltItems.map(b => ({ t: b.t, name: b.name, emoji: b.emoji, value: b.value, mat: b.mat, src: b.src, goods: !!b.goods, s: +b.s.toFixed(2) }));
  for (const st of stations) for (const q of st.queue) b.push({ t: q.t, name: q.name, emoji: q.emoji, value: q.value, mat: q.mat, src: q.src, goods: !!q.goods, s: +(st.z - beltEnd() - 0.05).toFixed(2) });
  // carried by yard hands: back onto the belt so nothing is lost
  for (const h of hands) for (const t of h.carry) b.push({ ...rawBeltItem(t), goods: false, s: 0.3 });
  state.belt = b;
  state.lastSeen = Date.now();
}
function save() { snapshot(); saveState(state); }
for (const b of state.belt) beltItem(b, Math.min(b.s, beltLen() - 0.1));
syncStaff();
// 2026-12-06 eve: the away allowance also pays when the game comes back from the background (switching apps on iPhone
// resumes the page without a reload, so before this it only paid if iOS had thrown the page away). Short breaks get a toast,
// long ones the Welcome back letter. lastSeen is reset after paying, so a second visibility/pageshow event can't pay twice.
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else offline(true); });
window.addEventListener('pagehide', save);
window.addEventListener('pageshow', e => { if (e.persisted) offline(true); });
function offline(resumed = false) {
  if (!state.lastSeen) return;
  const secs = Math.min((Date.now() - state.lastSeen) / 1000, OFFLINE.maxHours * 3600);
  if (secs < OFFLINE.minSeconds) return;
  const gain = Math.floor(allowance() * secs * OFFLINE.efficiency);
  state.lastSeen = Date.now();
  if (gain <= 0) return;
  state.cash += gain; state.totalEarned += gain;
  const h = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60);
  if (resumed) { ui.refresh(true); ui.bumpCash && ui.bumpCash(); sfx.cash(); }
  if (resumed && secs < OFFLINE.toastUnder) { ui.toast(`🏛️ Allowance while you were away (${h ? h + 'h ' : ''}${m}m): <b>+$${fmt(gain)}</b>`, 3200); return; }
  ui.modal({ title: '🏛️ Welcome back', html: `You were away for <b>${h ? h + 'h ' : ''}${m}m</b>.<br><br>The council paid your cleanup allowance:<div class="big">+$${fmt(gain)}</div><small>Remember: the junk is still waiting. Nothing clears itself.</small>`, buttons: [{ label: 'Collect' }] });
}
offline();

// ---------------------------------------------------------------- player update
const bot = { tgt: null, stuck: 0, lx: 0, lz: 0, sideT: 0, sx: 0, sz: 0, buyT: 0, black: new Map(), serving: false, mx: 0, mz: 0 };
const botLog = [];
function updatePlayer(dt) {
  let mx = 0, mz = 0;
  const k = input.keys;
  if (k.w || k.arrowup) mz -= 1; if (k.s || k.arrowdown) mz += 1;
  if (k.a || k.arrowleft) mx -= 1; if (k.d || k.arrowright) mx += 1;
  if (input.joy) { mx = input.jx; mz = input.jz; }
  else if (input.target) {
    const via = input.target.via, w = via && via.length ? via[0] : input.target;
    const dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz);
    if (w !== input.target && d < 0.45) via.shift();
    else if (d < 0.25) input.target = null; else { mx = dx / d; mz = dz / d; }
  }
  if (AUTOPLAY) { mx = bot.mx; mz = bot.mz; }
  const mag = Math.hypot(mx, mz);
  P.moving = mag > 0.05;
  if (P.moving) {
    if (mag > 1) { mx /= mag; mz /= mag; }
    const sp = tval('boots') * (mag > 1 ? 1 : mag) * wade(dt) * bm('speed');
    const ox = P.x, oz = P.z;
    moveBody(P, mx / Math.max(mag, 1e-6) * Math.min(1, mag), mz / Math.max(mag, 1e-6) * Math.min(1, mag), sp * dt);
    if (input.target && Math.hypot(P.x - ox, P.z - oz) < sp * dt * 0.1) input.target = null; // walked into a wall
    P.rot = Math.atan2(mx, mz); P.walkT += dt * 10;
  }
  P.y = heightAt(P.x, P.z);
  for (const o of objs) if (o.pop) {
    o.pop.t += dt * 2.4; const t = Math.min(1, o.pop.t);
    o.mesh.position.set(o.pop.x0 + (o.x - o.pop.x0) * t, heightAt(o.x, o.z) + Math.sin(t * Math.PI) * 1.4, o.pop.z0 + (o.z - o.pop.z0) * t); instDirty = true;
    if (t >= 1) o.pop = null;
  }
}
// 2026-12-08 pm: 🧲 magnet lift on resume. Walking off a part-lifted container / beam stack used to drop it straight to the
// ground, and coming back it jumped straight up to its lifted height. The visual height now eases: it settles down over ~0.5 s
// when you leave and rises back up over ~0.4 s when you return. Purely cosmetic: work, rate and progress are unchanged.
const liftedVis = new Set();
const isMagnetObj = o => o.kind !== 'blocker' && !!OBJECTS[o.kind] && OBJECTS[o.kind].tool === 'magnet';
function updateLiftVis(dt) {
  for (const o of liftedVis) {
    if (o.dead || !o.mesh) { liftedVis.delete(o); continue; }
    const active = o === target;
    const w = Math.min(1, o.work);
    const want = active ? w * LIFT_H : 0;
    const base = heightAt(o.x, o.z);
    if (o.liftVis == null) o.liftVis = Math.max(0, o.mesh.position.y - base);
    const rate = active ? 7 : 5.5;
    o.liftVis += (want - o.liftVis) * (1 - Math.exp(-dt * rate));
    if (Math.abs(want - o.liftVis) < 0.004) o.liftVis = want;
    const bob = active ? Math.sin(workAnim * 18) * 0.03 * w : 0;
    o.mesh.position.y = base + o.liftVis + bob;
    if (o.mesh.userData.instKey) instDirty = true;
    if (!active && o.liftVis === 0) { liftedVis.delete(o); o.liftVis = null; }
  }
}
const LIFT_H = 0.9;
function animatePlayer(dt) {
  const tgtKind = target ? (target.kind === 'blocker' ? OBJECTS[target.type].tool : needTool(target)) : null;
  const digging = tgtKind === 'digger', lifting = !!target && tgtKind === 'magnet';
  player.visible = !digging && !lifting; excavator.visible = digging; magCrane.visible = lifting;
  let face = P.rot;
  if (target && !P.moving) face = Math.atan2(target.x - P.x, (target.kind === 'blocker' ? target.z : target.z) - P.z);
  let dr = face - player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
  player.rotation.y += dr * Math.min(1, dt * 12);
  player.position.set(P.x, P.y, P.z);
  const b = PU.body;
  const s = Math.sin(P.walkT);
  if (P.moving) { b.position.y = Math.abs(s) * 0.08; PU.armL.rotation.x = s * 0.7; PU.armR.rotation.x = -s * 0.7; }
  else { b.position.y = 0; PU.armL.rotation.x *= 0.8; PU.armR.rotation.x *= 0.8; }
  shovelProp.rotation.x = 0.5;
  if (target && tgtKind === 'shovel') { const w = Math.sin(workAnim * 9); shovelProp.rotation.x = 0.5 + w * 0.9; PU.armR.rotation.x = -0.6 + w * 0.6; PU.armL.rotation.x = -0.6 + w * 0.6; }
  else if (target && !tgtKind) { PU.armL.rotation.x = PU.armR.rotation.x = -1.0 - Math.sin(workAnim * 14) * 0.25; }
  else if (target && tgtKind === 'hazmat') { PU.armL.rotation.x = PU.armR.rotation.x = -1.3 + Math.sin(workAnim * 10) * 0.2; }
  nozzle.visible = !!(target && tgtKind === 'vacuum');
  if (nozzle.visible) { nozzle.position.set(0, 0.5, 1.1); nozzle.scale.set(1, 1.4, 1); nozzle.material.opacity = 0.18 + Math.sin(workAnim * 30) * 0.08; }
  if (lifting) {
    const U = magCrane.userData, w = Math.min(1, target.work);
    magCrane.position.set(P.x, P.y, P.z); magCrane.rotation.y = player.rotation.y;
    U.boom.rotation.x = -0.55 + Math.sin(workAnim * 2.2) * 0.04;
    U.cable.scale.y = Math.max(0.08, (target.kind === "beams" ? 1.6 : 1.0) - 0.9 * w); U.cable.position.y = -U.cable.scale.y / 2; U.disk.position.y = -U.cable.scale.y;
    U.disk.rotation.y += dt * 3; U.level();
    if (target.mesh) liftedVis.add(target);
  }
  updateLiftVis(dt);
  if (digging) {
    excavator.position.set(P.x, P.y, P.z); excavator.rotation.y = player.rotation.y;
    excavator.userData.arm.rotation.x = -0.25 + Math.sin(workAnim * 4) * 0.35; excavator.userData.top.rotation.y = Math.sin(workAnim * 2) * 0.15;
  }
}

// ---------------------------------------------------------------- guide arrows
let guideT = 0, guideTarget = null;
function nearestWorkable(fromX, fromZ, filter) {
  let best = null, bd = 1e9;
  const pb = band(fromZ);
  for (const o of objs) {
    if (!state.areas[o.k] || !workable(o) || (filter && !filter(o))) continue;
    const d = Math.abs(o.x - fromX) + Math.abs(o.z - fromZ) + Math.abs(o.k - pb) * 25;
    if (d < bd) { bd = d; best = o; }
  }
  for (let k = 1; k < blockers.length; k++) {
    const b = blockers[k]; if (state.blockers[k] || !workable(b)) continue;
    const d = Math.abs(b.x - fromX) + Math.abs(b.z - fromZ); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function updateGuides(dt) {
  const full = state.pack.length && packWeight() >= capacity();
  arrowPivot.visible = !!full;
  if (full) {
    const dp = dropPointNear(P.z);
    const [wx, wz] = waypoint(P.x, P.z, 0, P.z < beltEnd() - 2 ? hopper.position.z : dp.z);
    arrowPivot.position.set(P.x, P.y + 0.07, P.z); arrowPivot.rotation.y = Math.atan2(wx - P.x, wz - P.z);
    arrow.position.z = 1.6 + Math.sin(performance.now() / 150) * 0.15;
  }
  guideT -= dt;
  if (guideT <= 0) {
    guideT = 0.6;
    const n = nearestWorkable(P.x, P.z);
    guideTarget = n && Math.hypot(n.x - P.x, n.z - P.z) > 9 ? n : null;
  }
  gArrowPivot.visible = !full && !!guideTarget;
  if (gArrowPivot.visible) {
    const [wx, wz] = waypoint(P.x, P.z, guideTarget.x, guideTarget.z);
    gArrowPivot.position.set(P.x, P.y + 0.07, P.z); gArrowPivot.rotation.y = Math.atan2(wx - P.x, wz - P.z);
    gArrow.position.z = 1.9 + Math.sin(performance.now() / 180) * 0.15;
  }
}

// ---------------------------------------------------------------- autoplay bot (pacing tests)
const REQ = [['tool', 'shovel'], ['tool', 'vacuum'], ['station', 'bench'], ['tool', 'digger'], ['tool', 'hazmat'], ['certify', '1'], ['tool', 'magnet'], ['tool', 'jackhammer'], ['tool', 'bulldozer'], ['tool', 'torch'], ['certify', '2']];
const EXTRA = [
  ['tool', 'carry', 9], ['tool', 'gloves', 6], ['tool', 'boots', 5], ['seg', ''], ['station', 'crusher', 2], ['station', 'kiln', 3],
  ['staff', 'cashier', 3], ['shop', 'shelves', 5], ['shop', 'display', 4], ['shop', 'ads', 4], ['station', 'bench', 4], ['station', 'forge', 3],
  ['station', 'shredder', 2], ['speed', '', 4], ['tool', 'shovel', 4], ['tool', 'vacuum', 4], ['tool', 'digger', 4], ['tool', 'hazmat', 3], ['staff', 'hand', 2],
  ['tool', 'magnet', 4], ['station', 'forge', 5], ['station', 'bench', 5], ['shop', 'shelves', 7], ['shop', 'display', 6], ['staff', 'cashier', 5], ['speed', '', 7],
  // Phase 3
  ['tool', 'carry', 14], ['tool', 'reach', 4], ['tool', 'multigrab', 4], ['tool', 'drone', 3], ['staff', 'hauler', 2], ['staff', 'sorter', 3], ['staff', 'foreman', 2],
  ['shop', 'warehouse', 3], ['shop', 'billboard', 2], ['shop', 'vip', 3], ['tool', 'jackhammer', 4], ['tool', 'bulldozer', 4], ['tool', 'torch', 3],
  ['tool', 'vacuum', 8], ['tool', 'magnet', 6], ['staff', 'hand', 4], ['station', 'forge', 8], ['station', 'bench', 8], ['speed', '', 10],
];
const BOT_WEIGHT = { 'station:bench': 0.25, 'station:forge': 0.35, 'station:kiln': 0.5, 'staff:cashier': 0.5, 'station:shredder': 0.6, 'tool:carry': 0.7, 'seg:': 0.4 };
const level = (a, i) => a === 'tool' ? tool(i) : a === 'station' ? (state.stations[i] || 0) : a === 'shop' ? shopL(i) : a === 'staff' ? staffL(i) : a === 'speed' ? state.beltSpeed : 0;
function botBuy() {
  let R = null;
  for (const [a, i] of REQ) {
    if (a === 'certify') { const ph = PHASES[+i - 1]; if (phaseDone(ph.n)) continue; const p = priceOf(a, i); if (p == null) { if (areaPct(ph.area) >= ph.clear - 0.15) R = [a, i, ph.bond]; break; } R = [a, i, p]; break; }
    if (a === 'tool' ? tool(i) > 0 : a === 'station' ? state.stations[i] > 0 : state.areas[+i]) continue;
    if (a === 'tool' && i === 'vacuum' && !state.areas[1]) break;
    if (a === 'tool' && i === 'digger' && !(state.areas[1] && areaPct(1) > 0.35)) break;
    if (a === 'tool' && i === 'hazmat' && !state.areas[2]) break;
    if (a === 'tool' && i === 'magnet' && !state.areas[3]) break;
    if (a === 'tool' && i === 'jackhammer' && !(state.areas[3] && areaPct(3) > 0.6)) break;
    let p = priceOf(a, i);
    if (p == null) break;
    R = [a, i, p]; break;
  }
  if (R && state.cash >= R[2] && priceOf(R[0], R[1]) != null) { buy(R[0], R[1], true); botLog.push([Math.round(state.t), `buy ${R[0]}:${R[1]} $${R[2]}`]); return; }
  let best = null;
  for (const [a, i, cap] of EXTRA) {
    if (cap != null && level(a, i) >= cap) continue;
    if (a === 'seg') { const si = segInfo(); if (!si.ok || hopper.position.z - P.z < 12) continue; }
    if (a === 'staff' && i === 'cashier' && !state.stock.length && !state.stations.kiln) continue;
    if (a === 'shop' && !state.stations.kiln) continue;
    const p = priceOf(a, i); if (p == null) continue;
    const w = p * (BOT_WEIGHT[a + ':' + i] || 1);
    if (!best || w < best[3]) best = [a, i, p, w];
  }
  if (BOTTRADE) for (const st of STAFF) if (!staffL(st.id)) { const p = priceOf('staff', st.id); if (p != null && p * 3 <= state.cash && (!best || p < best[2] * 3)) best = ['staff', st.id, p, p]; }
  if (best && best[2] <= state.cash && (R ? best[3] <= state.cash * 0.12 && best[2] <= state.cash * 0.2 : best[3] <= state.cash * 0.8) && buy(best[0], best[1], true)) { botLog.push([Math.round(state.t), `buy ${best[0]}:${best[1]} $${best[2]}`]); }
}
function botThink(dt) {
  bot.buyT -= dt; if (bot.buyT <= 0) { bot.buyT = 1; botBuy(); }
  let tx = null, tz = null;
  const full = state.pack.length && (packWeight() >= capacity());
  const q = queued();
  if (!staffL('cashier') && q.length && state.stock.length && (bot.serving || (q.length >= 2 && P.z > -25))) {
    bot.serving = true;
    const sh = (q[0] && shopOf(q[0])) || playerAtTill() || shops[0];
    tx = sh.serve.x; tz = sh.serve.z;
  }
  else bot.serving = false;
  // boost policy for the pacing sim: when a boost is about to run out, go and play a ready spot in this area (score 0.7, a decent human run)
  if (tx == null && !full && !NOSPOTS) {
    if (bot.spot && (!spotReady(bot.spot) || state.t > bot.spotUntil)) { if (state.t > bot.spotUntil) { bot.black.set(bot.spot, state.t + 180); botLog.push([Math.round(state.t), 'spotfail ' + bot.spot.key]); } bot.spot = null; }
    if (!bot.spot) {
      const k = areaAt(P.z); let best = null, bd = 16;
      for (const sp of spots) {
        if (sp.k !== k || !spotReady(sp) || bot.black.get(sp) > state.t) continue;
        const b = state.boosts[MINI.kinds[sp.kind].boost]; if (b && b.left > 10) continue;
        const d = Math.hypot(P.x - sp.x, P.z - sp.z); if (d < bd) { bd = d; best = sp; }
      }
      if (best) { bot.spot = best; bot.spotUntil = state.t + 40; }
    }
    if (bot.spot) {
      const sp = bot.spot;
      if (Math.hypot(P.x - sp.x, P.z - sp.z) < MINI.near - 0.5) {
        const K = MINI.kinds[sp.kind]; useSpot(sp); const g = grantBoost(K.boost, 0.7); spotRec(sp).seen = 1;
        botLog.push([Math.round(state.t), `spot ${sp.key} ${K.boost} x${g ? g.m : 0}`]); bot.spot = null;
      } else { tx = sp.x; tz = sp.z + 1.5; }
    }
  }
  // BOTTRADE: about one full pack in three goes to a trading character in this area if one is near (a human who uses the left-side traders)
  if (tx == null && full && BOTTRADE) {
    if (!bot.trader && !bot.tradeSkip) {
      const k = areaAt(P.z); let bf = null, bd = 18;
      for (const f of folk) { if (f.k !== k || !state.areas[k] || f.def.role === 'hire') continue; const d = Math.hypot(P.x - f.x, P.z - f.z); if (d < bd) { bd = d; bf = f; } }
      if (bf && Math.random() < 0.34) bot.trader = { f: bf, until: state.t + 30 }; else bot.tradeSkip = true;
    }
    if (bot.trader) {
      const f = bot.trader.f;
      if (state.t > bot.trader.until) bot.trader = null;
      else if (folkNear(f)) { let n = 0; while (state.pack.length && n++ < 12) { f.cool = 0; if (!talkFolk(f)) break; } botLog.push([Math.round(state.t), 'trade ' + f.def.id + ' ' + (state.stats.traded || 0)]); bot.trader = null; }
      else { tx = f.x + 1.2; tz = f.z; }
    }
  }
  if (!full) bot.tradeSkip = false;
  if (tx == null) {
    if (full) { const dp = dropPointNear(P.z); tx = dp.x; tz = P.z < beltEnd() - 2 ? hopper.position.z : dp.z; }
    else {
      if (!bot.tgt || bot.tgt.dead || !workable(bot.tgt) || (bot.tgt.kind !== 'blocker' && !objs.includes(bot.tgt))) {
        const now = state.t;
        const other = nearestWorkable(P.x, P.z, x => x.kind !== 'blocker' && !(bot.black.get(x) > now));
        bot.tgt = nearestWorkable(P.x, P.z, o => !(bot.black.get(o) > now) && !(o.kind === 'blocker' && !tool(needTool(o)) && other));
        bot.stuck = 0;
      }
      if (bot.tgt) { tx = bot.tgt.x; tz = bot.tgt.kind === 'blocker' ? bot.tgt.z + 1.6 : bot.tgt.z; if (distTo(bot.tgt) < reach() * 0.8) { tx = null; } }
      else if (state.pack.length) { const dp = dropPointNear(P.z); tx = dp.x; tz = P.z < beltEnd() - 2 ? hopper.position.z : dp.z; }
      else { const sh = openShops()[0] || shops[0]; tx = sh.serve.x; tz = sh.serve.z; } // nothing to do: go mind the shop
    }
  }
  if (tx == null) { bot.mx = bot.mz = 0; return; }
  if (bot.sideT > 0) { bot.sideT -= dt; bot.mx = bot.sx; bot.mz = bot.sz; return; }
  const [wx, wz] = waypoint(P.x, P.z, tx, tz);
  const dx = wx - P.x, dz = wz - P.z, d = Math.hypot(dx, dz);
  if (d < 0.3) { bot.mx = bot.mz = 0; return; }
  bot.mx = dx / d; bot.mz = dz / d;
  if (Math.hypot(P.x - bot.lx, P.z - bot.lz) < 0.05) {
    bot.stuck += dt;
    if (bot.stuck > 0.8) {
      bot.stuck = 0; const s = Math.random() < 0.5 ? 1 : -1; bot.sx = -bot.mz * s; bot.sz = bot.mx * s; bot.sideT = 0.6;
      if (bot.tgt) { bot.tgt.botStuck = (bot.tgt.botStuck || 0) + 1; if (bot.tgt.botStuck > 4) { bot.black.set(bot.tgt, state.t + 40); bot.tgt.botStuck = 0; bot.tgt = null; } }
    }
  } else bot.stuck = 0;
  bot.lx = P.x; bot.lz = P.z;
}
let milestone = {};
// ---------------------------------------------------------------- 📜 Service Record (cosmetic medals)
let recT = 0.5, recQuiet = true;
function recCtx() {
  return { st: state.stats, pct: areaPct, stock: state.stock.length, walls: state.blockers.filter(Boolean).length, earned: state.totalEarned,
    stations: STATIONS.filter(d => (state.stations[d.id] || 0) > 0).length, stationsN: STATIONS.length,
    segs: segTotal(), segsMax: SEG_MAX.reduce((a, b) => a + b, 0), staff: STAFF.filter(u => staffL(u.id) > 0).length, staffN: STAFF.length };
}
function medalCount() { return Object.keys(state.record || {}).length; }
function medalInfo() {
  const c = recCtx();
  return MEDALS.map(m => { const [cur, goal] = m.p(c); return { ...m, cur: Math.min(cur, goal), goal, got: !!state.record[m.id] }; });
}
function checkRecord() {
  const c = recCtx(), fresh = [];
  for (const m of MEDALS) {
    if (state.record[m.id]) continue;
    const [cur, goal] = m.p(c);
    if (cur >= goal) { state.record[m.id] = Math.max(1, Math.round(state.t)); fresh.push(m); }
  }
  const quiet = recQuiet; recQuiet = false;
  if (!fresh.length) { if (quiet && !state.recordSeen && medalCount() === 0) state.recordSeen = true; return; }
  const n = medalCount();
  const outfit = OUTFITS.find(o => o.need > n - fresh.length && o.need <= n && o.need > 0);
  if (quiet && !state.recordSeen) { // an existing save: medals already earned are awarded silently, with one summary toast
    state.recordSeen = true;
    if (!AUTOPLAY) setTimeout(() => ui.toast(`📜 <b>Service Record</b>: you already hold <b>${n}</b> medal${n === 1 ? '' : 's'}. See 🗺️ Yard.`, 4200), 2500);
    return;
  }
  state.recordSeen = true;
  if (AUTOPLAY) return;
  const m = fresh[0];
  sfx.medal();
  ui.medalNew(fresh.length);
  ui.toast(`📜 Medal: ${m.icon} <b>${m.name}</b>${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ''}${outfit ? `<br>New outfit: ${outfit.icon} <b>${outfit.name}</b> (🗺️ Yard)` : ''}`, 3600);
  ui.float('📜 ' + m.icon, new THREE.Vector3(P.x, P.y + 3.2, P.z), 'rare');
}
function setOutfit(id) {
  const O = OUTFITS.find(o => o.id === id);
  if (!O) return false;
  if (medalCount() < O.need) { sfx.error(); ui.toast(`${O.icon} <b>${O.name}</b> needs ${O.need} medals (you have ${medalCount()})`); return false; }
  state.outfit = id; applyOutfit(); sfx.tap(); save(); ui.refresh(true); return true;
}
function botMilestones() {
  const mark = (id, cond) => { if (cond && !milestone[id]) { milestone[id] = Math.round(state.t); botLog.push([Math.round(state.t), 'MILESTONE ' + id + ' cash=' + Math.floor(state.cash)]); } };
  for (let k = 0; k < AREAS.length; k++) for (const p of [0.5, 0.7, 0.9]) mark(`${AREAS[k].id}-${p * 100}%`, areaPct(k) >= p);
  mark('wall', state.blockers[1]); mark('pileup', state.blockers[2]); mark('crane', state.blockers[3]); mark('slopes-open', state.areas[1]); mark('ridge-open', state.areas[2]);
  mark('summit-open', state.areas[3]); mark('magnet', tool('magnet') > 0); mark('phase1', state.phaseDone); mark('phase2', state.phase2Done);
}

// ---------------------------------------------------------------- main loop
function step(dt) {
  state.t += dt;
  if (AUTOPLAY) { botThink(dt); }
  updatePlayer(dt);
  updateWork(dt);
  tickBoosts(dt);
  updateSpots(dt);
  updateVacuum(dt);
  updateDrone(dt);
  updateHopper(dt);
  updateBelt(dt);
  updateStations(dt);
  updateCustomers(dt);
  updateBell(dt);
  updateHands(dt);
  updateFolk(dt);
  state.cash += allowance() * dt; state.totalEarned += allowance() * dt;
  updateStory(dt);
  areaTitleTick(); // 2026-12-10 am: every frame (updateStory only runs every 0.5 s of game time)
  recT -= dt; if (recT <= 0) { recT = 1; checkRecord(); }
  if (!AUTOPLAY) ambientTick(dt, areaAt(P.z));
  if (AUTOPLAY) botMilestones();
  saveT += dt; if (saveT > 4) { saveT = 0; save(); backupHint(); }
}
// 2026-12-04: the hub shop's roof and walls fade while you're under or behind them, so you can see yourself, the rack
// and the counter (the x-ray outline alone made the shop read as a solid block you were lost inside).
let shopFade = 1;
const SHOP_FADE_BOX = [SHOP_POS.x - 4.4, SHOP_POS.z - 5.2, SHOP_POS.x + 4.4, SHOP_POS.z + 3.0];
function updateShopFade(dt) {
  const R = shop.userData.roof, Wl = shop.userData.walls; if (!R || !Wl) return;
  const B = SHOP_FADE_BOX, inside = P.y < 1.5 && P.x > B[0] && P.x < B[2] && P.z > B[1] && P.z < B[3];
  const tgt = inside ? 0.28 : 1;
  if (Math.abs(shopFade - tgt) < 0.001) return;
  shopFade += (tgt - shopFade) * Math.min(1, dt * 8); if (Math.abs(shopFade - tgt) < 0.01) shopFade = tgt;
  for (const m of [R.material, Wl.material, ...(shop.userData.front || []).map(p => p.material)]) {
    const t = shopFade < 0.999;
    if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; }
    m.opacity = shopFade;
  }
  R.castShadow = Wl.castShadow = shopFade > 0.6;
  for (const p of shop.userData.front || []) p.castShadow = shopFade > 0.6;
}
let uiT = 0, lastFrame = performance.now(), camY = P.y;
const camTarget = new THREE.Vector3();
function render(dt) {
  animatePlayer(dt);
  cullObjs(dt);
  updateInstances(dt);
  updateGuides(dt);
  updateCleats(dt);
  updateShopFade(dt);
  animateSpots();
  updateParticles(dt);
  // camera follows, keeps a steady height above the terrace you are on
  camY += (P.y - camY) * Math.min(1, dt * 4);
  camTarget.set(P.x, camY, P.z);
  camera.position.lerp(new THREE.Vector3(P.x + CAM_OFFSET.x, camY + CAM_OFFSET.y, P.z + CAM_OFFSET.z), Math.min(1, dt * 6));
  camera.lookAt(camera.position.x - CAM_OFFSET.x, camera.position.y - CAM_OFFSET.y + 0.5, camera.position.z - CAM_OFFSET.z);
  sun.position.set(P.x + SUN_OFFSET.x, camY + SUN_OFFSET.y, P.z + SUN_OFFSET.z); sun.target.position.set(P.x, camY, P.z);
  reachRing.position.set(P.x, P.y + 0.03, P.z); reachRing.scale.setScalar(reach() + 0.35);
  const vr = vacuumRadius(tool('vacuum')); vacRing.visible = vr > 0; if (vr) { vacRing.position.set(P.x, P.y + 0.035, P.z); vacRing.scale.setScalar(vr); }
  const mr = magnetRadius(tool('magnet')); magRing.visible = mr > 0; if (mr) { magRing.position.set(P.x, P.y + 0.04, P.z); magRing.scale.setScalar(mr); }
  if (tapT < 1) { tapT += dt * 2; tapMarker.material.opacity = 0.8 * (1 - tapT); tapMarker.scale.setScalar(1 + tapT); }
  const tNow = performance.now() / 1000;
  for (let k = 0; k < cleanFlags.length; k++) { const f = cleanFlags[k]; if (!f.visible) continue;
    if (f.userData.rise < 1) { f.userData.rise = Math.min(1, f.userData.rise + dt * 1.2); const r = f.userData.rise, e = 1 - Math.pow(1 - r, 3); f.scale.set(1, Math.max(0.01, e * (1 + Math.sin(r * Math.PI) * 0.15)), 1); }
    if (Math.abs(f.position.z - P.z) < 40) waveFlag(f, tNow + k); }
  for (let i = 0; i < findList.length && i < findMarks.length; i++) { const o = findList[i], m = findMarks[i];
    if (o.dead) { m.visible = false; continue; }
    m.position.set(o.x, heightAt(o.x, o.z) + (o.kind === 'item' ? 1.5 : 3.2) + Math.sin(tNow * 4 + i) * 0.25, o.z); m.rotation.y = tNow * 2; }
  updateFindArrow();
  updatePauseArrow();
  updateTitleStatus();
  hopper.userData.sign.position.y = 2.3 + Math.sin(tNow * 3) * 0.15; hopper.userData.sign.rotation.y += dt * 2;
  if (state.pack.length && Math.abs(P.x) < 5.5 && P.z >= beltEnd() - 2 && P.z <= DEPOT_Z + 1.2) {
    const z = nearestBeltZ(P.z);
    hopperRing.position.set(0, heightAt(0, z) + 0.06, z);
    hopperRing.material.opacity = onBuiltBelt(P.x, P.z) ? 0.7 + Math.sin(tNow * 6) * 0.28 : 0.4;
  } else {
    hopperRing.position.set(hopper.position.x, hopper.position.y + 0.04, hopper.position.z);
    hopperRing.material.opacity = state.pack.length ? 0.5 : 0.3;
  }
  depot.userData.sign.rotation.y += dt;
  for (let k = 1; k < gates.length; k++) { const bar = gates[k].userData.bar; const tgt = state.areas[k] ? 1.45 : 0; bar.rotation.z += (tgt - bar.rotation.z) * Math.min(1, dt * 3); }
  for (const o of objs) if (o.mesh.userData.glow) { o.mesh.userData.glow.scale.setScalar(1 + Math.sin(tNow * 4) * 0.15); }
  if (target) {
    const y = (target.kind === 'blocker' ? target.mesh.position.y : heightAt(target.x, target.z)) + (target.kind === 'item' ? 1.2 : 2.3);
    const tk = target.kind === 'blocker' ? OBJECTS[target.type].tool : needTool(target);
    ui.setWork(new THREE.Vector3(target.x, y, target.kind === 'blocker' ? target.z : target.z), Math.min(1, target.work), tk ? TOOL_ICON[tk] : '🖐️');
  } else ui.setWork(null);
  uiT -= dt;
  if (uiT <= 0) { uiT = 0.2; ui.refresh(); }
  updateLabels();
  ui.updateFloats();
  renderer.render(scene, camera);
  window.__calls = renderer.info.render.calls;
}
// 2026-12-07: adaptive resolution for slower phones. Rendering starts at min(devicePixelRatio, 2). If the median frame over a
// 3-s window is slower than ~28 fps, the pixel ratio steps down (2 → 1.75 → 1.5 → 1.25), never below 1.25 and never back up in
// the same session (so it can't flicker). 28 fps, not 40, so iOS Low Power Mode's steady 30 fps cap doesn't trigger it. Off in automated browsers (their software GPU is always slow) unless ?adapt=1.
const ADAPT = !AUTOPLAY && !NORENDER && (!navigator.webdriver || params.has('adapt'));
const DPR0 = Math.min(window.devicePixelRatio || 1, 2);
let dprNow = DPR0, adaptT = -5; const adaptFr = []; const dprLog = [];
function adaptTick(ms) {
  if (!ADAPT || dprNow <= 1.25 || document.hidden) return;
  adaptT += ms / 1000; if (adaptT < 0) return; // skip the first 5 s (shader compile, first letters)
  adaptFr.push(ms);
  if (adaptT < 3) return;
  adaptFr.sort((a, b) => a - b); const med = adaptFr[adaptFr.length >> 1]; adaptFr.length = 0; adaptT = 0;
  if (med > 36) { dprNow = Math.max(1.25, dprNow - 0.25); renderer.setPixelRatio(dprNow); resize(); dprLog.push([Math.round(state.t), dprNow, +med.toFixed(1)]); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  if (!isMiniOpen() && !ui.isModalOpen()) adaptTick(now - lastFrame);
  lastFrame = now;
  if (!AUTOPLAY && !isMiniOpen()) step(dt); // the yard is paused while a mini-game is open
  if (!NORENDER && !isMiniOpen()) render(dt); // nothing moves behind a mini-game: skip the 3D draw for a smooth game
  else { uiT -= dt; if (uiT <= 0) { uiT = 0.5; ui.refresh(); } }
}
if (AUTOPLAY) {
  setInterval(() => { for (let i = 0; i < SPEED; i++) step(1 / 30); }, 16);
}
// 2026-12-05 pm: start the camera on the player. It used to start at terrace height 0 and swoop up, so after a reload high up
// (Contempt Peak) the player sat under the HUD for the first second or two (longer on a slow phone).
P.y = heightAt(P.x, P.z); camY = P.y;
camera.position.set(P.x + CAM_OFFSET.x, P.y + CAM_OFFSET.y, P.z + CAM_OFFSET.z);
camera.lookAt(P.x, P.y + 0.5, P.z);
requestAnimationFrame(frame);
ui.refresh(true);
window.addEventListener('load', () => { document.getElementById('loading')?.classList.add('done'); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !AUTOPLAY) navigator.serviceWorker.register('./sw.js').catch(() => {});

// ---------------------------------------------------------------- debug / test hooks
window.__game = {
  state, P, objs, blockers, beltItems, customers, hands, stations, shops, folk, AREA_GEN, botLog, milestone: () => milestone, renderer,
  buy, priceOf, areaPct, segInfo, permitInfo, step, save, freezeSaves, ui, workRate, openArea, walkable, needTool, tool, capacity, packWeight,
  onBuiltBelt, nearestBeltZ, dropPointNear, talkFolk, sideLots, WAYSIDE, tapAt, reachInfo, segsNeededTo, folkAtTap, input,
  lastTap: () => lastTap, shopFade: () => shopFade, crowds: CROWDS, nearBias: NEAR_BIAS, spawnCustomer, audioState, audioFlags: () => ({ ...audio }), stationTakes, ST, instInfo: () => ({ on: !NOINST, objs: instObjs.size, groups: INST.size, drawn: [...INST.values()].reduce((a, G) => a + (G.im ? G.im.count : 0), 0) }),
  medalInfo, medalCount, checkRecord, setOutfit, applyOutfit, OUTFITS, MEDALS, currentObjective,
  dprInfo: () => ({ adapt: ADAPT, dpr0: DPR0, now: dprNow, log: dprLog, real: renderer.getPixelRatio() }),
  cleanFlags, certify, certifyTick, areaCard, titleInfo: () => ({ titleArea, titlePend, titleSeen, titleLastK, titleUp }), CLEAN_AT, caseClosedLetter, FIND, findLimit, findInfo: () => ({ area: findArea, n: findList.length, marks: findMarks.filter(m => m.visible).length }), findGo, updateFinder, removeObj,
  bellTarget, bellGo, walkVia, bellShop: () => bellShop, shopName,
  spots, MINI, bm, grantBoost, boostList, openSpot, tapSpot, spotReady, spotCd, spotUses, spotWhy, spotAtTap, coverNow, updateSpots, isMiniOpen, screenOf,
  player, prestigeInfo, doPrestige, confirmPrestige, buyPerk, perkL, perkV, yardPct, TIER, PRESTIGE, PERKS, markup, rateOf,
  pausedJobs, pausedLabels, reach, multiGrab, wade, crewStats, shopCap, finishWork, nearbyTargets, syncStaff, arrive, SEG_MAX, beltEnd, segTotal, AREAS, OBJECTS, ITEMS, TOOLS, STAFF, SHOP, cullObjs,
  solidAt: (x, z) => { const [px, pz] = pushOut(x, z, 0, 0); return Math.hypot(px - x, pz - z) > 0.08; },
  give: n => { state.cash += n; ui.refresh(true); },
  teleport: (x, z) => { P.x = x; P.z = z; P.y = heightAt(x, z); camY = P.y; camera.position.set(x + CAM_OFFSET.x, P.y + CAM_OFFSET.y, z + CAM_OFFSET.z); },
  clearArea: (k, frac = 1) => { // test helper: clears a fraction of an area instantly
    const list = objs.filter(o => o.k === k && !o.loose); const n = Math.floor(list.length * frac);
    for (const o of list.slice(0, n)) { o.dead = true; removeObj(o); state.cleared[k].push(o.id); state.yp[k] += o.yields.length; }
  },
  heightAt, walkable, packFullToast,
};
