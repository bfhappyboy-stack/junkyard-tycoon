// Low-poly primitive builders for junk, player, helpers and the station.
import * as THREE from '../vendor/three.module.min.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...opts }));
  }
  return matCache.get(key);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  sph: new THREE.IcosahedronGeometry(0.5, 1),
  ico: new THREE.IcosahedronGeometry(0.5, 0),
  torus: new THREE.TorusGeometry(0.4, 0.17, 6, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 7),
  dode: new THREE.DodecahedronGeometry(0.5, 0),
};
export const GEO = G;

function part(geo, color, sx, sy, sz, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = false;
  return m;
}

const BUILDERS = {
  bag: g => {
    const c = [0x2b2d33, 0x2f5d3a, 0x3b4a7a][Math.floor(Math.random() * 3)];
    g.add(part(G.sph, c, 0.62, 0.5, 0.55, 0, 0.25, 0, { roughness: 0.4 }));
    g.add(part(G.cone, c, 0.18, 0.2, 0.18, 0, 0.55, 0));
    g.add(part(G.box, 0xf2c94c, 0.22, 0.04, 0.05, 0, 0.65, 0));
  },
  can: g => {
    const c = [0xe63946, 0x2a9df4, 0x52b788, 0xf4a261][Math.floor(Math.random() * 4)];
    const m = part(G.cyl, c, 0.22, 0.38, 0.22, 0, 0.11, 0, { metalness: 0.5, roughness: 0.35 });
    m.rotation.z = Math.PI / 2; g.add(m);
    const t = part(G.cyl, 0xdddddd, 0.2, 0.04, 0.2, 0.2, 0.11, 0, { metalness: 0.7 }); t.rotation.z = Math.PI / 2; g.add(t);
  },
  bottle: g => {
    const c = [0x4caf50, 0x8d5524, 0x7fc8f8][Math.floor(Math.random() * 3)];
    const o = { roughness: 0.15, transparent: true, opacity: 0.85 };
    const b = part(G.cyl, c, 0.22, 0.45, 0.22, 0, 0.11, 0, o); b.rotation.z = Math.PI / 2; g.add(b);
    const n = part(G.cyl, c, 0.09, 0.22, 0.09, 0.32, 0.11, 0, o); n.rotation.z = Math.PI / 2; g.add(n);
  },
  box: g => {
    g.add(part(G.box, 0xc8955c, 0.6, 0.45, 0.5, 0, 0.225, 0));
    g.add(part(G.box, 0xa87642, 0.62, 0.05, 0.12, 0, 0.46, 0));
  },
  tyre: g => {
    const t = part(G.torus, 0x2a2a2e, 0.85, 0.85, 1.2, 0, 0.17, 0, { roughness: 0.9 });
    t.rotation.x = Math.PI / 2; g.add(t);
    g.add(part(G.cyl, 0x9aa0a6, 0.4, 0.12, 0.4, 0, 0.12, 0, { metalness: 0.6 }));
  },
  scrap: g => {
    g.add(part(G.box, 0x8d99ae, 0.7, 0.12, 0.35, 0, 0.08, 0, { metalness: 0.7, roughness: 0.4 }));
    const b = part(G.box, 0xb5651d, 0.5, 0.1, 0.25, 0.05, 0.2, 0.05, { metalness: 0.5 }); b.rotation.y = 0.8; g.add(b);
    const r = part(G.cyl6, 0x6c757d, 0.1, 0.8, 0.1, -0.1, 0.12, 0, { metalness: 0.8 }); r.rotation.z = 1.4; g.add(r);
  },
  tv: g => {
    g.add(part(G.box, 0x6d597a, 0.75, 0.6, 0.55, 0, 0.3, 0));
    g.add(part(G.box, 0x223344, 0.6, 0.45, 0.04, 0, 0.32, 0.28, { roughness: 0.2, emissive: 0x112233 }));
    const a = part(G.cyl6, 0x333333, 0.03, 0.4, 0.03, 0.12, 0.75, 0); a.rotation.z = 0.5; g.add(a);
    const a2 = part(G.cyl6, 0x333333, 0.03, 0.4, 0.03, -0.12, 0.75, 0); a2.rotation.z = -0.5; g.add(a2);
  },
  battery: g => {
    g.add(part(G.box, 0x1d3557, 0.6, 0.4, 0.4, 0, 0.2, 0));
    g.add(part(G.cyl, 0xe63946, 0.1, 0.1, 0.1, 0.18, 0.44, 0));
    g.add(part(G.cyl, 0x222222, 0.1, 0.1, 0.1, -0.18, 0.44, 0));
    g.add(part(G.box, 0xf1faee, 0.61, 0.08, 0.41, 0, 0.3, 0));
  },
  copper: g => {
    const t = part(G.torus, 0xd9822b, 0.9, 0.9, 1.4, 0, 0.2, 0, { metalness: 0.8, roughness: 0.3 });
    t.rotation.x = Math.PI / 2; g.add(t);
    const t2 = part(G.torus, 0xb86b1b, 0.6, 0.6, 1.2, 0, 0.42, 0, { metalness: 0.8, roughness: 0.3 });
    t2.rotation.x = Math.PI / 2; g.add(t2);
  },
  engine: g => {
    g.add(part(G.box, 0x495057, 0.9, 0.5, 0.6, 0, 0.25, 0, { metalness: 0.6, roughness: 0.4 }));
    for (let i = 0; i < 3; i++) g.add(part(G.cyl, 0x868e96, 0.18, 0.25, 0.18, -0.28 + i * 0.28, 0.6, 0, { metalness: 0.7 }));
    g.add(part(G.cyl, 0xf77f00, 0.3, 0.12, 0.3, 0.5, 0.25, 0));
  },
  board: g => {
    g.add(part(G.box, 0x2d6a4f, 0.7, 0.06, 0.5, 0, 0.04, 0));
    g.add(part(G.box, 0x111111, 0.2, 0.08, 0.2, 0.1, 0.1, 0.05));
    g.add(part(G.box, 0xffd166, 0.12, 0.06, 0.08, -0.2, 0.09, -0.12, { metalness: 0.8 }));
    g.add(part(G.box, 0x8ecae6, 0.1, 0.1, 0.25, -0.22, 0.1, 0.1));
  },
  laptop: g => {
    g.add(part(G.box, 0xadb5bd, 0.8, 0.06, 0.55, 0, 0.04, 0, { metalness: 0.5 }));
    const s = part(G.box, 0xadb5bd, 0.8, 0.5, 0.05, 0, 0.27, -0.27, { metalness: 0.5 }); s.rotation.x = -0.35; g.add(s);
    const sc = part(G.box, 0x4cc9f0, 0.7, 0.42, 0.01, 0, 0.27, -0.24, { emissive: 0x1a5a70 }); sc.rotation.x = -0.35; g.add(sc);
  },
  server: g => {
    g.add(part(G.box, 0x212529, 0.65, 1.1, 0.6, 0, 0.55, 0, { metalness: 0.4 }));
    for (let i = 0; i < 4; i++) g.add(part(G.box, i % 2 ? 0x06d6a0 : 0x4895ef, 0.5, 0.06, 0.02, 0, 0.25 + i * 0.22, 0.31, { emissive: i % 2 ? 0x06d6a0 : 0x4895ef, emissiveIntensity: 0.8 }));
  },
  watch: g => {
    const t = part(G.torus, 0xffc300, 0.55, 0.55, 0.6, 0, 0.1, 0, { metalness: 1, roughness: 0.2, emissive: 0x664400 });
    t.rotation.x = Math.PI / 2; g.add(t);
    g.add(part(G.cyl, 0xfff3b0, 0.32, 0.08, 0.32, 0, 0.12, 0, { metalness: 0.6, emissive: 0x554400 }));
  },
  hubcap: g => {
    g.add(part(G.cyl, 0xffd60a, 0.7, 0.1, 0.7, 0, 0.1, 0, { metalness: 1, roughness: 0.2, emissive: 0x665500 }));
    g.add(part(G.cone, 0xfff3b0, 0.25, 0.2, 0.25, 0, 0.25, 0, { metalness: 1, emissive: 0x665500 }));
  },
  goldbar: g => {
    const o = { metalness: 1, roughness: 0.25, emissive: 0x6b4f00 };
    g.add(part(G.box, 0xffc300, 0.6, 0.18, 0.3, 0, 0.09, 0, o));
    const b = part(G.box, 0xffd60a, 0.6, 0.18, 0.3, 0.05, 0.27, 0.02, o); b.rotation.y = 0.4; g.add(b);
  },
  ring: g => {
    const t = part(G.torus, 0xe0e0e0, 0.45, 0.45, 0.5, 0, 0.25, 0, { metalness: 1, roughness: 0.15 });
    g.add(t);
    g.add(part(G.ico, 0x9bf6ff, 0.28, 0.28, 0.28, 0, 0.5, 0, { emissive: 0x3a9ac9, roughness: 0.05, metalness: 0.3 }));
  },
  // ---- Shipwreck Beach
  drift: g => {
    const l = part(G.cyl6, 0xb89f7e, 0.26, 1.2, 0.26, 0, 0.13, 0, { roughness: 1 }); l.rotation.z = Math.PI / 2; l.rotation.y = 0.2; g.add(l);
    const br = part(G.cyl6, 0xa38a68, 0.1, 0.5, 0.1, 0.2, 0.25, 0.15, { roughness: 1 }); br.rotation.x = 1.0; br.rotation.z = 0.4; g.add(br);
  },
  buoy: g => {
    g.add(part(G.sph, 0xe63946, 0.62, 0.55, 0.62, 0, 0.27, 0, { roughness: 0.5 }));
    g.add(part(G.cyl, 0xffffff, 0.64, 0.14, 0.64, 0, 0.3, 0));
    g.add(part(G.cyl6, 0x555555, 0.05, 0.35, 0.05, 0, 0.65, 0, { metalness: 0.6 }));
    g.add(part(G.torus, 0x777777, 0.18, 0.18, 0.18, 0, 0.85, 0, { metalness: 0.7 }));
  },
  net: g => {
    g.add(part(G.dode, 0x3a7d6b, 0.95, 0.28, 0.8, 0, 0.12, 0, { roughness: 1 }));
    g.add(part(G.dode, 0x4f9a83, 0.5, 0.22, 0.5, 0.2, 0.25, -0.1, { roughness: 1 }));
    for (const [x, z] of [[-0.35, 0.25], [0.35, 0.2], [0, -0.35]]) g.add(part(G.sph, 0xff8c42, 0.16, 0.16, 0.16, x, 0.18, z));
  },
  motor: g => {
    g.add(part(G.box, 0x1d1d22, 0.45, 0.4, 0.55, 0, 0.55, 0, { roughness: 0.4, metalness: 0.3 }));
    g.add(part(G.box, 0xe63946, 0.47, 0.06, 0.57, 0, 0.45, 0));
    g.add(part(G.cyl6, 0x9aa0a6, 0.1, 0.5, 0.1, 0, 0.2, 0.05, { metalness: 0.7 }));
    const pr = part(G.box, 0xadb5bd, 0.06, 0.06, 0.45, 0, 0.06, 0.12, { metalness: 0.8 }); pr.rotation.x = 0.4; g.add(pr);
  },
  anchor: g => {
    const o = { metalness: 0.6, roughness: 0.5 };
    const sh = part(G.cyl6, 0x3d4a52, 0.14, 1.0, 0.14, 0, 0.08, 0, o); sh.rotation.x = Math.PI / 2; g.add(sh);
    const tr = part(G.torus, 0x3d4a52, 0.32, 0.32, 0.5, 0, 0.1, -0.55, o); tr.rotation.x = Math.PI / 2; g.add(tr);
    const cb = part(G.box, 0x3d4a52, 0.9, 0.1, 0.12, 0, 0.08, 0.48, o); g.add(cb);
    for (const x of [-0.45, 0.45]) { const t = part(G.cone, 0x2b343a, 0.16, 0.3, 0.16, x, 0.08, 0.36, o); t.rotation.x = -Math.PI / 2; g.add(t); }
    g.add(part(G.box, 0x8b5a2b, 0.7, 0.08, 0.08, 0, 0.1, -0.3));
  },
  cannon: g => {
    const b = part(G.cyl, 0x2b2d33, 0.32, 1.1, 0.32, 0, 0.36, 0, { metalness: 0.7, roughness: 0.35 }); b.rotation.x = Math.PI / 2 - 0.15; g.add(b);
    g.add(part(G.sph, 0x2b2d33, 0.34, 0.34, 0.34, 0, 0.33, -0.5, { metalness: 0.7 }));
    for (const x of [-0.22, 0.22]) { const w = part(G.cyl, 0x7f5539, 0.38, 0.08, 0.38, x, 0.19, -0.1); w.rotation.z = Math.PI / 2; g.add(w); }
    g.add(part(G.box, 0x8b5a2b, 0.36, 0.12, 0.6, 0, 0.2, -0.15));
  },
  coin: g => {
    const o = { metalness: 1, roughness: 0.2, emissive: 0x6b4f00 };
    g.add(part(G.cyl, 0xffc300, 0.5, 0.08, 0.5, 0, 0.06, 0, o));
    g.add(part(G.cyl, 0xffd60a, 0.48, 0.08, 0.48, 0.12, 0.14, 0.08, o));
    g.add(part(G.box, 0xfff3b0, 0.18, 0.02, 0.06, 0.12, 0.19, 0.08, o));
  },
  crown: g => {
    const o = { metalness: 1, roughness: 0.2, emissive: 0x6b4f00 };
    g.add(part(G.cyl, 0xffc300, 0.62, 0.28, 0.62, 0, 0.16, 0, o));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(part(G.cone, 0xffd60a, 0.14, 0.28, 0.14, Math.cos(a) * 0.26, 0.42, Math.sin(a) * 0.26, o)); }
    for (const [c, a] of [[0xe63946, 0], [0x4cc9f0, 2.1], [0x80ed99, 4.2]]) g.add(part(G.ico, c, 0.12, 0.12, 0.12, Math.cos(a) * 0.31, 0.17, Math.sin(a) * 0.31, { emissive: c, emissiveIntensity: 0.4 }));
  },
  toy: g => {
    const c = [0xff006e, 0x3a86ff, 0xffbe0b][Math.floor(Math.random() * 3)];
    g.add(part(G.sph, c, 0.42, 0.42, 0.42, 0, 0.22, 0));
    g.add(part(G.sph, c, 0.3, 0.3, 0.3, 0, 0.55, 0));
    g.add(part(G.sph, c, 0.12, 0.12, 0.12, 0.12, 0.7, 0)); g.add(part(G.sph, c, 0.12, 0.12, 0.12, -0.12, 0.7, 0));
  },
  radio: g => {
    g.add(part(G.box, 0x9c6644, 0.7, 0.42, 0.3, 0, 0.21, 0));
    g.add(part(G.cyl, 0x333333, 0.22, 0.05, 0.22, -0.16, 0.23, 0.16)); g.children.at(-1).rotation.x = Math.PI / 2;
    g.add(part(G.box, 0xe9c46a, 0.2, 0.12, 0.02, 0.17, 0.26, 0.16));
    const a = part(G.cyl6, 0xcccccc, 0.03, 0.5, 0.03, 0.25, 0.6, -0.05, { metalness: 0.8 }); a.rotation.z = -0.4; g.add(a);
  },
  litter: g => {
    g.add(part(G.sph, 0xf1faee, 0.6, 0.5, 0.55, 0, 0.25, 0, { roughness: 0.5 }));
    g.add(part(G.cone, 0xf1faee, 0.18, 0.2, 0.18, 0, 0.55, 0));
    g.add(part(G.box, 0x52b788, 0.22, 0.04, 0.05, 0, 0.65, 0));
  },
  micro: g => {
    g.add(part(G.box, 0xdee2e6, 0.75, 0.45, 0.5, 0, 0.23, 0));
    g.add(part(G.box, 0x212529, 0.45, 0.32, 0.02, -0.1, 0.24, 0.26));
    g.add(part(G.box, 0x495057, 0.12, 0.32, 0.02, 0.25, 0.24, 0.26));
  },
  pipe: g => {
    for (let i = 0; i < 3; i++) { const p = part(G.cyl, 0xd9822b, 0.12, 1.0, 0.12, 0, 0.07 + (i === 2 ? 0.12 : 0), -0.14 + i * 0.14 - (i === 2 ? 0.07 : 0), { metalness: 0.8, roughness: 0.3 }); p.rotation.z = Math.PI / 2; g.add(p); }
  },
  bike: g => {
    for (const x of [-0.42, 0.42]) { const w = part(G.torus, 0x222222, 0.7, 0.7, 0.5, x, 0.06, 0); w.rotation.x = Math.PI / 2; g.add(w); }
    const f = part(G.box, 0xe63946, 0.9, 0.06, 0.06, 0, 0.12, 0); g.add(f);
    const f2 = part(G.box, 0xe63946, 0.5, 0.06, 0.06, 0.05, 0.13, 0.12); f2.rotation.y = 0.6; g.add(f2);
  },
  fridge: g => {
    g.add(part(G.box, 0xf8f9fa, 0.8, 0.55, 1.4, 0, 0.28, 0));
    g.add(part(G.box, 0xadb5bd, 0.05, 0.05, 0.4, 0.3, 0.57, 0.3));
    g.add(part(G.box, 0xced4da, 0.82, 0.04, 0.02, 0, 0.56, -0.2));
  },
  wheel: g => {
    const t = part(G.torus, 0x2a2a2e, 0.85, 0.85, 1.3, 0, 0.17, 0, { roughness: 0.9 }); t.rotation.x = Math.PI / 2; g.add(t);
    g.add(part(G.cyl, 0xced4da, 0.45, 0.16, 0.45, 0, 0.15, 0, { metalness: 0.9, roughness: 0.2 }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const sp = part(G.box, 0xadb5bd, 0.06, 0.05, 0.3, Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12, { metalness: 0.9 }); sp.rotation.y = -a; g.add(sp); }
  },
  vase: g => {
    const o = { roughness: 0.3, emissive: 0x1a2a40 };
    g.add(part(G.sph, 0x3a86ff, 0.5, 0.6, 0.5, 0, 0.32, 0, o));
    g.add(part(G.cyl, 0x3a86ff, 0.2, 0.3, 0.2, 0, 0.7, 0, o));
    g.add(part(G.cyl, 0xf1faee, 0.52, 0.06, 0.52, 0, 0.32, 0, o));
  },
  guitar: g => {
    const o = { roughness: 0.35, emissive: 0x301a08 };
    g.add(part(G.cyl, 0xbc6c25, 0.55, 0.12, 0.6, 0, 0.07, 0.15, o));
    g.add(part(G.cyl, 0xbc6c25, 0.42, 0.12, 0.45, 0, 0.07, -0.25, o));
    g.add(part(G.box, 0x6f4518, 0.09, 0.05, 0.8, 0, 0.12, -0.75, o));
    g.add(part(G.cyl, 0x222222, 0.16, 0.13, 0.16, 0, 0.08, 0.1));
  },
  painting: g => {
    const o = { emissive: 0x3d2b00 };
    g.add(part(G.box, 0xd4a017, 0.95, 0.08, 0.75, 0, 0.05, 0, { metalness: 0.8, roughness: 0.3, ...o }));
    g.add(part(G.box, 0x2a9d8f, 0.78, 0.09, 0.58, 0, 0.06, 0));
    g.add(part(G.sph, 0xffd166, 0.18, 0.04, 0.18, 0.15, 0.1, -0.1, { emissive: 0x6a5000 }));
    g.add(part(G.cone, 0x264653, 0.35, 0.04, 0.3, -0.15, 0.1, 0.08));
  },
  // ---- The Summit (Phase 2)
  solar: g => {
    const f = part(G.box, 0xced4da, 0.9, 0.06, 0.6, 0, 0.1, 0, { metalness: 0.6 }); f.rotation.z = 0.12; g.add(f);
    const c = part(G.box, 0x1d3557, 0.84, 0.02, 0.54, 0, 0.14, 0, { roughness: 0.15, metalness: 0.4, emissive: 0x0b1a33 }); c.rotation.z = 0.12; g.add(c);
    for (let i = 0; i < 3; i++) { const l = part(G.box, 0x8ecae6, 0.01, 0.025, 0.54, -0.28 + i * 0.28, 0.15 + 0.03 * (1 - i), 0); l.rotation.z = 0.12; g.add(l); }
  },
  aircon: g => {
    g.add(part(G.box, 0xe9ecef, 0.8, 0.6, 0.45, 0, 0.3, 0, { roughness: 0.5 }));
    const fan = part(G.cyl, 0x495057, 0.42, 0.04, 0.42, -0.1, 0.3, 0.23, { metalness: 0.5 }); fan.rotation.x = Math.PI / 2; g.add(fan);
    for (let i = 0; i < 3; i++) g.add(part(G.box, 0xadb5bd, 0.04, 0.5, 0.02, 0.24 + i * 0.05, 0.3, 0.23));
  },
  beam: g => {
    const o = { metalness: 0.6, roughness: 0.55 };
    g.add(part(G.box, 0xc1121f, 1.3, 0.05, 0.3, 0, 0.03, 0, o));
    g.add(part(G.box, 0xc1121f, 1.3, 0.05, 0.3, 0, 0.3, 0, o));
    g.add(part(G.box, 0x9d0208, 1.3, 0.26, 0.05, 0, 0.165, 0, o));
  },
  transformer: g => {
    g.add(part(G.box, 0x6c757d, 0.7, 0.75, 0.6, 0, 0.375, 0, { metalness: 0.4 }));
    for (let i = 0; i < 4; i++) g.add(part(G.box, 0x495057, 0.05, 0.6, 0.62, -0.27 + i * 0.18, 0.36, 0));
    for (const x of [-0.18, 0, 0.18]) { g.add(part(G.cyl, 0xf1faee, 0.09, 0.22, 0.09, x, 0.86, 0, { roughness: 0.3 })); g.add(part(G.cyl, 0x8d99ae, 0.12, 0.03, 0.12, x, 0.92, 0, { metalness: 0.8 })); }
    g.add(part(G.box, 0xffd60a, 0.22, 0.16, 0.01, 0, 0.5, 0.305));
  },
  trophy: g => {
    const o = { metalness: 1, roughness: 0.2, emissive: 0x6b4f00 };
    g.add(part(G.box, 0x343a40, 0.34, 0.12, 0.34, 0, 0.06, 0));
    g.add(part(G.cyl6, 0xffc300, 0.08, 0.2, 0.08, 0, 0.22, 0, o));
    g.add(part(G.cyl, 0xffc300, 0.36, 0.3, 0.36, 0, 0.47, 0, o));
    for (const x of [-0.22, 0.22]) g.add(part(G.torus, 0xffc300, 0.22, 0.22, 0.2, x, 0.48, 0, o));
  },
  safe: g => {
    g.add(part(G.box, 0x2d6a4f, 0.7, 0.75, 0.65, 0, 0.375, 0, { metalness: 0.5, roughness: 0.4 }));
    g.add(part(G.box, 0x1b4332, 0.56, 0.6, 0.02, 0, 0.38, 0.33, { metalness: 0.5 }));
    const d = part(G.cyl, 0xffd60a, 0.2, 0.05, 0.2, 0, 0.42, 0.35, { metalness: 1, roughness: 0.2, emissive: 0x554400 }); d.rotation.x = Math.PI / 2; g.add(d);
    g.add(part(G.box, 0xdee2e6, 0.06, 0.2, 0.04, 0.2, 0.4, 0.35, { metalness: 0.9 }));
  },
  meteorite: g => {
    g.add(part(G.dode, 0x3c2f2f, 0.6, 0.48, 0.55, 0, 0.24, 0, { roughness: 0.9, metalness: 0.4 }));
    for (const [x, y, z] of [[0.18, 0.38, 0.15], [-0.2, 0.3, -0.12], [0.05, 0.45, -0.18]]) g.add(part(G.ico, 0xff7b00, 0.12, 0.12, 0.12, x, y, z, { emissive: 0xff5400, emissiveIntensity: 1 }));
  },
  rubble: g => {
    const c = [0x9a948a, 0x8a8278, 0xa8a196][Math.floor(Math.random() * 3)];
    g.add(part(G.cyl6, 0xd8d2c4, 0.5, 0.42, 0.45, 0, 0.21, 0, { roughness: 1 }));
    g.add(part(G.dode, c, 0.32, 0.26, 0.3, 0.08, 0.5, 0.02, { roughness: 1 }));
  },
  medwaste: g => {
    g.add(part(G.box, 0xffd60a, 0.42, 0.4, 0.42, 0, 0.2, 0, { roughness: 0.6 }));
    g.add(part(G.box, 0xe63946, 0.44, 0.08, 0.44, 0, 0.42, 0));
  },
  glasspane: g => {
    for (let i = 0; i < 3; i++) { const p = part(G.box, 0xbfe6ff, 0.75, 0.55, 0.03, 0, 0.29, -0.08 + i * 0.08, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.6 }); p.rotation.x = -0.25; g.add(p); }
  },
  printer: g => {
    g.add(part(G.box, 0xdee2e6, 0.7, 0.36, 0.55, 0, 0.18, 0));
    g.add(part(G.box, 0x495057, 0.5, 0.05, 0.3, 0, 0.38, 0.05));
    g.add(part(G.box, 0xffffff, 0.4, 0.02, 0.3, 0, 0.42, -0.2));
  },
  cylinder: g => {
    const c = [0xe63946, 0x3a86ff, 0x6a994e][Math.floor(Math.random() * 3)];
    const b = part(G.cyl, c, 0.36, 1.0, 0.36, 0, 0.19, 0, { metalness: 0.5, roughness: 0.4 }); b.rotation.z = Math.PI / 2; g.add(b);
    const v = part(G.cyl6, 0x9aa0a6, 0.12, 0.18, 0.12, 0.55, 0.19, 0, { metalness: 0.8 }); v.rotation.z = Math.PI / 2; g.add(v);
  },
  trucktyre: g => {
    const t = part(G.torus, 0x1f1f22, 1.35, 1.35, 1.9, 0, 0.3, 0, { roughness: 0.95 }); t.rotation.x = Math.PI / 2; g.add(t);
    g.add(part(G.cyl, 0x6c757d, 0.6, 0.2, 0.6, 0, 0.22, 0, { metalness: 0.6 }));
  },
  washer: g => {
    g.add(part(G.box, 0xf1faee, 0.85, 0.9, 0.8, 0, 0.45, 0));
    const d = part(G.cyl, 0x343a40, 0.5, 0.05, 0.5, 0, 0.45, 0.41, { roughness: 0.2 }); d.rotation.x = Math.PI / 2; g.add(d);
    g.add(part(G.box, 0x8c5a3c, 0.3, 0.2, 0.02, -0.25, 0.75, 0.41, { roughness: 1 }));
  },
  chain: g => {
    for (let i = 0; i < 5; i++) { const l = part(G.torus, 0x6c584c, 0.45, 0.6, 0.45, -0.6 + i * 0.3, 0.12, (i % 2) * 0.08, { metalness: 0.7, roughness: 0.6 }); l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); g.add(l); }
  },
  vending: g => {
    const c = [0xe63946, 0x3a86ff, 0xffb703][Math.floor(Math.random() * 3)];
    const b = part(G.box, c, 1.0, 0.75, 1.8, 0, 0.38, 0, { roughness: 0.6 }); g.add(b); // lying on its back
    g.add(part(G.box, 0x9ecae1, 0.62, 0.05, 1.2, -0.12, 0.77, -0.15, { roughness: 0.1 }));
  },
  generator: g => {
    g.add(part(G.box, 0xffb703, 1.3, 0.8, 0.9, 0, 0.5, 0, { metalness: 0.3 }));
    g.add(part(G.box, 0x343a40, 1.4, 0.12, 1.0, 0, 0.06, 0, { metalness: 0.6 }));
    g.add(part(G.cyl6, 0x495057, 0.12, 0.5, 0.12, 0.45, 1.1, 0.2, { metalness: 0.8 }));
  },
  jukebox: g => {
    g.add(part(G.box, 0x9d0208, 0.8, 1.1, 0.5, 0, 0.55, 0, { roughness: 0.3 }));
    g.add(part(G.cyl, 0xffd60a, 0.8, 0.5, 0.2, 0, 1.1, 0, { emissive: 0xffaa00, emissiveIntensity: 0.4 }));
  },
  keys: g => {
    g.add(part(G.torus, 0xffd60a, 0.45, 0.45, 0.4, 0, 0.1, 0, { metalness: 0.9, roughness: 0.2, emissive: 0x664400 }));
    for (const a of [0.3, -0.3]) { const k = part(G.box, 0xffd60a, 0.06, 0.04, 0.45, a * 0.6, 0.06, 0.3, { metalness: 0.9, roughness: 0.2 }); k.rotation.y = a; g.add(k); }
  },
  statue: g => {
    g.add(part(G.box, 0x6c584c, 0.6, 0.25, 0.6, 0, 0.12, 0));
    g.add(part(G.cyl, 0xb08d57, 0.3, 0.9, 0.3, 0, 0.7, 0, { metalness: 0.8, roughness: 0.35 }));
    g.add(part(G.sph, 0xb08d57, 0.3, 0.3, 0.3, 0, 1.3, 0, { metalness: 0.8, roughness: 0.35 }));
  },
  jewel: g => {
    g.add(part(G.ico, 0xff4d6d, 0.45, 0.5, 0.45, 0, 0.3, 0, { metalness: 0.3, roughness: 0.05, emissive: 0x7a0019, emissiveIntensity: 0.6 }));
  },
  goods: g => { // crafted product crate (colour set by caller)
    g.add(part(G.box, 0xc8955c, 0.5, 0.42, 0.5, 0, 0.21, 0));
    g.add(part(G.box, 0x8d5524, 0.52, 0.05, 0.1, 0, 0.43, 0));
  }
};

export function buildItem(type) {
  const g = new THREE.Group();
  (BUILDERS[type] || BUILDERS.bag)(g);
  return g;
}

// Dense Phase 3 junk: one merged, vertex-coloured mesh per item (1 draw call instead of 2-6).
// Geometry is cached per type and variant, so thousands of items share a handful of buffers.
const mergedCache = new Map();
const VC_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.08, flatShading: true });
export function buildItemFast(type, variant = 0) {
  return buildFast(type + ':' + variant, () => buildItem(type));
}
// Any multi-part builder → one cached, vertex-coloured geometry (the group's own rotation is baked in). Used for the dense
// Phase 3 junk and, since 2026-12-02 eve, the heavy objects there too (heaps, buses, slabs, containers, mounds, litter).
const fastUserData = new Map();
export function buildFast(key, build) {
  let geo = mergedCache.get(key);
  if (!geo) {
    const g = build(); g.updateMatrixWorld(true); fastUserData.set(key, { ...g.userData });
    const parts = []; g.traverse(c => { if (c.isMesh) parts.push(c); });
    let total = 0;
    const gs = parts.map(m => { const gg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); gg.applyMatrix4(m.matrixWorld); total += gg.attributes.position.count; return [gg, m.material.color]; });
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let o = 0;
    for (const [gg, c] of gs) {
      const n = gg.attributes.position.count;
      pos.set(gg.attributes.position.array, o * 3);
      if (gg.attributes.normal) nor.set(gg.attributes.normal.array, o * 3);
      for (let i = 0; i < n; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
      o += n; gg.dispose();
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    mergedCache.set(key, geo);
  }
  const m = new THREE.Mesh(geo, VC_MAT); Object.assign(m.userData, fastUserData.get(key) || {}); m.userData.instKey = key; return m;
}
export { VC_MAT, CONTAINER_COLS };

export function buildPlayer() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.add(part(G.cyl, 0x264653, 0.5, 0.55, 0.5, 0, 0.5, 0)); // legs/trousers
  const vest = part(G.cyl, 0xff7b00, 0.62, 0.6, 0.55, 0, 1.0, 0); body.add(vest); // hi-vis vest
  body.add(part(G.box, 0xf1faee, 0.64, 0.08, 0.57, 0, 1.05, 0, { emissive: 0x555555 })); // reflective strip
  body.add(part(G.sph, 0xf4c7a1, 0.5, 0.5, 0.5, 0, 1.55, 0)); // head
  const brim = part(G.cyl, 0xffd60a, 0.55, 0.12, 0.55, 0, 1.78, 0); body.add(brim); // hard hat brim
  const dome = part(G.sph, 0xffd60a, 0.46, 0.34, 0.46, 0, 1.82, 0); body.add(dome);
  body.add(part(G.box, 0x222222, 0.08, 0.08, 0.04, 0.1, 1.58, 0.24));
  body.add(part(G.box, 0x222222, 0.08, 0.08, 0.04, -0.1, 1.58, 0.24));
  const pack = new THREE.Group(); pack.position.set(0, 0.75, -0.36); body.add(pack);
  const packMesh = part(G.box, 0x2a9d8f, 0.55, 0.6, 0.3, 0, 0.3, 0); pack.add(packMesh);
  const fill = part(G.box, 0xe9c46a, 0.45, 1, 0.22, 0, 0, -0.06); fill.scale.y = 0.01; pack.add(fill);
  const armL = part(G.cyl, 0xff7b00, 0.16, 0.5, 0.16, 0.38, 1.0, 0); body.add(armL);
  const armR = part(G.cyl, 0xff7b00, 0.16, 0.5, 0.16, -0.38, 1.0, 0); body.add(armR);
  g.userData = { body, pack, fill, armL, armR, hat: [brim, dome], vest: [vest, armL, armR] };
  return g;
}

export function buildHelper() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.add(part(G.box, 0x4cc9f0, 0.6, 0.45, 0.6, 0, 0.5, 0, { metalness: 0.3, roughness: 0.4 }));
  body.add(part(G.box, 0x1b263b, 0.45, 0.18, 0.05, 0, 0.56, 0.31));
  body.add(part(G.sph, 0x80ffdb, 0.08, 0.08, 0.08, 0.1, 0.57, 0.34, { emissive: 0x80ffdb }));
  body.add(part(G.sph, 0x80ffdb, 0.08, 0.08, 0.08, -0.1, 0.57, 0.34, { emissive: 0x80ffdb }));
  body.add(part(G.cyl6, 0x333333, 0.03, 0.3, 0.03, 0, 0.85, 0));
  body.add(part(G.sph, 0xff006e, 0.12, 0.12, 0.12, 0, 1.02, 0, { emissive: 0xff006e }));
  const w = part(G.cyl, 0x222222, 0.3, 0.6, 0.3, 0, 0.18, 0); w.rotation.z = Math.PI / 2; body.add(w);
  g.userData = { body };
  return g;
}

export function buildStation() {
  const g = new THREE.Group();
  g.add(part(G.box, 0x2a9d8f, 3.2, 1.6, 2.2, 0, 0.8, -0.6));
  g.add(part(G.box, 0xf4f1de, 3.4, 0.25, 2.4, 0, 1.7, -0.6));
  g.add(part(G.box, 0x264653, 1.4, 0.9, 0.1, 0, 0.9, 0.52));
  const sign = part(G.torus, 0x80ed99, 0.9, 0.9, 0.5, 0, 2.6, -0.6, { emissive: 0x2d6a4f });
  g.add(sign); g.userData.sign = sign;
  for (const [x, c] of [[-1.15, 0x3a86ff], [1.15, 0xffbe0b]]) {
    g.add(part(G.cyl, c, 0.7, 1.0, 0.7, x, 0.5, 1.0));
    g.add(part(G.cyl, 0x222222, 0.74, 0.08, 0.74, x, 1.02, 1.0));
  }
  return g;
}

export function buildMound(color, r) {
  const m = new THREE.Mesh(G.dode, mat(color, { roughness: 0.95 }));
  m.scale.set(r * 2, r * 0.8, r * 1.8);
  m.position.y = r * 0.12;
  m.rotation.y = Math.random() * Math.PI;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Beached shipwreck landmark for Shipwreck Beach (decor + a round collider in main.js).
export function buildWreck() {
  const g = new THREE.Group();
  const wood = 0x8b5a2b, dark = 0x5e3b1c;
  const hull = part(G.box, wood, 3.2, 1.6, 7.5, 0, 0.6, 0); hull.rotation.z = 0.28; g.add(hull);
  const keel = part(G.box, dark, 2.2, 0.6, 7.2, 0.35, 0.05, 0); keel.rotation.z = 0.28; g.add(keel);
  const bow = part(G.cone, wood, 1.6, 2.4, 1.6, 0.1, 0.7, 4.7); bow.rotation.x = Math.PI / 2; bow.scale.set(3.2, 2.4, 1.6); g.add(bow);
  const deck = part(G.box, 0xa47148, 2.9, 0.12, 6.8, -0.2, 1.42, 0); deck.rotation.z = 0.28; g.add(deck);
  for (let i = 0; i < 4; i++) { const r = part(G.box, dark, 0.14, 0.9, 0.14, -1.25, 1.65, -2.6 + i * 1.6); r.rotation.z = 0.28; g.add(r); }
  const mast = part(G.cyl6, dark, 0.26, 5.2, 0.26, -0.7, 3.6, -0.6); mast.rotation.z = 0.55; g.add(mast);
  const yard = part(G.cyl6, dark, 0.14, 3.0, 0.14, -1.8, 5.2, -0.6); yard.rotation.x = Math.PI / 2; g.add(yard);
  const sail = part(G.box, 0xf1e9d2, 0.05, 1.9, 2.6, -1.75, 4.2, -0.4, { side: THREE.DoubleSide }); sail.rotation.z = 0.5; sail.rotation.y = 0.25; g.add(sail);
  const hole = part(G.box, 0x2b1a0c, 0.1, 0.8, 1.2, 1.62, 0.9, 1.2); hole.rotation.z = 0.28; g.add(hole);
  for (const [x, z, r] of [[2.6, -2.8, 0.3], [-2.4, 3.2, -0.5], [3.1, 2.4, 1.1]]) { const p = part(G.box, wood, 0.25, 0.12, 1.6, x, 0.08, z); p.rotation.y = r; g.add(p); }
  return g;
}
export function buildPalm(s) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const t = part(G.cyl6, 0x9c7a4f, 0.26 * s, 0.9 * s, 0.26 * s, i * 0.12 * s, (0.45 + i * 0.85) * s, 0); t.rotation.z = -0.12; g.add(t); }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const f = part(G.box, i % 2 ? 0x40916c : 0x52b788, 0.5 * s, 0.06 * s, 1.9 * s, 0.5 * s + Math.cos(a) * 0.9 * s, 3.45 * s, Math.sin(a) * 0.9 * s);
    f.rotation.y = -a + Math.PI / 2; f.rotation.x = 0.35; g.add(f);
  }
  g.add(part(G.sph, 0x6b4f2a, 0.3 * s, 0.3 * s, 0.3 * s, 0.5 * s, 3.3 * s, 0.15 * s));
  return g;
}

// ======================================================================= Phase 1 (yard) builders
export function buildPerson({ shirt = 0x3a86ff, legs = 0x264653, skin = 0xf4c7a1, hat = null, hair = 0x4a2c1a } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.add(part(G.cyl, legs, 0.46, 0.55, 0.46, 0, 0.5, 0));
  body.add(part(G.cyl, shirt, 0.58, 0.6, 0.52, 0, 1.0, 0));
  body.add(part(G.sph, skin, 0.48, 0.48, 0.48, 0, 1.52, 0));
  if (hat) { body.add(part(G.cyl, hat, 0.52, 0.12, 0.52, 0, 1.75, 0)); body.add(part(G.sph, hat, 0.44, 0.32, 0.44, 0, 1.79, 0)); }
  else body.add(part(G.sph, hair, 0.5, 0.26, 0.5, 0, 1.68, -0.02));
  body.add(part(G.box, 0x222222, 0.07, 0.07, 0.04, 0.1, 1.55, 0.23));
  body.add(part(G.box, 0x222222, 0.07, 0.07, 0.04, -0.1, 1.55, 0.23));
  const armL = part(G.cyl, shirt, 0.15, 0.5, 0.15, 0.36, 1.0, 0); body.add(armL);
  const armR = part(G.cyl, shirt, 0.15, 0.5, 0.15, -0.36, 1.0, 0); body.add(armR);
  const carry = new THREE.Group(); carry.position.set(0, 1.0, 0.45); body.add(carry);
  g.userData = { body, armL, armR, carry };
  return g;
}

export function buildMoundObj(color, seedType) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(G.dode, mat(color, { roughness: 1 }));
  m.scale.set(1.9, 0.75, 1.7); m.position.y = 0.12; m.rotation.y = Math.random() * 3; m.castShadow = true; m.receiveShadow = true; g.add(m);
  const peek = buildItem(seedType); peek.scale.setScalar(0.8); peek.position.set(0.2, 0.32, 0.1); peek.rotation.set(0.5, Math.random() * 3, 0.3); g.add(peek);
  return g;
}
export function buildLitter(color) {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CircleGeometry(1.25, 9), mat(color, { roughness: 1 }));
  d.rotation.x = -Math.PI / 2; d.position.y = 0.03; d.receiveShadow = true; g.add(d);
  const cols = [0xf1faee, 0xe63946, 0x3a86ff, 0xffd166, 0x8ecae6, 0x6c757d];
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * 6.28, r = Math.random() * 1.05;
    const b = part(G.box, cols[i % cols.length], 0.12 + Math.random() * 0.15, 0.05, 0.1 + Math.random() * 0.15, Math.cos(a) * r, 0.06, Math.sin(a) * r);
    b.rotation.y = Math.random() * 3; b.castShadow = false; g.add(b);
  }
  return g;
}
export function buildCarWreck() {
  const g = new THREE.Group();
  const c = [0x9d0208, 0x386641, 0x3d5a80, 0x6c584c][Math.floor(Math.random() * 4)];
  const rust = 0x8c5a3c;
  g.add(part(G.box, c, 1.7, 0.55, 3.4, 0, 0.5, 0, { roughness: 0.9 }));
  const cab = part(G.box, c, 1.5, 0.5, 1.6, 0, 0.98, -0.15, { roughness: 0.9 }); cab.rotation.x = 0.06; g.add(cab);
  g.add(part(G.box, 0x1b263b, 1.52, 0.3, 1.2, 0, 1.0, -0.15, { roughness: 0.3 }));
  g.add(part(G.box, rust, 1.0, 0.08, 1.2, 0.2, 0.79, 1.1));
  for (const [x, z] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1]]) { const w = part(G.cyl, 0x222222, 0.6, 0.3, 0.6, x, 0.28, z); w.rotation.z = Math.PI / 2; g.add(w); }
  g.rotation.z = 0.08; g.rotation.y = Math.random() * 6;
  return g;
}
export function buildBale() {
  const g = new THREE.Group();
  const cols = [0x6c757d, 0x8d99ae, 0x9c6644, 0x457b9d];
  g.add(part(G.box, cols[Math.floor(Math.random() * 4)], 1.5, 1.2, 1.5, 0, 0.6, 0, { roughness: 1 }));
  for (let i = 0; i < 6; i++) g.add(part(G.box, cols[i % 4], 0.3, 0.2, 0.05, -0.5 + (i % 3) * 0.5, 0.3 + Math.floor(i / 3) * 0.5, 0.76));
  for (const y of [0.35, 0.85]) g.add(part(G.box, 0x222222, 1.54, 0.05, 1.54, 0, y, 0, { metalness: 0.8 }));
  g.rotation.y = Math.random() * 6;
  return g;
}
export function buildBarrel() {
  const g = new THREE.Group();
  g.add(part(G.cyl, 0xffd60a, 0.75, 1.0, 0.75, 0, 0.5, 0, { metalness: 0.4, roughness: 0.5 }));
  for (const y of [0.25, 0.75]) g.add(part(G.cyl, 0x222222, 0.77, 0.06, 0.77, 0, y, 0));
  const ooze = new THREE.Mesh(new THREE.CircleGeometry(0.9, 8), mat(0x80ff72, { emissive: 0x38b000, emissiveIntensity: 0.6 }));
  ooze.rotation.x = -Math.PI / 2; ooze.position.set(0.4, 0.03, 0.3); g.add(ooze);
  g.add(part(G.box, 0x111111, 0.32, 0.28, 0.02, 0, 0.5, 0.38));
  return g;
}
export function buildTrashWall(width) {
  const g = new THREE.Group();
  const cols = [0x2b2d33, 0x2f5d3a, 0x3b4a7a, 0xc8955c, 0x6c757d];
  for (let i = 0; i < 46; i++) {
    const x = (Math.random() - 0.5) * width, y = Math.random() * 2.2, z = (Math.random() - 0.5) * 1.6;
    const sc = 0.5 + Math.random() * 0.6;
    const b = part(i % 3 ? G.sph : G.box, cols[i % cols.length], sc, sc * 0.8, sc, x, 0.25 + y * (1 - Math.abs(x) / width), z);
    b.rotation.y = Math.random() * 3; g.add(b);
  }
  return g;
}
export function buildPileup(width) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const c = buildCarWreck(); c.position.set(-width / 2 + 1.2 + i * (width - 2.4) / 3, i % 2 ? 1.1 : 0, (Math.random() - 0.5) * 0.8);
    c.rotation.set((Math.random() - 0.5) * 0.4, Math.PI / 2 + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4); g.add(c);
  }
  return g;
}
export function buildBeltSegment(len) {
  const g = new THREE.Group();
  g.add(part(G.box, 0x495057, 1.3, 0.12, len, 0, 0.42, 0, { metalness: 0.5, roughness: 0.4 }));
  const belt = part(G.box, 0x212529, 1.1, 0.06, len, 0, 0.5, 0, { roughness: 0.9 }); belt.castShadow = false; g.add(belt);
  for (const x of [-0.6, 0.6]) g.add(part(G.box, 0xffd60a, 0.08, 0.14, len, x, 0.52, 0));
  const n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i < n; i++) for (const x of [-0.5, 0.5]) g.add(part(G.box, 0x6c757d, 0.1, 0.42, 0.1, x, 0.21, -len / 2 + (i + 0.5) * len / n));
  return g;
}
export function buildHopper() {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.5, 0.9, 4, 1, true), mat(0x52b788, { side: THREE.DoubleSide }));
  f.position.y = 1.05; f.rotation.y = Math.PI / 4; f.castShadow = true; g.add(f);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) g.add(part(G.box, 0x2d6a4f, 0.12, 0.7, 0.12, x, 0.35, z));
  const sign = part(G.cone, 0x80ed99, 0.5, 0.7, 0.5, 0, 2.3, 0, { emissive: 0x2d6a4f }); sign.rotation.x = Math.PI; g.add(sign);
  g.userData.sign = sign;
  return g;
}
export function buildDepot() {
  const g = new THREE.Group();
  g.add(part(G.box, 0x2a9d8f, 6, 2.6, 3.6, 0, 1.3, 0));
  g.add(part(G.box, 0xf4f1de, 6.4, 0.3, 4.0, 0, 2.75, 0));
  g.add(part(G.box, 0x1b263b, 1.6, 1.2, 0.1, 0, 0.9, -1.81));
  const sign = part(G.torus, 0x80ed99, 1.0, 1.0, 0.6, 0, 3.8, 0, { emissive: 0x2d6a4f }); g.add(sign); g.userData.sign = sign;
  for (const [x, c] of [[-2.2, 0x3a86ff], [2.2, 0xffbe0b]]) g.add(part(G.cyl, c, 0.9, 1.3, 0.9, x, 0.65, -2.3));
  return g;
}
export function buildShop() {
  const g = new THREE.Group();
  const walls = part(G.box, 0xf4a261, 7, 3, 5.4, 0, 1.5, 0); walls.material = walls.material.clone(); g.add(walls); g.userData.walls = walls;
  const roof = part(G.cone, 0xe76f51, 5.6, 1.6, 5.6, 0, 3.8, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(7.4, 1.6, 6.4); g.add(roof);
  // own material so main.js can fade the hub roof while you stand under or behind it (2026-12-04)
  roof.material = roof.material.clone(); g.userData.roof = roof;
  g.add(part(G.box, 0x8ecae6, 2.2, 1.4, 0.08, -1.8, 1.5, 2.72, { roughness: 0.1, emissive: 0x1d3557, emissiveIntensity: 0.3 }));
  g.add(part(G.box, 0x6f4518, 1.3, 2.1, 0.08, 1.6, 1.05, 2.72));
  // awning stripes
  // (2026-12-05: own materials, listed in userData.front, so they fade with the roof and walls)
  const front = [];
  for (let i = 0; i < 6; i++) front.push(part(G.box, i % 2 ? 0xffffff : 0xe63946, 1.2, 0.08, 0.9, -3 + i * 1.2, 2.55, 3.05));
  // sign board
  front.push(part(G.box, 0x264653, 4.2, 0.8, 0.12, 0, 3.15, 2.8));
  for (const p of front) { p.material = p.material.clone(); g.add(p); }
  g.userData.front = front;
  // counter (outside, by the door)
  g.add(part(G.box, 0x9c6644, 2.4, 1.0, 0.8, 1.6, 0.5, 3.6));
  g.add(part(G.box, 0xdda15e, 2.5, 0.08, 0.9, 1.6, 1.03, 3.6));
  g.add(part(G.box, 0x333333, 0.4, 0.3, 0.3, 2.3, 1.22, 3.6));
  // shelves (outside display rack) - stock boxes are added in main.js
  const rack = new THREE.Group(); rack.position.set(-2.3, 0, 3.4); g.add(rack);
  for (const y of [0.4, 1.0, 1.6]) rack.add(part(G.box, 0x8d5524, 2.4, 0.08, 0.7, 0, y, 0));
  for (const x of [-1.15, 1.15]) rack.add(part(G.box, 0x6f4518, 0.1, 1.8, 0.7, x, 0.9, 0));
  g.userData.rack = rack;
  return g;
}
export function buildMachine(color) {
  const g = new THREE.Group();
  g.add(part(G.box, color, 2.0, 1.6, 2.0, 0, 0.8, 0, { roughness: 0.5, metalness: 0.3 }));
  g.add(part(G.box, 0x343a40, 2.1, 0.2, 2.1, 0, 1.7, 0));
  g.add(part(G.cyl, 0x6c757d, 0.35, 1.2, 0.35, 0.55, 2.3, -0.5, { metalness: 0.6 }));
  const light = part(G.sph, 0x80ed99, 0.25, 0.25, 0.25, -0.6, 1.95, 0.6, { emissive: 0x80ed99, emissiveIntensity: 0.3 }); g.add(light);
  const gear = part(G.torus, 0xffd60a, 0.6, 0.6, 0.6, 0, 1.0, 1.02, { metalness: 0.7 }); g.add(gear);
  g.userData = { light, gear };
  return g;
}
// Summit-tier precious-metal refinery: the machine body plus a glowing crucible, a chimney and gold ingots
export function buildRefinery(color) {
  const g = buildMachine(color);
  g.add(part(G.cyl, 0x495057, 0.5, 2.6, 0.5, -0.55, 2.9, -0.55, { metalness: 0.6 }));
  g.add(part(G.cyl, 0x212529, 0.62, 0.2, 0.62, -0.55, 4.25, -0.55));
  const crucible = part(G.sph, 0xff9f1c, 0.7, 0.45, 0.7, 0.35, 1.95, 0.25, { emissive: 0xff7b00, emissiveIntensity: 0.9 }); g.add(crucible);
  for (const [x, z] of [[-0.75, 1.15], [-0.25, 1.15], [0.25, 1.15]]) g.add(part(G.box, 0xffd60a, 0.38, 0.16, 0.22, x, 0.1, z, { metalness: 0.9, roughness: 0.25 }));
  g.userData.crucible = crucible;
  return g;
}
export function buildStationPad() {
  const g = new THREE.Group();
  const p = part(G.box, 0xdee2e6, 2.2, 0.08, 2.2, 0, 0.04, 0); p.castShadow = false; p.receiveShadow = true; g.add(p);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(part(G.box, 0xffd60a, 0.25, 0.1, 0.25, x, 0.08, z));
  return g;
}
export function buildGovGate(width, locked = true) {
  const g = new THREE.Group();
  for (const x of [-width / 2, width / 2]) g.add(part(G.box, 0x343a40, 0.35, 2.4, 0.35, x, 1.2, 0));
  const bar = new THREE.Group(); bar.position.set(-width / 2, 1.3, 0); g.add(bar);
  const n = 6;
  for (let i = 0; i < n; i++) bar.add(part(G.box, i % 2 ? 0xffffff : 0xe63946, width / n, 0.22, 0.18, (i + 0.5) * width / n, 0, 0));
  g.add(part(G.box, 0x1d3557, 1.6, 1.0, 0.1, width / 2 + 1.1, 1.6, 0));
  g.userData.bar = bar;
  return g;
}
export function buildExcavator() {
  const g = new THREE.Group();
  g.add(part(G.box, 0x343a40, 1.4, 0.35, 1.8, 0, 0.2, 0));
  const top = new THREE.Group(); top.position.y = 0.4; g.add(top);
  top.add(part(G.box, 0xffb703, 1.3, 0.8, 1.3, 0, 0.45, 0.1));
  top.add(part(G.box, 0x8ecae6, 0.7, 0.5, 0.05, -0.2, 0.65, 0.76, { roughness: 0.1 }));
  const arm = new THREE.Group(); arm.position.set(0.3, 0.6, 0.6); top.add(arm);
  const a1 = part(G.box, 0xffb703, 0.2, 0.2, 1.4, 0, 0.35, 0.6); a1.rotation.x = -0.5; arm.add(a1);
  const a2 = part(G.box, 0xffb703, 0.18, 0.18, 1.0, 0, 0.5, 1.45); a2.rotation.x = 0.6; arm.add(a2);
  arm.add(part(G.box, 0x495057, 0.5, 0.3, 0.35, 0, 0.0, 1.8));
  g.userData = { arm, top };
  return g;
}
export function buildShovel() {
  const g = new THREE.Group();
  g.add(part(G.cyl6, 0x9c6644, 0.06, 1.1, 0.06, 0, 0, 0));
  g.add(part(G.box, 0xadb5bd, 0.32, 0.4, 0.04, 0, -0.65, 0, { metalness: 0.8 }));
  return g;
}
export function buildVacPack() {
  const g = new THREE.Group();
  g.add(part(G.cyl, 0xe63946, 0.42, 0.7, 0.42, 0, 0, 0));
  g.add(part(G.cyl, 0xadb5bd, 0.44, 0.08, 0.44, 0, 0.36, 0, { metalness: 0.8 }));
  const hose = part(G.cyl6, 0x343a40, 0.1, 0.9, 0.1, 0.35, -0.1, 0.35); hose.rotation.x = 0.9; g.add(hose);
  return g;
}
export function buildHazmat() {
  const g = new THREE.Group();
  g.add(part(G.sph, 0xffd60a, 0.62, 0.6, 0.62, 0, 0, 0, { roughness: 0.4 }));
  g.add(part(G.box, 0x8ecae6, 0.4, 0.2, 0.1, 0, 0.03, 0.28, { roughness: 0.1 }));
  return g;
}
export function buildJunkMountain() {
  const g = new THREE.Group();
  const cols = [0x6c757d, 0x5e5658, 0x7d6b5d, 0x495057];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(G.dode, mat(cols[i % 4], { roughness: 1 }));
    const r = 6 + Math.random() * 8;
    m.scale.set(r * 2, r * 1.3, r * 1.6); m.position.set(-30 + i * 7.5, r * 0.3, -Math.random() * 14); m.rotation.y = Math.random() * 3;
    g.add(m);
  }
  return g;
}

// ---- The Summit (Phase 2): heavy objects for the crane magnet, and the ramp blocker
const CONTAINER_COLS = [0xe76f51, 0x2a9d8f, 0x3a86ff, 0xf4a261, 0x6a4c93, 0xc1121f];
export function buildContainer(seed = 0) {
  const g = new THREE.Group();
  const c = CONTAINER_COLS[(typeof seed === 'number' ? seed : 0) % CONTAINER_COLS.length];
  g.add(part(G.box, c, 2.0, 1.55, 3.6, 0, 0.78, 0, { roughness: 0.8, metalness: 0.3 }));
  for (let i = 0; i < 9; i++) g.add(part(G.box, c, 0.06, 1.4, 0.12, 1.02, 0.78, -1.6 + i * 0.4, { roughness: 0.8, metalness: 0.3 }));
  for (let i = 0; i < 9; i++) g.add(part(G.box, c, 0.06, 1.4, 0.12, -1.02, 0.78, -1.6 + i * 0.4, { roughness: 0.8, metalness: 0.3 }));
  g.add(part(G.box, new THREE.Color(c).multiplyScalar(0.75).getHex(), 2.04, 0.1, 3.64, 0, 1.57, 0, { metalness: 0.4 }));
  g.add(part(G.box, 0x343a40, 2.04, 0.12, 3.64, 0, 0.06, 0, { metalness: 0.5 }));
  for (const x of [-0.35, 0.35]) g.add(part(G.box, 0xadb5bd, 0.05, 1.3, 0.05, x, 0.78, 1.82, { metalness: 0.9 }));
  g.add(part(G.box, 0x8c5a3c, 0.9, 0.5, 0.02, 0.3, 1.1, 1.81, { roughness: 1 })); // rust patch
  g.userData.color = c;
  return g;
}
export function buildBeamStack() {
  const g = new THREE.Group();
  const o = { metalness: 0.6, roughness: 0.55 };
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
    const y = 0.17 + row * 0.33, x = -0.36 + i * 0.36 + row * 0.18;
    const c = row % 2 ? 0x9d0208 : 0xc1121f;
    const b = new THREE.Group(); b.position.set(x, y, 0); b.rotation.y = (row - 1) * 0.08;
    b.add(part(G.box, c, 0.3, 0.04, 2.3, 0, -0.14, 0, o)); b.add(part(G.box, c, 0.3, 0.04, 2.3, 0, 0.14, 0, o)); b.add(part(G.box, c, 0.05, 0.26, 2.3, 0, 0, 0, o));
    g.add(b);
  }
  for (const z of [-0.8, 0.8]) g.add(part(G.box, 0x6c584c, 1.3, 0.08, 0.15, 0, 0.02, z));
  g.rotation.y = Math.random() * 6;
  return g;
}
export function buildFallenCrane(width) {
  const g = new THREE.Group();
  const y = 0xffb703, o = { metalness: 0.4, roughness: 0.6 };
  // lattice boom lying diagonally across the ramp
  const boom = new THREE.Group(); boom.rotation.set(0, 0.25, 0.18); boom.position.set(0, 0.7, 0); g.add(boom);
  const L = width + 3;
  for (const [yy, zz] of [[0.35, 0.35], [0.35, -0.35], [-0.35, 0.35], [-0.35, -0.35]]) boom.add(part(G.box, y, L, 0.1, 0.1, 0, yy, zz, o));
  for (let i = 0; i <= 12; i++) { const d = part(G.box, y, 0.07, 0.95, 0.07, -L / 2 + i * L / 12, 0, 0.35, o); d.rotation.z = i % 2 ? 0.6 : -0.6; boom.add(d); const d2 = d.clone(); d2.position.z = -0.35; boom.add(d2); }
  // cab on its side
  const cab = part(G.box, y, 1.6, 1.3, 1.5, -width / 2 - 0.4, 0.75, 0.9, o); cab.rotation.z = 1.3; g.add(cab);
  g.add(part(G.box, 0x8ecae6, 0.05, 0.6, 0.8, -width / 2 + 0.25, 0.95, 0.9, { roughness: 0.1 }));
  // hook block + junk caught under it
  g.add(part(G.box, 0x343a40, 0.5, 0.6, 0.4, width / 2 + 0.6, 0.3, -0.6, { metalness: 0.7 }));
  for (let i = 0; i < 10; i++) { const b = part(i % 2 ? G.box : G.dode, [0x6c757d, 0x8d99ae, 0x5e5658][i % 3], 0.7, 0.5, 0.7, (Math.random() - 0.5) * width, 0.25, (Math.random() - 0.5) * 1.6); b.rotation.y = Math.random() * 3; g.add(b); }
  return g;
}
export function buildMagnetCrane() {
  const g = new THREE.Group();
  const y = 0xe63946;
  g.add(part(G.box, 0x343a40, 1.6, 0.4, 2.0, 0, 0.25, 0));
  for (const x of [-0.85, 0.85]) for (const z of [-0.65, 0.65]) { const w = part(G.cyl, 0x111111, 0.55, 0.3, 0.55, x, 0.28, z); w.rotation.z = Math.PI / 2; g.add(w); }
  g.add(part(G.box, y, 1.2, 0.85, 1.0, 0, 0.88, -0.4, { roughness: 0.5 }));
  g.add(part(G.box, 0x8ecae6, 0.9, 0.45, 0.05, 0, 1.0, 0.11, { roughness: 0.1 }));
  const boom = new THREE.Group(); boom.position.set(0, 1.2, 0.2); g.add(boom);
  boom.add(part(G.box, 0xffd60a, 0.24, 0.24, 3.0, 0, 0, 1.5, { metalness: 0.3 }));
  const tip = new THREE.Group(); tip.position.set(0, 0, 3.0); boom.add(tip);
  const hang = new THREE.Group(); tip.add(hang);
  const cable = part(G.cyl6, 0x212529, 0.04, 1, 0.04, 0, -0.5, 0); hang.add(cable);
  const disk = new THREE.Group(); hang.add(disk);
  disk.add(part(G.cyl, 0x495057, 0.9, 0.2, 0.9, 0, -0.1, 0, { metalness: 0.8, roughness: 0.3 }));
  disk.add(part(G.cyl, 0xff6b6b, 0.5, 0.06, 0.5, 0, 0.03, 0, { emissive: 0xff2222, emissiveIntensity: 0.6 }));
  // level() keeps the magnet hanging straight down whatever the boom angle
  g.userData = { boom, cable, disk, hang, tip, level: () => { hang.rotation.x = -boom.rotation.x; } };
  return g;
}

// Branch shop on the RIGHT of each terrace. Front of the building is +z; main.js
// rotates it -90° so the till faces west, into the yard.
export function buildKiosk() {
  const g = new THREE.Group();
  // painted pad
  const pad = part(G.box, 0x6d4c41, 5.2, 0.08, 6.2, 0, 0.03, 0.2); pad.castShadow = false; pad.receiveShadow = true; g.add(pad);
  g.add(part(G.box, 0xe9c46a, 3.6, 2.4, 2.8, 0, 1.2, 0));
  const roof = part(G.cone, 0xe76f51, 3.2, 1.1, 3.2, 0, 2.85, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(4.2, 1.1, 3.6); g.add(roof);
  // window
  g.add(part(G.box, 0x8ecae6, 1.4, 0.9, 0.08, -0.7, 1.45, 1.42, { roughness: 0.1, emissive: 0x1d3557, emissiveIntensity: 0.25 }));
  // striped awning over the counter
  for (let i = 0; i < 5; i++) g.add(part(G.box, i % 2 ? 0xffffff : 0xe63946, 0.72, 0.07, 0.7, -1.5 + i * 0.75, 2.15, 1.75));
  // sign
  g.add(part(G.box, 0x264653, 2.6, 0.55, 0.1, 0, 2.5, 1.5));
  // counter (front, +z)
  g.add(part(G.box, 0x9c6644, 2.2, 0.9, 0.7, 0.2, 0.45, 1.85));
  g.add(part(G.box, 0xdda15e, 2.3, 0.07, 0.8, 0.2, 0.93, 1.85));
  g.add(part(G.box, 0x333333, 0.32, 0.22, 0.28, 0.9, 1.1, 1.85));
  // mini rack under the window
  const rack = new THREE.Group(); rack.position.set(-0.9, 0, 1.7); g.add(rack);
  for (const y of [0.35, 0.75]) rack.add(part(G.box, 0x8d5524, 1.4, 0.06, 0.45, 0, y, 0));
  g.userData.rack = rack;
  return g;
}

// Left-side wayside camp: a stall the hire / trade characters stand around.
export function buildWayside() {
  const g = new THREE.Group();
  const rug = part(G.box, 0x6a4c3b, 4.4, 0.06, 5.6, 0, 0.03, 0); rug.castShadow = false; rug.receiveShadow = true; g.add(rug);
  // striped stall awning
  g.add(part(G.cyl6, 0x6f4518, 0.12, 1.8, 0.12, -1.3, 0.9, -1.1));
  g.add(part(G.cyl6, 0x6f4518, 0.12, 1.8, 0.12, 1.3, 0.9, -1.1));
  g.add(part(G.cyl6, 0x6f4518, 0.12, 1.8, 0.12, -1.3, 0.9, 1.1));
  g.add(part(G.cyl6, 0x6f4518, 0.12, 1.8, 0.12, 1.3, 0.9, 1.1));
  for (let i = 0; i < 6; i++) g.add(part(G.box, i % 2 ? 0xffd60a : 0x264653, 0.55, 0.08, 2.6, -1.5 + i * 0.6, 1.85, 0));
  // crates, barrel, signboard
  g.add(part(G.box, 0xc8955c, 0.7, 0.5, 0.6, -1.1, 0.28, 0.9));
  g.add(part(G.box, 0xa87642, 0.55, 0.4, 0.5, -0.7, 0.22, 1.15));
  g.add(part(G.cyl, 0x6c584c, 0.45, 0.7, 0.45, 1.15, 0.38, 0.7));
  g.add(part(G.cyl, 0xe76f51, 0.22, 0.18, 0.22, 1.15, 0.82, 0.7, { emissive: 0xe76f51, emissiveIntensity: 0.4 }));
  g.add(part(G.box, 0x3d405b, 1.1, 0.7, 0.08, 0, 1.15, -1.35));
  g.add(part(G.box, 0x6f4518, 0.1, 1.2, 0.1, -0.5, 0.6, -1.35));
  g.add(part(G.box, 0x6f4518, 0.1, 1.2, 0.1, 0.5, 0.6, -1.35));
  return g;
}

// ---- Phase 3 big objects and walls
export function buildSlab() {
  const g = new THREE.Group();
  const c = 0xb5b0a5;
  const a = part(G.box, c, 2.0, 0.35, 1.5, 0, 0.3, 0, { roughness: 1 }); a.rotation.z = 0.18; g.add(a);
  const b = part(G.box, 0xa39e93, 1.4, 0.3, 1.1, 0.3, 0.68, 0.1, { roughness: 1 }); b.rotation.set(0.1, 0.5, -0.2); g.add(b);
  for (const x of [-0.6, 0.1, 0.7]) { const r = part(G.cyl6, 0x8c5a3c, 0.05, 0.9, 0.05, x, 0.6, 0.6, { metalness: 0.7 }); r.rotation.x = 0.9; g.add(r); }
  return g;
}
export function buildJunkHeap(tint = 0x6c757d) {
  const g = new THREE.Group();
  const cols = [tint, 0x2f5d3a, 0x3b4a7a, 0xc8955c, 0x9d0208, 0xf1faee];
  g.add(part(G.dode, tint, 3.0, 1.5, 2.8, 0, 0.55, 0, { roughness: 1 }));
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * 6.28, r = Math.random() * 1.3, sc = 0.35 + Math.random() * 0.45;
    const b = part(i % 2 ? G.box : G.sph, cols[i % cols.length], sc, sc * 0.8, sc, Math.cos(a) * r, 0.7 + (1.4 - r) * 0.55, Math.sin(a) * r);
    b.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(b);
  }
  return g;
}
export function buildBusHulk(ci) {
  const g = new THREE.Group();
  const c = [0xffb703, 0x8d99ae, 0x3d5a80][ci != null ? ci % 3 : Math.floor(Math.random() * 3)], rust = 0x8c5a3c;
  g.add(part(G.box, c, 2.1, 1.5, 5.2, 0, 0.95, 0, { roughness: 0.9 }));
  for (let i = 0; i < 6; i++) for (const x of [-1.06, 1.06]) g.add(part(G.box, 0x1b263b, 0.04, 0.5, 0.6, x, 1.3, -2.0 + i * 0.8, { roughness: 0.3 }));
  g.add(part(G.box, rust, 1.6, 0.1, 2.2, 0.1, 1.72, 0.6));
  g.add(part(G.box, 0x222222, 2.0, 0.2, 5.0, 0, 0.2, 0));
  for (const z of [-1.7, 1.7]) for (const x of [-1.05, 1.05]) { const w = part(G.cyl, 0x222222, 0.8, 0.35, 0.8, x, 0.38, z); w.rotation.z = Math.PI / 2; g.add(w); }
  g.rotation.z = 0.05;
  return g;
}
// Quarantine Barrier: concrete jersey blocks + fence + hazard signs
export function buildBarrier(width) {
  const g = new THREE.Group();
  const n = Math.ceil(width / 1.7);
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + (i + 0.5) * width / n;
    g.add(part(G.box, 0xced4da, width / n - 0.08, 1.1, 0.9, x, 0.55, 0, { roughness: 1 }));
    g.add(part(G.box, 0xced4da, width / n - 0.08, 0.9, 0.7, x, 1.5, 0.05, { roughness: 1 }));
    g.add(part(G.box, i % 2 ? 0xe63946 : 0xffffff, width / n - 0.1, 0.22, 0.02, x, 1.1, 0.46));
  }
  for (let i = 0; i <= 4; i++) g.add(part(G.cyl6, 0x6c757d, 0.06, 1.4, 0.06, -width / 2 + i * width / 4, 2.6, 0, { metalness: 0.8 }));
  g.add(part(G.box, 0x9aa0a6, width, 1.2, 0.03, 0, 2.6, 0, { metalness: 0.6, transparent: true, opacity: 0.5 }));
  g.add(part(G.box, 0xffd60a, 0.9, 0.9, 0.04, 0, 1.6, 0.47, { emissive: 0x332200 }));
  return g;
}
// Junk Landslide: a huge slumped heap across the ramp foot
export function buildLandslide(width) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const h = buildJunkHeap([0x6c757d, 0x7d6b5d, 0x5e5658][i]); h.position.set(-width / 3 + i * width / 3, 0, (i % 2) * 0.4); h.scale.set(1.1, 1.3 + (i % 2) * 0.3, 0.8); g.add(h); }
  return g;
}
// Scrap Barricade: crossed girders, a bus hulk and chains
export function buildBarricade(width) {
  const g = new THREE.Group();
  const bus = buildBusHulk(); bus.rotation.set(0, Math.PI / 2, 0.08); bus.position.set(0, 0, 0); bus.scale.setScalar(Math.min(1.4, width / 5.2)); g.add(bus);
  for (let i = 0; i < 6; i++) { const b = part(G.box, 0x8c5a3c, 0.25, 0.35, 3.2, -width / 2 + 0.6 + i * (width - 1.2) / 5, 1.1, 0.9, { metalness: 0.6 }); b.rotation.set(0.6, i % 2 ? 0.6 : -0.6, 0); g.add(b); }
  g.add(part(G.box, 0xffd60a, width, 0.15, 0.05, 0, 2.6, 1.0));
  return g;
}

// ---- Mini-game spots: five kinds of broken machines / junk-yard curiosities. Each has a glow ring + a bobbing beacon
// (hidden until the player is close) so a spot reads as "something you can play" without looking like loose junk.
export function buildSpot(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const rust = 0x8c5a3c;
  if (kind === 'arcade') {
    body.add(part(G.box, 0x5a189a, 0.95, 1.7, 0.85, 0, 0.85, 0, { roughness: 0.7 }));
    body.add(part(G.box, 0x240046, 0.7, 0.5, 0.06, 0, 1.25, 0.44, {}));
    body.add(part(G.box, 0x4cc9f0, 0.62, 0.42, 0.04, 0, 1.25, 0.46, { emissive: 0x168aad, emissiveIntensity: 0.7 }));
    const panel = part(G.box, 0x3c096c, 0.9, 0.12, 0.5, 0, 0.82, 0.55); panel.rotation.x = -0.25; body.add(panel);
    body.add(part(G.cyl, 0xe63946, 0.1, 0.3, 0.1, -0.2, 0.98, 0.58));
    for (const [x, c] of [[0.05, 0xffd60a], [0.22, 0x80ed99], [0.38, 0xff6b6b]]) body.add(part(G.cyl, c, 0.13, 0.05, 0.13, x * 0.9, 0.93, 0.6));
    body.add(part(G.box, rust, 0.5, 0.1, 0.04, 0.2, 1.62, 0.43));
    body.rotation.z = 0.07; body.rotation.y = 0.0;
  } else if (kind === 'slot') {
    body.add(part(G.box, 0xb5179e, 0.95, 1.55, 0.75, 0, 0.78, 0, { roughness: 0.6, metalness: 0.2 }));
    body.add(part(G.box, 0x240046, 0.72, 0.42, 0.06, 0, 1.1, 0.39));
    for (let i = 0; i < 3; i++) body.add(part(G.box, 0xfff3b0, 0.2, 0.34, 0.05, -0.23 + i * 0.23, 1.1, 0.42, { emissive: 0xffd60a, emissiveIntensity: 0.25 }));
    body.add(part(G.cyl, 0xced4da, 0.05, 0.7, 0.05, 0.56, 1.0, 0));
    body.add(part(G.sph, 0xe63946, 0.2, 0.2, 0.2, 0.56, 1.4, 0));
    body.add(part(G.box, 0xffd60a, 0.7, 0.16, 0.05, 0, 1.45, 0.4, { emissive: 0xffb703, emissiveIntensity: 0.4 }));
    body.add(part(G.box, rust, 0.4, 0.2, 0.04, -0.2, 0.4, 0.39));
    body.rotation.z = -0.05;
  } else if (kind === 'toolbox') {
    body.add(part(G.box, 0xd62828, 1.4, 0.6, 0.75, 0, 0.3, 0, { metalness: 0.5, roughness: 0.55 }));
    body.add(part(G.box, 0xb51d1d, 1.45, 0.18, 0.8, 0, 0.68, 0, { metalness: 0.5 }));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 12, Math.PI), mat(0x343a40, { metalness: 0.8 })); h.position.set(0, 0.76, 0); body.add(h);
    body.add(part(G.box, 0xffd60a, 0.22, 0.26, 0.08, 0, 0.5, 0.4, { metalness: 0.7 }));
    body.add(part(G.box, rust, 0.5, 0.2, 0.04, 0.4, 0.3, 0.39));
    body.rotation.y = 0.0;
  } else if (kind === 'pinball') {
    for (const [x, z] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 0.8], [0.45, 0.8]]) body.add(part(G.box, 0x6c757d, 0.1, 0.7, 0.1, x, 0.35, z));
    const table = new THREE.Group(); table.position.y = 0.85; table.rotation.x = -0.22; body.add(table);
    table.add(part(G.box, 0x1d3557, 1.1, 0.16, 1.9, 0, 0, 0, { roughness: 0.6 }));
    table.add(part(G.box, 0x48cae4, 0.9, 0.04, 1.6, 0, 0.1, 0, { emissive: 0x0077b6, emissiveIntensity: 0.45, transparent: true, opacity: 0.8 }));
    table.add(part(G.box, 0x3a0ca3, 1.1, 0.7, 0.14, 0, 0.35, -0.95));
    table.add(part(G.cyl, 0xe63946, 0.22, 0.08, 0.22, -0.18, 0.15, -0.35));
    table.add(part(G.cyl, 0xffd60a, 0.22, 0.08, 0.22, 0.2, 0.15, -0.55));
    table.add(part(G.sph, 0xced4da, 0.14, 0.14, 0.14, 0.05, 0.2, 0.2, { metalness: 0.9 }));
    body.rotation.y = 0.0;
  } else { // tyres
    for (let i = 0; i < 4; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.2, 7, 14), mat(i % 2 ? 0x1b1b1f : 0x2b2d33, { roughness: 0.95 }));
      t.rotation.x = Math.PI / 2; t.position.set(Math.sin(i * 1.7) * 0.05, 0.2 + i * 0.36, Math.cos(i * 1.3) * 0.05); body.add(t);
    }
    const tgt = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.34, 18), new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide }));
    tgt.rotation.x = -Math.PI / 2; tgt.position.y = 1.6; body.add(tgt);
    const tgt2 = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    tgt2.rotation.x = -Math.PI / 2; tgt2.position.y = 1.61; body.add(tgt2);
  }
  g.userData.body = body;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 28), new THREE.MeshBasicMaterial({ color: 0x80ed99, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring);
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  beacon.position.y = 2.5; beacon.visible = false; g.add(beacon);
  g.userData.ring = ring; g.userData.beacon = beacon;
  g.traverse(c => { if (c.isMesh && c !== ring && c !== beacon) c.castShadow = true; });
  return g;
}

// 2026-12-06: 🏁 Certified Clean flag, planted at the entrance of an area when it's spotless. Pole + a green flag with a white tick.
let flagTex = null;
function cleanFlagTex() {
  if (flagTex) return flagTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = '#2d9a5f'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#ffffff'; x.fillRect(0, 66, 128, 14);
  x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(36, 34); x.moveTo(38, 34); x.lineTo(56, 52); x.lineTo(92, 14); x.stroke();
  flagTex = new THREE.CanvasTexture(c); flagTex.colorSpace = THREE.SRGBColorSpace; return flagTex;
}
export function buildCleanFlag() {
  const g = new THREE.Group();
  g.add(part(G.cyl6, 0xe9ecef, 0.09, 3.4, 0.09, 0, 1.7, 0, { metalness: 0.6, roughness: 0.3 }));
  g.add(part(G.box, 0xffd60a, 0.22, 0.22, 0.22, 0, 3.45, 0, { metalness: 0.6, roughness: 0.3 }));
  g.add(part(G.box, 0x495057, 0.7, 0.25, 0.7, 0, 0.12, 0));
  const pivot = new THREE.Group(); pivot.position.set(0, 2.9, 0); g.add(pivot);
  const m = new THREE.MeshStandardMaterial({ map: cleanFlagTex(), side: THREE.DoubleSide, roughness: 0.8 });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.94, 6, 1), m); cloth.position.set(0.78, -0.1, 0); cloth.castShadow = true; pivot.add(cloth);
  const base = cloth.geometry.attributes.position.array.slice();
  g.userData = { pivot, cloth, base, rise: 1 };
  return g;
}
export function waveFlag(g, t) {
  const { cloth, base } = g.userData, a = cloth.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = base[i * 3] + 0.75; a.array[i * 3 + 2] = Math.sin(t * 4 - x * 3.2) * 0.12 * x; }
  a.needsUpdate = true;
}
