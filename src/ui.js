// DOM overlay: HUD, store sheet, toasts, floating text, gate labels, modals.
import * as THREE from '../vendor/three.module.min.js';
import { ITEM_TYPES, zoneLevelThreshold, ZONE_MAX_LEVEL, PRESTIGE, certMultiplier, runEarnedForCerts, CERT_SHOP, certShopCost, ZONE_ICONS, BOOK, itemStars, zoneSetTypes } from './config.js';

const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  let i = 0; let v = n;
  while (v >= 1000 && i < SUFFIX.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[i];
}
const $ = s => document.querySelector(s);

export function createUI(ctx) {
  const { state, U, lvl, stat, upgradeCost, ZONES, camera } = ctx;
  const cashEl = $('#cash'), packEl = $('#pack'), packBar = $('#packBar'), zoneEl = $('#zoneName'), zoneBar = $('#zoneBar'), rateEl = $('#rate');
  const storeEl = $('#store'), listEl = $('#storeList'), storeCash = $('#storeCash'), badge = $('#storeBadge');
  const clearBtn = $('#clearBtn'), clearRing = $('#clearRing'), clearTxt = $('#clearTxt');
  let tab = 'tools';
  let lastSig = '';

  const certEl = $('#certs');
  let focusId = null; // upgrade highlighted by the current goal
  $('#storeBtn').addEventListener('click', () => { storeEl.classList.add('open'); render(true); });
  function setTab(t) { tab = t; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab)); }
  function openStore(t, focus) {
    if (t) setTab(t);
    storeEl.classList.add('open'); render(true);
    if (focus) { const c = listEl.querySelector(`[data-card="${focus}"]`); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }
  }
  $('#storeClose').addEventListener('click', () => storeEl.classList.remove('open'));
  storeEl.addEventListener('click', e => { if (e.target === storeEl) storeEl.classList.remove('open'); });
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.tab; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); render(true);
  }));
  clearBtn.addEventListener('click', () => ctx.onClear());
  $('#muteBtn').addEventListener('click', () => ctx.onMute());
  listEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-buy]');
    if (b) { ctx.onBuy(b.dataset.buy); return; }
    const z = e.target.closest('button[data-zone]');
    if (z) ctx.onUnlockZone(+z.dataset.zone);
    const mb = e.target.closest('button[data-movebot]');
    if (mb) ctx.onMoveBot(+mb.dataset.movebot);
    if (e.target.closest('#prestigeBtn')) confirmPrestige();
    const cb = e.target.closest('button[data-cbuy]');
    if (cb) { confirmCertBuy(cb.dataset.cbuy); return; }
    const ce = e.target.closest('button[data-cequip]');
    if (ce) { ctx.onCosmetic(ce.dataset.cequip); return; }
    if (e.target.closest('#resetBtn')) modal({
      title: '⚠️ Reset everything?',
      html: 'This wipes <b>all</b> progress, including Recycling Certificates. It cannot be undone.',
      buttons: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Reset', cls: 'danger', onClick: () => ctx.onReset() }],
    });
  });

  function upgradeCard(u) {
    const L = lvl(u.id), maxed = L >= u.max, cost = upgradeCost(u, L);
    const locked = u.requires && !lvl(u.requires);
    const cur = u.fmt(u.value(L)) + (u.extra ? u.extra(L) : '');
    const nxt = maxed ? '' : u.fmt(u.value(L + 1)) + (u.extra ? u.extra(L + 1) : '');
    const tier = u.tier ? `<span class="tier">${u.tier(L)}</span>` : '';
    const can = !maxed && !locked && state.cash >= cost;
    const goal = focusId === u.id;
    return `<div class="card ${can ? 'can' : ''} ${goal ? 'goal' : ''}" data-card="${u.id}">
      <div class="ic">${u.icon}</div>
      <div class="info"><div class="nm">${u.name} <span class="lv">Lv ${L}${maxed ? ' MAX' : ''}</span> ${tier}${goal ? ' <span class="gtag">🎯 Goal</span>' : ''}</div>
      <div class="ds">${locked ? '🔒 Requires ' + U[u.requires].name : u.desc}</div>
      <div class="fx">${cur}${maxed ? '' : ' → <b>' + nxt + '</b>'}</div></div>
      <button data-buy="${u.id}" ${can ? '' : 'class="dis"'}>${maxed ? 'MAX' : '$' + fmt(cost)}</button></div>`;
  }
  function zoneCards() {
    return ZONES.map((Z, i) => {
      const own = state.zones[i], prevOwn = i === 0 || state.zones[i - 1];
      const can = !own && prevOwn && state.cash >= Z.cost;
      const best = Z.table.slice().sort((a, b) => b[1] - a[1]).slice(0, 4).map(t => t[0]);
      return `<div class="card ${can ? 'can' : ''}">
        <div class="ic">${ZONE_ICONS[i] || '🗺️'}</div>
        <div class="info"><div class="nm">${Z.name}</div>
        <div class="ds">Zone ${i + 1} · Lv ${zoneLv(i) + 1}${!own && !prevOwn ? ' · 🔒 unlock previous zone first' : ''}</div>
        <div class="fx">Junk worth ~$${avgVal(i) < 10 ? avgVal(i).toFixed(1) : fmt(avgVal(i))} each</div></div>
        <button data-zone="${i}" ${can ? '' : 'class="dis"'}>${own ? '✔ Open' : '$' + fmt(Z.cost)}</button></div>`;
    }).join('') + `<div class="stats">Lifetime: ${fmt(state.lifetimeItems)} items cleared · $${fmt(state.totalEarned)} earned
      <br><button id="resetBtn" class="link">Reset progress</button></div>`;
  }
  const zoneLv = i => { let L = 0; const c = state.zoneCleared[i]; while (L < ZONE_MAX_LEVEL && c >= zoneLevelThreshold(L + 1)) L++; return L; };
  // rough avg value shown in Zones tab
  function avgVal(i) { const L = zoneLv(i), a = ZONES[i].table.filter(t => t[2] <= L), w = a.reduce((s, t) => s + t[1], 0); return a.reduce((s, t) => s + t[1] * ITEM_TYPES[t[0]].value, 0) / w * ctx.valueMult(); }

  // Helpers tab: which zone each bot works in
  function depotCard() {
    const n = state.botZones.length;
    if (!n) return '';
    const open = ZONES.map((_, i) => i).filter(i => state.zones[i]);
    const rows = open.map(i => {
      const c = state.botZones.filter(z => z === i).length;
      const can = c < n;
      return `<div class="depot"><span class="dz">${ZONE_ICONS[i]} ${ZONES[i].name}</span>
        <span class="dc">${c ? '🤖'.repeat(Math.min(c, 5)) + (c > 5 ? '×' + c : '') : '<i>none</i>'}</span>
        ${open.length > 1 ? `<button data-movebot="${i}" ${can ? '' : 'class="dis"'}>${can ? '＋ Move here' : '✔ All here'}</button>` : ''}</div>`;
    }).join('');
    return `<div class="card depots"><div class="info"><div class="nm">🗺️ Bot Depots</div>
      <div class="ds">Bots work in their own zone and keep earning there, even when you walk elsewhere.${open.length > 1 ? ' Move them to where the junk is worth most.' : ''}</div>
      ${rows}</div></div>`;
  }

  // Recycle tab: prestige overview
  function prestigeCard() {
    const certs = state.certs || 0, pend = ctx.pendingCerts(), ok = ctx.canPrestige();
    const mult = certMultiplier(certs), newMult = certMultiplier(certs + pend);
    const nextAt = runEarnedForCerts(pend + 1), prevAt = runEarnedForCerts(pend);
    const prog = Math.max(0, Math.min(1, (state.runEarned - prevAt) / (nextAt - prevAt)));
    const zoneOk = state.zones[PRESTIGE.minZone];
    return `<div class="prest">
      <div class="phero"><div class="pnum">📜 ${certs}</div><div class="plab">Recycling Certificates</div>
        <div class="pmult">Every sale ×${mult.toFixed(1)}</div></div>
      <div class="pbox">
        <div class="prow"><span>Earned this run</span><b>$${fmt(state.runEarned)}</b></div>
        <div class="prow"><span>Recycle now for</span><b class="pg">+${pend} 📜 → ×${newMult.toFixed(1)}</b></div>
        <div class="bar pbar"><div style="width:${Math.round(prog * 100)}%"></div></div>
        <div class="pnext">Next certificate at $${fmt(nextAt)} earned this run</div>
        ${zoneOk ? '' : `<div class="preq">🔒 Unlock ${ZONE_ICONS[PRESTIGE.minZone]} ${ZONES[PRESTIGE.minZone].name} to recycle</div>`}
      </div>
      <button id="prestigeBtn" class="pbtn ${ok ? '' : 'dis'}">♻️ Recycle the Yard</button>
      <div class="pnote"><b>Resets:</b> cash, tools, helper bots, zones and zone levels.<br>
        <b>Keeps:</b> certificates (each unspent one +${Math.round(PRESTIGE.bonusPer * 100)}% on every sale), Certificate Shop perks, cosmetics, the Collection Book, lifetime stats.<br>
        You restart with $${PRESTIGE.startCashPerCert} per certificate as a head start.</div>
      ${certShop()}
      <div class="stats">Recycled ${state.prestiges || 0}× · best run $${fmt(state.bestRunEarned || 0)} · lifetime $${fmt(state.totalEarned)}</div>
    </div>`;
  }
  // Certificate Shop: permanent perks bought with UNSPENT certificates (which are also the +10% bonus)
  function certShop() {
    const certs = state.certs || 0;
    const perks = CERT_SHOP.filter(p => !p.once), cos = CERT_SHOP.filter(p => p.once);
    const card = p => {
      const L = ctx.perk(p.id), maxed = L >= p.max, cost = certShopCost(p, L), can = !maxed && certs >= cost;
      if (p.once) {
        const owned = L > 0, on = !!state.cosm[p.id];
        return `<div class="ccard ${can ? 'can' : ''} ${owned ? 'own' : ''}"><div class="cic">${p.icon}</div><div class="cnm">${p.name}</div>
          ${owned ? `<button data-cequip="${p.id}" class="${on ? 'on' : 'ghost'}">${on ? '✔ On' : 'Off'}</button>`
                  : `<button data-cbuy="${p.id}" ${can ? '' : 'class="dis"'}>📜 ${cost}</button>`}</div>`;
      }
      const cur = p.fmt(p.value(L)), nxt = maxed ? '' : p.fmt(p.value(L + 1));
      return `<div class="card cperk ${can ? 'can' : ''}" data-card="cs-${p.id}">
        <div class="ic">${p.icon}</div>
        <div class="info"><div class="nm">${p.name} <span class="lv">Lv ${L}${maxed ? ' MAX' : '/' + p.max}</span></div>
        <div class="ds">${p.desc}</div>
        <div class="fx">${cur}${maxed ? '' : ' → <b>' + nxt + '</b>'}</div></div>
        <button data-cbuy="${p.id}" class="${can ? 'cert' : 'dis'}">${maxed ? 'MAX' : '📜 ' + cost}</button></div>`;
    };
    return `<div class="cshop"><div class="chead">🏪 Certificate Shop</div>
      <div class="csub">Spend certificates on permanent perks. <b>Unspent</b> certificates keep paying +${Math.round(PRESTIGE.bonusPer * 100)}% each on every sale, so choose wisely.
      <br>You have <b>📜 ${certs}</b> (×${certMultiplier(certs).toFixed(1)})${state.certsSpent ? ` · spent ${state.certsSpent}` : ''}</div>
      ${perks.map(card).join('')}
      <div class="chead sm">🎨 Cosmetics</div><div class="cgrid">${cos.map(card).join('')}</div></div>`;
  }
  function confirmCertBuy(id) {
    const p = CERT_SHOP.find(x => x.id === id); if (!p) return;
    const L = ctx.perk(id), cost = certShopCost(p, L), certs = state.certs || 0;
    if (L >= p.max) return;
    if (certs < cost) { toast(`Need ${cost} 📜. Recycle the yard to earn more.`); return; }
    modal({
      title: `${p.icon} ${p.name}${p.once ? '' : ' Lv ' + (L + 1)}`,
      html: `${p.desc}${p.once ? '' : `<br><b>${p.fmt(p.value(L + 1))}</b>`}<div class="big">📜 ${cost}</div>
        <small>Your sale bonus goes ×${certMultiplier(certs).toFixed(1)} → ×${certMultiplier(certs - cost).toFixed(1)}</small>`,
      buttons: [{ label: 'Keep them', cls: 'ghost' }, { label: 'Buy', cls: 'go', onClick: () => ctx.onCertBuy(id) }],
    });
  }
  function confirmPrestige() {
    if (!ctx.canPrestige()) {
      toast(state.zones[PRESTIGE.minZone] ? 'Earn a bit more first!' : `Unlock ${ZONES[PRESTIGE.minZone].name} first`);
      return;
    }
    const pend = ctx.pendingCerts(), nm = certMultiplier((state.certs || 0) + pend);
    const nxt = runEarnedForCerts(pend + 1);
    modal({
      title: '♻️ Recycle the Yard?',
      html: `You'll get <div class="big">+${pend} 📜</div>Every sale will pay <b>×${nm.toFixed(1)}</b> forever.<br>
        <small>Cash, tools, bots and zones reset. Earn $${fmt(nxt - state.runEarned)} more this run for +${pend + 1} instead.</small>`,
      buttons: [{ label: 'Not yet', cls: 'ghost' }, { label: 'Recycle!', cls: 'go', onClick: () => ctx.onPrestige() }],
    });
  }

  function render(force) {
    const sig = tab + '|' + focusId + '|' + Math.floor(state.cash) + '|' + JSON.stringify(state.up) + state.zones.join() + '|' + state.botZones.join() + '|' + state.certs + JSON.stringify(state.cshop) + JSON.stringify(state.cosm);
    if (!force && sig === lastSig) return; lastSig = sig;
    storeCash.textContent = '$' + fmt(state.cash);
    if (!storeEl.classList.contains('open')) return;
    const scroll = listEl.scrollTop;
    listEl.innerHTML = tab === 'zones' ? zoneCards()
      : tab === 'prestige' ? prestigeCard()
      : Object.values(U).filter(u => u.tab === tab).map(upgradeCard).join('') + (tab === 'helpers' ? depotCard() : '');
    listEl.scrollTop = scroll;
  }
  let lastAff = null, lastCertSig = '';
  const prestTab = document.querySelector('.tab[data-tab="prestige"]');
  certEl.addEventListener('click', () => openStore('prestige'));
  function refresh(force) {
    cashEl.textContent = '$' + fmt(state.cash);
    const cap = stat('bag');
    packEl.textContent = `${state.pack.length}/${cap}`;
    packBar.style.width = Math.min(100, state.pack.length / cap * 100) + '%';
    packBar.classList.toggle('full', state.pack.length >= cap);
    const aff = Object.values(U).some(u => lvl(u.id) < u.max && !(u.requires && !lvl(u.requires)) && state.cash >= upgradeCost(u, lvl(u.id)))
      || ZONES.some((Z, i) => !state.zones[i] && state.zones[i - 1] && state.cash >= Z.cost);
    if (aff !== lastAff) { badge.style.display = aff ? 'block' : 'none'; lastAff = aff; }
    const cp = ctx.canPrestige();
    prestTab.classList.toggle('dot', cp);
    const certs = state.certs || 0;
    const csig = certs + '|' + cp;
    if (csig !== lastCertSig) {
      lastCertSig = csig;
      certEl.style.display = certs || cp ? 'inline-flex' : 'none';
      certEl.innerHTML = (cp ? '♻️ ' : '📜 ') + (certs ? `${certs} · ×${certMultiplier(certs).toFixed(1)}` : 'Ready');
      certEl.classList.toggle('ready', cp);
    }
    $('#muteBtn').textContent = state.muted ? '🔇' : '🔊';
    render(force);
  }
  function bumpCash() { cashEl.parentElement.classList.remove('bump'); void cashEl.offsetWidth; cashEl.parentElement.classList.add('bump'); }
  function shakeCash() { const e = cashEl.parentElement; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }

  // toasts
  const toastEl = $('#toast'); let toastTimer = 0;
  function toast(html, ms = 2200) {
    toastEl.innerHTML = html; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  }
  const hintEl = $('#hint');
  function hint(text) { if (!text) { hintEl.classList.remove('show'); return; } hintEl.textContent = text; hintEl.classList.add('show'); }

  // floating world-space text
  const floatsEl = $('#floats'); const floats = [];
  const v3 = new THREE.Vector3();
  function float(text, pos, cls = 'cash') {
    if (floats.length > 40) { const f = floats.shift(); f.el.remove(); }
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
    floatsEl.appendChild(el);
    floats.push({ el, pos: pos.clone(), t: 0, life: cls === 'cash' || cls === 'rare' ? 1.6 : 1.0, dx: (Math.random() - 0.5) * 20 });
  }
  let lastT = performance.now();
  function updateFloats() {
    const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt;
      if (f.t >= f.life) { f.el.remove(); floats.splice(i, 1); continue; }
      v3.copy(f.pos); v3.project(camera);
      const x = (v3.x + 1) / 2 * w + f.dx * f.t, y = (1 - v3.y) / 2 * h - f.t * 60;
      const k = f.t / f.life, sc = f.t < 0.12 ? 0.5 + f.t / 0.12 * 0.7 : 1.2 - Math.min(0.2, (f.t - 0.12));
      f.el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${sc})`;
      f.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    }
  }
  // gate labels
  const gateEls = ZONES.map((Z, i) => {
    if (i === 0) return null;
    const el = document.createElement('button'); el.className = 'gate';
    el.addEventListener('click', () => ctx.onUnlockZone(i));
    $('#gates').appendChild(el); return el;
  });
  function updateGates(zoneData, P) {
    const w = window.innerWidth, h = window.innerHeight;
    gateEls.forEach((el, i) => {
      if (!el) return;
      if (state.zones[i] || !state.zones[i - 1]) { el.style.display = 'none'; return; }
      v3.set(ZONES[i].x0, 2.2, 0).project(camera);
      if (v3.z > 1 || Math.abs(v3.x) > 1.9 || Math.abs(v3.y) > 1.3) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      const can = state.cash >= ZONES[i].cost;
      el.classList.toggle('can', can);
      const html = `🔒 ${ZONES[i].name}<br><b>$${fmt(ZONES[i].cost)}</b>${can ? ' · tap to unlock' : ''}`;
      if (el._html !== html) { el.innerHTML = html; el._html = html; }
      // keep the whole label on screen (portrait screens are narrow): clamp to the edges
      const hw = (el.offsetWidth || 150) / 2 + 8, hh = (el.offsetHeight || 50) / 2 + 8;
      const sx = (v3.x + 1) / 2 * w, sy = (1 - v3.y) / 2 * h;
      const cx = Math.max(hw, Math.min(w - hw, sx)), cy = Math.max(hh + 150, Math.min(h - hh - 110, sy));
      el.classList.toggle('edge', Math.abs(cx - sx) > 4);
      el.style.transform = `translate(-50%,-50%) translate(${cx}px,${cy}px)`;
    });
  }
  function setClearer(owned, cd, total) {
    clearBtn.style.display = owned ? 'flex' : 'none';
    if (!owned) return;
    clearBtn.classList.toggle('ready', cd <= 0);
    clearRing.style.background = cd > 0 ? `conic-gradient(rgba(0,0,0,.55) ${cd / total * 360}deg, transparent 0)` : 'none';
    clearTxt.textContent = cd > 0 ? Math.ceil(cd) : '';
  }
  let lastZoneSig = '';
  function setZone(name, L, prog, rate) {
    const sig = name + L + Math.round(prog * 100) + rate.toFixed(1);
    if (sig === lastZoneSig) return; lastZoneSig = sig;
    zoneEl.textContent = `${name} · Lv ${L}`;
    zoneBar.style.width = Math.round(prog * 100) + '%';
    rateEl.textContent = rate > 0 ? `🤖 ~$${rate < 10 ? rate.toFixed(1) : fmt(rate)}/s` : '';
  }
  // ---- goal card (under the zone pill)
  const goalEl = $('#goal'), goalIc = $('#goalIc'), goalTx = $('#goalTx'), goalBar = $('#goalBar'), goalRw = $('#goalRw'), goalPr = $('#goalPr');
  const storeBtn = $('#storeBtn');
  goalEl.addEventListener('click', () => ctx.onGoalTap());
  let lastGoalSig = '';
  function setGoal(g) {
    focusId = g.ready ? null : g.buy || null;
    storeBtn.classList.toggle('attn', !!g.attn);
    const f = v => (g.money ? '$' : '') + fmt(v);
    const sig = [g.n, g.ready, f(Math.min(g.cur, g.target)), g.text, g.reward].join('|');
    if (sig === lastGoalSig) return;
    const wasReady = goalEl.classList.contains('ready'), newGoal = !lastGoalSig.startsWith(g.n + '|');
    lastGoalSig = sig;
    goalEl.style.display = 'flex';
    goalEl.classList.toggle('ready', g.ready);
    goalIc.textContent = g.ready ? '🎁' : g.icon;
    goalTx.textContent = g.ready ? 'Goal complete! Tap to claim' : g.text;
    goalPr.textContent = g.ready ? g.text : g.target > 1 ? `${f(Math.min(g.cur, g.target))} / ${f(g.target)}` : '';
    goalBar.style.width = Math.round(Math.min(1, g.cur / g.target) * 100) + '%';
    goalRw.textContent = '+$' + fmt(g.reward);
    if ((g.ready && !wasReady) || newGoal) { goalEl.classList.remove('pop'); void goalEl.offsetWidth; goalEl.classList.add('pop'); }
  }

  // ---- Collection Book sheet
  const bookEl = $('#book'), bookList = $('#bookList'), bookBtn = $('#bookBtn');
  bookBtn.addEventListener('click', () => openBook());
  $('#bookClose').addEventListener('click', () => bookEl.classList.remove('open'));
  bookEl.addEventListener('click', e => { if (e.target === bookEl) bookEl.classList.remove('open'); });
  function openBook() { closeStore(); bookEl.classList.add('open'); renderBook(); ctx.onBookOpen(); bookBtn.classList.remove('dot'); }
  function renderBook() {
    const b = ctx.getBook(), found = state.found;
    const head = `<div class="bhero"><div class="bmult">Every sale ×${b.mult.toFixed(2)}</div>
      <div class="bstats"><span>📒 <b>${b.entries}</b>/${b.total} found</span><span>⭐ <b>${b.stars}</b>/${b.maxStars} stars</span><span>✅ <b>${b.sets}</b>/${ZONES.length} sets</span></div>
      <div class="bnote">+${Math.round(BOOK.starBonus * 100)}% per ★ (common: ${BOOK.starsCommon.map(fmt).join(' / ')} found, rare: ${BOOK.starsRare.join(' / ')}) · +${Math.round(BOOK.setBonus * 100)}% per complete zone set · kept forever, even after recycling</div></div>`;
    const secs = ZONES.map((Z, zi) => {
      const types = zoneSetTypes(zi), got = types.filter(t => found[t]).length, done = got === types.length;
      const tiles = types.map(t => {
        const T = ITEM_TYPES[t], c = found[t] || 0, st = itemStars(t, c);
        const row = Z.table.find(r => r[0] === t), lvlReq = row ? row[2] + 1 : 1;
        if (!c) return `<div class="tile no ${T.rare ? 'rare' : ''}"><div class="te">${T.emoji}</div><div class="tn">???</div><div class="tc">${T.rare ? '✨ rare' : ''}${lvlReq > 1 ? (T.rare ? ' · ' : '') + 'Lv ' + lvlReq + '+' : ''}</div></div>`;
        return `<div class="tile ${T.rare ? 'rare' : ''}"><div class="te">${T.emoji}</div><div class="tn">${T.name}</div><div class="tc">×${fmt(c)}</div><div class="ts">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div></div>`;
      }).join('');
      return `<div class="bsec ${done ? 'done' : ''}"><div class="bst"><span>${ZONE_ICONS[zi]} ${Z.name}</span><b>${done ? '✅ Set +' + Math.round(BOOK.setBonus * 100) + '%' : got + '/' + types.length}</b></div>
        <div class="tiles">${tiles}</div>${state.zones[zi] || got ? '' : '<div class="blk">🔒 Unlock this zone to start this page</div>'}</div>`;
    }).join('');
    bookList.innerHTML = head + secs;
  }
  function bookChanged(b) {
    if (b.entries > (state.bookSeen || 0)) bookBtn.classList.add('dot');
    if (bookEl.classList.contains('open')) renderBook();
  }

  // generic modal: buttons = [{ label, cls: 'go'|'ghost'|'danger', onClick }]
  const modalEl = $('#modal');
  function modal({ title, html, buttons = [{ label: 'OK' }] }) {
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
  function closeModal() { modalEl.classList.remove('show'); }
  function closeStore() { storeEl.classList.remove('open'); }
  function offlineModal(secs, earned, helpers) {
    const hrs = secs >= 3600 ? (secs / 3600).toFixed(1) + ' h' : Math.round(secs / 60) + ' min';
    modal({
      title: '👋 Welcome back!',
      html: earned > 0
        ? `You were away for <b>${hrs}</b>.<br>Your ${helpers} helper bot${helpers > 1 ? 's' : ''} earned<div class="big">+$${fmt(earned)}</div>`
        : `You were away for <b>${hrs}</b>.<br>The piles have grown back!<br><small>Buy 🤖 Helper Bots to earn cash while you're away.</small>`,
      buttons: [{ label: 'Collect' }],
    });
  }
  if (ctx.getBook().entries > (state.bookSeen || 0)) bookBtn.classList.add('dot');
  return { toast, hint, float, updateFloats, updateGates, refresh, bumpCash, shakeCash, setClearer, setZone, offlineModal, modal, closeModal, closeStore, openStore, setGoal, openBook, bookChanged };
}
