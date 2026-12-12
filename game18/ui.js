// DOM overlay: HUD, upgrade sheet (Tools / Conveyor / Shop / Permits), letters, toasts, floats, labels.
import * as THREE from '../vendor/three.module.min.js';
import { TOOLS, STATIONS, SHOP, STAFF, AREAS, BELT, cost, stationTime, stationMult, stationBuffer, STATION_MAX, ITEMS, PHASES, OBJECTS, PERKS, PRESTIGE, ROMAN } from './config.js';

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
  let tab = 'tools', lastSig = '', lastHtml = '';
  // HUD: contract / difficulty tier chip next to the area name
  const tierEl = document.createElement('span'); tierEl.id = 'tierChip'; tierEl.className = 'tier-chip';
  tierEl.title = 'Contract difficulty tier';
  tierEl.textContent = '🎖️ T' + ROMAN((state.tier || 0) + 1);
  areaEl.parentNode.insertBefore(tierEl, areaEl);

  // HUD: active timed boosts (speed / strength / lucky) with a countdown each
  const boostsEl = $('#boosts'); let lastBoostSig = '';
  const mmss = n => { n = Math.max(0, Math.ceil(n)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
  function renderBoosts() {
    const list = ctx.boostList ? ctx.boostList() : [];
    const sig = list.map(b => b.id + Math.ceil(b.left) + b.m.toFixed(2)).join('|');
    if (sig === lastBoostSig) return; lastBoostSig = sig;
    boostsEl.innerHTML = list.map(b => `<span class="bst ${b.id}${b.left < 8 ? ' low' : ''}" data-boost="${b.id}" title="${b.name}: ${b.desc}"><i>${b.icon}</i><b>×${b.m.toFixed(2).replace(/0$/, '')}</b><u>${mmss(b.left)}</u></span>`).join('');
  }

  // 🛎️ kiosk queue cue (2026-12-05): bottom-left pill, tap to walk to the shop where customers are waiting
  const bellEl = document.createElement('button'); bellEl.id = 'bellBtn'; bellEl.setAttribute('aria-label', 'Customers waiting');
  $('#bottom').insertBefore(bellEl, $('#bottom').firstChild);
  bellEl.addEventListener('click', () => { if (ctx.bellGo && ctx.bellGo()) bellEl.classList.add('going'); });
  let bellSig = '';
  function setBell(b) {
    const sig = b ? `${b.name}|${b.n}|${Math.round(b.pat * 10)}|${b.dir}` : '';
    if (sig === bellSig) return; bellSig = sig;
    if (!b) { bellEl.classList.remove('show', 'going', 'low'); return; }
    bellEl.innerHTML = `<i>🛎️</i><span><b>${b.n} waiting</b><small>${b.name}</small></span><em class="dir" style="transform:rotate(${b.dir || 0}deg)">➜</em><u style="width:${Math.round(b.pat * 100)}%"></u>`;
    bellEl.classList.add('show'); bellEl.classList.toggle('low', b.pat < 0.35);
  }

  // unseen medals: a gold dot on the Upgrades button and the 🗺️ Yard tab until the Yard tab is opened
  let medalsUnseen = 0;
  function medalNew(n) { medalsUnseen += n; syncMedalDot(); }
  function syncMedalDot() {
    const on = medalsUnseen > 0 && !(sheet.classList.contains('open') && tab === 'permits');
    if (!on && sheet.classList.contains('open') && tab === 'permits') medalsUnseen = 0;
    document.querySelector('.tab[data-tab="permits"]')?.classList.toggle('medal-new', on);
    document.getElementById('storeBtn')?.classList.toggle('medal-new', on);
  }
  function setTab(t) { tab = t; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab)); syncMedalDot(); }
  // Ghost-click guard: a world-label tap opens the sheet / a letter on pointerup, and the browser's follow-up
  // click can land on whatever just appeared under the finger (backdrop = close, or a Buy button). Ignore it.
  let shownAt = -1e9;
  const ghost = () => performance.now() - shownAt < 450;
  function openStore(t, focus) {
    if (!sheet.classList.contains('open')) shownAt = performance.now();
    if (t) setTab(t);
    sheet.classList.add('open'); render(true); syncMedalDot();
    if (focus) { const c = listEl.querySelector(`[data-card="${focus}"]`); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }
  }
  function closeStore() { sheet.classList.remove('open'); }
  $('#storeBtn').addEventListener('click', () => openStore());
  $('#storeClose').addEventListener('click', closeStore);
  sheet.addEventListener('click', e => { if (e.target === sheet && !ghost()) closeStore(); });
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { setTab(b.dataset.tab); render(true); listEl.scrollTop = 0; }));
  $('#muteBtn').addEventListener('click', () => ctx.onMute());
  shopChip.addEventListener('click', () => openStore('shop'));
  objEl.addEventListener('click', () => ctx.onObjective());
  listEl.addEventListener('click', e => {
    if (ghost()) return;
    const b = e.target.closest('button[data-act]');
    if (b && b.dataset.act === 'pref') { ctx.onPref(b.dataset.id); return; }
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
      <div class="ds">${si.why ? '🔒 ' + si.why : (si.reach
        ? `Brings the ♻️ hopper to the start of <b>${si.reachName}</b> (${si.n} segment${si.n > 1 ? 's' : ''}).`
        : `Moves the ♻️ hopper ${BELT.segLen} m further into ${si.areaName}.`)}</div>
      <div class="fx">Hopper is ${si.dist.toFixed(0)} m into the yard${si.reach ? ` · ${si.n} segs to the entrance` : ''}</div></div>
      ${btn('seg', '', si.done ? 'MAX' : (si.reach ? 'Reach · $' : '$') + fmt(si.cost), si.ok && state.cash >= si.cost, si.why || 'cash')}</div>`;
    const sp = BELT.speed, L = state.beltSpeed;
    const speedCard = lvCard({ key: 'speed', icon: '⏩', name: 'Belt Speed', L, max: sp.max, desc: 'Junk reaches the depot (and your shop) faster.',
      cur: sp.value(L).toFixed(2) + ' m/s', nxt: sp.value(L + 1).toFixed(2) + ' m/s', price: cost(sp, L), act: 'speed', id: '' });
    const st = STATIONS.map(s => {
      const L = state.stations[s.id] || 0;
      const why = ctx.stationLock(s.id);
      const mats = Object.values(ITEMS).filter(i => i.mat === s.mat).map(i => i.emoji).join('');
      const desc = s.chain
        ? `Chain: ✨ / 🗿 goods made from $${s.minRaw}+ junk (💻🗄️❄️🛠️⚡🔌…) → ${s.outEmoji} Gold / Copper ${s.out} (sold in your shop). Last on the belt.`
        : `${mats} → ${s.outEmoji} ${s.out}${s.goods ? ' (sold in your shop)' : ''}`;
      const f = v => v.toFixed(s.multStep != null && s.multStep < 0.3 ? 2 : 1);
      return lvCard({ key: 'st-' + s.id, icon: s.icon, name: s.name, L, max: STATION_MAX, desc,
        cur: L ? `×${f(stationMult(s, L))} value · ${stationTime(L, s).toFixed(1)}s · holds ${stationBuffer(L, s)}` : 'not built',
        nxt: `×${f(stationMult(s, L + 1))} · ${stationTime(L + 1, s).toFixed(1)}s`,
        price: cost({ base: s.cost, growth: s.growth }, L), act: 'station', id: s.id, why });
    }).join('');
    return segCard + speedCard + '<div class="sub">⚙️ Crafting stations (on the belt in the yard entrance)</div>' + st;
  }
  function shopTab() {
    const info = ctx.shopInfo();
    const head = `<div class="card info-card"><div class="ic">🏪</div><div class="info"><div class="nm">Your Junk & Treasure Shop</div>
      <div class="ds">Crafted goods and valuable finds go on your shelves. Customers buy them at a markup.
      ${ctx.staff('cashier') ? '' : '<b>No cashier: stand by the till to serve customers.</b>'}</div>
      <div class="fx">Stock ${state.stock.length}/${info.cap} · worth $${fmt(info.worth)} at shop prices · ${info.queue} waiting</div>
      <div class="ds wishes">💭 Some customers want something specific (bubble over their head). Have it on the shelves and they pay a <b>+30% tip</b>.${info.wants && info.wants.length ? '<br>Wanted now: ' + info.wants.map(w => `<span class="${w.ok ? 'wok' : 'wno'}">${w.e} ${w.n}${w.ok ? ' ✓' : ''}</span>`).join(' · ') : ''}</div></div></div>`;
    const sh = SHOP.map(u => { const L = state.shop[u.id] || 0; return lvCard({ key: u.id, icon: u.icon, name: u.name, L, max: u.max, desc: u.desc,
      cur: u.fmt(u.value(L)), nxt: u.fmt(u.value(L + 1)), price: cost(u, L), act: 'shop', id: u.id, why: ctx.upLock(u) }); }).join('');
    const sf = STAFF.map(u => { const L = state.staff[u.id] || 0; return lvCard({ key: u.id, icon: u.icon, name: u.name, L, max: u.max, desc: u.desc,
      cur: u.fmt(u.value(L)), nxt: u.fmt(u.value(L + 1)), price: cost(u, L), act: 'staff', id: u.id, why: ctx.upLock(u) }); }).join('');
    return head + sh + '<div class="sub">👥 Staff</div>' + sf;
  }
  function permitsTab() {
    const areaCard = k => {
      const A = AREAS[k], p = ctx.pct(k), open = state.areas[k];
      const pi = ctx.permitInfo(k);
      const ph = PHASES.find(P => P.area === k);
      const bar = `<div class="bar pbar"><div style="width:${Math.round(p * 100)}%"></div></div>`;
      const wall = A.blocker ? (OBJECTS[A.blocker] ? OBJECTS[A.blocker].name : A.blocker) : '';
      const lockWhy = open ? '' : (pi.why || (wall ? `Break the ${wall} to go up (slow by hand, much faster with the right tool).` : 'Locked'));
      return `<div class="card permit" data-card="permit-${k}">
        <div class="ic">${['🏜️', '⛰️', '🏔️', '🗻', '🚫', '🏚️', '⚖️'][k] || '⛰️'}</div><div class="info">
        <div class="nm">Area ${k + 1}: ${A.name} <span class="lv">${open ? ((state.clean || []).includes(k) ? '✅ Certified clean' : Math.round(p * 100) + '% cleared') : 'locked'}</span></div>
        ${bar}<div class="ds">${open ? (ph ? `${ph.name} can be certified at ${Math.round(ph.clear * 100)}% cleared (optional bond).` : 'Open. Everything you clear here still counts.') : '🔒 ' + lockWhy}</div>
        ${open ? `<div class="fx">${pi.counts}</div>` : ''}</div>
        ${open ? '<button class="dis owned">✔ Open</button>' : '<button class="dis">No fee</button>'}</div>`;
    };
    const certCard = ph => {
      const C = ctx.certInfo(ph.n), done = C.done;
      return `<div class="card permit ${C.ok && state.cash >= C.bond ? 'can' : ''}" data-card="certify-${ph.n}">
      <div class="ic">🏅</div><div class="info"><div class="nm">${ph.name} Certificate <span class="lv">${done ? 'certified' : 'bond'}</span></div>
      <div class="ds">${done ? (ph.n === 1 ? 'Prosecution suspended. An honour — this did not lock the Summit.' : 'The Summit is certified. Outstanding work!') : C.ok ? `Optional honour: lodge $${fmt(C.bond)} to certify ${ph.name}. This does not lock the next area.` : '🔒 ' + C.why}</div></div>
      ${done ? '<button class="dis owned">✔ Done</button>' : btn('certify', ph.n, '$' + fmt(C.bond), C.ok && state.cash >= C.bond, C.why || 'cash')}</div>`;
    };
    let out = '';
    // 2026-12-04: a little worker in the outfit's colours on each chip (preview before you wear it)
    const hex = c => '#' + c.toString(16).padStart(6, '0');
    const outfitIcon = o => {
      const pk = id => (ctx.perkL ? ctx.perkL(id) : 0);
      const hat = hex(o.hat != null ? o.hat : pk('goldhat') ? 0xd4af37 : 0xffd60a), vest = hex(o.vest != null ? o.vest : pk('vest') ? 0x1e6fd9 : 0xff7b00);
      const shine = o.metal ? '<path d="M7 6.2q2-2.4 4.5-2.3" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>' : '';
      return `<svg class="ofig" viewBox="0 0 20 24" width="22" height="26" aria-hidden="true"><rect x="6.5" y="17" width="7" height="6" rx="1.5" fill="#264653"/>`
        + `<rect x="4.5" y="10.5" width="11" height="8" rx="3" fill="#2a9d8f"/><path d="M5.5 11.5h9v6.5h-9z" fill="${vest}"/><path d="M9 11.5h2v6.5H9z" fill="#ffe066" opacity=".85"/>`
        + `<circle cx="10" cy="7.4" r="3.6" fill="#f4c7a1"/><path d="M5.6 6.6a4.4 4.4 0 0 1 8.8 0z" fill="${hat}"/><rect x="4.6" y="6.1" width="10.8" height="1.4" rx=".7" fill="${hat}"/>${shine}</svg>`;
    };
    const recordSec = () => {
      const M = ctx.medalInfo(), n = M.filter(m => m.got).length;
      const prog = m => m.area != null ? `${m.cur}% cleared` : m.goal >= 1e5 ? `${Math.floor(m.cur / m.goal * 100)}% of $${fmt(m.goal).replace('.00', '')}` // money in whole %, so the list isn't rebuilt every second
        : `${m.cur.toLocaleString('en-US')} / ${m.goal.toLocaleString('en-US')}`;
      const tiles = M.map(m => `<div class="medal ${m.got ? 'got' : ''}" title="${m.desc}"><i>${m.icon}</i><b>${m.name}</b><span>${m.got ? '✔ ' + m.desc : m.desc}</span>${m.got ? '' : `<u><s style="width:${Math.round(m.cur / m.goal * 100)}%"></s></u><em>${prog(m)}</em>`}</div>`).join('');
      const outs = ctx.outfits.map(o => { const lock = n < o.need, on = (state.outfit || 'std') === o.id;
        return `<button data-act="outfit" data-id="${o.id}" class="pref outfit ${on ? 'on' : ''} ${lock ? 'lockd' : ''}">${outfitIcon(o)} ${o.name}${lock ? ` <small>🔒 ${o.need}</small>` : on ? ' <small>✔</small>' : ''}</button>`; }).join('');
      // 2026-12-03 eve: the three unearned medals you're closest to, so there's always a next goal in view
      const near = M.filter(m => !m.got && m.cur > 0).sort((a, b) => b.cur / b.goal - a.cur / a.goal).slice(0, 3)
        .map(m => `<b>${m.icon} ${m.name}</b> ${Math.floor(m.cur / m.goal * 100)}%`).join(' · ');
      return `<div class="sub">📜 Service Record · ${n}/${M.length} medals</div>
        <div class="card info-card record"><div class="info"><div class="ds">Medals for yard milestones. They're just for show: they unlock outfits, never shortcuts. They stay with you through new contracts.</div>
        <div class="bar pbar"><div style="width:${Math.round(n / M.length * 100)}%"></div></div>
        ${near ? `<div class="medalnext">🎯 Closest: ${near}</div>` : ''}
        <div class="outfits">${outs}</div><div class="medals">${tiles}</div></div></div>`;
    };
    for (let k = 0; k < AREAS.length; k++) {
      out += areaCard(k);
      const ph = PHASES.find(P => P.area === k); if (ph) out += certCard(ph);
    }
    const I = ctx.prestigeInfo(), N = I.nextScale, pc = v => '+' + Math.round((v - 1) * 100) + '%';
    const next = `<div class="sub">🎖️ New Contract (prestige) · Tier ${ROMAN(I.tier + 1)}</div>
      <div class="card permit prestige ${I.ok ? 'can' : ''}" data-card="prestige"><div class="ic">📜</div><div class="info">
      <div class="nm">Contract ${ROMAN(I.next + 1)} <span class="lv">${state.badges} 🎖️</span></div>
      <div class="ds">${I.ok ? `Sign to earn <b>${I.badges} 🎖️ Merit Badges</b> and start a <b>harder</b> Tier ${ROMAN(I.next + 1)} yard. Clearing more first earns more badges.`
        : '🔒 ' + I.why + '. Then the Ministry offers a harder yard and Merit Badges.'}</div>
      <div class="fx">Tier ${ROMAN(I.next + 1)}: prices ${pc(N.price)} · junk ${pc(N.junk)} · walls ${pc(N.wall)} · values ${pc(N.value)}</div></div>
      ${btn('prestige', '', I.ok ? 'Review' : 'Locked', I.ok, I.why)}</div>`;
    const perks = `<div class="sub">🎖️ Merit perks · ${state.badges} badge${state.badges === 1 ? '' : 's'} to spend (kept forever)</div>` + PERKS.map(q => {
      const L = ctx.perkL(q.id), price = ctx.perkPrice(q.id), maxed = L >= q.max, ok = !maxed && state.badges >= price;
      return `<div class="card ${ok ? 'can' : ''}" data-card="perk-${q.id}"><div class="ic">${q.icon}</div><div class="info">
        <div class="nm">${q.name} <span class="lv">${maxed ? 'MAX' : 'Lv ' + L + '/' + q.max}</span></div><div class="ds">${q.desc}</div>
        <div class="fx">${q.fmt(q.value(L))}${maxed ? '' : ' → <b>' + q.fmt(q.value(L + 1)) + '</b>'}</div></div>
        ${btn('perk', q.id, maxed ? 'MAX' : price + ' 🎖️', ok, maxed ? '' : 'badges')}</div>`;
    }).join('');
    const onoff = (id, label, on, note = '') => `<button data-act="pref" data-id="${id}" class="pref ${on ? 'on' : ''}">${label}: <b>${on ? 'on' : 'off'}</b>${note}</button>`;
    const prefs = `<div class="sub">⚙️ Sound &amp; feel</div><div class="prefs">
      ${onoff('sfx', '🔊 Sound', !state.muted)}${onoff('ambient', '🌬️ Yard ambience', !state.ambientOff && !state.muted)}${onoff('chime', '🛎️ Shop bell chime', !state.noChime && !state.muted)}
      ${ctx.canVibrate() ? onoff('haptics', '📳 Vibration', !state.noHaptics) : '<span class="prefnote">📳 Vibration isn’t available in this browser (iPhone Safari doesn’t let web games vibrate).</span>'}</div>`;
    const backup = `<div class="sub">💾 Save backup</div><div class="prefs">
      <button data-act="backup" data-id="" class="pref">📋 Copy backup code</button><button data-act="restore" data-id="" class="pref">📥 Restore from code</button>
      <span class="prefnote">Last backup: ${ctx.backupAge()}. iPhone can clear a website’s data after weeks unplayed; a code in Notes keeps your yard safe.</span></div>`;
    const stats = `<div class="stats">Earned <span class="earnedV"></span> · picked ${fmt(state.stats.picked)} · crafted ${fmt(state.stats.crafted)} · served ${fmt(state.stats.served)}
      <br><button data-act="reset" data-id="" class="link">Reset progress</button></div>`;
    return out + recordSec() + next + perks + prefs + backup + stats;
  }
  function render(force) {
    const sig = tab + '|' + Math.floor(state.cash) + '|' + JSON.stringify([state.badges, state.perks, state.tools, state.shop, state.staff, state.stations, state.segs, state.beltSpeed, state.areas, state.blockers, state.stock.length, state.phaseDone, state.phase2Done, state.muted, state.ambientOff, state.noHaptics, state.noChime, ctx.medalCount(), state.outfit, tab === 'permits' ? ctx.medalInfo().map(m => Math.floor(m.cur / m.goal * 40)).join('') : '']) + ctx.pctSig();
    storeCash.textContent = '$' + fmt(state.cash);
    if (!force && sig === lastSig) return; lastSig = sig;
    if (!sheet.classList.contains('open')) return;
    // 2026-12-03 pm: only touch the DOM when the cards actually change. The sig includes cash, so with a big allowance
    // the list was rebuilt several times a second and a tap could land on a button that had just been replaced.
    const html = tab === 'tools' ? toolsTab() : tab === 'belt' ? beltTab() : tab === 'shop' ? shopTab() : permitsTab();
    const live = () => { const e = listEl.querySelector('.earnedV'); if (e) e.textContent = '$' + fmt(state.totalEarned); }; // ticks without a rebuild
    if (!force && html === lastHtml) { live(); return; }
    lastHtml = html;
    const scroll = listEl.scrollTop;
    const ox = listEl.querySelector('.outfits')?.scrollLeft || 0;
    listEl.innerHTML = html;
    listEl.scrollTop = scroll;
    const oe = listEl.querySelector('.outfits'); if (oe && ox) oe.scrollLeft = ox;
    live();
  }

  let lastBadge = null;
  function refresh(force) {
    cashEl.textContent = '$' + fmt(state.cash);
    const cap = ctx.capacity(), used = ctx.packWeight();
    // One heavy item can weigh more than your current cap (you can always carry one thing).
    // Show used/max(used, cap) so a 5-weight engine in bare hands reads 5/5, never 5/1.
    const shown = Math.max(cap, used);
    packEl.textContent = `${used}/${shown}`;
    packBar.style.width = (shown ? Math.min(100, used / shown * 100) : 0) + '%';
    packBar.classList.toggle('full', cap > 0 && used >= cap);
    const aff = ctx.anyAffordable();
    if (aff !== lastBadge) { badge.style.display = aff ? 'block' : 'none'; lastBadge = aff; }
    $('#muteBtn').textContent = state.muted ? '🔇' : state.ambientOff ? '🔉' : '🔊';
    const si = ctx.shopInfo();
    shopChip.innerHTML = `🏪 ${state.stock.length}/${si.cap}${si.queue ? ` · 👥${si.queue}` : ''}`;
    shopChip.classList.toggle('alert', si.queue > 0 && !ctx.staff('cashier'));
    { const a = ctx.allowance(); allowEl.textContent = `🏛️ +$${a >= 10 ? Math.round(a) : a < 1 ? a.toFixed(2) : a.toFixed(1).replace(/\.0$/, '')}/s`; } // short so it never clips on a phone
    { const z = areaEl.parentElement; z.classList.remove('tight'); if (z.scrollWidth > z.clientWidth + 1) z.classList.add('tight'); } // keep the allowance readable
    renderBoosts();
    render(force);
  }
  // 2026-12-06 pm: 🔍 finder: with ≤20 pieces left the pill says how many and a tap walks you to the nearest one
  areaEl.parentElement.addEventListener('click', () => { if (areaEl.parentElement.classList.contains('find') && ctx.findGo) ctx.findGo(); });
  function setArea(name, pct, clean, left) {
    areaEl.parentElement.classList.toggle('find', !clean && left > 0);
    // 2026-12-07 pm: short name while finding ("Tip · 🔍 30 left"), so the count never gets cut off at 390 px
    const short = left > 0 && !clean ? name.replace(/^The /, '').replace('Quarantine Tip', 'Tip').replace('Condemned Heights', 'Heights').replace('Contempt Peak', 'Peak') : name;
    areaEl.textContent = short + (clean ? ' · ✅ Clean' : left > 0 ? ` · 🔍 ${left} left` : pct != null ? ` · ${Math.round(pct * 100)}%` : '');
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
  // 2026-12-09 eve: one banner at a time under the HUD. Walking into a dense area shows the 🗺️ area title card, and the
  // "needs the Mini Digger" hint (or the backup-code tip) often popped up at the same moment: objective card + toast +
  // title card stacked over ~40% of the phone screen. While the title card is on screen a new toast waits; a toast that is
  // already showing steps aside (fades out) and comes back with its remaining time once the card has gone.
  const heldToasts = []; let curToast = null; // curToast: { html, ms, shownAt }
  // 2026-12-10 am: the 🗺️ title card is drawn for 4.2 s by a CSS animation that fades out over its last 15% (3.57 s → 4.2 s),
  // but the .show class used for "is the card up?" stayed until the 4.2 s timer. So for ~0.6 s an invisible card still held
  // toasts back. "Up" now means the class is on AND the card is still clearly visible (opacity ≥ 0.2).
  const titleEl0 = document.getElementById('atitle');
  const TITLE_MS = 4200, TITLE_FADE_AT = 0.85;
  let titleShownAt = -1e9, cardComing = false;
  const titleAnimAge = () => {
    const a = titleEl0 && titleEl0.getAnimations ? titleEl0.getAnimations()[0] : null;
    return a && a.currentTime != null ? +a.currentTime : performance.now() - titleShownAt;
  };
  // fade-in (first 8%) counts as up; in the fade-out the card counts as up while it is still clearly visible (opacity ≥ 0.2)
  const titleVisible = () => !!titleEl0 && titleEl0.classList.contains('show')
    && (titleAnimAge() < TITLE_MS * TITLE_FADE_AT || +getComputedStyle(titleEl0).opacity >= 0.2);
  // game code says a title card is about to appear (you just walked into an area) or won't (letter open, seen < 1 min ago)
  function titleComing(v) { cardComing = !!v; if (!cardComing) setTimeout(flushToasts, 0); }
  // 2026-12-12 am: several toasts could pile up behind one title card (e.g. 📜 Service Record + a 🎮 find + a "needs the tool"
  // hint) and then play one after another for 10+ s, the hints long after you had walked past the thing they were about.
  // Toasts now carry a kind: 'hint' (context hints: needs a tool, pack full, can't play this spot, trade needs junk) or
  // normal (medals, finds, purchases, story). A newer hint replaces a waiting one, hints that waited > 6 s are dropped,
  // the queue drops hints before anything else, and while more toasts are waiting each one shows a little shorter.
  const HINT_STALE_MS = 6000, QUEUE_MS = 2600;
  function showToast(html, ms, hint) {
    const place = () => { const hb = document.getElementById('hud')?.getBoundingClientRect(); if (hb && hb.bottom > 0) toastEl.style.top = Math.round(Math.min(hb.bottom + 8, window.innerHeight * 0.4)) + 'px'; placeTitle(); };
    toastEl.innerHTML = html; toastEl.classList.add('show'); place(); requestAnimationFrame(place); setTimeout(place, 400);
    curToast = { html, ms, shownAt: performance.now(), hint: !!hint };
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { curToast = null; toastEl.classList.remove('show'); setTimeout(() => { placeTitle(); flushToasts(); }, 260); }, ms);
  }
  function holdCurrentToast() {
    if (!curToast || !toastEl.classList.contains('show')) return;
    const left = curToast.ms - (performance.now() - curToast.shownAt);
    clearTimeout(toastTimer); toastEl.classList.remove('show'); setTimeout(placeTitle, 260); // let the card glide up into the toast's slot
    // 2026-12-10 am: keep it even if little time is left (it used to be dropped under 1.2 s); a returning toast shows ≥ 1.6 s
    heldToasts.unshift({ html: curToast.html, ms: Math.max(left, 1600), hint: curToast.hint, at: performance.now() });
    curToast = null;
  }
  let droppedHints = 0;
  function flushToasts() {
    if (titleVisible() || cardComing || curToast) return;
    const now = performance.now();
    for (let i = heldToasts.length - 1; i >= 0; i--) if (heldToasts[i].hint && now - heldToasts[i].at > HINT_STALE_MS) { heldToasts.splice(i, 1); droppedHints++; }
    if (!heldToasts.length) return;
    const t = heldToasts.shift();
    showToast(t.html, heldToasts.length ? Math.max(1600, Math.min(t.ms, QUEUE_MS)) : t.ms, t.hint);
  }
  function toast(html, ms = 2200, opts) {
    const hint = !!(opts && opts.hint);
    // 2026-12-10 am: also while a title card is on its way (the ~0.4 s after walking into an area), so the toast doesn't
    // pop up just before the card and then step aside for it.
    if (titleVisible() || (cardComing && !curToast)) {
      const dup = heldToasts.find(t => t.html === html); if (dup) { dup.ms = Math.max(dup.ms, ms); dup.at = performance.now(); return; } // same hint once
      if (hint) { const old = heldToasts.findIndex(t => t.hint); if (old >= 0) { heldToasts.splice(old, 1); droppedHints++; } } // newest hint wins
      heldToasts.push({ html, ms, hint, at: performance.now() });
      if (heldToasts.length > 3) { const h = heldToasts.findIndex(t => t.hint); heldToasts.splice(h >= 0 ? h : 0, 1); droppedHints++; }
      return; }
    // sit just under the HUD (objective card, boosts) instead of on top of it
    // 2026-12-05 pm: measured again after layout; a toast fired while the game loads used to sit on the objective card
    showToast(html, ms, hint); }
  // 2026-12-07 pm: the 🗺️ area title card and toasts used to print over each other (card fixed at 168 px, toast under the HUD).
  // The card now sits under the HUD, or under the toast while one is showing, and glides down/up when a toast comes and goes.
  function placeTitle() {
    const el = document.getElementById('atitle'); if (!el) return;
    const hb = document.getElementById('hud')?.getBoundingClientRect(); let top = hb && hb.bottom > 0 ? hb.bottom + 10 : 168;
    if (toastEl.classList.contains('show')) { const tb = toastEl.getBoundingClientRect(); if (tb.height > 0) top = Math.max(top, Math.round(parseFloat(toastEl.style.top) || tb.top) + tb.height + 8); }
    el.style.top = Math.round(Math.min(top, window.innerHeight * 0.42)) + 'px';
  }

  // world-space floating text
  const floatsEl = $('#floats'); const floats = []; const v3 = new THREE.Vector3();
  function float(text, pos, cls = 'cash') {
    if (floats.length > 40) { const f = floats.shift(); f.el.remove(); }
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text; floatsEl.appendChild(el);
    // 2026-12-05 eve: pops that start on top of a young one (two sales at a till in the same moment, a VIP second item,
    // a wish tip) used to print over each other ("+$$5̶2̶0"). They now stack upwards on screen, one line each.
    // spacing = the pop's own height at its 1.2× peak scale, so big cash pops and small item pops both clear each other
    const [x0, y0] = project(pos), gap = Math.max(26, (el.offsetHeight || 34) * 1.25); let oy = 0, dx = (Math.random() - 0.5) * 20;
    for (let guard = 0, hit = true; hit && guard < 8; guard++) {
      hit = false;
      for (const f of floats) {
        if (f.t > 0.9) continue;
        const [fx, fy0] = project(f.pos), fy = fy0 + f.oy - f.t * 60, fxx = fx + f.dx * f.t;
        const g2 = Math.max(gap, f.gap || 0);
        if (Math.abs(fxx - x0) < 95 && Math.abs(fy - (y0 + oy)) < g2 - 1) { oy = fy - y0 - g2; dx = f.dx; hit = true; }
      }
    }
    oy = Math.max(oy, -190);
    el.style.transform = `translate(-50%,-50%) translate(${x0}px,${y0 + oy}px) scale(0.5)`; // placed at once (no top-left flash before the next frame)
    floats.push({ el, pos: pos.clone(), t: 0, life: cls === 'cash' || cls === 'rare' ? 1.6 : 1.1, dx, oy, gap });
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
      f.el.style.transform = `translate(-50%,-50%) translate(${x + f.dx * f.t}px,${y + f.oy - f.t * 60}px) scale(${sc})`;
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
  let hudB = 0, hudT = 0;
  const hudBottom = () => { const now = performance.now(); if (now - hudT > 500) { hudT = now; const h = $('#hud'); hudB = h ? h.getBoundingClientRect().bottom - 6 : 0; } return hudB; };
  function setLabel(key, pos, html, cls = '', onTap) {
    let L = labels.get(key);
    if (!L) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'wlabel';
      const fire = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!L.onTap) return;
        const now = performance.now();
        if (L._fired && now - L._fired < 400) return;
        L._fired = now;
        L.onTap(ev);
      };
      // A short tap fires the label; a drag that starts on it is the joystick (main.js owns the pointer).
      el.addEventListener('pointerdown', ev => {
        ev.preventDefault(); ev.stopPropagation();
        if (ctx.labelDown) ctx.labelDown(ev, () => fire(ev)); else fire(ev);
      });
      el.addEventListener('click', ev => { if (ctx.recentDrag && ctx.recentDrag()) { ev.preventDefault(); ev.stopPropagation(); return; } fire(ev); });
      labelsEl.appendChild(el);
      L = { el, html: '', cls: null, w: 0, onTap: null, _fired: 0 };
      labels.set(key, L);
    }
    L.onTap = onTap || null;
    L.el.style.pointerEvents = L.onTap ? 'auto' : 'none';
    if (!pos) { L.el.style.display = 'none'; return; }
    const [x, y0, z] = project(pos); let y = y0; // let: 2026-12-09 am paused-label clamp below
    if (z > 1 || x < -60 || x > window.innerWidth + 60 || y < -40 || y > window.innerHeight + 40) { L.el.style.display = 'none'; return; }
    L.el.style.display = 'block';
    if (L.html !== html) { L.el.innerHTML = html; L.html = html; L.w = 0; }
    if (L.cls !== cls) { L.el.className = 'wlabel ' + cls; L.cls = cls; L.w = 0; }
    if (!L.w) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
    // 2026-12-09 am: a ⏸️ part-done label is how you find the big object you left half-done, so when its object is on screen but up
    // under the HUD (the object is ahead of you, near the top of the view) it slides down to just under the HUD instead of vanishing.
    // Other labels keep the 2 Dec rule (hidden rather than peeking out half-covered).
    if (/\bpaused\b/.test(cls) && y >= -40 && y < hudBottom() + L.h + 6) y = hudBottom() + L.h + 6;
    // 2026-12-02 eve: a label that would slide under the HUD (cash / area / objective) is hidden instead of peeking out half-covered
    if (y - L.h < hudBottom()) { L.el.style.display = 'none'; return; }
    // keep the whole label on screen (long labels near the edge used to be cut off)
    const half = L.w / 2, vw = window.innerWidth, cx = half * 2 + 12 >= vw ? vw / 2 : Math.min(vw - half - 6, Math.max(half + 6, x));
    L.px = cx; L.py = y;
    if (/\bbubble\b/.test(L.cls)) { L.el.style.transform = `translate(-50%,-100%) translate(${cx}px,${y}px)`; return; }
  }
  // 2026-12-03 pm: de-clutter. In the dense areas a stall, a pad, a spot and a character label can land on top of each
  // other. After all labels are placed, overlapping ones are stacked upwards (tappable "go" labels keep their spot first,
  // then the nearest = lowest on screen). A plain info label that would need to move too far is hidden for that moment.
  // Offsets ease in so labels don't jitter as the camera follows you.
  // 2026-12-05 eve: the bottom controls (🛒 Upgrades, 🛎️ bell pill, clear button) count as already-placed labels, so a pad or
  // stall label near the bottom edge moves up clear of them instead of sitting half under the button.
  let barRects = [], barT = -1e9;
  const bottomRects = () => {
    const now = performance.now(); if (now - barT < 250) return barRects; barT = now; barRects = [];
    for (const id of ['storeBtn', 'bellBtn', 'clearBtn']) {
      const e = document.getElementById(id); if (!e) continue;
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      barRects.push([r.left - 4, r.top - 14, r.right + 4, r.bottom + 4, true]); // the 📜 medal badge pokes ~12 px above the button
    }
    return barRects;
  };
  function layoutLabels() {
    if (window.__noDeclutter) { for (const L of labels.values()) if (L.px != null && L.el.style.display !== 'none') { L.el.style.visibility = ''; L.el.style.transform = `translate(-50%,-100%) translate(${L.px}px,${L.py}px)`; } return; }
    const vis = [];
    for (const L of labels.values()) {
      if (L.el.style.display === 'none' || L.px == null || /\bbubble\b/.test(L.cls || '')) { L.off = 0; continue; }
      L.pri = (L.onTap ? 2 : 0) + (/\bgo\b/.test(L.cls || '') ? 1 : 0);
      vis.push(L);
    }
    vis.sort((a, b) => b.pri - a.pri || b.py - a.py);
    const placed = bottomRects().map(r => r.slice()), top = hudBottom();
    for (const L of vis) {
      const w = L.w, h = L.h, x0 = L.px - w / 2 - 2, x1 = L.px + w / 2 + 2;
      let y = L.py, moved = true, guard = 0, underBar = false;
      while (moved && guard++ < 8) {
        moved = false;
        for (const r of placed) if (x0 < r[2] && x1 > r[0] && y - h - 2 < r[3] && y + 2 > r[1]) { y = r[1] - 3; moved = true; if (r[4]) underBar = true; }
      }
      const want = y - L.py, far = -want > h * 2.6 || y - h < top;
      // a label pushed off the Upgrades button / bell pill by more than that is hidden too (it's covered and can't be tapped there)
      if (far && (!L.onTap || underBar)) { L.el.style.visibility = 'hidden'; L.off = 0; continue; }
      L.el.style.visibility = '';
      L.off = L.off == null || underBar || Math.abs(want - L.off) > h * 3 ? want : L.off + (want - L.off) * 0.3; // off the bar at once, no slide under it
      const fy = L.py + L.off;
      placed.push([x0, fy - h - 2, x1, fy + 2]);
      L.el.style.transform = `translate(-50%,-100%) translate(${L.px}px,${fy}px)`;
    }
  }

  const modalEl = $('#modal'); const queue = []; let modalAt = -1e9;
  function modal({ title, html, buttons = [{ label: 'OK' }] }) {
    if (modalEl.classList.contains('show')) { queue.push({ title, html, buttons }); return; }
    modalEl.querySelector('.mttl').innerHTML = title;
    modalEl.querySelector('.mbody').innerHTML = html;
    const bt = modalEl.querySelector('.mbtns'); bt.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button'); el.textContent = b.label; if (b.cls) el.className = b.cls;
      el.addEventListener('click', () => { if (performance.now() - modalAt < 350) return; closeModal(); b.onClick && b.onClick(); }); // ghost-click guard
      bt.appendChild(el);
    }
    modalEl.classList.add('show'); modalAt = performance.now();
  }
  function closeModal() { modalEl.classList.remove('show'); if (queue.length) setTimeout(() => { if (queue.length && !modalEl.classList.contains('show')) modal(queue.shift()); }, 150); }
  const isModalOpen = () => modalEl.classList.contains('show');
  // 2026-12-06: 🏁 Certified Clean stamp banner (non-blocking: taps go through to the game)
  const stampEl = document.getElementById('stamp'); let stampTimer = 0;
  function stamp(area, quip, n, total) {
    if (!stampEl) return;
    stampEl.innerHTML = `<div class="st-box"><div class="st-top">✅ CERTIFIED CLEAN</div><div class="st-area">${area}</div>
      <div class="st-quip">${quip}</div><div class="st-n">${n} / ${total} areas certified${n >= total ? ' · case closed' : ''}</div></div>`;
    stampEl.classList.remove('show'); void stampEl.offsetWidth; stampEl.classList.add('show');
    clearTimeout(stampTimer); stampTimer = setTimeout(() => stampEl.classList.remove('show'), 3800);
  }
  // 2026-12-07: 🗺️ area title card (non-blocking, fades by itself)
  const titleEl = document.getElementById('atitle'); let titleTimer = 0, titleFadeTimer = 0;
  function areaTitle(c) {
    if (!titleEl) return;
    if (!c) { titleEl.classList.remove('show'); clearTimeout(titleTimer); setTimeout(flushToasts, 260); return; }
    const status = c.clean ? '✅ Certified clean' : `${Math.round(c.pct * 100)}% cleared · ${fmt(c.left)} piece${c.left === 1 ? '' : 's'} left`;
    // locked tools by name (what you still need, max 5), owned ones folded into one green chip so the card stays short
    const need = c.chips.filter(t => !t.have), have = c.chips.filter(t => t.have);
    const list = need.slice(0, 4).map(t => `<span class="need">🔒 ${t.icon} ${t.name}</span>`);
    if (need.length > 4) list.push(`<span class="need">+${need.length - 4} more</span>`);
    if (have.length) list.push(`<span class="have">✓ ${have.map(t => t.icon).join('')}${have.length === 1 ? ' ' + have[0].name : ''}</span>`);
    // 2026-12-12 eve: compact card (class c2). It was 4–5 stacked lines (~95 px) and with the HUD + goal card covered the top
    // ~300 px of the phone on arrival. Now the area number sits beside the name, and the status, the dense-junk warning and the
    // tool chips share one wrapping row: usually 2 lines (~55 px). Same facts, same classes (.at-name, .at-st) as before.
    if (c.dense && !c.clean) list.unshift('<span class="warn">⚠️ Dense: upgrades help</span>');
    const chips = list.length && !c.clean ? list.join('') : '';
    titleEl.innerHTML = `<div class="at-box c2${c.dense ? ' dense' : ''}"><div class="at-head"><span class="at-top">${c.n}/${c.of} · ▲${c.y} m</span><span class="at-name">${c.name}</span></div>
      <div class="at-row"><span class="at-st">${status}</span>${chips}</div></div>`;
    titleStatus = status;
    placeTitle(); titleEl.classList.remove('show'); void titleEl.offsetWidth; titleEl.classList.add('show');
    holdCurrentToast(); // 2026-12-09 eve: a toast already showing steps aside for the card and returns afterwards
    titleShownAt = performance.now(); cardComing = false;
    // 2026-12-10 am: once the fade-out starts the card no longer counts as up, so waiting toasts come back then
    // poll the fade-out: as soon as the card is faint (see titleVisible) the waiting toasts come back
    clearTimeout(titleFadeTimer);
    const pollFade = () => { if (!titleEl.classList.contains('show')) return; if (!titleVisible()) { flushToasts(); return; } titleFadeTimer = setTimeout(pollFade, 120); };
    titleFadeTimer = setTimeout(pollFade, TITLE_MS * TITLE_FADE_AT);
    clearTimeout(titleTimer); titleTimer = setTimeout(() => { titleEl.classList.remove('show'); setTimeout(flushToasts, 300); }, TITLE_MS);
  }
  // 2026-12-09 pm: keep the card's "% cleared · N pieces left" in step with the yard while it is on screen. It was a snapshot
  // from the moment you walked in, so e.g. "94% cleared · 72 pieces left" sat next to the HUD pill "🔍 70 left".
  let titleStatus = '';
  function areaTitleUpdate(text) {
    if (!titleEl || !titleEl.classList.contains('show') || text === titleStatus) return;
    const el = titleEl.querySelector('.at-st'); if (!el) return;
    el.textContent = text; titleStatus = text;
  }
  return { stamp, areaTitle, areaTitleUpdate, heldToasts: () => heldToasts.length, heldList: () => heldToasts.map(t => ({ html: t.html, ms: t.ms, hint: t.hint })), droppedHints: () => droppedHints, titleVisible, titleComing, refresh, render, setArea, setObjective, bumpCash, shakeCash, toast, float, updateFloats, setWork, setLabel, layoutLabels, medalNew, setBell, modal, closeModal, isModalOpen, openStore, closeStore, project };
}
