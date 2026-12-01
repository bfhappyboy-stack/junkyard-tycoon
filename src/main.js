import * as THREE from '../vendor/three.module.min.js';
import {
  ITEM_TYPES, ZONES, GATE_HALF, UPGRADES, HELPER, OFFLINE, ZONE_MAX_LEVEL, PRESTIGE,
  zoneLevelThreshold, zoneMaxItems, zoneSpawnInterval, zoneSpawnFrac, upgradeCost, clearerCooldown,
  certsForRun, certMultiplier, CERT_SHOP, certShopCost, bookStats, itemStars, zoneSetTypes, GOALS, nice, BOOK,
} from './config.js';
import { buildItem, buildPlayer, buildHelper, buildStation, buildMound, buildWreck, buildPalm, mat, GEO } from './meshes.js';
import { audio, unlockAudio, sfx } from './audio.js';
import { loadState, saveState, resetState, freezeSaves, migrate, sanitize } from './save.js';
import { createUI, fmt } from './ui.js';

// ---------------------------------------------------------------- state
const state = loadState();
audio.muted = !!state.muted;
const U = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const lvl = id => state.up[id] || 0;
const stat = id => U[id].value(lvl(id));
// Certificate Shop perks (permanent, bought with unspent certificates)
const CS = Object.fromEntries(CERT_SHOP.map(p => [p.id, p]));
const perk = id => state.cshop[id] || 0;
const perkVal = id => CS[id].value(perk(id));
const HELPER_BASE_MAX = U.helper.max;
const syncPerkCaps = () => { U.helper.max = HELPER_BASE_MAX + perk('dock'); };
syncPerkCaps();
const clearerRadius = () => stat('clearer') * (1 + 0.1 * perk('blast'));
const clearerCd = L => clearerCooldown(L) * (1 - 0.08 * perk('blast'));
// every sale (player, bots, blasts, offline) = base value × valueMult()
//   = Appraiser's Eye × Recycling Certificates × Collection Book
let book = bookStats(state.found);
const valueMult = () => stat('appraise') * certMultiplier(state.certs) * book.mult;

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
scene.fog = new THREE.Fog(SKY, 38, 75);

const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
const CAM_OFFSET = new THREE.Vector3(0, 15.5, 11.5);

scene.add(new THREE.HemisphereLight(0xfff6e0, 0x7a6a50, 1.25));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 70;
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
sun.shadow.radius = 4;
scene.add(sun, sun.target);
const SUN_OFFSET = new THREE.Vector3(-12, 30, 14);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // portrait screens need the camera further back to see enough width
  camera.fov = w < h ? 50 : 40;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- seeded rng for layout
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- world
// Outer grass
const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x8cc36b, { roughness: 1 }));
outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; scene.add(outer);

const zoneData = ZONES.map((Z, zi) => {
  const r = rng(1000 + zi * 77);
  const w = Z.x1 - Z.x0, d = Z.halfZ * 2;
  const geo = new THREE.PlaneGeometry(w, d, Math.round(w / 2), Math.round(d / 2));
  const cA = new THREE.Color(Z.ground), cB = new THREE.Color(Z.ground2), tmp = new THREE.Color();
  const cols = [];
  for (let i = 0; i < geo.attributes.position.count; i++) {
    tmp.copy(cA).lerp(cB, r() * 0.6); tmp.offsetHSL(0, 0, (r() - 0.5) * 0.05);
    cols.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  ground.rotation.x = -Math.PI / 2; ground.position.set((Z.x0 + Z.x1) / 2, 0, 0);
  ground.receiveShadow = true; scene.add(ground);

  // piles (mounds) – deterministic layout
  const piles = [];
  const station = { x: Z.station[0], z: Z.station[1] };
  const nPiles = Math.round(w * d / 150);
  let guard = 0;
  while (piles.length < nPiles && guard++ < 500) {
    const pr = 0.9 + r() * 1.3;
    const px = Z.x0 + 3 + r() * (w - 6), pz = -Z.halfZ + 3 + r() * (d - 6);
    if (Math.hypot(px - station.x, pz - station.z) < 6) continue;
    if (Math.abs(pz) < GATE_HALF + 2 && (Math.abs(px - Z.x0) < 5 || Math.abs(px - Z.x1) < 5)) continue;
    if (piles.some(p => Math.hypot(p.x - px, p.z - pz) < p.r + pr + 3.5)) continue;
    if (Z.wreck && Math.hypot(Z.wreck[0] - px, Z.wreck[1] - pz) < Z.wreck[2] + pr + 3.5) continue;
    const m = buildMound(Z.mound, pr); m.position.x = px; m.position.z = pz; scene.add(m);
    piles.push({ x: px, z: pz, r: pr });
  }
  if (Z.wreck) { // landmark: acts like a big pile for collision and spawning
    const [wx, wz, wr] = Z.wreck;
    const wk = buildWreck(); wk.position.set(wx, 0, wz); wk.rotation.y = 0.5; scene.add(wk);
    piles.push({ x: wx, z: wz, r: wr });
  }
  const st = buildStation(); st.position.set(station.x, 0, station.z); scene.add(st);
  // sell pad ring
  const pad = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.6, 32), new THREE.MeshBasicMaterial({ color: 0x80ed99, transparent: true, opacity: 0.8 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(station.x, 0.03, station.z + 2.0); scene.add(pad);
  return { Z, zi, piles, station, stationMesh: st, pad, spawnTimer: 0, items: 0, barrier: null };
});
const SELL_POINT = zi => ({ x: zoneData[zi].station.x, z: zoneData[zi].station.z + 2.0 });

// sea beyond the beach (east of the last zone): water, foam line and a wet-sand strip
let seaFoam = null;
{
  const last = ZONES[ZONES.length - 1];
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 220), new THREE.MeshStandardMaterial({ color: 0x3fa7d6, roughness: 0.25, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(last.x1 + 6 + 60, 0.0, 0); scene.add(sea);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(6, 220), mat(0xc9b27c, { roughness: 1 }));
  wet.rotation.x = -Math.PI / 2; wet.position.set(last.x1 + 3, -0.005, 0); wet.receiveShadow = true; scene.add(wet);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 220), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(last.x1 + 6.2, 0.01, 0); scene.add(foam);
  seaFoam = foam;
}

// fences
const postGeo = new THREE.BoxGeometry(0.18, 1.1, 0.18);
const railGeo = new THREE.BoxGeometry(1, 0.1, 0.08);
function fenceLine(x0, z0, x1, z1, skipGap) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    if (skipGap && Math.abs(z) < GATE_HALF) continue;
    const p = new THREE.Mesh(postGeo, mat(0x8d6e63)); p.position.set(x, 0.55, z); p.castShadow = true; scene.add(p);
    if (i < n) {
      const nz = z0 + (z1 - z0) * ((i + 1) / n), nx = x0 + (x1 - x0) * ((i + 1) / n);
      if (skipGap && (Math.abs(nz) < GATE_HALF || Math.sign(nz) !== Math.sign(z))) continue;
      for (const y of [0.45, 0.85]) {
        const rl = new THREE.Mesh(railGeo, mat(0xbcaaa4)); rl.scale.x = len / n;
        rl.position.set((x + nx) / 2, y, (z + nz) / 2); rl.rotation.y = -Math.atan2(nz - z, nx - x); scene.add(rl);
      }
    }
  }
}
ZONES.forEach((Z, zi) => {
  fenceLine(Z.x0, -Z.halfZ, Z.x1, -Z.halfZ); fenceLine(Z.x0, Z.halfZ, Z.x1, Z.halfZ);
  if (zi === 0) fenceLine(Z.x0, -Z.halfZ, Z.x0, Z.halfZ);
  else fenceLine(Z.x0, -Math.max(Z.halfZ, ZONES[zi - 1].halfZ), Z.x0, Math.max(Z.halfZ, ZONES[zi - 1].halfZ), true);
  if (zi === ZONES.length - 1) fenceLine(Z.x1, -Z.halfZ, Z.x1, Z.halfZ);
});
// gate barriers for locked zones
function buildBarrier(x) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(GEO.box, mat(i % 2 ? 0xffffff : 0xe63946)); b.scale.set(0.3, 0.35, GATE_HALF * 2 / 3);
    b.position.set(0, 0.9, -GATE_HALF + GATE_HALF / 3 + i * GATE_HALF * 2 / 3); b.castShadow = true; g.add(b);
  }
  for (const z of [-GATE_HALF, GATE_HALF]) { const p = new THREE.Mesh(GEO.box, mat(0x444444)); p.scale.set(0.3, 1.4, 0.3); p.position.set(0, 0.7, z); g.add(p); }
  g.position.x = x; scene.add(g); return g;
}
function syncBarriers() {
  zoneData.forEach((zd, zi) => {
    const want = zi > 0 && !state.zones[zi];
    if (want && !zd.barrier) zd.barrier = buildBarrier(zd.Z.x0);
    if (!want && zd.barrier) { scene.remove(zd.barrier); zd.barrier = null; }
  });
  buildFenceColliders();
}

// Fence colliders: line segments [x0, z0, x1, z1]. The player is a circle that gets pushed
// out of them, so posts at gate openings act as rounded corners you slide around instead of
// snagging on. Locked zones add a segment across their gate.
const PLAYER_R = 0.5;
const fenceSegs = [];
function buildFenceColliders() {
  fenceSegs.length = 0;
  const last = ZONES.length - 1;
  ZONES.forEach((Z, zi) => {
    fenceSegs.push([Z.x0, -Z.halfZ, Z.x1, -Z.halfZ], [Z.x0, Z.halfZ, Z.x1, Z.halfZ]);
    if (zi === 0) fenceSegs.push([Z.x0, -Z.halfZ, Z.x0, Z.halfZ]);
    else {
      const m = Math.max(Z.halfZ, ZONES[zi - 1].halfZ);
      fenceSegs.push([Z.x0, -m, Z.x0, -GATE_HALF], [Z.x0, GATE_HALF, Z.x0, m]);
      if (!state.zones[zi]) fenceSegs.push([Z.x0, -GATE_HALF, Z.x0, GATE_HALF]);
    }
    if (zi === last) fenceSegs.push([Z.x1, -Z.halfZ, Z.x1, Z.halfZ]);
  });
}
function pushOutFences(x, z) {
  for (let iter = 0; iter < 2; iter++) {
    for (const [ax, az, bx, bz] of fenceSegs) {
      const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
      const t = clamp(((x - ax) * ex + (z - az) * ez) / L2, 0, 1);
      const cx = ax + ex * t, cz = az + ez * t;
      let dx = x - cx, dz = z - cz; const d = Math.hypot(dx, dz);
      if (d < PLAYER_R) {
        if (d < 1e-5) { dx = -ez; dz = ex; } // degenerate: push along the segment normal
        const k = Math.hypot(dx, dz);
        x = cx + dx / k * PLAYER_R; z = cz + dz / k * PLAYER_R;
      }
    }
  }
  return [x, z];
}
syncBarriers();


// ground decor (instanced, non-interactive): pebbles, grass tufts, stains
{
  const r = rng(7);
  const pebG = new THREE.DodecahedronGeometry(0.18, 0), tuftG = new THREE.ConeGeometry(0.12, 0.45, 4), stainG = new THREE.CircleGeometry(1, 7);
  const peb = new THREE.InstancedMesh(pebG, mat(0xffffff, { roughness: 1 }), 260);
  const tuft = new THREE.InstancedMesh(tuftG, mat(0x6a994e), 500);
  const stain = new THREE.InstancedMesh(stainG, new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.05, depthWrite: false }), 60);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color();
  const pebCols = [0xa39171, 0x8f7e63, 0xb3a17f, 0x948a78];
  const rndPos = () => { const zi = Math.floor(r() * ZONES.length), Z = ZONES[zi]; return [Z.x0 + 0.5 + r() * (Z.x1 - Z.x0 - 1), (r() * 2 - 1) * (Z.halfZ - 0.5)]; };
  for (let i = 0; i < 260; i++) { const [x, z] = rndPos(); const k = 0.4 + r() * 0.7; e.set(r() * 3, r() * 3, 0); q.setFromEuler(e); m4.compose(ps.set(x, 0.02, z), q, sc.set(k, k * 0.4, k)); peb.setMatrixAt(i, m4); peb.setColorAt(i, col.setHex(pebCols[i % 4])); }
  for (let i = 0; i < 500; i++) { const [x, z] = rndPos(); const k = 0.7 + r(); e.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); q.setFromEuler(e); m4.compose(ps.set(x, 0.2 * k, z), q, sc.set(k, k, k)); tuft.setMatrixAt(i, m4); }
  for (let i = 0; i < 60; i++) { const [x, z] = rndPos(); const k = 0.6 + r() * 1.2; e.set(-Math.PI / 2, 0, r() * 6); q.setFromEuler(e); m4.compose(ps.set(x, 0.015, z), q, sc.set(k, k * (0.6 + r() * 0.4), 1)); stain.setMatrixAt(i, m4); }
  peb.receiveShadow = tuft.receiveShadow = true; tuft.castShadow = true;
  scene.add(peb, tuft, stain);
}

// decorative trees outside the fence
{
  const r = rng(42);
  const lastX1 = ZONES[ZONES.length - 1].x1;
  for (let i = 0; i < 90; i++) {
    const x = -26 + r() * (lastX1 + 26), side = r() < 0.5 ? -1 : 1;
    const zi = ZONES.findIndex(Z => x >= Z.x0 && x < Z.x1);
    const hz = zi >= 0 ? ZONES[zi].halfZ : 18;
    let z = side * (hz + 2.5 + r() * 9);
    let xx = x;
    if (x < ZONES[0].x0) z = (r() - 0.5) * 50;
    const s = 0.8 + r() * 0.9;
    if (ZONES[zi] && ZONES[zi].id === 'beach') { const pm = buildPalm(s); pm.position.set(xx, 0, z); pm.rotation.y = r() * 6; scene.add(pm); continue; }
    const trunk = new THREE.Mesh(GEO.cyl6, mat(0x7f5539)); trunk.scale.set(0.3 * s, 1 * s, 0.3 * s); trunk.position.set(xx, 0.5 * s, z); trunk.castShadow = true;
    const top = new THREE.Mesh(GEO.cone, mat([0x52b788, 0x40916c, 0x74c69d][i % 3])); top.scale.set(1.6 * s, 2.2 * s, 1.6 * s); top.position.set(xx, 2 * s, z); top.castShadow = true;
    scene.add(trunk, top);
  }
}

// ---------------------------------------------------------------- player
const player = buildPlayer();
player.position.set(0, 0, 6);
scene.add(player);
const P = { x: 0, z: 6, rot: Math.PI, walkT: 0, moving: false };
// guide arrow (points to sell station when pack full)
// Flat chevron arrows lying on the ground (pointing +z inside their pivot), with a dark outline
// so they read on every ground colour. Green = go sell, yellow = goal pointer (next gate).
function makeGroundArrow(color, size) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.75); sh.lineTo(0.62, 0.05); sh.lineTo(0.24, 0.05); sh.lineTo(0.24, -0.6);
  sh.lineTo(-0.24, -0.6); sh.lineTo(-0.24, 0.05); sh.lineTo(-0.62, 0.05); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.scale(size, 1, -size);
  const grp = new THREE.Group();
  // drawn on top of everything (depthTest off) so rocks and junk never hide the guidance
  const edge = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1b263b, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  edge.scale.set(1.22, 1, 1.18); edge.renderOrder = 10;
  const fill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true }));
  fill.renderOrder = 11;
  grp.add(edge, fill);
  return grp;
}
const arrow = makeGroundArrow(0x80ed99, 0.9);
const arrowPivot = new THREE.Group(); arrowPivot.add(arrow); arrow.position.z = 1.6; arrowPivot.position.y = 0.07; arrowPivot.visible = false; scene.add(arrowPivot);
const gArrow = makeGroundArrow(0xffd60a, 1.0);
const gArrowPivot = new THREE.Group(); gArrowPivot.add(gArrow); gArrow.position.z = 1.9; gArrowPivot.position.y = 0.07; gArrowPivot.visible = false; scene.add(gArrowPivot);
// reach circle
const reachRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
reachRing.rotation.x = -Math.PI / 2; reachRing.position.y = 0.04; scene.add(reachRing);

// ---------------------------------------------------------------- items
const items = [];
function pickType(zi) {
  const Z = ZONES[zi], L = zoneLevel(zi);
  const luck = perkVal('lucky');
  const w = t => t[1] * (ITEM_TYPES[t[0]].rare ? luck : 1);
  const avail = Z.table.filter(t => t[2] <= L);
  let sum = avail.reduce((s, t) => s + w(t), 0), roll = Math.random() * sum;
  for (const t of avail) { roll -= w(t); if (roll <= 0) return t[0]; }
  return avail[0][0];
}
function spawnItem(zi, instant) {
  const zd = zoneData[zi], Z = zd.Z;
  const frac = zoneSpawnFrac(zoneLevel(zi));
  const cx = (Z.x0 + Z.x1) / 2, hw = (Z.x1 - Z.x0) / 2 - 1.2, hz = Z.halfZ - 1.2;
  let x, z, tries = 0;
  do {
    if (Math.random() < 0.7 && zd.piles.length) {
      const p = zd.piles[Math.floor(Math.random() * zd.piles.length)];
      const a = Math.random() * Math.PI * 2, d = p.r * 1.05 + Math.pow(Math.random(), 1.6) * 3.2;
      x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d;
    } else { x = cx + rand(-hw, hw) * frac; z = rand(-hz, hz) * frac; }
    tries++;
  } while (tries < 12 && (!inZone(zi, x, z) || Math.abs(x - cx) > hw * frac + 3.2 || Math.abs(z) > hz * frac + 3.2 || Math.hypot(x - zd.station.x, z - zd.station.z - 0.8) < 4.2 || hitsPile(zd, x, z)));
  if (tries >= 12) return;
  const type = pickType(zi);
  const mesh = buildItem(type);
  const s = ITEM_TYPES[type].rare ? 1.7 : 1.45;
  mesh.position.set(x, 0, z); mesh.rotation.y = Math.random() * Math.PI * 2;
  scene.add(mesh);
  const it = { type, zi, mesh, x, z, st: 'idle', t: 0, dur: 0, sx: x, sz: z, spawnT: instant ? 1 : 0, s, rare: !!ITEM_TYPES[type].rare, owner: null };
  mesh.scale.setScalar(instant ? s : 0.01);
  items.push(it); zd.items++;
}
function inZone(zi, x, z) { const Z = ZONES[zi]; return x > Z.x0 + 1 && x < Z.x1 - 1 && Math.abs(z) < Z.halfZ - 1; }
function hitsPile(zd, x, z) { return zd.piles.some(p => Math.hypot(p.x - x, p.z - z) < p.r * 1.0); }
function removeItem(it) {
  scene.remove(it.mesh);
  const i = items.indexOf(it); if (i >= 0) items.splice(i, 1);
  zoneData[it.zi].items--;
}
function fillZone(zi) {
  const max = zoneMaxItems(ZONES[zi], zoneLevel(zi), lvl('truck'));
  while (zoneData[zi].items < max) { const before = zoneData[zi].items; spawnItem(zi, true); if (zoneData[zi].items === before) break; }
}

// ---------------------------------------------------------------- zone levels
function zoneLevel(zi) {
  let L = 0; while (L < ZONE_MAX_LEVEL && state.zoneCleared[zi] >= zoneLevelThreshold(L + 1)) L++; return L;
}
function onCleared(zi, n = 1) {
  const before = zoneLevel(zi);
  state.zoneCleared[zi] += n; state.lifetimeItems += n;
  const after = zoneLevel(zi);
  if (after > before) {
    const newTypes = ZONES[zi].table.filter(t => t[2] > before && t[2] <= after).map(t => ITEM_TYPES[t[0]].emoji + ' ' + ITEM_TYPES[t[0]].name);
    ui.toast(`⭐ ${ZONES[zi].name} Lv ${after + 1}!<br><small>Denser piles${newTypes.length ? ' · New junk: ' + newTypes.join(', ') : ''}</small>`, 3200);
    sfx.levelup();
    burst(P.x, 1.5, P.z, 30, [0xffd60a, 0x80ed99, 0x4cc9f0]);
  }
}

// ---------------------------------------------------------------- particles
const partGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
const parts = [];
for (let i = 0; i < 160; i++) {
  const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  m.visible = false; scene.add(m); parts.push({ m, v: new THREE.Vector3(), life: 0 });
}
let partIdx = 0;
function burst(x, y, z, n, colors, power = 4) {
  for (let i = 0; i < n; i++) {
    const p = parts[partIdx = (partIdx + 1) % parts.length];
    p.m.visible = true; p.m.position.set(x, y, z); p.m.scale.setScalar(rand(0.6, 1.3));
    p.m.material.color.setHex(colors[i % colors.length]);
    p.v.set(rand(-1, 1) * power, rand(0.5, 1.6) * power, rand(-1, 1) * power);
    p.life = rand(0.45, 0.9);
  }
}
function updateParticles(dt) {
  for (const p of parts) {
    if (p.life <= 0) continue;
    p.life -= dt; p.v.y -= 18 * dt;
    p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < 0.05) { p.m.position.y = 0.05; p.v.y *= -0.4; p.v.x *= 0.7; p.v.z *= 0.7; }
    p.m.rotation.x += dt * 8; p.m.rotation.y += dt * 6;
    if (p.life < 0.25) p.m.scale.multiplyScalar(0.9);
    if (p.life <= 0) p.m.visible = false;
  }
}
// expanding shockwave ring
const waveMesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0, side: THREE.DoubleSide }));
waveMesh.rotation.x = -Math.PI / 2; waveMesh.position.y = 0.08; scene.add(waveMesh);
let wave = { t: 1, r: 1 };
// tap marker
const tapMarker = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
tapMarker.rotation.x = -Math.PI / 2; tapMarker.position.y = 0.05; scene.add(tapMarker);
let tapT = 1;

// ---------------------------------------------------------------- UI
const ui = createUI({
  state, U, lvl, stat, upgradeCost, ZONES,
  onBuy: buyUpgrade, onUnlockZone: unlockZone, onClear: useClearer,
  onMute: () => { state.muted = audio.muted = !audio.muted; saveState(state); ui.refresh(); },
  onReset: () => { resetState(); location.reload(); },
  onPrestige: () => doPrestige(), onMoveBot: zi => moveBotTo(zi),
  onCertBuy: id => buyCertPerk(id), onCosmetic: id => toggleCosmetic(id), perk,
  onGoalTap: () => onGoalTap(), onBookOpen: () => { state.bookSeen = book.entries; saveState(state); },
  getBook: () => book,
  valueMult: () => valueMult(), pendingCerts: () => pendingCerts(), canPrestige: () => canPrestige(),
  camera, renderer,
});

function buyUpgrade(id) {
  const u = U[id], L = lvl(id);
  if (L >= u.max) return;
  if (u.requires && !lvl(u.requires)) { sfx.error(); ui.toast('Needs a ' + U[u.requires].name + ' first'); return; }
  const cost = upgradeCost(u, L);
  if (state.cash < cost) { sfx.error(); ui.shakeCash(); return; }
  state.cash -= cost; state.up[id] = L + 1;
  sfx.buy(); burst(P.x, 1.2, P.z, 22, [0x80ed99, 0xffd60a, 0xffffff]);
  if (id === 'helper') { const zi = currentZone(); state.botZones.push(zi); addHelper(zi, true); }
  if (id === 'truck') ZONES.forEach((_, zi) => state.zones[zi] && fillZone(zi));
  if (!state.firstBuy) { state.firstBuy = true; ui.hint(null); }
  saveState(state); ui.refresh(true);
}
function unlockZone(zi) {
  if (state.zones[zi]) return;
  if (zi > 0 && !state.zones[zi - 1]) { sfx.error(); ui.toast('Unlock ' + ZONES[zi - 1].name + ' first'); return; }
  const cost = ZONES[zi].cost;
  if (state.cash < cost) { sfx.error(); ui.shakeCash(); return; }
  state.cash -= cost; state.zones[zi] = true;
  const zd = zoneData[zi];
  syncBarriers();
  fillZone(zi);
  sfx.levelup(); burst(zd.Z.x0, 1, 0, 40, [0xe63946, 0xffffff, 0xffd60a], 6);
  gatePointZone = zi; gatePointUntil = gameTime + 60;
  ui.toast(`🔓 ${ZONES[zi].name} unlocked!<br><small>Head east through the gate →${helpers.length ? '<br>Move bots here in 🛒 Store → 🤖 Bots' : ''}</small>`, 3800);
  saveState(state); ui.refresh(true);
}

// ---------------------------------------------------------------- prestige: Recycling Certificates
function pendingCerts() { return certsForRun(state.runEarned); }
function canPrestige() { return !!state.zones[PRESTIGE.minZone] && pendingCerts() > 0; }
function doPrestige() {
  if (!canPrestige()) { sfx.error(); return; }
  const gained = pendingCerts(), runCash = state.runEarned, oldMult = certMultiplier(state.certs);
  state.certs += gained; state.certsEarned = (state.certsEarned || 0) + gained; state.prestiges += 1;
  state.bestRunEarned = Math.max(state.bestRunEarned, runCash);
  // reset the run; certificates, lifetime stats, settings and tutorial flags survive
  state.up = {}; state.zones = ZONES.map((_, i) => i === 0); state.zoneCleared = ZONES.map(() => 0);
  state.pack = []; state.botZones = []; state.runEarned = 0; state.pos = null;
  state.cash = PRESTIGE.startCashPerCert * state.certs + perkVal('seed');
  for (const it of items.slice()) removeItem(it);
  for (const h of helpers) scene.remove(h.m);
  helpers.length = 0;
  applyRunStartPerks();
  sellQueue = null; clearCd = 0; fullWarned = false; input.target = null;
  syncBarriers();
  P.x = 0; P.z = 6; camTarget.set(P.x, 0, P.z);
  fillZone(0);
  // generated contracts are priced from this run's income, so re-roll the current one
  if (state.goal.n >= GOALS.length) { state.goal.gen = null; earnRate = 0; currentGoal(); }
  gatePointZone = -1;
  state.lastSeen = Date.now(); saveState(state);
  sfx.levelup(); shake = 0.6;
  burst(P.x, 1.5, P.z, 60, [0x80ed99, 0x52b788, 0xffd60a, 0xffffff], 8);
  ui.closeStore();
  ui.modal({
    title: '♻️ Yard recycled!',
    html: `You earned <div class="big">+${gained} 📜</div>Recycling Certificates: <b>${state.certs}</b><br>` +
      `Every sale now pays <b>×${certMultiplier(state.certs).toFixed(1)}</b> <small>(was ×${oldMult.toFixed(1)})</small>` +
      `<br><small>Head-start cash: $${fmt(state.cash)}</small>`,
    buttons: [{ label: "Let's go!" }],
  });
  logEvent(`PRESTIGE +${gained} certs (total ${state.certs}) after earning $${fmt(runCash)}`);
  ui.refresh(true);
}

// ---------------------------------------------------------------- certificate shop
const KIT_TOOLS = ['gloves', 'bag', 'boots', 'reach'];
function applyKit() {
  const k = perkVal('kit');
  for (const id of KIT_TOOLS) if (lvl(id) < Math.min(k, U[id].max)) state.up[id] = Math.min(k, U[id].max);
}
// Called right after a recycle resets the run (helpers already removed).
function applyRunStartPerks() {
  applyKit();
  if (perk('dock') >= 1) { state.up.helper = 1; state.botZones = [0]; addHelper(0, false); }
}
function buyCertPerk(id) {
  const p = CS[id]; if (!p) return;
  const L = perk(id);
  if (L >= p.max) return;
  const cost = certShopCost(p, L);
  if ((state.certs || 0) < cost) { sfx.error(); ui.toast(`Need ${cost} 📜 (you have ${state.certs || 0})`); return; }
  state.certs -= cost; state.certsSpent = (state.certsSpent || 0) + cost;
  state.cshop[id] = L + 1;
  if (p.once) state.cosm[id] = true; // equip cosmetics straight away
  if (id === 'kit') applyKit();      // tools jump up right now too, not only next run
  syncPerkCaps(); applyCosmetics();
  sfx.buy(); burst(P.x, 1.4, P.z, 30, [0x80ed99, 0xffd60a, 0xffffff, 0x52b788]);
  ui.float(`${p.icon} ${p.name}!`, new THREE.Vector3(P.x, 2.8, P.z), 'rare');
  logEvent(`certshop ${id} -> ${L + 1} for ${cost} certs (left ${state.certs})`);
  saveState(state); ui.refresh(true);
}
function toggleCosmetic(id) {
  if (!perk(id)) return;
  state.cosm[id] = !state.cosm[id];
  applyCosmetics(); sfx.tap(); saveState(state); ui.refresh(true);
}
const GOLD = { metalness: 1, roughness: 0.25, emissive: 0x664400 };
function applyCosmetics() {
  const ud = player.userData;
  const hat = state.cosm.hat ? mat(0xffc300, GOLD) : mat(0xffd60a);
  ud.hat.forEach(m => { m.material = hat; });
  const vest = state.cosm.vest ? mat(0x39ff14, { emissive: 0x1a7a00, emissiveIntensity: 0.6 }) : mat(0xff7b00);
  ud.vest.forEach(m => { m.material = vest; });
  for (const h of helpers) {
    const shell = h.m.userData.body.children[0];
    if (!shell.userData.baseMat) shell.userData.baseMat = shell.material;
    shell.material = state.cosm.botgold ? mat(0xffc300, GOLD) : shell.userData.baseMat;
  }
}

// ---------------------------------------------------------------- collection book
// Logs every junk type cleared (by you, your blasts or your bots). New entries, stars and
// completed zone sets raise the permanent book multiplier (see BOOK in config.js).
// Returns true when it showed a toast (so the caller can skip its own).
function logFound(type, zi, byBot = false) {
  const before = state.found[type] || 0, T = ITEM_TYPES[type];
  state.found[type] = before + 1;
  if (T.rare) state.stats.rares++;
  const newStar = itemStars(type, before + 1) > itemStars(type, before);
  if (!before || newStar) {
    const old = book; book = bookStats(state.found);
    if (book.sets > old.sets) {
      const zs = ZONES.map((_, i) => i).filter(i => zoneSetTypes(i).includes(type) && zoneSetTypes(i).every(t => state.found[t]));
      const zname = zs.length ? ZONES[zs[0]].name : 'a zone';
      ui.toast(`📖 Set complete: ${zname}!<br><small>Every sale now ×${book.mult.toFixed(2)} (Collection Book)</small>`, 4200);
      sfx.levelup(); burst(P.x, 1.8, P.z, 40, [0xffd60a, 0x9b5de5, 0x4cc9f0, 0xffffff], 7);
    } else if (!before) {
      const nextAt = (T.rare ? BOOK.starsRare : BOOK.starsCommon)[0];
      ui.toast(`📖 New entry: ${T.emoji} ${T.name}${byBot ? ' <small>(found by a bot)</small>' : ''}<br><small>${newStar ? '✨ Rare! ★ +1% on every sale' : `Find ${nextAt} for ★ (+1% on every sale)`} · ${book.entries}/${book.total} found</small>`, 2800);
      if (!byBot) sfx.star();
    } else if (!byBot) {
      ui.toast(`📖 ${T.emoji} ${T.name} ${'★'.repeat(itemStars(type, before + 1))}<br><small>${before + 1} found · +1% on every sale</small>`, 2400);
      sfx.star();
    }
    ui.bookChanged(book);
    return !byBot || !before;
  }
  return false;
}

// ---------------------------------------------------------------- goals
// The authored chain (GOALS in config.js) doubles as onboarding; after it, endless generated
// contracts scale with your current income. Rewards are claimed by tapping the goal card.
let earnRate = 0, rateT = 0, rateLast = 0; // smoothed $ / s over roughly the last half minute
const goalCtx = () => ({ s: state, lvl, zoneLevel: zi => zoneLevel(zi) + 1, book });
const GEN_TYPES = ['clear', 'earn', 'sell', 'rare', 'blast', 'stars'];
function genGoal(n) {
  const k = n - GOALS.length, round = Math.floor(k / GEN_TYPES.length);
  let type = GEN_TYPES[k % GEN_TYPES.length];
  if (type === 'blast' && !lvl('clearer')) type = 'sell';
  let best = 0; state.zones.forEach((o, i) => { if (o) best = i; });
  const rate = Math.max(earnRate, helperRatePerSec(), 2);
  const g = { type, zi: best };
  if (type === 'clear') { g.target = nice(Math.min(2000, 80 * (1 + 0.5 * round))); g.icon = '🧹'; g.text = `Clear ${fmt(g.target)} junk in ${ZONES[best].name}`; g.reward = nice(rate * 60); }
  if (type === 'earn') { g.target = nice(Math.max(500, rate * 150)); g.icon = '💵'; g.text = `Earn $${fmt(g.target)}`; g.money = true; g.reward = nice(rate * 50); }
  if (type === 'sell') { g.target = nice(Math.max(20, stat('bag') * 3)); g.icon = '♻️'; g.text = `Sell ${fmt(g.target)} items yourself`; g.reward = nice(rate * 60); }
  if (type === 'rare') { g.target = 1 + (round >= 2) + (round >= 5); g.icon = '✨'; g.text = g.target > 1 ? `Find ${g.target} rare items` : 'Find a rare item'; g.reward = nice(rate * 120 * g.target); }
  if (type === 'blast') { g.target = Math.min(8, 3 + round); g.icon = '💥'; g.text = `Use the Area Clearer ${g.target} times`; g.reward = nice(rate * 60); }
  if (type === 'stars') { g.target = 1; g.icon = '📖'; g.text = 'Earn a new Collection Book ★'; g.reward = nice(rate * 120); g.book = true; }
  g.reward = Math.max(50, g.reward);
  return g;
}
const GEN_METRIC = {
  clear: (c, g) => c.s.zoneCleared[g.zi], earn: c => c.s.totalEarned, sell: c => c.s.stats.sold,
  rare: c => c.s.stats.rares, blast: c => c.s.stats.blasts, stars: c => c.book.stars,
};
function currentGoal() {
  const gs = state.goal;
  if (gs.n < GOALS.length) return GOALS[gs.n];
  if (!gs.gen || !GEN_METRIC[gs.gen.type]) { gs.gen = genGoal(gs.n); gs.base = GEN_METRIC[gs.gen.type](goalCtx(), gs.gen); }
  const g = gs.gen;
  return { ...g, kind: 'delta', metric: c => GEN_METRIC[g.type](c, g), generated: true };
}
function goalProgress(G = currentGoal()) {
  const m = G.metric(goalCtx());
  return Math.max(0, G.kind === 'delta' ? m - state.goal.base : m);
}
function startGoal() {
  const G = currentGoal();
  state.goal.base = G.kind === 'delta' ? G.metric(goalCtx()) : 0;
}
function goalReady() { const G = currentGoal(); return goalProgress(G) >= G.target; }
function claimGoal() {
  const G = currentGoal();
  if (goalProgress(G) < G.target) return false;
  earn(G.reward);
  sfx.claim(); burst(P.x, 1.6, P.z, 34, [0xffd60a, 0x80ed99, 0xffffff, 0x4cc9f0], 6);
  ui.float(`🎯 +$${fmt(G.reward)}`, new THREE.Vector3(P.x, 3.2, P.z), 'cash');
  logEvent(`GOAL ${state.goal.n} "${G.text}" +$${fmt(G.reward)}`);
  state.goal.n++; state.goal.gen = null;
  startGoal();
  saveState(state); ui.refresh(true);
  return true;
}
function initGoals() {
  const gs = state.goal;
  if (gs.skipTut) { // migrated veteran: skip the tutorial and anything already achieved
    while (gs.n < GOALS.length && (GOALS[gs.n].tut || (GOALS[gs.n].kind === 'abs' && GOALS[gs.n].metric(goalCtx()) >= GOALS[gs.n].target))) gs.n++;
    gs.skipTut = false; startGoal();
  }
}
function updateGoalUI() {
  const G = currentGoal(), cur = goalProgress(G), ready = cur >= G.target;
  let attn = false;
  if (G.buy && !ready) { const u = U[G.buy], L = lvl(G.buy); attn = L < u.max && state.cash >= upgradeCost(u, L) && !(u.requires && !lvl(u.requires)); }
  ui.setGoal({ icon: G.icon, text: G.text, cur, target: G.target, reward: G.reward, ready, money: !!G.money, buy: G.buy, attn, n: state.goal.n });
}
function onGoalTap() {
  const G = currentGoal();
  if (goalReady()) { claimGoal(); return; }
  if (G.buy) ui.openStore(U[G.buy].tab, G.buy);
  else if (G.zone != null) {
    if (state.cash >= ZONES[G.zone].cost) ui.openStore('zones');
    else ui.toast(`Save up $${fmt(ZONES[G.zone].cost)} to open ${ZONES[G.zone].name}`);
  } else if (G.book) ui.openBook();
  else if (G.recycle) ui.openStore('prestige');
  else ui.toast(`${G.icon} ${G.text}`);
}

// ---------------------------------------------------------------- guide pointer
// Yellow arrow at the player's feet pointing at the next gate when that zone is affordable,
// or for a minute after unlocking a zone until you walk in. The green "go sell" arrow wins.
let gatePointUntil = -1, gatePointZone = -1;
function pointerTarget() {
  if (state.pack.length >= stat('bag')) return null;
  const nz = state.zones.indexOf(false);
  let zi = -1;
  if (nz > 0 && state.zones[nz - 1] && state.cash >= ZONES[nz].cost) zi = nz;
  else if (gatePointZone > 0 && gameTime < gatePointUntil && currentZone() < gatePointZone) zi = gatePointZone;
  if (zi < 0) return null;
  const gx = ZONES[zi].x0, d = Math.hypot(gx - P.x, P.z);
  if (d < 4) return null;
  return { x: gx + (P.x < gx ? 1 : -1) * 0.5, z: 0 };
}

// ---------------------------------------------------------------- helpers (auto-collector bots)
const helpers = [];
// Each bot works in its own zone (state.botZones[i]); it never follows the player.
function addHelper(zi, announce) {
  const m = buildHelper();
  const sp = SELL_POINT(zi);
  m.position.set(sp.x + rand(-1, 1), 0, sp.z + rand(-1, 1));
  scene.add(m);
  helpers.push({ m, st: 'seek', target: null, carry: [], t: 0, zi, bob: Math.random() * 6 });
  applyCosmetics();
  if (announce) ui.toast(`🤖 Helper Bot #${helpers.length} is working in ${ZONES[zi].name}`);
}
state.botZones.forEach(zi => addHelper(zi, false));
applyCosmetics();
function releaseBot(h) {
  if (h.target && h.target.owner === h) { h.target.st = 'idle'; h.target.owner = null; }
  h.target = null;
}
// Move one bot into zone `to`, taking it from the zone that has the most bots.
function moveBotTo(to) {
  if (!state.zones[to]) return false;
  const counts = ZONES.map((_, i) => state.botZones.filter(z => z === i).length);
  let idx = -1, most = 0;
  state.botZones.forEach((z, i) => { if (z !== to && counts[z] > most) { most = counts[z]; idx = i; } });
  if (idx < 0) return false;
  const h = helpers[idx];
  releaseBot(h);
  if (h.carry.length) { // cash in whatever it was holding so nothing is lost
    const v = Math.round(h.carry.reduce((s, t) => s + ITEM_TYPES[t].value, 0) * valueMult());
    earn(v, true); h.carry = [];
  }
  burst(h.m.position.x, 0.8, h.m.position.z, 14, [0x4cc9f0, 0xffffff]);
  h.zi = to; h.st = 'seek'; state.botZones[idx] = to;
  const sp = SELL_POINT(to); h.m.position.set(sp.x + rand(-1, 1), 0, sp.z + rand(-1, 1));
  burst(h.m.position.x, 0.8, h.m.position.z, 14, [0x4cc9f0, 0xffffff]);
  sfx.tap(); saveState(state); ui.refresh(true);
  return true;
}

function updateHelpers(dt) {
  const bs = stat('botspeed');
  for (const h of helpers) {
    const pos = h.m.position;
    h.bob += dt * 6; h.m.userData.body.position.y = Math.abs(Math.sin(h.bob)) * 0.08;
    if (h.st === 'seek') {
      if (!h.target || h.target.st !== 'claimed' || h.target.owner !== h) {
        h.target = null; let best = null, bd = 1e9;
        for (const it of items) {
          if (it.st !== 'idle' || it.zi !== h.zi || it.spawnT < 1) continue;
          const d = (it.x - pos.x) ** 2 + (it.z - pos.z) ** 2 + ((it.x - P.x) ** 2 + (it.z - P.z) ** 2 < 9 ? 400 : 0);
          if (d < bd) { bd = d; best = it; }
        }
        if (best) { best.st = 'claimed'; best.owner = h; h.target = best; }
      }
      if (h.target) {
        if (moveToward(h.m, h.target.x, h.target.z, HELPER.speed * bs, dt, 0.7)) { h.st = 'pick'; h.t = 0; }
      }
    } else if (h.st === 'pick') {
      const it = h.target; h.t += dt * bs;
      const k = Math.min(h.t / HELPER.pickTime, 1);
      if (it && it.owner === h) {
        it.mesh.position.set(it.x + (pos.x - it.x) * k, Math.sin(k * Math.PI) * 0.8 + k * 0.6, it.z + (pos.z - it.z) * k);
        it.mesh.scale.setScalar(it.s * (1 - k * 0.8));
      }
      if (k >= 1) {
        if (it && it.owner === h) { h.carry.push(it.type); onCleared(it.zi); logFound(it.type, it.zi, true); removeItem(it); }
        h.target = null;
        h.st = h.carry.length >= HELPER.carry ? 'return' : 'seek';
      }
    } else if (h.st === 'return') {
      const sp = SELL_POINT(h.zi);
      if (moveToward(h.m, sp.x, sp.z, HELPER.speed * bs, dt, 1.2)) {
        let total = 0; const mult = valueMult();
        for (const t of h.carry) total += ITEM_TYPES[t].value * mult;
        total = Math.round(total);
        earn(total, true); h.carry = [];
        ui.float(`+$${fmt(total)}`, new THREE.Vector3(pos.x, 2, pos.z), 'bot');
        h.st = 'seek';
      }
    }
  }
}
function moveToward(obj, tx, tz, speed, dt, stopDist) {
  const dx = tx - obj.position.x, dz = tz - obj.position.z, d = Math.hypot(dx, dz);
  if (d <= stopDist) return true;
  const step = Math.min(d, speed * dt);
  obj.position.x += dx / d * step; obj.position.z += dz / d * step;
  obj.rotation.y = Math.atan2(dx, dz);
  return d - step <= stopDist;
}

// organic = income from actually clearing junk (sales, bots, blasts). Only organic income feeds the
// smoothed income rate that prices goal contracts, so rewards, offline lumps and debug cash can't snowball it.
let organicEarned = 0;
function earn(n, organic = false) { state.cash += n; state.totalEarned += n; state.runEarned += n; if (organic) organicEarned += n; ui.bumpCash(); }

// ---------------------------------------------------------------- input
const input = { jx: 0, jz: 0, joy: false, target: null, keys: {} };
const joyEl = document.getElementById('joy'), knobEl = document.getElementById('knob');
let ptr = null;
const raycaster = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
canvas.addEventListener('pointerdown', e => {
  unlockAudio();
  if (ptr) return;
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), joy: false };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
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
  if (!ptr.joy && performance.now() - ptr.t0 < 350) tapAt(e.clientX, e.clientY);
  ptr = null; input.joy = false; input.jx = input.jz = 0;
  joyEl.style.display = 'none'; knobEl.style.transform = '';
}
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);
function tapAt(cx, cy) {
  const ndc = new THREE.Vector2(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, hit)) {
    input.target = { x: hit.x, z: hit.z };
    tapMarker.position.x = hit.x; tapMarker.position.z = hit.z; tapT = 0;
    sfx.tap();
  }
}
window.addEventListener('keydown', e => { input.keys[e.key.toLowerCase()] = true; unlockAudio(); });
window.addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; });
// block iOS gesture zoom / double-tap zoom / context menu
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- movement + collision
function zoneIndexAt(x) { return ZONES.findIndex(Z => x >= Z.x0 && x < Z.x1); }
function currentZone() { const z = zoneIndexAt(P.x); return z < 0 ? 0 : z; }
// Coarse safety net behind the fence colliders: inside an unlocked zone, inside the outer fence.
function validPos(x, z) {
  const zi = zoneIndexAt(x);
  if (zi < 0 || !state.zones[zi]) return false;
  if (Math.abs(z) > ZONES[zi].halfZ - PLAYER_R + 0.05) return false;
  if (x < ZONES[0].x0 + PLAYER_R - 0.05 || x > ZONES[ZONES.length - 1].x1 - PLAYER_R + 0.05) return false;
  for (let i = 1; i < ZONES.length; i++) { // never stand inside a fence line outside the gate gap
    if (Math.abs(x - ZONES[i].x0) < PLAYER_R - 0.05 && Math.abs(z) > GATE_HALF) return false;
  }
  return true;
}
// Gate assist: when pushing into the fence next to an open gate, steer into the opening.
function gateAssist(mx, mz) {
  for (let i = 1; i < ZONES.length; i++) {
    if (!state.zones[i]) continue;
    const b = ZONES[i].x0, dx = b - P.x;
    if (Math.abs(dx) > 2.2 || Math.abs(P.z) < GATE_HALF - PLAYER_R - 0.05 || Math.abs(P.z) > GATE_HALF + 2.5) continue;
    if (mx * Math.sign(dx) < 0.35) continue; // not heading at the fence
    const toward = -Math.sign(P.z) * Math.abs(mx) * 0.9;
    if (Math.abs(mz) < 0.5 || Math.sign(mz) === Math.sign(toward)) return [mx, mz * 0.3 + toward];
  }
  return [mx, mz];
}
function pushOutPiles(x, z, mx = 0, mz = 0) {
  const zi = zoneIndexAt(x); if (zi < 0) return [x, z];
  const st = zoneData[zi].station;
  const circles = zoneData[zi].piles.map(p => [p.x, p.z, p.r * 0.95 + 0.35]);
  circles.push([st.x, st.z - 0.6, 2.35]);
  for (const [cx, cz, r] of circles) {
    let dx = x - cx, dz = z - cz; const d = Math.hypot(dx, dz);
    if (d < r && d > 1e-4) {
      dx /= d; dz /= d;
      // slide around the obstacle instead of stalling when walking straight into it
      let tx = -dz, tz = dx; if (tx * mx + tz * mz < 0) { tx = -tx; tz = -tz; }
      const pen = r - d;
      x = cx + dx * r + tx * pen * 0.8; z = cz + dz * r + tz * pen * 0.8;
    }
  }
  return [x, z];
}
function updatePlayer(dt) {
  let mx = 0, mz = 0;
  const k = input.keys;
  if (k.w || k.arrowup) mz -= 1; if (k.s || k.arrowdown) mz += 1;
  if (k.a || k.arrowleft) mx -= 1; if (k.d || k.arrowright) mx += 1;
  if (mx || mz) { input.target = null; const d = Math.hypot(mx, mz); mx /= d; mz /= d; }
  if (input.joy) { mx = input.jx; mz = input.jz; }
  if (!mx && !mz && input.target) {
    const dx = input.target.x - P.x, dz = input.target.z - P.z, d = Math.hypot(dx, dz);
    if (d < 0.25) input.target = null; else { const s = Math.min(1, d / 0.6); mx = dx / d * s; mz = dz / d * s; }
  }
  const speed = stat('boots');
  const mag = Math.hypot(mx, mz);
  P.moving = mag > 0.05;
  if (P.moving) {
    let [ax, az] = gateAssist(mx, mz);
    const am = Math.hypot(ax, az); if (am > mag) { ax *= mag / am; az *= mag / am; }
    let nx = P.x + ax * speed * dt, nz = P.z + az * speed * dt;
    [nx, nz] = pushOutPiles(nx, nz, ax + 0.001, az);
    [nx, nz] = pushOutFences(nx, nz);
    if (validPos(nx, nz)) { P.x = nx; P.z = nz; }
    else if (validPos(nx, P.z)) P.x = nx;
    else if (validPos(P.x, nz)) P.z = nz;
    else if (input.target) input.target = null;
    const want = Math.atan2(mx, mz);
    let diff = want - P.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    P.rot += diff * Math.min(1, dt * 14);
    P.walkT += dt * (6 + speed);
  }
  player.position.set(P.x, 0, P.z);
  player.rotation.y = P.rot;
  const ud = player.userData;
  const sw = P.moving ? Math.sin(P.walkT) : 0;
  ud.body.position.y = P.moving ? Math.abs(Math.sin(P.walkT)) * 0.12 : 0;
  ud.armL.rotation.x = sw * 0.6; ud.armR.rotation.x = -sw * 0.6;
  const fill = state.pack.length / stat('bag');
  ud.fill.scale.y = Math.max(0.01, fill * 0.6); ud.fill.position.y = fill * 0.3 + 0.01;
  ud.pack.scale.setScalar(1 + fill * 0.25);
}

// ---------------------------------------------------------------- pickup / magnet / sell
let fullWarned = false, sellQueue = null, picking = 0;
function inFlight() { return items.reduce((n, it) => n + (it.st === 'pick' || it.st === 'magnet' ? 1 : 0), 0); }
function updatePickup(dt) {
  const cap = stat('bag');
  const reach = stat('reach'), multi = stat('multi'), magnetR = stat('magnet') * perkVal('magnet');
  let flying = inFlight();
  picking = items.filter(it => it.st === 'pick').length;
  // start new grabs
  if (!sellQueue) {
    let space = cap - state.pack.length - flying;
    let slots = multi - picking;
    if (space > 0 && slots > 0) {
      const cands = [];
      for (const it of items) {
        if (it.st !== 'idle' || it.spawnT < 0.6) continue;
        const d = Math.hypot(it.x - P.x, it.z - P.z);
        if (d <= reach) cands.push([d, it]);
      }
      cands.sort((a, b) => a[0] - b[0]);
      for (const [, it] of cands) {
        if (space <= 0 || slots <= 0) break;
        it.st = 'pick'; it.t = 0; it.dur = stat('gloves'); it.sx = it.x; it.sz = it.z;
        space--; slots--; flying++;
      }
    }
    if (magnetR > 0 && space > 0) {
      for (const it of items) {
        if (space <= 0) break;
        if (it.st !== 'idle' || it.spawnT < 0.6) continue;
        if (Math.hypot(it.x - P.x, it.z - P.z) <= magnetR) { it.st = 'magnet'; it.t = 0; it.vel = 1; space--; flying++; }
      }
    }
    if (state.pack.length >= cap && !fullWarned) {
      fullWarned = true; sfx.full();
      ui.float('PACK FULL!', new THREE.Vector3(P.x, 2.6, P.z), 'warn');
      if (!state.firstSell) ui.hint('Your pack is full! Follow the green arrow to the ♻️ recycling station to sell.');
    }
    if (state.pack.length < cap) fullWarned = false;
  }
  // animate grabs
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.st === 'pick') {
      it.t += dt; const k = Math.min(it.t / it.dur, 1);
      const e = k * k * (3 - 2 * k);
      const tx = P.x, tz = P.z;
      it.mesh.position.set(it.sx + (tx - it.sx) * e, Math.sin(e * Math.PI) * 1.4 + e * 1.0, it.sz + (tz - it.sz) * e);
      it.mesh.scale.setScalar(it.s * (1 + Math.sin(k * Math.PI) * 0.3) * (1 - e * 0.7));
      it.mesh.rotation.y += dt * 10;
      if (k >= 1) collect(it);
    } else if (it.st === 'magnet') {
      it.vel += dt * 18;
      const dx = P.x - it.x, dz = P.z - it.z, d = Math.hypot(dx, dz);
      const step = Math.min(d, it.vel * dt);
      it.x += dx / (d || 1) * step; it.z += dz / (d || 1) * step;
      it.mesh.position.set(it.x, 0.6 + Math.sin(performance.now() / 80 + i) * 0.1, it.z);
      it.mesh.rotation.y += dt * 12;
      if (d < 0.6) collect(it);
    } else if (it.st === 'blast') {
      it.t += dt; const k = Math.min(it.t / it.dur, 1);
      it.mesh.position.set(it.sx + (P.x - it.sx) * k * k, Math.sin(k * Math.PI) * 4 + k, it.sz + (P.z - it.sz) * k * k);
      it.mesh.rotation.x += dt * 9; it.mesh.scale.setScalar(it.s * (1 - k * 0.8));
      if (k >= 1) {
        const v = Math.round(ITEM_TYPES[it.type].value * valueMult());
        blastTotal += v; earn(v, true); onCleared(it.zi); logFound(it.type, it.zi);
        burst(P.x, 1.2, P.z, 2, [0xffd60a]);
        removeItem(it);
      }
    } else if (it.spawnT < 1) {
      it.spawnT = Math.min(1, it.spawnT + dt * 2.5);
      const k = it.spawnT; const bounce = 1 + Math.sin(k * Math.PI) * 0.35;
      it.mesh.scale.setScalar(Math.max(0.01, k * bounce * it.s));
    } else if (it.rare) {
      it.mesh.rotation.y += dt * 1.5;
      it.mesh.position.y = 0.15 + Math.sin(performance.now() / 300 + i) * 0.1;
      if (Math.random() < dt * 3) burst(it.x + rand(-0.3, 0.3), 0.6, it.z + rand(-0.3, 0.3), 1, [0xfff3b0], 0.6);
    }
  }
}
function collect(it) {
  state.pack.push(it.type);
  onCleared(it.zi);
  const T = ITEM_TYPES[it.type];
  sfx.pickup(T.rare);
  burst(P.x, 1.4, P.z, T.rare ? 18 : 5, T.rare ? [0xffd60a, 0xffffff, 0xfff3b0] : [0xffffff, 0xe9c46a]);
  ui.float(T.rare ? `${T.emoji} ${T.name}!` : T.emoji, new THREE.Vector3(P.x, 2.4, P.z), T.rare ? 'rare' : 'icon');
  const news = logFound(it.type, it.zi);
  if (T.rare && !news) ui.toast(`✨ Rare find: ${T.emoji} ${T.name} ($${fmt(Math.round(T.value * valueMult()))})`);
  removeItem(it);
  ui.refresh();
}
function updateSelling(dt) {
  const zi = currentZone();
  const sp = SELL_POINT(zi);
  const near = Math.hypot(P.x - sp.x, P.z - sp.z) < 2.6;
  zoneData.forEach(zd => { zd.pad.material.opacity = 0.55 + Math.sin(performance.now() / 250) * 0.25; });
  zoneData[zi].stationMesh.userData.sign.rotation.y += dt * 1.5;
  if (!sellQueue && near && state.pack.length) {
    sellQueue = { t: 0, total: 0, n: 0, rate: Math.max(0.025, 0.6 / state.pack.length) };
  }
  if (sellQueue) {
    sellQueue.t += dt;
    while (sellQueue.t >= sellQueue.rate && state.pack.length) {
      sellQueue.t -= sellQueue.rate;
      const type = state.pack.shift();
      const v = Math.round(ITEM_TYPES[type].value * valueMult());
      sellQueue.total += v; sellQueue.n++; state.stats.sold++;
      earn(v, true); sfx.sell(sellQueue.n);
      const bin = zoneData[zi].station;
      burst(bin.x + (sellQueue.n % 2 ? -1.15 : 1.15), 1.2, bin.z + 1, 3, [0x80ed99, 0xffd60a, 0xffffff], 2.5);
      if (sellQueue.n <= 14 || ITEM_TYPES[type].rare) ui.float(`+$${fmt(v)}`, new THREE.Vector3(bin.x + rand(-1.5, 1.5), 2.4, bin.z + 0.8), ITEM_TYPES[type].rare ? 'rare' : 'cash-sm');
    }
    if (!state.pack.length) {
      ui.float(`+$${fmt(sellQueue.total)}`, new THREE.Vector3(P.x, 3.3, P.z), 'cash');
      sfx.cash();
      if (!state.firstSell) { state.firstSell = true; ui.hint('Nice! Tap 🛒 Store to buy upgrades and clear faster.'); setTimeout(() => ui.hint(null), 6000); }
      sellQueue = null; saveState(state); ui.refresh(true);
    }
  }
  // guide arrow
  const show = state.pack.length >= stat('bag') && !near;
  arrowPivot.visible = show;
  if (show) { arrowPivot.position.x = P.x; arrowPivot.position.z = P.z; arrowPivot.rotation.y = Math.atan2(sp.x - P.x, sp.z - P.z); arrow.position.z = 1.6 + Math.sin(performance.now() / 150) * 0.2; }
  const gt = show ? null : pointerTarget();
  gArrowPivot.visible = !!gt;
  if (gt) { gArrowPivot.position.set(P.x, 0.07, P.z); gArrowPivot.rotation.y = Math.atan2(gt.x - P.x, gt.z - P.z); gArrow.position.z = 1.9 + Math.sin(performance.now() / 150) * 0.25; }
  if (seaFoam) seaFoam.material.opacity = 0.55 + Math.sin(performance.now() / 700) * 0.25;
}

// ---------------------------------------------------------------- area clearer
let clearCd = 0, blastTotal = 0, blastTimer = 0;
function useClearer() {
  const L = lvl('clearer'); if (!L) return;
  if (clearCd > 0) { sfx.error(); return; }
  const R = clearerRadius();
  let n = 0;
  for (const it of items) {
    if ((it.st === 'idle' || it.st === 'claimed') && Math.hypot(it.x - P.x, it.z - P.z) <= R) {
      if (it.owner) { it.owner.target = null; it.owner.st = 'seek'; }
      it.owner = null;
      it.st = 'blast'; it.t = -Math.random() * 0.3; it.dur = 0.7 + Math.random() * 0.3; it.sx = it.x; it.sz = it.z; n++;
    }
  }
  clearCd = clearerCd(L);
  state.stats.blasts++;
  wave = { t: 0, r: R };
  sfx.blast(); burst(P.x, 0.5, P.z, 40, [0xffd60a, 0xff7b00, 0xffffff], 7);
  shake = 0.5;
  blastTotal = 0; blastTimer = 1.4;
  if (!n) ui.float('Nothing nearby…', new THREE.Vector3(P.x, 2.6, P.z), 'warn');
}
function updateClearer(dt) {
  if (clearCd > 0) clearCd = Math.max(0, clearCd - dt);
  ui.setClearer(lvl('clearer') > 0, clearCd, clearerCd(Math.max(1, lvl('clearer'))));
  if (wave.t < 1) {
    wave.t += dt * 2; waveMesh.position.x = P.x; waveMesh.position.z = P.z;
    waveMesh.scale.setScalar(0.3 + wave.r * wave.t); waveMesh.material.opacity = 1 - wave.t;
  } else waveMesh.material.opacity = 0;
  if (blastTimer > 0) {
    blastTimer -= dt;
    if (blastTimer <= 0 && blastTotal > 0) { ui.float(`💥 +$${fmt(blastTotal)}`, new THREE.Vector3(P.x, 3.4, P.z), 'cash'); sfx.cash(); ui.refresh(true); }
  }
}

// ---------------------------------------------------------------- spawning
function updateSpawning(dt) {
  ZONES.forEach((Z, zi) => {
    if (!state.zones[zi]) return;
    const zd = zoneData[zi], L = zoneLevel(zi);
    const max = zoneMaxItems(Z, L, lvl('truck'));
    if (zd.items >= max) { zd.spawnTimer = 0; return; }
    zd.spawnTimer += dt;
    const every = zoneSpawnInterval(Z, L, lvl('truck'));
    // catch up faster when the zone is very empty
    const empt = 1 - zd.items / max;
    const eff = every / (1 + empt * 2);
    while (zd.spawnTimer >= eff && zd.items < max) { zd.spawnTimer -= eff; spawnItem(zi, false); }
  });
}

// ---------------------------------------------------------------- camera
const camTarget = new THREE.Vector3(P.x, 0, P.z);
let shake = 0;
function updateCamera(dt) {
  camTarget.x += (P.x - camTarget.x) * Math.min(1, dt * 5);
  camTarget.z += (P.z - camTarget.z) * Math.min(1, dt * 5);
  camera.position.copy(camTarget).add(CAM_OFFSET);
  if (shake > 0) { shake -= dt; camera.position.x += rand(-1, 1) * shake * 0.6; camera.position.z += rand(-1, 1) * shake * 0.6; }
  camera.lookAt(camTarget.x, 0, camTarget.z - 1.2);
  sun.position.copy(camTarget).add(SUN_OFFSET); sun.target.position.copy(camTarget);
  reachRing.position.x = P.x; reachRing.position.z = P.z; reachRing.scale.setScalar(stat('reach'));
  if (tapT < 1) { tapT += dt * 2; tapMarker.material.opacity = 1 - tapT; tapMarker.scale.setScalar(1 + tapT); }
}

// ---------------------------------------------------------------- offline earnings
function avgZoneValue(zi) {
  const L = zoneLevel(zi), avail = ZONES[zi].table.filter(t => t[2] <= L);
  const w = avail.reduce((s, t) => s + t[1], 0);
  return avail.reduce((s, t) => s + t[1] * ITEM_TYPES[t[0]].value, 0) / w;
}
export function helperRatePerSec() {
  if (!state.botZones.length) return 0;
  const bs = stat('botspeed');
  const cycle = HELPER.carry * (HELPER.pickTime / bs + 3 / (HELPER.speed * bs)) + 14 / (HELPER.speed * bs);
  // each bot earns from the zone it is assigned to
  const sumAvg = state.botZones.reduce((s, zi) => s + avgZoneValue(zi), 0);
  return HELPER.carry * sumAvg * valueMult() / cycle;
}
function applyOffline() {
  const now = Date.now();
  if (state.lastSeen) {
    const secs = (now - state.lastSeen) / 1000;
    if (secs >= OFFLINE.minSeconds) {
      const capped = Math.min(secs, (OFFLINE.maxHours + 2 * perk('night')) * 3600);
      const rate = helperRatePerSec();
      const earned = Math.floor(rate * capped * (OFFLINE.efficiency + 0.1 * perk('night')));
      if (earned > 0) { state.cash += earned; state.totalEarned += earned; state.runEarned += earned; }
      ui.offlineModal(secs, earned, lvl('helper'));
    }
  }
  state.lastSeen = now;
}

// ---------------------------------------------------------------- boot
ZONES.forEach((_, zi) => { if (state.zones[zi]) fillZone(zi); });
if (state.pos && validPos(state.pos[0], state.pos[1])) { P.x = state.pos[0]; P.z = state.pos[1]; }
camTarget.set(P.x, 0, P.z);
applyOffline();
earnRate = helperRatePerSec();
initGoals();
if (!state.firstSell && !state.pack.length) ui.hint('Drag anywhere to move (or tap a spot). Walk near junk to pick it up!');
ui.refresh(true);

setInterval(() => { state.pos = [P.x, P.z]; state.lastSeen = Date.now(); saveState(state); }, 5000);
const saveNow = () => { state.pos = [P.x, P.z]; state.lastSeen = Date.now(); saveState(state); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); else applyOffline(); });
window.addEventListener('pagehide', saveNow);

// ---------------------------------------------------------------- debug: ?speed=N fast-forward, ?autoplay=1 bot
const QS = new URLSearchParams(location.search);
const SPEED = Math.max(1, Math.min(20, +QS.get('speed') || 1));
const AUTOPLAY = QS.has('autoplay');
const AUTO_PRESTIGE = +QS.get('prestige') || 0;
let gameTime = 0, botBuyT = 0;
const pacingLog = [];
function logEvent(msg) { pacingLog.push(`${gameTime.toFixed(0)}s ${msg} (cash $${fmt(state.cash)})`); }
function autoplay(dt) {
  const cap = stat('bag');
  const zi = currentZone();
  let bestZ = 0; ZONES.forEach((_, i) => { if (state.zones[i]) bestZ = i; });
  if (zi < bestZ) { // walk through the gate gap to the newest zone
    const gx = ZONES[zi].x1;
    input.target = Math.abs(P.z) > 1.2 && P.x < gx - 1 ? { x: gx - 1.5, z: 0 } : { x: gx + 4, z: 0 };
  } else if (state.pack.length >= cap) { const sp = SELL_POINT(zi); input.target = { x: sp.x, z: sp.z }; }
  else {
    let best = null, bd = 1e9;
    for (const it of items) { if (it.st !== 'idle' || it.zi !== zi) continue; const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < bd) { bd = d; best = it; } }
    if (best) input.target = { x: best.x, z: best.z };
  }
  botBuyT += dt;
  if (botBuyT > 1) {
    botBuyT = 0;
    if (goalReady()) claimGoal(); // a real player taps the goal card
    // a sensible player keeps bots in the most valuable zone
    if (state.botZones.some(z => z !== bestZ)) { moveBotTo(bestZ); return; }
    // ?prestige=N: recycle once a run is worth N certificates
    if (AUTO_PRESTIGE && canPrestige() && pendingCerts() >= AUTO_PRESTIGE) { doPrestige(); ui.closeModal(); return; }
    const nz = state.zones.indexOf(false);
    if (nz > 0 && state.cash >= ZONES[nz].cost) { unlockZone(nz); logEvent('UNLOCK ' + ZONES[nz].name); return; }
    let cheapest = null, cc = 1e18;
    for (const u of UPGRADES) { const L = lvl(u.id); if (L >= u.max || (u.requires && !lvl(u.requires))) continue; const c = upgradeCost(u, L); if (c < cc) { cc = c; cheapest = u; } }
    // save up for the next zone once it is within reach of a few upgrades
    const saving = nz > 0 && cc * 8 > ZONES[nz].cost && state.cash < ZONES[nz].cost;
    if (cheapest && state.cash >= cc && !saving) { buyUpgrade(cheapest.id); logEvent(`buy ${cheapest.id} -> ${lvl(cheapest.id)} for $${fmt(cc)}`); }
  }
  if (lvl('clearer') && clearCd <= 0) useClearer();
}

function step(dt) {
  gameTime += dt;
  rateT += dt;
  if (rateT >= 1) { const r = (organicEarned - rateLast) / rateT; rateLast = organicEarned; rateT = 0; earnRate += (r - earnRate) * 0.05; }
  if (AUTOPLAY) autoplay(dt);
  updatePlayer(dt);
  updatePickup(dt);
  updateSelling(dt);
  updateHelpers(dt);
  updateClearer(dt);
  updateSpawning(dt);
  updateParticles(dt);
}
let last = performance.now(), uiT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = 0; i < SPEED; i++) step(dt);
  updateCamera(dt);
  uiT += dt;
  if (uiT > 0.25) {
    uiT = 0;
    const zi = currentZone(), L = zoneLevel(zi);
    const cur = zoneLevelThreshold(L), nxt = zoneLevelThreshold(L + 1);
    ui.setZone(ZONES[zi].name, L + 1, L >= ZONE_MAX_LEVEL ? 1 : (state.zoneCleared[zi] - cur) / (nxt - cur), helperRatePerSec());
    if (!state.seenPrestige && canPrestige()) {
      state.seenPrestige = true; saveState(state);
      ui.toast('♻️ Recycling unlocked!<br><small>Store → ♻️ Recycle: trade this run for permanent certificates</small>', 5000);
    }
    updateGoalUI();
    ui.refresh();
  }
  ui.updateFloats();
  ui.updateGates(zoneData, P);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = {
  state, items, P, helpers, buyUpgrade, unlockZone, useClearer, earn, pacingLog, freezeSaves,
  doPrestige, buyCertPerk, toggleCosmetic, perk, pendingCerts, canPrestige, moveBotTo, valueMult, helperRatePerSec, migrate, sanitize, renderer,
  claimGoal, currentGoal, goalProgress, goalReady, logFound, pointerTarget, ui, gArrowPivot,
  get book() { return book; }, get earnRate() { return earnRate; }, get time() { return gameTime; },
};

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
