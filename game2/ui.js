// DOM overlay: HUD, upgrade sheet (Tools / Conveyor / Shop / Permits), letters, toasts, floats, labels.
import * as THREE from '../vendor/three.module.min.js';
import { TOOLS, STATIONS, SHOP, STAFF, AREAS, BELT, cost, stationTime, stationMult, stationBuffer, STATION_MAX, ITEMS, PHASES } from './config.js';

const SUFFIX = ['', 'K', 'M', 'B', 'T'];
export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  let i = 0, v = n;
  while (v >= 1000 && i < SUFFIX.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[i];
}
const $ = s => document.querySelector(s);

export function createUI(ctx) {
  const { state, camera } = ctx;
  const cashEl = $('#cash'), packEl = $('#pack'), packBar = $('#packBar');
  const areaEl = $('#areaName'), areaBar = $('#areaBar'), allowEl = $('#allow'), shopChip = $('#shopChip');
  const sheet = $('#store'), listEl = $('#storeList'), storeCash = $('#storeCash'), badge = $('#storeBadge');
  const objEl = $('#goal'), objIc = $('#goalIc'), objTx = $('#goalTx'), objBar = $('#goalBar'), objPr = $('#goalPr');
  let tab = 'tools', lastSig = '';

  function setTab(t) { tab = t; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab)); }
  function openStore(t, focus) {
    if (t) setTab(t);
    sheet.classList.add('open'); render(true);
    if (focus) { const c = listEl.querySelector(`[data-card="${focus}"]`); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }
  }
  function closeStore() { sheet.classList.remove('open'); }
  $('#storeBtn').addEventListener('click', () => openStore());
  $('#storeClose').addEventListener('click', closeStore);
  sheet.addEventListener('click', e => { if (e.target === sheet) closeStore(); });
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { setTab(b.dataset.tab); render(true); listEl.scrollTop = 0; }));
  $('#muteBtn').addEventListener('click', () => ctx.onMute());
  shopChip.addEventListener('click', () => openStore('shop'));
  objEl.addEventListener('click', () => ctx.onObjective());
  listEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b || b.classList.contains('dis')) { if (b) ctx.onDenied(b.dataset.why); return; }
    ctx.onAct(b.dataset.act, b.dataset.id);
  });

  const btn = (act, id, label, ok, why = '') => `<button data-act="${act}" data-id="${id}" data-why="${why}" class="${ok ? '' : 'dis'}">${label}</button>`;
  function lvCard({ key, icon, name, L, max, desc, cur, nxt, price, act, id, tier, why, note }) {
    const maxed = L >= max, ok = !maxed && state.cash >= price && !why;
    return `<div class="card ${ok ? 'can' : ''}" data-card="${key}">
      <div class="ic">${icon}</div>
      <div class="info"><div class="nm">${name} <span class="lv">${maxed ? 'MAX' : 'Lv ' + L}</span>${tier ? ` <span class="tier">${tier}</span>` : ''}</div>
      <div class="ds">${why ? '🔒 ' + why : desc}</div>
      <div class="fx">${cur}${maxed || nxt == null ? '' : ' → <b>' + nxt + '</b>'}</div>${note ? `<div class="ds">${note}</div>` : ''}</div>
      ${btn(act, id, maxed ? 'MAX' : '$' + fmt(price), ok, why || (state.cash < price ? 'cash' : ''))}</div>`;
  }
  function toolsTab() {
    return TOOLS.map(t => {
      const L = ctx.tool(t.id);
      const why = ctx.toolLock(t.id);
      return lvCard({ key: t.id, icon: t.icon, name: t.name, L, max: t.max, desc: t.desc, tier: t.tier ? t.tier(L) : '',
        cur: t.fmt(t.value(L)) + (t.extra ? t.extra(L) : ''), nxt: L < t.max ? t.fmt(t.value(L + 1)) + (t.extra ? t.extra(L + 1) : '') : null,
        price: cost(t, L), act: 'tool', id: t.id, why });
    }).join('');
  }
  function beltTab() {
    const si = ctx.segInfo();
    const segCard = `<div class="card ${si.ok && state.cash >= si.cost ? 'can' : ''}" data-card="seg">
      <div class="ic">🛤️</div><div class="info"><div class="nm">Extend Conveyor <span class="lv">${si.total} seg</span></div>
      <div class="ds">${si.why ? '🔒 ' + si.why : `Moves the ♻️ hopper ${BELT.segLen} m further into ${si.areaName}.`}</div>
      <div class="fx">Hopper is ${si.dist.toFixed(0)} m into the yard</div></div>
      ${btn('seg', '', si.done ? 'MAX' : '$' + fmt(si.cost), si.ok && state.cash >= si.cost, si.why || 'cash')}</div>`;
    const sp = BELT.speed, L = state.beltSpeed;
    const speedCard = lvCard({ key: 'speed', icon: '⏩', name: 'Belt Speed', L, max: sp.max, desc: 'Junk reaches the depot (and your shop) faster.',
      cur: sp.value(L).toFixed(2) + ' m/s', nxt: sp.value(L + 1).toFixed(2) + ' m/s', price: cost(sp, L), act: 'speed', id: '' });
    const st = STATIONS.map(s => {
      const L = state.stations[s.id] || 0;
      const why = ctx.stationLock(s.id);
      const mats = Object.values(ITEMS).filter(i => i.mat === s.mat).map(i => i.emoji).join('');
      return lvCard({ key: 'st-' + s.id, icon: s.icon, name: s.name, L, max: STATION_MAX,
        desc: `${mats} → ${s.outEmoji} ${s.out}${s.goods ? ' (sold in your shop)' : ''}`,
        cur: L ? `×${stationMult(s, L).toFixed(1)} value · ${stationTime(L).toFixed(1)}s · holds ${stationBuffer(L)}` : 'not built',
        nxt: `×${stationMult(s, L + 1).toFixed(1)} · ${stationTime(L + 1).toFixed(1)}s`,
        price: cost({ base: s.cost, growth: s.growth }, L), act: 'station', id: s.id, why });
    }).join('');
    return segCard + speedCard + '<div class="sub">⚙️ Crafting stations (on the belt in the yard entrance)</div>' + st;
  }
  function shopTab() {
    const info = ctx.shopInfo();
    const head = `<div class="card info-card"><div class="ic">🏪</div><div class="info"><div class="nm">Your Junk & Treasure Shop</div>
      <div class="ds">Crafted goods and valuable finds go on your shelves. Customers buy them at a markup.
      ${ctx.staff('cashier') ? '' : '<b>No cashier: stand by the till to serve customers.</b>'}</div>
      <div class="fx">Stock ${state.stock.length}/${info.cap} · worth $${fmt(info.worth)} at shop prices · ${info.queue} waiting</div></div></div>`;
    const sh = SHOP.map(u => { const L = state.shop[u.id] || 0; return lvCard({ key: u.id, icon: u.icon, name: u.name, L, max: u.max, desc: u.desc,
      cur: u.fmt(u.value(L)), nxt: u.fmt(u.value(L + 1)), price: cost(u, L), act: 'shop', id: u.id }); }).join('');
    const sf = STAFF.map(u => { const L = state.staff[u.id] || 0; return lvCard({ key: u.id, icon: u.icon, name: u.name, L, max: u.max, desc: u.desc,
      cur: u.fmt(u.value(L)), nxt: u.fmt(u.value(L + 1)), price: cost(u, L), act: 'staff', id: u.id }); }).join('');
    return head + sh + '<div class="sub">👥 Staff</div>' + sf;
  }
  function permitsTab() {
    const areaCard = k => {
      const A = AREAS[k], p = ctx.pct(k), open = state.areas[k];
      const pi = ctx.permitInfo(k);
      const ph = PHASES.find(P => P.area === k);
      const bar = `<div class="bar pbar"><div style="width:${Math.round(p * 100)}%"></div></div>`;
      return `<div class="card permit ${!open && pi.ok && state.cash >= A.permit ? 'can' : ''}" data-card="permit-${k}">
        <div class="ic">${['🏜️', '⛰️', '🏔️', '🗻'][k] || '⛰️'}</div><div class="info">
        <div class="nm">Area ${k + 1}: ${A.name} <span class="lv">${open ? Math.round(p * 100) + '% cleared' : 'locked'}</span></div>
        ${bar}<div class="ds">${open ? (ph ? `${ph.name} needs ${Math.round(ph.clear * 100)}% cleared.` : 'Open. Everything you clear here still counts.') : (pi.why ? '🔒 ' + pi.why : 'Permit available!')}</div>
        ${open ? `<div class="fx">${pi.counts}</div>` : ''}</div>
        ${open ? '<button class="dis owned">✔ Open</button>' : btn('permit', k, '$' + fmt(A.permit), pi.ok && state.cash >= A.permit, pi.why || 'cash')}</div>`;
    };
    const certCard = ph => {
      const C = ctx.certInfo(ph.n), done = C.done;
      return `<div class="card permit ${C.ok && state.cash >= C.bond ? 'can' : ''}" data-card="certify-${ph.n}">
      <div class="ic">🏅</div><div class="info"><div class="nm">${ph.name} Certificate <span class="lv">${done ? 'certified' : 'bond'}</span></div>
      <div class="ds">${done ? (ph.n === 1 ? 'Prosecution suspended. The Summit permit is now available.' : 'The Summit is certified. Outstanding work!') : C.ok ? `Lodge the $${fmt(C.bond)} bond to certify ${ph.name}.` : '🔒 ' + C.why}</div></div>
      ${done ? '<button class="dis owned">✔ Done</button>' : btn('certify', ph.n, '$' + fmt(C.bond), C.ok && state.cash >= C.bond, C.why || 'cash')}</div>`;
    };
    let out = '';
    for (let k = 0; k < AREAS.length; k++) {
      out += areaCard(k);
      const ph = PHASES.find(P => P.area === k); if (ph) out += certCard(ph);
    }
    const next = `<div class="card locked"><div class="ic">🌋</div><div class="info"><div class="nm">Phase 3: Beyond the Summit</div>
      <div class="ds">The junk keeps going: the council is still surveying what lies past the Summit. Coming in a future update.</div></div></div>`;
    const stats = `<div class="stats">Earned $${fmt(state.totalEarned)} · picked ${fmt(state.stats.picked)} · crafted ${fmt(state.stats.crafted)} · served ${fmt(state.stats.served)}
      <br><button data-act="reset" data-id="" class="link">Reset progress</button></div>`;
    return out + next + stats;
  }
  function render(force) {
    const sig = tab + '|' + Math.floor(state.cash) + '|' + JSON.stringify([state.tools, state.shop, state.staff, state.stations, state.segs, state.beltSpeed, state.areas, state.blockers, state.stock.length, state.phaseDone, state.phase2Done]) + ctx.pctSig();
    storeCash.textContent = '$' + fmt(state.cash);
    if (!force && sig === lastSig) return; lastSig = sig;
    if (!sheet.classList.contains('open')) return;
    const scroll = listEl.scrollTop;
    listEl.innerHTML = tab === 'tools' ? toolsTab() : tab === 'belt' ? beltTab() : tab === 'shop' ? shopTab() : permitsTab();
    listEl.scrollTop = scroll;
  }

  let lastBadge = null;
  function refresh(force) {
    cashEl.textContent = '$' + fmt(state.cash);
    const cap = ctx.capacity(), used = ctx.packWeight();
    packEl.textContent = `${used}/${cap}`;
    packBar.style.width = Math.min(100, used / cap * 100) + '%';
    packBar.classList.toggle('full', used >= cap);
    const aff = ctx.anyAffordable();
    if (aff !== lastBadge) { badge.style.display = aff ? 'block' : 'none'; lastBadge = aff; }
    $('#muteBtn').textContent = state.muted ? '🔇' : '🔊';
    const si = ctx.shopInfo();
    shopChip.innerHTML = `🏪 ${state.stock.length}/${si.cap}${si.queue ? ` · 👥${si.queue}` : ''}`;
    shopChip.classList.toggle('alert', si.queue > 0 && !ctx.staff('cashier'));
    allowEl.textContent = `🏛️ +$${ctx.allowance().toFixed(2)}/s`;
    render(force);
  }
  function setArea(name, pct) {
    areaEl.textContent = name + (pct != null ? ` · ${Math.round(pct * 100)}%` : '');
    areaBar.style.width = (pct != null ? Math.round(pct * 100) : 0) + '%';
  }
  function setObjective(o, prog) {
    if (!o) { objEl.style.display = 'none'; return; }
    objEl.style.display = 'flex';
    objIc.textContent = o.icon; objTx.textContent = o.text;
    if (prog) { objBar.parentElement.style.display = ''; objBar.style.width = Math.min(100, prog[0] / prog[1] * 100) + '%'; objPr.textContent = Math.round(prog[0] * 100) + '% / ' + Math.round(prog[1] * 100) + '%'; }
    else { objBar.parentElement.style.display = 'none'; objPr.textContent = ''; }
    objEl.classList.toggle('tap', !!o.open);
  }
  function bumpCash() { const e = cashEl.parentElement; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  function shakeCash() { const e = cashEl.parentElement; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }

  const toastEl = $('#toast'); let toastTimer = 0;
  function toast(html, ms = 2200) { toastEl.innerHTML = html; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms); }

  // world-space floating text
  const floatsEl = $('#floats'); const floats = []; const v3 = new THREE.Vector3();
  function float(text, pos, cls = 'cash') {
    if (floats.length > 40) { const f = floats.shift(); f.el.remove(); }
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text; floatsEl.appendChild(el);
    floats.push({ el, pos: pos.clone(), t: 0, life: cls === 'cash' || cls === 'rare' ? 1.6 : 1.1, dx: (Math.random() - 0.5) * 20 });
  }
  let lastT = performance.now();
  function project(pos) { v3.copy(pos).project(camera); return [(v3.x + 1) / 2 * window.innerWidth, (1 - v3.y) / 2 * window.innerHeight, v3.z]; }
  function updateFloats() {
    const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt;
      if (f.t >= f.life) { f.el.remove(); floats.splice(i, 1); continue; }
      const [x, y] = project(f.pos);
      const k = f.t / f.life, sc = f.t < 0.12 ? 0.5 + f.t / 0.12 * 0.7 : 1.2 - Math.min(0.2, f.t - 0.12);
      f.el.style.transform = `translate(-50%,-50%) translate(${x + f.dx * f.t}px,${y - f.t * 60}px) scale(${sc})`;
      f.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    }
  }
  // work progress ring
  const ring = $('#work'), ringFill = $('#workFill'), ringIc = $('#workIc');
  function setWork(pos, frac, icon) {
    if (!pos) { ring.style.display = 'none'; return; }
    const [x, y, z] = project(pos);
    if (z > 1) { ring.style.display = 'none'; return; }
    ring.style.display = 'flex';
    ring.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
    ringFill.style.background = `conic-gradient(#80ed99 ${frac * 360}deg, rgba(0,0,0,.35) 0)`;
    ringIc.textContent = icon;
  }
  // labels pinned to world points (gates, blockers, hopper, shop till)
  const labelsEl = $('#labels'); const labels = new Map();
  function setLabel(key, pos, html, cls = '', onTap) {
    let L = labels.get(key);
    if (!L) {
      const el = document.createElement('button'); el.className = 'wlabel';
      if (onTap) el.addEventListener('click', onTap); else el.style.pointerEvents = 'none';
      labelsEl.appendChild(el); L = { el, html: '' }; labels.set(key, L);
    }
    if (!pos) { L.el.style.display = 'none'; return; }
    const [x, y, z] = project(pos);
    if (z > 1 || x < -60 || x > window.innerWidth + 60 || y < -40 || y > window.innerHeight + 40) { L.el.style.display = 'none'; return; }
    L.el.style.display = 'block';
    if (L.html !== html) { L.el.innerHTML = html; L.html = html; }
    L.el.className = 'wlabel ' + cls;
    L.el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
  }

  const modalEl = $('#modal'); const queue = [];
  function modal({ title, html, buttons = [{ label: 'OK' }] }) {
    if (modalEl.classList.contains('show')) { queue.push({ title, html, buttons }); return; }
    modalEl.querySelector('.mttl').innerHTML = title;
    modalEl.querySelector('.mbody').innerHTML = html;
    const bt = modalEl.querySelector('.mbtns'); bt.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button'); el.textContent = b.label; if (b.cls) el.className = b.cls;
      el.addEventListener('click', () => { closeModal(); b.onClick && b.onClick(); });
      bt.appendChild(el);
    }
    modalEl.classList.add('show');
  }
  function closeModal() { modalEl.classList.remove('show'); if (queue.length) setTimeout(() => modal(queue.shift()), 150); }
  const isModalOpen = () => modalEl.classList.contains('show');
  return { refresh, render, setArea, setObjective, bumpCash, shakeCash, toast, float, updateFloats, setWork, setLabel, modal, closeModal, isModalOpen, openStore, closeStore, project };
}
