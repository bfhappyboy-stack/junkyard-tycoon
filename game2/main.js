// Junkyard Tycoon: Phase 1 (The Foothills, The Slopes, The Ridge) + Phase 2 (The Summit).
// The yard climbs north in terraces. Junk never respawns; tools unlock what you can work on;
// the conveyor brings the drop-off (hopper) to you, stations craft goods, your shop sells them.
import * as THREE from '../vendor/three.module.min.js';
import {
  ITEMS, OBJECTS, AREAS, HUB, RAMP_HALF, RAMP_LEN, PHASES, TOOLS, vacuumRadius, magnetRadius, BELT, STATIONS, STATION_MAX,
  stationTime, stationMult, stationBuffer, SHOP, STAFF, HAND, CUSTOMER, OFFLINE, cost,
} from './config.js';
import {
  mat, GEO, buildItem, buildPlayer, buildPerson, buildMoundObj, buildLitter, buildCarWreck, buildBale, buildBarrel,
  buildTrashWall, buildPileup, buildHopper, buildDepot, buildShop, buildMachine, buildStationPad, buildGovGate,
  buildExcavator, buildShovel, buildVacPack, buildHazmat, buildJunkMountain, buildPalm,
  buildContainer, buildBeamStack, buildFallenCrane, buildMagnetCrane,
} from './meshes.js';
import { audio, unlockAudio, sfx } from './audio.js';
import { loadState, saveState, resetState, freezeSaves, migrate, sanitize, defaultState, readLegacy } from './save.js';
import { createUI, fmt } from './ui.js';
import { LETTERS, OBJECTIVES, veteranLetter } from './story.js';

const params = new URLSearchParams(location.search);
const AUTOPLAY = params.has('autoplay');
const SPEED = Math.max(1, Math.min(200, +params.get('speed') || 1));
const NORENDER = params.has('norender');

// ---------------------------------------------------------------- state
const state = loadState();
audio.muted = !!state.muted || AUTOPLAY;
const T = Object.fromEntries(TOOLS.map(t => [t.id, t]));
const ST = Object.fromEntries(STATIONS.map(s => [s.id, s]));
const SH = Object.fromEntries(SHOP.map(s => [s.id, s]));
const SF = Object.fromEntries(STAFF.map(s => [s.id, s]));
const tool = id => state.tools[id] || 0;
const tval = id => T[id].value(tool(id));
const shopL = id => state.shop[id] || 0;
const staffL = id => state.staff[id] || 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
const outer = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), mat(0x8cc36b, { roughness: 1 }));
outer.rotation.x = -Math.PI / 2; outer.position.set(0, -0.03, -60); outer.receiveShadow = true; scene.add(outer);
const hubG = new THREE.Mesh(new THREE.PlaneGeometry(HUB.x1 - HUB.x0, HUB.z1 - HUB.z0), mat(0xbdb7a9, { roughness: 1 }));
hubG.rotation.x = -Math.PI / 2; hubG.position.set(0, 0.0, (HUB.z0 + HUB.z1) / 2); hubG.receiveShadow = true; scene.add(hubG);
// road for customers
const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 5), mat(0x4a4e57, { roughness: 1 }));
road.rotation.x = -Math.PI / 2; road.position.set(10, 0.005, 26.6); road.receiveShadow = true; scene.add(road);
for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(GEO.box, mat(0xf1faee)); d.scale.set(2, 0.02, 0.2); d.position.set(-18 + i * 5, 0.02, 26.6); scene.add(d); }
for (let k = 0; k < AREAS.length; k++) {
  const A = AREAS[k];
  const w = A.x1 - A.x0, d = A.z1 - A.z0, h = A.y + 0.6;
  const box = new THREE.Mesh(GEO.box, [mat(A.cliff), mat(A.cliff), mat(A.ground, { roughness: 1 }), mat(A.cliff), mat(A.cliff), mat(A.cliff)]);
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
    const ramp = new THREE.Mesh(rg, mat(0x7f7a70, { roughness: 1 }));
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
  const stain = new THREE.InstancedMesh(stainG, new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.04, depthWrite: false }), 120);
  const bits = new THREE.InstancedMesh(bitG, mat(0xffffff), 500);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const cols = [0xf1faee, 0xe63946, 0x3a86ff, 0xffd166, 0x8ecae6];
  const pick = () => { const k = Math.floor(r() * AREAS.length); const A = AREAS[k]; return [A, A.x0 + r() * (A.x1 - A.x0), A.z0 + r() * (A.z1 - A.z0)]; };
  for (let i = 0; i < 600; i++) { const [A, x, z] = pick(); p.set(x, A.y + 0.03, z); e.set(r() * 3, r() * 3, 0); q.setFromEuler(e); const k = 0.6 + r(); s.set(k, k * 0.6, k); m.compose(p, q, s); peb.setMatrixAt(i, m); peb.setColorAt(i, c.setHex(A.cliff).offsetHSL(0, 0, (r() - 0.5) * 0.15)); }
  for (let i = 0; i < 120; i++) { const [A, x, z] = pick(); p.set(x, A.y + 0.01, z); e.set(-Math.PI / 2, 0, r() * 3); q.setFromEuler(e); const k = 1 + r() * 2.5; s.set(k, k * (0.6 + r() * 0.4), 1); m.compose(p, q, s); stain.setMatrixAt(i, m); }
  for (let i = 0; i < 500; i++) { const [A, x, z] = pick(); p.set(x, A.y + 0.02, z); e.set(0, r() * 3, 0); q.setFromEuler(e); s.set(1, 1, 1); m.compose(p, q, s); bits.setMatrixAt(i, m); bits.setColorAt(i, c.setHex(cols[i % 5])); }
  peb.receiveShadow = true; scene.add(peb, stain, bits);
}
// the rest of the "massive" junkyard: heaps outside the fences and the mountain beyond the Ridge
{
  const r = rng(99);
  const heapCols = [0x6c757d, 0x5e5658, 0x7d6b5d, 0x495057, 0x8d6e4c];
  const N = 70;
  const heap = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { roughness: 1 }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, z = 10 - r() * 225;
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
const RADIUS = { item: 0.35, mound: 1.25, litter: 1.25, wreck: 1.9, bale: 1.15, barrel: 0.55, container: 1.75, beams: 1.2 };
const SPACING = { item: 1.0, mound: 3.0, litter: 3.0, wreck: 4.6, bale: 3.0, barrel: 1.9, container: 5.0, beams: 3.2 };
function generate(k) {
  const A = AREAS[k], g = A.gen, r = rng(1000 + k * 77);
  const list = [], placed = [];
  function spot(kind) {
    for (let tries = 0; tries < 500; tries++) {
      const x = A.x0 + 1.4 + r() * (A.x1 - A.x0 - 2.8), z = A.z0 + 1.4 + r() * (A.z1 - A.z0 - 2.8);
      if (Math.abs(x) < 2.3) continue;                                    // keep the conveyor corridor clear
      if (k === 0 && z > -3) continue;                                     // and the yard entrance
      if (Math.abs(x) < RAMP_HALF + 2 && (z < A.z0 + 4 || z > A.z1 - 4)) continue; // and the ramp approaches
      const sp = SPACING[kind];
      if (placed.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < ((sp + p[2]) / 2) ** 2)) continue;
      placed.push([x, z, sp]); return [x, z];
    }
    return null;
  }
  const add = (kind, type, yields) => { const s = spot(kind); if (s) list.push({ id: list.length, k, kind, type, yields: yields || [], x: s[0], z: s[1], rot: r() * 6.28 }); };
  for (const [kind, n, ys] of g.heavy) for (let i = 0; i < n; i++) add(kind, null, ys.slice());
  for (let i = 0; i < g.mounds; i++) { const ys = []; for (let j = 0; j < g.moundYield; j++) ys.push(g.moundPool[Math.floor(r() * g.moundPool.length)]); add('mound', null, ys); }
  for (let i = 0; i < g.litter; i++) { const ys = []; for (let j = 0; j < g.litterYield; j++) ys.push('litter'); ys.push(g.litterBonus[Math.floor(r() * g.litterBonus.length)]); add('litter', null, ys); }
  for (let i = 0; i < (g.barrels || 0); i++) add('barrel', null, []);
  for (const [t, n] of g.loose) for (let i = 0; i < n; i++) add('item', t);
  for (const [t, kind] of g.finds) { const c = list.filter(o => o.kind === kind); if (c.length) c[Math.floor(r() * c.length)].yields.push(t); }
  const units = list.reduce((a, o) => a + 1 + o.yields.length, 0);
  const value = list.reduce((a, o) => a + (o.type ? ITEMS[o.type].value : 0) + o.yields.reduce((b, t) => b + ITEMS[t].value, 0) + (o.kind === 'barrel' ? OBJECTS.barrel.bounty : 0), 0);
  return { list, units, value };
}
const AREA_GEN = AREAS.map((_, k) => generate(k));
const objs = [];          // live objects in the yard
let looseUid = 0;
function objMesh(o) {
  const A = AREAS[o.k];
  let m;
  if (o.kind === 'item') {
    m = buildItem(o.type);
    if (ITEMS[o.type].find) { const g = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); g.rotation.x = -Math.PI / 2; g.position.y = 0.03; m.add(g); m.userData.glow = g; }
  } else if (o.kind === 'mound') m = buildMoundObj(A.mound, o.yields[0] || 'bag');
  else if (o.kind === 'litter') m = buildLitter(A.ground2);
  else if (o.kind === 'wreck') m = buildCarWreck();
  else if (o.kind === 'bale') m = buildBale();
  else if (o.kind === 'barrel') m = buildBarrel();
  else if (o.kind === 'container') m = buildContainer(o.id);
  else if (o.kind === 'beams') m = buildBeamStack();
  m.position.set(o.x, heightAt(o.x, o.z), o.z);
  if (o.kind !== 'wreck' && o.kind !== 'bale') m.rotation.y = o.kind === 'container' ? Math.round(o.rot / 1.571) * 1.571 + (o.rot % 0.3) - 0.15 : o.rot;
  m.traverse(c => { if (c.isMesh) c.castShadow = o.kind !== 'litter'; });
  scene.add(m);
  return m;
}
function spawnObj(def) { const o = { ...def, work: 0, mesh: null }; o.r = RADIUS[o.kind]; o.mesh = objMesh(o); objs.push(o); return o; }
function spawnLoose(t, x, z, k, opts = {}) {
  const o = spawnObj({ id: 'L' + (looseUid++), k, kind: 'item', type: t, yields: [], x, z, rot: Math.random() * 6.28, loose: true });
  if (opts.pop) { o.pop = { t: 0, x0: opts.from[0], z0: opts.from[1] }; o.mesh.position.set(opts.from[0], heightAt(x, z) + 0.6, opts.from[1]); }
  return o;
}
function removeObj(o) { scene.remove(o.mesh); const i = objs.indexOf(o); if (i >= 0) objs.splice(i, 1); }
for (let k = 0; k < AREAS.length; k++) {
  const cleared = new Set(state.cleared[k]);
  for (const d of AREA_GEN[k].list) if (!cleared.has(d.id)) spawnObj(d);
}
for (const l of state.loose) spawnLoose(l.t, l.x, l.z, l.k);
const areaPct = k => clamp((state.cleared[k].length + state.yp[k]) / AREA_GEN[k].units, 0, 1);

// blockers at the foot of each ramp
const blockers = [null];
for (let k = 1; k < AREAS.length; k++) {
  const type = AREAS[k].blocker, def = OBJECTS[type], R = RAMPS[k];
  const mesh = type === 'wall' ? buildTrashWall(RAMP_HALF * 2) : type === 'crane' ? buildFallenCrane(RAMP_HALF * 2) : buildPileup(RAMP_HALF * 2);
  mesh.position.set(0, R.y0, R.zBot - 0.9); scene.add(mesh);
  const b = { kind: 'blocker', type, k, x: 0, z: R.zBot - 0.9, work: 0, mesh, r: 1 };
  if (state.blockers[k]) mesh.visible = false;
  blockers.push(b);
}
// government gates at the top of each ramp, and the closed Phase 3 gate at the far end
const gates = [null];
for (let k = 1; k < AREAS.length; k++) {
  const g = buildGovGate(RAMP_HALF * 2); g.position.set(0, AREAS[k].y, RAMPS[k].zTop + 0.2); scene.add(g); gates.push(g);
  if (state.areas[k]) g.userData.bar.rotation.z = 1.45;
}
const LAST = AREAS.length - 1;
const END_Z = AREAS[LAST].z0 + 0.4;
const endGate = buildGovGate(RAMP_HALF * 2); endGate.position.set(0, AREAS[LAST].y, END_Z); scene.add(endGate);

// ---------------------------------------------------------------- conveyor, depot, stations, shop
const DEPOT_Z = 19.7;
const SEG_MAX = [8, 10, 10, 11];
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
    if (L && !st.mesh) { st.mesh = buildMachine(st.def.color); st.mesh.position.set(st.x, 0, st.z); scene.add(st.mesh); }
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
const STOCK_COL = { find: 0xffd60a, kiln: 0x8ecae6, shredder: 0x6c584c, bench: 0x4361ee, forge: 0xc1121f, crusher: 0x8d99ae };
function syncRack() {
  rackSlots.forEach((c, i) => {
    const s = state.stock[i]; c.visible = !!s;
    if (s) c.material = mat(STOCK_COL[s.src] || 0xdda15e, s.src === 'find' ? { metalness: 0.8, roughness: 0.3, emissive: 0x554400 } : {});
  });
}
syncRack();
const shopCap = () => SH.shelves.value(shopL('shelves'));

// colliders: rectangles [x0, z0, x1, z1] and circles [x, z, r]
const RECTS = [
  [SHOP_POS.x - 3.5, SHOP_POS.z - 2.7, SHOP_POS.x + 3.5, SHOP_POS.z + 2.7],
  [TILL.x - 1.2, TILL.z - 0.4, TILL.x + 1.2, TILL.z + 0.4],
  [SHOP_POS.x - 3.5, SHOP_POS.z + 3.05, SHOP_POS.x - 1.1, SHOP_POS.z + 3.75],
  [-3, DEPOT_Z, 3, DEPOT_Z + 3.6],
];

// ---------------------------------------------------------------- player + tool props
const player = buildPlayer(); scene.add(player);
const PU = player.userData;
const P = { x: 3, z: -6, y: 0, rot: Math.PI, walkT: 0, moving: false };
if (state.pos && isFinite(state.pos.x) && isFinite(state.pos.z)) { P.x = state.pos.x; P.z = state.pos.z; }
const shovelProp = buildShovel(); shovelProp.position.set(-0.45, 0.95, 0.25); shovelProp.rotation.x = 0.5; PU.body.add(shovelProp);
const vacProp = buildVacPack(); vacProp.position.set(0.32, 1.05, -0.45); PU.body.add(vacProp);
const helmet = buildHazmat(); helmet.position.set(0, 1.6, 0); PU.body.add(helmet);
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
  groundPlane.constant = -P.y;
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, hit)) {
    input.target = { x: hit.x, z: hit.z };
    tapMarker.position.set(hit.x, heightAt(hit.x, hit.z) + 0.04, hit.z); tapT = 0;
    sfx.tap();
  }
}
window.addEventListener('keydown', e => { input.keys[e.key.toLowerCase()] = true; unlockAudio(); });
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
const defOf = o => (o.kind === 'blocker' ? OBJECTS[o.type] : OBJECTS[o.kind]);
const needTool = o => (o.kind === 'item' ? null : defOf(o).tool);
function distTo(o) {
  if (o.kind === 'blocker') return Math.abs(P.x) < RAMP_HALF + 0.8 && P.z > o.z ? Math.max(0, P.z - (o.z + 1.0)) : 99;
  return Math.hypot(o.x - P.x, o.z - P.z) - o.r;
}
function workRate(o) { // fraction of the job per second
  if (o.kind === 'item') return 1 / ((0.35 + 0.22 * ITEMS[o.type].w) * tval('gloves'));
  const d = defOf(o); return tval(d.tool) / d.work;
}
const workable = o => (o.kind === 'item' ? canCarry(o.type) && !o.claim && !o.pop : tool(needTool(o)) > 0);
let target = null, lastHinted = null, hintT = 0, fullHinted = false, workAnim = 0;
const TOOL_ICON = { shovel: '🪏', vacuum: '🌀', digger: '🚜', hazmat: '☣️', magnet: '🧲' };
function nearbyTargets() {
  let best = null, bestD = 1e9, blocked = null, blockedD = 1e9;
  for (const o of objs) {
    if (Math.abs(o.x - P.x) > 4.5 || Math.abs(o.z - P.z) > 4.5) continue;
    const d = distTo(o); if (d > REACH) continue;
    if (workable(o)) { if (d < bestD) { bestD = d; best = o; } } else if (d < blockedD) { blockedD = d; blocked = o; }
  }
  for (let k = 1; k < blockers.length; k++) {
    const b = blockers[k]; if (state.blockers[k]) continue;
    const d = distTo(b); if (d > REACH) continue;
    if (workable(b)) { if (d < bestD) { bestD = d; best = b; } } else if (d < blockedD) { blockedD = d; blocked = b; }
  }
  return { best, blocked };
}
function updateWork(dt) {
  hintT -= dt;
  if (target && (target.dead || distTo(target) > REACH + 0.3 || !workable(target))) {
    target.work *= 0.5;
    if (!target.dead && target.mesh && OBJECTS[target.kind] && OBJECTS[target.kind].tool === 'magnet') target.mesh.position.y = heightAt(target.x, target.z);
    target = null;
  }
  const { best, blocked } = nearbyTargets();
  if (!target) target = best;
  if (target) {
    target.work += workRate(target) * dt;
    workAnim += dt;
    if (target.work >= 1) finishWork(target);
  } else workAnim = 0;
  if (!target && blocked && (hintT <= 0 && blocked !== lastHinted || hintT <= -6)) {
    hintT = 2.5; lastHinted = blocked;
    if (blocked.kind === 'item') {
      if (!fullHinted) { ui.toast('🎒 Pack full! Drop it at the ♻️ hopper'); sfx.full(); fullHinted = true; }
    } else {
      const t = needTool(blocked), d = defOf(blocked);
      ui.toast(`${d.emoji} ${d.name}: needs the ${TOOL_ICON[t]} <b>${T[t].name}</b> (🛒 Tools)`);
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
    return;
  }
  if (o.kind === 'blocker') {
    state.blockers[o.k] = true; o.mesh.visible = false;
    burst(0, o.mesh.position.y + 1, o.z, 40, [0x6c757d, 0xffd60a, 0xe63946, 0xffffff], 7);
    sfx.levelup(); ui.toast(`💥 ${OBJECTS[o.type].name} cleared! ${state.areas[o.k] ? '' : 'Now get the permit to go up.'}`, 3000);
    save(); return;
  }
  removeObj(o);
  state.cleared[o.k].push(o.id);
  const d = OBJECTS[o.kind];
  burst(o.x, y + 0.6, o.z, o.kind === 'container' ? 30 : 18, o.kind === 'barrel' ? [0x80ff72, 0xffd60a, 0x38b000] : o.kind === 'container' ? [o.mesh.userData.color || 0xe76f51, 0x6c757d, 0xffffff] : [0x8d6e4c, 0x6c757d, 0xffffff], 5);
  sfx.blast();
  if (o.kind === 'mound') state.stats.dug = (state.stats.dug || 0) + 1;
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
  if (packWeight() >= capacity() && !fullHinted) { fullHinted = true; ui.toast('🎒 Pack full! Drop it at the ♻️ hopper'); sfx.full(); }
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
    o.mesh.position.set(o.x, heightAt(o.x, o.z) + 0.3, o.z); o.mesh.rotation.y += dt * 8;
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
function placeBeltItem(b) { const z = beltEnd() + b.s; b.mesh.position.set(0, heightAt(0, z) + 0.58, z); }
function updateHopper(dt) {
  const d = Math.hypot(hopper.position.x - P.x, hopper.position.z - P.z);
  dropT -= dt;
  if (d < 2.4 && state.pack.length && dropT <= 0) {
    dropT = 0.07;
    const t = state.pack.shift();
    beltItem(rawBeltItem(t), 0.3);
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
    if (b.src === 'raw' && b.mat) {
      for (const st of stations) {
        const Lv = state.stations[st.def.id] || 0;
        if (Lv && st.def.mat === b.mat && z0 < st.z && z1 >= st.z && st.queue.length < stationBuffer(Lv)) {
          st.queue.push(b); scene.remove(b.mesh); beltItems.splice(i, 1); b.mesh = null; break;
        }
      }
      if (!b.mesh) continue;
    }
    if (b.s >= L) { arrive(b); scene.remove(b.mesh); beltItems.splice(i, 1); continue; }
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
  state.cash += b.value; state.totalEarned += b.value; depotAcc += b.value; ui.bumpCash();
}
let shelfHinted = false;
function updateStations(dt) {
  for (const st of stations) {
    const L = state.stations[st.def.id] || 0;
    if (!L || !st.mesh) continue;
    const U = st.mesh.userData;
    if (st.queue.length) {
      st.t += dt; U.gear.rotation.z += dt * 6; U.light.material = mat(0xffd60a, { emissive: 0xffd60a, emissiveIntensity: 0.9 });
      st.mesh.position.y = Math.sin(st.t * 30) * 0.03;
      if (st.t >= stationTime(L)) {
        st.t = 0; const inp = st.queue.shift();
        const out = {
          t: inp.t, name: st.def.id === 'bench' ? 'Refurbished ' + inp.name : st.def.out, emoji: st.def.outEmoji,
          value: Math.round(inp.value * stationMult(st.def, L)), mat: null, src: st.def.id, goods: st.def.goods,
        };
        beltItem(out, st.z - beltEnd() + 0.7);
        state.stats.crafted++;
        burst(0, 1.2, st.z + 0.7, 6, [st.def.color, 0xffffff], 2.5);
      }
    } else { st.t = 0; U.light.material = mat(0x80ed99, { emissive: 0x80ed99, emissiveIntensity: 0.3 }); st.mesh.position.y = 0; }
  }
}

// ---------------------------------------------------------------- shop customers + staff
const customers = [];
let custTimer = 4, custUid = 0;
const SHIRTS = [0xe63946, 0x3a86ff, 0x8338ec, 0xffbe0b, 0x2a9d8f, 0xf72585, 0x6a994e, 0xfb8500];
const SPAWN = { x: 34, z: 26.6 }, CORNER = { x: TILL.x + 3, z: 26.6 };
const markup = () => SH.display.value(shopL('display'));
function spawnCustomer() {
  const m = buildPerson({ shirt: SHIRTS[custUid % SHIRTS.length], legs: [0x264653, 0x1d3557, 0x495057][custUid % 3], hair: [0x4a2c1a, 0x111111, 0xe9c46a, 0x9c6644][custUid % 4] });
  m.position.set(SPAWN.x, 0, SPAWN.z); scene.add(m);
  customers.push({ id: custUid++, m, x: SPAWN.x, z: SPAWN.z, st: 'in', path: [CORNER], patience: CUSTOMER.patience, serve: 0, walkT: 0 });
}
function custWalk(c, tx, tz, dt) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const s = Math.min(d, CUSTOMER.speed * dt); c.x += dx / d * s; c.z += dz / d * s;
  c.m.rotation.y = Math.atan2(dx, dz); c.walkT += dt * 9;
  return d - s < 0.05;
}
const queued = () => customers.filter(c => c.st === 'in' || c.st === 'wait');
function updateCustomers(dt) {
  custTimer -= dt;
  if (custTimer <= 0) {
    custTimer = SH.ads.value(shopL('ads')) * rand(0.75, 1.25);
    if (state.stock.length > 0 && queued().length < CUSTOMER.maxQueue) spawnCustomer();
  }
  const q = queued();
  const cashierT = staffL('cashier') ? SF.cashier.value(staffL('cashier')) : 0;
  const playerAt = Math.hypot(P.x - SERVE_SPOT.x, P.z - SERVE_SPOT.z) < 1.6;
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    let moving = false;
    if (c.st === 'in' || c.st === 'wait') {
      const slot = QUEUE[Math.min(q.indexOf(c), QUEUE.length - 1)];
      if (c.path.length) { moving = true; if (custWalk(c, c.path[0].x, c.path[0].z, dt)) c.path.shift(); }
      else { moving = !custWalk(c, slot.x, slot.z, dt); if (!moving) { c.st = 'wait'; c.m.rotation.y = Math.PI; } }
      c.patience -= dt * (state.stock.length ? 1 : 4);
      if (c.st === 'wait' && q[0] === c && state.stock.length) {
        const t = Math.min(cashierT || 1e9, playerAt ? CUSTOMER.playerServe : 1e9);
        if (t < 1e9) { c.serve += dt; if (c.serve >= t) sell(c); }
      }
      if (c.patience <= 0 && c.st !== 'out') {
        c.st = 'out'; c.path = [{ x: c.x, z: 26.6 }, { x: SPAWN.x, z: 26.6 }]; state.stats.lost = (state.stats.lost || 0) + 1;
        ui.float('😠', new THREE.Vector3(c.x, 2.6, c.z), 'item'); ui.setLabel('cust' + c.id, null, '');
      }
    } else if (c.st === 'out') {
      moving = true;
      if (custWalk(c, c.path[0].x, c.path[0].z, dt)) { c.path.shift(); if (!c.path.length) { scene.remove(c.m); customers.splice(i, 1); continue; } }
    }
    const b = c.m.userData;
    if (moving) { const s = Math.sin(c.walkT); b.armL.rotation.x = s * 0.6; b.armR.rotation.x = -s * 0.6; b.body.position.y = Math.abs(s) * 0.05; }
    else { b.armL.rotation.x = b.armR.rotation.x = 0; b.body.position.y = 0; }
    c.m.position.set(c.x, 0, c.z);
  }
}
function sell(c) {
  const i = Math.floor(Math.random() * state.stock.length);
  const it = state.stock.splice(i, 1)[0];
  const price = Math.round(it.value * markup());
  earn(price, new THREE.Vector3(TILL.x, 2.8, TILL.z), it.src === 'find' ? 'rare' : 'cash');
  sfx.cash(); state.stats.served++;
  c.st = 'out'; c.path = [{ x: c.x, z: 26.6 }, { x: SPAWN.x, z: 26.6 }];
  const crate = buildItem(it.src === 'find' ? it.t || 'watch' : 'goods'); crate.scale.setScalar(0.7); c.m.userData.carry.add(crate);
  ui.float(it.emoji, new THREE.Vector3(c.x, 2.4, c.z), 'item');
  ui.setLabel('cust' + c.id, null, '');
  syncRack();
}
// cashier (behind the till) and yard hands
const cashier = buildPerson({ shirt: 0x2a9d8f, legs: 0x264653, hat: 0xe76f51 }); cashier.position.set(TILL.x, 0, TILL.z - 0.75); cashier.visible = false; scene.add(cashier);
const hands = [];
function syncStaff() {
  cashier.visible = staffL('cashier') > 0;
  while (hands.length < staffL('hand')) {
    const m = buildPerson({ shirt: 0xff7b00, legs: 0x264653, hat: 0xffd60a }); scene.add(m);
    const h = { m, x: 2.5 + hands.length, z: 2, carry: [], st: 'seek', tgt: null, t: 0, stuck: 0, lx: 0, lz: 0, walkT: 0 };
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
function updateHands(dt) {
  for (const h of hands) {
    let tx = null, tz = null;
    if (h.st === 'seek') {
      if (!h.tgt || h.tgt.dead || !objs.includes(h.tgt)) {
        if (h.tgt) h.tgt.claim = null;
        h.tgt = null; let bd = 1e9;
        const room = HAND.carry - handWeight(h);
        for (const o of objs) {
          if (o.kind !== 'item' || o.claim || o.pop || ITEMS[o.type].w > Math.min(HAND.maxW, room) || ITEMS[o.type].find) continue;
          if (!state.areas[o.k]) continue;
          const d = Math.abs(o.x - h.x) + Math.abs(o.z - h.z) + Math.abs(o.k - band(h.z)) * 30;
          if (d < bd) { bd = d; h.tgt = o; }
        }
        if (h.tgt) h.tgt.claim = h; else if (h.carry.length) h.st = 'drop';
      }
      if (h.tgt) {
        tx = h.tgt.x; tz = h.tgt.z;
        if (Math.hypot(tx - h.x, tz - h.z) < 0.9) {
          tx = null; h.t += dt;
          if (h.t >= HAND.pickTime) {
            h.t = 0; const o = h.tgt; o.dead = true; removeObj(o); collect(o, true); h.carry.push(o.type); h.tgt = null;
            if (handWeight(h) >= HAND.carry) h.st = 'drop';
          }
        }
      }
    }
    if (h.st === 'drop') {
      tx = hopper.position.x + 1.4; tz = hopper.position.z;
      if (Math.hypot(tx - h.x, tz - h.z) < 1.2) {
        tx = null;
        for (const t of h.carry) { beltItem(rawBeltItem(t), 0.3 + Math.random() * 0.4); state.stats.sold++; }
        h.carry = []; h.st = 'seek';
      }
    }
    const ud = h.m.userData;
    if (tx != null) {
      const [wx, wz] = waypoint(h.x, h.z, tx, tz);
      const dx = wx - h.x, dz = wz - h.z, d = Math.hypot(dx, dz) || 1;
      moveBody(h, dx / d, dz / d, Math.min(d, HAND.speed * dt));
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

// ---------------------------------------------------------------- purchases
const LOCKED_STATIONS = { bench: 1, forge: 1 }; // need The Slopes permit
function toolLock(id) { const k = T[id].needArea; return k && !state.areas[k] ? `Needs the ${AREAS[k].name} permit` : ''; }
function stationLock(id) { const k = LOCKED_STATIONS[id]; return k && !state.areas[k] ? `Needs the ${AREAS[k].name} permit` : ''; }
function segInfo() {
  let k = 0; while (k < AREAS.length && state.segs[k] >= SEG_MAX[k]) k++;
  const total = segTotal(), dist = -beltEnd();
  if (k >= AREAS.length) return { done: true, ok: false, total, dist, why: `The conveyor reaches the top of ${AREAS[LAST].name}`, cost: 0, areaName: '' };
  let why = '';
  if (k > 0 && !state.areas[k]) why = `Needs the ${AREAS[k].name} permit`;
  else if (k > 0 && !state.blockers[k]) why = `Clear the ${OBJECTS[AREAS[k].blocker].name} first`;
  return { k, ok: !why, why, total, dist, cost: Math.ceil(BELT.segBase[k] * Math.pow(BELT.segGrowth, state.segs[k])), areaName: k > 0 && state.segs[k] === 0 ? 'up the ramp to ' + AREAS[k].name : AREAS[k].name };
}
function permitInfo(k) {
  const g = AREA_GEN[k]; const done = state.cleared[k].length + state.yp[k];
  const counts = `${fmt(done)} / ${fmt(g.units)} pieces of junk cleared`;
  if (state.areas[k]) return { ok: false, why: '', counts };
  if (!state.areas[k - 1]) return { ok: false, why: `Open ${AREAS[k - 1].name} first`, counts };
  if (AREAS[k].needPhase && !phaseDone(AREAS[k].needPhase)) return { ok: false, why: `Certify Phase ${AREAS[k].needPhase} first (pay the bond)`, counts };
  const need = AREAS[k].needClear, p = areaPct(k - 1);
  if (p < need) return { ok: false, why: `Clear ${Math.round(need * 100)}% of ${AREAS[k - 1].name} first (now ${Math.floor(p * 100)}%)`, counts };
  return { ok: true, why: '', counts };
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
  if (act === 'shop') { const u = SH[id]; return shopL(id) >= u.max ? null : cost(u, shopL(id)); }
  if (act === 'staff') { const u = SF[id]; return staffL(id) >= u.max ? null : cost(u, staffL(id)); }
  if (act === 'permit') { const k = +id; return permitInfo(k).ok ? AREAS[k].permit : null; }
  if (act === 'certify') { const C = certInfo(+id || 1); return C.ok ? C.bond : null; }
  return null;
}
function buy(act, id, quiet) {
  if (act === 'reset') { confirmReset(); return false; }
  const price = priceOf(act, id);
  if (price == null) { if (!quiet) { sfx.error(); } return false; }
  if (state.cash < price) { if (!quiet) { sfx.error(); ui.shakeCash(); } return false; }
  state.cash -= price;
  if (act === 'tool') { state.tools[id] = tool(id) + 1; syncProps(); if (state.tools[id] === 1 && T[id].tier == null) ui.toast(`${T[id].icon} <b>${T[id].name}</b> unlocked!`); }
  else if (act === 'seg') { const si = segInfo(); state.segs[si.k]++; rebuildBelt(); ui.toast('🛤️ Conveyor extended: the ♻️ hopper moved closer!'); }
  else if (act === 'speed') state.beltSpeed++;
  else if (act === 'station') { state.stations[id] = (state.stations[id] || 0) + 1; syncStations(); }
  else if (act === 'shop') { state.shop[id] = shopL(id) + 1; syncRack(); if (id === 'shelves') shelfHinted = false; }
  else if (act === 'staff') { state.staff[id] = staffL(id) + 1; syncStaff(); }
  else if (act === 'permit') {
    const k = +id; state.areas[k] = true; gates[k].userData.opening = 0;
    letter(AREAS[k].id === 'slopes' ? 'slopes' : AREAS[k].id === 'ridge' ? 'ridge' : 'summit');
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
function currentObjective() { return OBJECTIVES.find(o => !o.done(objCtx)) || OBJECTIVES[OBJECTIVES.length - 1]; }
let storyT = 0;
function updateStory(dt) {
  storyT -= dt; if (storyT > 0) return; storyT = 0.5;
  if (state.t > 0.6) letter('intro');
  if (state.stats.depot >= 1) letter('allowance');
  if (areaPct(0) >= 0.3 || P.z < -33) letter('wall');
  if (state.areas[1] && (areaPct(1) >= 0.4 || P.z < -83)) letter('digger');
  if (state.areas[2] && areaPct(2) >= PHASES[0].clear) letter('bond');
  if (state.areas[3] && areaPct(3) >= PHASES[1].clear) letter('bond2');
  if (state.t > 0.6 && !state.legacySeen && !AUTOPLAY) veteran();
  const o = currentObjective(); ui.setObjective(o, o.prog ? o.prog(objCtx) : null);
  const k = Math.max(0, areaAt(P.z)); ui.setArea(P.z >= 0 ? 'Yard Entrance' : AREAS[k].name, P.z >= 0 ? null : areaPct(k));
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
      const pi = permitInfo(k);
      ui.setLabel('gate' + k, gp, `🏛️ <b>${AREAS[k].name}</b><br>${pi.ok ? `Permit $${fmt(AREAS[k].permit)}` : '🔒 ' + pi.why}`, pi.ok && state.cash >= AREAS[k].permit ? 'go' : 'lock', () => ui.openStore('permits', 'permit-' + k));
    } else ui.setLabel('gate' + k, null, '');
    const b = blockers[k];
    if (!state.blockers[k] && near(0, b.z, 18)) {
      const d = OBJECTS[b.type], t = d.tool;
      const txt = tool(t) ? (b.work > 0 ? `${d.emoji} ${d.name} ${Math.floor(b.work * 100)}%` : `${d.emoji} ${d.name}: walk up & dig!`) : `${d.emoji} ${d.name}<br>needs ${TOOL_ICON[t]} ${T[t].name}`;
      ui.setLabel('blk' + k, new THREE.Vector3(0, b.mesh.position.y + 3, b.z), txt, tool(t) ? 'go' : 'lock', tool(t) ? null : () => ui.openStore('tools', t));
    } else ui.setLabel('blk' + k, null, '');
  }
  ui.setLabel('p3', near(0, END_Z, 20) ? new THREE.Vector3(0, AREAS[LAST].y + 3.2, END_Z) : null, '🌋 Phase 3: Beyond the Summit<br>coming soon', 'lock');
  for (const st of stations) {
    const L = state.stations[st.def.id] || 0;
    if (!L && near(st.x, st.z, 9)) {
      const lock = stationLock(st.def.id), price = cost({ base: st.def.cost, growth: st.def.growth }, 0);
      ui.setLabel('st' + st.def.id, new THREE.Vector3(st.x, 1.4, st.z), `${st.def.icon} ${st.def.name}<br>${lock ? '🔒' : '$' + fmt(price)}`, !lock && state.cash >= price ? 'go small' : 'small', () => ui.openStore('belt', 'st-' + st.def.id));
    } else ui.setLabel('st' + st.def.id, null, '');
  }
  ui.setLabel('hopper', state.stats.sold < 3 || state.pack.length && packWeight() >= capacity() ? new THREE.Vector3(hopper.position.x, hopper.position.y + 3.3, hopper.position.z) : null, '♻️ Drop junk here', 'go');
  const q = queued();
  const needServe = q.length && !staffL('cashier') && state.stock.length;
  ui.setLabel('till', needServe ? new THREE.Vector3(SERVE_SPOT.x, 2.4, SERVE_SPOT.z) : null, `🛎️ ${q.length} customer${q.length > 1 ? 's' : ''}: stand here to serve`, 'go small', () => {});
  tillRing.visible = !!needServe || Math.hypot(P.x - SERVE_SPOT.x, P.z - SERVE_SPOT.z) < 6;
  for (const c of q) {
    if (c.st === 'wait') ui.setLabel('cust' + c.id, new THREE.Vector3(c.x, 2.5, c.z), `<span class="pat" style="--p:${Math.max(0, c.patience / CUSTOMER.patience)}"></span>`, 'bubble');
  }
}

// ---------------------------------------------------------------- UI
const ui = createUI({
  state, camera, tool, staff: staffL, toolLock, stationLock, segInfo, permitInfo, pct: areaPct,
  pctSig: () => AREAS.map((_, k) => Math.floor(areaPct(k) * 100)).join(','),
  shopInfo: () => ({ cap: shopCap(), worth: state.stock.reduce((a, s) => a + s.value * markup(), 0), queue: queued().length }),
  capacity, packWeight, anyAffordable, allowance,
  certInfo,
  onMute: () => { state.muted = audio.muted = !audio.muted; save(); ui.refresh(true); },
  onObjective: () => { const o = currentObjective(); if (o.open) ui.openStore(o.open); else ui.toast(o.icon + ' ' + o.text); },
  onDenied: why => { sfx.error(); if (why === 'cash') { ui.shakeCash(); ui.toast('Not enough cash yet'); } else if (why) ui.toast('🔒 ' + why); },
  onAct: (act, id) => buy(act, id),
});

// ---------------------------------------------------------------- save / load / offline
let saveT = 0;
function snapshot() {
  state.pos = { x: +P.x.toFixed(2), z: +P.z.toFixed(2) };
  state.loose = objs.filter(o => o.loose).map(o => ({ t: o.type, x: +o.x.toFixed(2), z: +o.z.toFixed(2), k: o.k }));
  const b = beltItems.map(b => ({ t: b.t, name: b.name, emoji: b.emoji, value: b.value, mat: b.mat, src: b.src, goods: !!b.goods, s: +b.s.toFixed(2) }));
  for (const st of stations) for (const q of st.queue) b.push({ t: q.t, name: q.name, emoji: q.emoji, value: q.value, mat: q.mat, src: q.src, goods: false, s: +(st.z - beltEnd() - 0.05).toFixed(2) });
  // carried by yard hands: back onto the belt so nothing is lost
  for (const h of hands) for (const t of h.carry) b.push({ ...rawBeltItem(t), goods: false, s: 0.3 });
  state.belt = b;
  state.lastSeen = Date.now();
}
function save() { snapshot(); saveState(state); }
for (const b of state.belt) beltItem(b, Math.min(b.s, beltLen() - 0.1));
syncStaff();
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);
function offline() {
  if (!state.lastSeen) return;
  const secs = Math.min((Date.now() - state.lastSeen) / 1000, OFFLINE.maxHours * 3600);
  if (secs < OFFLINE.minSeconds) return;
  const gain = Math.floor(allowance() * secs * OFFLINE.efficiency);
  if (gain <= 0) return;
  state.cash += gain; state.totalEarned += gain;
  const h = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60);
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
    const dx = input.target.x - P.x, dz = input.target.z - P.z, d = Math.hypot(dx, dz);
    if (d < 0.25) input.target = null; else { mx = dx / d; mz = dz / d; }
  }
  if (AUTOPLAY) { mx = bot.mx; mz = bot.mz; }
  const mag = Math.hypot(mx, mz);
  P.moving = mag > 0.05;
  if (P.moving) {
    if (mag > 1) { mx /= mag; mz /= mag; }
    const sp = tval('boots') * (mag > 1 ? 1 : mag);
    const ox = P.x, oz = P.z;
    moveBody(P, mx / Math.max(mag, 1e-6) * Math.min(1, mag), mz / Math.max(mag, 1e-6) * Math.min(1, mag), sp * dt);
    if (input.target && Math.hypot(P.x - ox, P.z - oz) < sp * dt * 0.1) input.target = null; // walked into a wall
    P.rot = Math.atan2(mx, mz); P.walkT += dt * 10;
  }
  P.y = heightAt(P.x, P.z);
  for (const o of objs) if (o.pop) {
    o.pop.t += dt * 2.4; const t = Math.min(1, o.pop.t);
    o.mesh.position.set(o.pop.x0 + (o.x - o.pop.x0) * t, heightAt(o.x, o.z) + Math.sin(t * Math.PI) * 1.4, o.pop.z0 + (o.z - o.pop.z0) * t);
    if (t >= 1) o.pop = null;
  }
}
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
    if (target.mesh) target.mesh.position.y = heightAt(target.x, target.z) + w * 0.9 + Math.sin(workAnim * 18) * 0.03 * w;
  }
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
    const [wx, wz] = waypoint(P.x, P.z, hopper.position.x, hopper.position.z);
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
const REQ = [['tool', 'shovel'], ['permit', '1'], ['tool', 'vacuum'], ['station', 'bench'], ['tool', 'digger'], ['permit', '2'], ['tool', 'hazmat'], ['certify', '1'], ['permit', '3'], ['tool', 'magnet'], ['certify', '2']];
const EXTRA = [
  ['tool', 'carry', 9], ['tool', 'gloves', 6], ['tool', 'boots', 5], ['seg', ''], ['station', 'crusher', 2], ['station', 'kiln', 3],
  ['staff', 'cashier', 3], ['shop', 'shelves', 5], ['shop', 'display', 4], ['shop', 'ads', 4], ['station', 'bench', 4], ['station', 'forge', 3],
  ['station', 'shredder', 2], ['speed', '', 4], ['tool', 'shovel', 4], ['tool', 'vacuum', 4], ['tool', 'digger', 4], ['tool', 'hazmat', 3], ['staff', 'hand', 2],
  ['tool', 'magnet', 4], ['station', 'forge', 5], ['station', 'bench', 5], ['shop', 'shelves', 7], ['shop', 'display', 6], ['staff', 'cashier', 5], ['speed', '', 7],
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
    let p = priceOf(a, i);
    if (p == null && a === 'permit') { const k = +i; if (state.areas[k - 1] && areaPct(k - 1) >= AREAS[k].needClear - 0.2) p = AREAS[k].permit; }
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
  if (best && best[2] <= state.cash && (R ? best[3] <= state.cash * 0.12 && best[2] <= state.cash * 0.2 : best[3] <= state.cash * 0.8) && buy(best[0], best[1], true)) { botLog.push([Math.round(state.t), `buy ${best[0]}:${best[1]} $${best[2]}`]); }
}
function botThink(dt) {
  bot.buyT -= dt; if (bot.buyT <= 0) { bot.buyT = 1; botBuy(); }
  let tx = null, tz = null;
  const full = state.pack.length && (packWeight() >= capacity());
  const q = queued();
  if (!staffL('cashier') && q.length && state.stock.length && (bot.serving || (q.length >= 2 && P.z > -25))) { bot.serving = true; tx = SERVE_SPOT.x; tz = SERVE_SPOT.z; }
  else bot.serving = false;
  if (tx == null) {
    if (full) { tx = hopper.position.x + 1.5; tz = hopper.position.z; }
    else {
      if (!bot.tgt || bot.tgt.dead || !workable(bot.tgt) || (bot.tgt.kind !== 'blocker' && !objs.includes(bot.tgt))) {
        const now = state.t;
        bot.tgt = nearestWorkable(P.x, P.z, o => !(bot.black.get(o) > now));
        bot.stuck = 0;
      }
      if (bot.tgt) { tx = bot.tgt.x; tz = bot.tgt.kind === 'blocker' ? bot.tgt.z + 1.6 : bot.tgt.z; if (distTo(bot.tgt) < REACH * 0.8) { tx = null; } }
      else if (state.pack.length) { tx = hopper.position.x + 1.5; tz = hopper.position.z; }
      else { tx = SERVE_SPOT.x; tz = SERVE_SPOT.z; } // nothing to do: go mind the shop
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
  updateVacuum(dt);
  updateHopper(dt);
  updateBelt(dt);
  updateStations(dt);
  updateCustomers(dt);
  updateHands(dt);
  state.cash += allowance() * dt; state.totalEarned += allowance() * dt;
  updateStory(dt);
  if (AUTOPLAY) botMilestones();
  saveT += dt; if (saveT > 4) { saveT = 0; save(); }
}
let uiT = 0, lastFrame = performance.now(), camY = P.y;
const camTarget = new THREE.Vector3();
function render(dt) {
  animatePlayer(dt);
  updateGuides(dt);
  updateCleats(dt);
  updateParticles(dt);
  // camera follows, keeps a steady height above the terrace you are on
  camY += (P.y - camY) * Math.min(1, dt * 4);
  camTarget.set(P.x, camY, P.z);
  camera.position.lerp(new THREE.Vector3(P.x + CAM_OFFSET.x, camY + CAM_OFFSET.y, P.z + CAM_OFFSET.z), Math.min(1, dt * 6));
  camera.lookAt(camera.position.x - CAM_OFFSET.x, camera.position.y - CAM_OFFSET.y + 0.5, camera.position.z - CAM_OFFSET.z);
  sun.position.set(P.x + SUN_OFFSET.x, camY + SUN_OFFSET.y, P.z + SUN_OFFSET.z); sun.target.position.set(P.x, camY, P.z);
  reachRing.position.set(P.x, P.y + 0.03, P.z); reachRing.scale.setScalar(REACH + 0.35);
  const vr = vacuumRadius(tool('vacuum')); vacRing.visible = vr > 0; if (vr) { vacRing.position.set(P.x, P.y + 0.035, P.z); vacRing.scale.setScalar(vr); }
  const mr = magnetRadius(tool('magnet')); magRing.visible = mr > 0; if (mr) { magRing.position.set(P.x, P.y + 0.04, P.z); magRing.scale.setScalar(mr); }
  if (tapT < 1) { tapT += dt * 2; tapMarker.material.opacity = 0.8 * (1 - tapT); tapMarker.scale.setScalar(1 + tapT); }
  const tNow = performance.now() / 1000;
  hopper.userData.sign.position.y = 2.3 + Math.sin(tNow * 3) * 0.15; hopper.userData.sign.rotation.y += dt * 2;
  hopperRing.position.set(hopper.position.x, hopper.position.y + 0.04, hopper.position.z); hopperRing.material.opacity = state.pack.length ? 0.6 + Math.sin(tNow * 6) * 0.3 : 0.35;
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
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (!AUTOPLAY) step(dt);
  if (!NORENDER) render(dt);
  else { uiT -= dt; if (uiT <= 0) { uiT = 0.5; ui.refresh(); } }
}
if (AUTOPLAY) {
  setInterval(() => { for (let i = 0; i < SPEED; i++) step(1 / 30); }, 16);
}
requestAnimationFrame(frame);
ui.refresh(true);
window.addEventListener('load', () => { document.getElementById('loading')?.classList.add('done'); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !AUTOPLAY) navigator.serviceWorker.register('./sw.js').catch(() => {});

// ---------------------------------------------------------------- debug / test hooks
window.__game = {
  state, P, objs, blockers, beltItems, customers, hands, stations, AREA_GEN, botLog, milestone: () => milestone,
  buy, priceOf, areaPct, segInfo, permitInfo, step, save, freezeSaves, ui,
  give: n => { state.cash += n; ui.refresh(true); },
  teleport: (x, z) => { P.x = x; P.z = z; P.y = heightAt(x, z); camY = P.y; camera.position.set(x + CAM_OFFSET.x, P.y + CAM_OFFSET.y, z + CAM_OFFSET.z); },
  clearArea: (k, frac = 1) => { // test helper: clears a fraction of an area instantly
    const list = objs.filter(o => o.k === k && !o.loose); const n = Math.floor(list.length * frac);
    for (const o of list.slice(0, n)) { o.dead = true; removeObj(o); state.cleared[k].push(o.id); state.yp[k] += o.yields.length; }
  },
  heightAt, walkable,
};
