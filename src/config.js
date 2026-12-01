// All economy + content numbers live here so balancing is one-file work.
// See DESIGN.md for the reasoning behind these values.

export const SAVE_KEY = 'junkyard-save-v1';

// ---- Junk item types --------------------------------------------------------
// value: base sell price ($). rare: sparkles + bigger popup.
export const ITEM_TYPES = {
  bag:     { name: 'Trash Bag',     value: 1,    emoji: '🗑️' },
  can:     { name: 'Soda Can',      value: 2,    emoji: '🥫' },
  bottle:  { name: 'Glass Bottle',  value: 3,    emoji: '🍾' },
  box:     { name: 'Cardboard Box', value: 5,    emoji: '📦' },
  tyre:    { name: 'Old Tyre',      value: 9,    emoji: '🛞' },
  scrap:   { name: 'Scrap Metal',   value: 16,   emoji: '🔩' },
  tv:      { name: 'Old TV',        value: 38,   emoji: '📺' },
  battery: { name: 'Car Battery',   value: 30,   emoji: '🔋' },
  copper:  { name: 'Copper Wire',   value: 45,   emoji: '🧶' },
  engine:  { name: 'Engine Block',  value: 90,  emoji: '⚙️' },
  board:   { name: 'Circuit Board', value: 70,  emoji: '💾' },
  laptop:  { name: 'Old Laptop',    value: 150,  emoji: '💻' },
  server:  { name: 'Server Rack',   value: 400,  emoji: '🗄️' },
  watch:   { name: 'Gold Watch',    value: 250,  emoji: '⌚', rare: true },
  hubcap:  { name: 'Golden Hubcap', value: 600,  emoji: '🌟', rare: true },
  goldbar: { name: 'Gold Bar',      value: 2000, emoji: '🥇', rare: true },
  ring:    { name: 'Diamond Ring',  value: 7500, emoji: '💍', rare: true },
  // Shipwreck Beach (zone 4, added 2026-12-01 pm)
  drift:   { name: 'Driftwood',     value: 110,  emoji: '🪵' },
  buoy:    { name: 'Lost Buoy',     value: 130,  emoji: '🛟' },
  net:     { name: 'Fishing Net',   value: 160,  emoji: '🕸️' },
  motor:   { name: 'Outboard Motor', value: 350, emoji: '🚤' },
  anchor:  { name: 'Ship Anchor',   value: 550,  emoji: '⚓' },
  cannon:  { name: 'Rusty Cannon',  value: 1000, emoji: '💣' },
  coin:    { name: 'Pirate Doubloon', value: 5000, emoji: '🪙', rare: true },
  crown:   { name: 'Pirate Crown',  value: 25000, emoji: '👑', rare: true },
};

// ---- Zones --------------------------------------------------------------------
// Zones sit side by side along +X. Crossing between zones only through the gate
// gap (|z| < GATE_HALF). table: [type, weight, minZoneLevel]
export const GATE_HALF = 3.2;
export const ZONES = [
  {
    id: 'landfill', name: 'Sunny Landfill', cost: 0,
    x0: -18, x1: 18, halfZ: 18,
    ground: 0xc9b37e, ground2: 0xa9c27a, mound: 0x9b7f5a,
    baseMax: 46, spawnEvery: 1.0,
    station: [0, 11],
    table: [
      ['bag', 40, 0], ['can', 30, 0], ['bottle', 20, 0],
      ['box', 16, 1], ['tyre', 12, 2], ['scrap', 9, 3], ['tv', 5, 4],
      ['watch', 0.7, 2],
    ],
  },
  {
    id: 'scrapyard', name: 'Rusty Scrapyard', cost: 2500,
    x0: 18, x1: 60, halfZ: 21,
    ground: 0xb08a68, ground2: 0x9a8f86, mound: 0x7d6b5d,
    baseMax: 62, spawnEvery: 0.9,
    station: [39, 13],
    table: [
      ['tyre', 25, 0], ['scrap', 30, 0], ['battery', 16, 0], ['tv', 12, 0],
      ['copper', 10, 1], ['engine', 6, 2],
      ['watch', 1.0, 0], ['hubcap', 0.5, 3],
    ],
  },
  {
    id: 'ewaste', name: 'E-Waste Mountain', cost: 250000,
    x0: 60, x1: 108, halfZ: 24,
    ground: 0x8f8fb8, ground2: 0x7aa0a8, mound: 0x5c5f80,
    baseMax: 76, spawnEvery: 0.8,
    station: [84, 15],
    table: [
      ['tv', 12, 0], ['board', 28, 0], ['copper', 16, 0], ['laptop', 14, 0],
      ['server', 6, 2],
      ['goldbar', 0.8, 0], ['ring', 0.35, 2],
    ],
  },
  {
    id: 'beach', name: 'Shipwreck Beach', cost: 8000000,
    x0: 108, x1: 162, halfZ: 26,
    ground: 0xead7a4, ground2: 0xd9c28a, mound: 0xc9ad78,
    baseMax: 84, spawnEvery: 0.75,
    station: [133, 17],
    wreck: [148, -10, 4.2], // landmark shipwreck: x, z, collision radius
    table: [
      ['drift', 26, 0], ['net', 22, 0], ['buoy', 18, 0], ['motor', 12, 0],
      ['anchor', 8, 1], ['cannon', 5, 2],
      ['coin', 0.8, 0], ['crown', 0.3, 3],
    ],
  },
];
export const ZONE_ICONS = ['🏜️', '🏭', '🖥️', '🏖️'];

// Zone level rises as you clear junk in that zone: denser piles, bigger spawn
// area, faster respawn and new junk types.
export const ZONE_MAX_LEVEL = 8;
export function zoneLevelThreshold(lvl) { // items cleared to REACH lvl
  return Math.round(20 * Math.pow(lvl, 2.2)); // 20, 92, 224, 421, 689, 1030, 1449, 1948
}
export function zoneMaxItems(zone, lvl, truckLvl) {
  return Math.round(zone.baseMax * (1 + 0.14 * lvl) * (1 + 0.1 * truckLvl));
}
export function zoneSpawnInterval(zone, lvl, truckLvl) {
  return zone.spawnEvery * Math.pow(0.9, lvl) / (1 + 0.25 * truckLvl);
}
export function zoneSpawnFrac(lvl) { // fraction of zone area used for piles
  return Math.min(0.8 + 0.025 * lvl, 1);
}

// ---- Upgrades -------------------------------------------------------------------
// cost(level) = base * growth^level  (level = currently owned level)
const GLOVE_NAMES = ['Bare Hands', 'Work Gloves', 'Padded Gloves', 'Grip Gloves', 'Pro Gloves',
  'Grabber Tool', 'Power Grabber', 'Hydraulic Claw', 'Turbo Claw', 'Vacuum Claw', 'Quantum Claw'];
const BAG_NAMES = ['Pockets', 'Tote Bag', 'Backpack', 'Big Backpack', 'Hiking Pack', 'Wheelbarrow',
  'Trolley', 'Mini Skip', 'Skip', 'Mega Skip'];

export const UPGRADES = [
  {
    id: 'gloves', tab: 'tools', icon: '🧤', name: 'Better Gloves',
    desc: 'Pick up junk faster.', base: 8, growth: 1.6, max: 25,
    value: l => Math.max(0.06, 0.75 * Math.pow(0.88, l)),
    fmt: v => v.toFixed(2) + 's / item',
    tier: l => GLOVE_NAMES[Math.min(Math.floor(l / 2), GLOVE_NAMES.length - 1)],
  },
  {
    id: 'bag', tab: 'tools', icon: '🎒', name: 'Backpack',
    desc: 'Carry more junk per trip.', base: 12, growth: 1.55, max: 30,
    value: l => 8 + 4 * l + Math.floor(l * l / 4),
    fmt: v => v + ' slots',
    tier: l => BAG_NAMES[Math.min(Math.floor(l / 3), BAG_NAMES.length - 1)],
  },
  {
    id: 'boots', tab: 'tools', icon: '👟', name: 'Running Boots',
    desc: 'Move faster.', base: 25, growth: 1.8, max: 12,
    value: l => 4.6 * (1 + 0.09 * l),
    fmt: v => v.toFixed(1) + ' m/s',
  },
  {
    id: 'reach', tab: 'tools', icon: '🦾', name: 'Long Reach',
    desc: 'Grab junk from further away.', base: 30, growth: 1.75, max: 10,
    value: l => 1.7 + 0.32 * l,
    fmt: v => v.toFixed(1) + ' m',
  },
  {
    id: 'multi', tab: 'tools', icon: '🔱', name: 'Multi-Picker',
    desc: 'Grab several items at once.', base: 110, growth: 2.7, max: 6,
    value: l => 1 + l,
    fmt: v => v + ' at once',
  },
  {
    id: 'magnet', tab: 'tools', icon: '🧲', name: 'Junk Magnet',
    desc: 'Auto-pulls nearby junk into your pack.', base: 350, growth: 2.05, max: 10,
    value: l => (l === 0 ? 0 : 2.4 + 0.45 * l),
    fmt: v => (v === 0 ? 'off' : v.toFixed(1) + ' m pull'),
  },
  {
    id: 'appraise', tab: 'tools', icon: '💰', name: "Appraiser's Eye",
    desc: 'All junk sells for more.', base: 80, growth: 1.9, max: 40,
    value: l => Math.pow(1.2, l),
    fmt: v => '×' + v.toFixed(2) + ' value',
  },
  {
    id: 'clearer', tab: 'tools', icon: '💥', name: 'Area Clearer',
    desc: 'Tap 💥 to blast all nearby junk straight into cash.', base: 1500, growth: 2.4, max: 10,
    value: l => (l === 0 ? 0 : 3.5 + 0.5 * l),
    fmt: v => (v === 0 ? 'locked' : v.toFixed(1) + ' m'),
    extra: l => (l === 0 ? '' : ' · ' + clearerCooldown(l).toFixed(0) + 's cooldown'),
  },
  {
    id: 'helper', tab: 'helpers', icon: '🤖', name: 'Helper Bot',
    desc: 'A little robot that collects & sells junk for you (also offline).', base: 500, growth: 2.8, max: 10,
    value: l => l,
    fmt: v => v + ' bots',
  },
  {
    id: 'botspeed', tab: 'helpers', icon: '⚡', name: 'Bot Overclock',
    desc: 'Helper bots move & grab faster.', base: 900, growth: 2.1, max: 10,
    value: l => 1 + 0.18 * l,
    fmt: v => '×' + v.toFixed(2) + ' speed',
    requires: 'helper',
  },
  {
    id: 'truck', tab: 'helpers', icon: '🚛', name: 'Dump Truck Contract',
    desc: 'Denser piles: more junk, faster respawn.', base: 200, growth: 2.0, max: 10,
    value: l => l,
    fmt: v => '+' + (v * 10) + '% piles, +' + (v * 25) + '% spawn',
  },
];
export function clearerCooldown(l) { return Math.max(12, 30 - 2 * (l - 1)); }
export function upgradeCost(u, level) { return Math.ceil(u.base * Math.pow(u.growth, level)); }

// ---- Helpers / offline --------------------------------------------------------
export const HELPER = { speed: 3.2, pickTime: 1.1, carry: 4 };
export const OFFLINE = { efficiency: 0.3, maxHours: 8, minSeconds: 60 };

// ---- Prestige: Recycling Certificates ---------------------------------------------
// Recycling the yard resets the run (cash, upgrades, zones, bots, zone levels) and
// awards certificates based on cash earned THIS run. Certificates are permanent and
// each one adds +bonusPer to every sale (player, bots, blasts, offline).
//   certificates for a run = floor(perSqrt * sqrt(runEarned / unit))
//   $1M -> 5, $4M -> 10, $16M -> 20, $100M -> 50
export const PRESTIGE = {
  unit: 1e6, perSqrt: 5, bonusPer: 0.1,
  minZone: 2,            // must have unlocked E-Waste Mountain (zone index 2)
  startCashPerCert: 25,  // head-start cash after recycling = certs owned × this
};
export function certsForRun(runEarned) {
  return Math.max(0, Math.floor(PRESTIGE.perSqrt * Math.sqrt(Math.max(0, runEarned) / PRESTIGE.unit)));
}
export function runEarnedForCerts(n) { // inverse: cash needed this run for n certificates
  return Math.pow(n / PRESTIGE.perSqrt, 2) * PRESTIGE.unit;
}
export function certMultiplier(certs) { return 1 + PRESTIGE.bonusPer * (certs || 0); }

// ---- Certificate Shop (2026-12-01, after the user picked "add a certificate shop") -----------
// Spend Recycling Certificates on permanent perks. Only UNSPENT certificates give the +10% sale
// bonus, so every purchase is a real trade-off: holding stays strong, the shop is the sink.
// cost(level) = ceil(base * growth^level) certificates. `once: true` = one-off cosmetic.
const money = n => '$' + (n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? +(n / 1e3).toFixed(1) + 'K' : n);
export const CERT_SHOP = [
  { id: 'seed', icon: '💵', name: 'Seed Money', desc: 'Start every recycled run with extra cash.',
    base: 2, growth: 2, max: 5, value: l => (l ? 500 * Math.pow(4, l - 1) : 0), fmt: v => (v ? '+' + money(v) + ' start' : 'none') },
  { id: 'kit', icon: '🧰', name: 'Head-Start Kit', desc: 'Gloves, Backpack, Boots & Reach start each run at this level.',
    base: 3, growth: 2.2, max: 5, value: l => 2 * l, fmt: v => (v ? 'Lv ' + v + ' tools' : 'none') },
  { id: 'magnet', icon: '🧲', name: 'Mega Magnet', desc: 'Junk Magnet pulls from further away.',
    base: 4, growth: 2, max: 5, value: l => 1 + 0.15 * l, fmt: v => '×' + v.toFixed(2) + ' pull radius' },
  { id: 'blast', icon: '💥', name: 'Blast Charge', desc: 'Area Clearer: bigger blast, shorter cooldown.',
    base: 4, growth: 2, max: 5, value: l => l, fmt: v => (v ? '+' + v * 10 + '% radius, −' + v * 8 + '% cooldown' : 'none') },
  { id: 'dock', icon: '🤖', name: 'Bot Dock', desc: '+1 Helper Bot slot per level. Lv 1+ also starts each run with a free bot.',
    base: 5, growth: 2.3, max: 5, value: l => l, fmt: v => '+' + v + ' bot slots' },
  { id: 'night', icon: '🌙', name: 'Night Shift', desc: 'Bots earn more while you are away, for longer.',
    base: 3, growth: 2, max: 5, value: l => l, fmt: v => Math.round((0.3 + 0.1 * v) * 100) + '% offline rate, ' + (8 + 2 * v) + 'h cap' },
  { id: 'lucky', icon: '🍀', name: 'Lucky Finds', desc: 'Rare items spawn more often.',
    base: 3, growth: 2.1, max: 6, value: l => 1 + 0.25 * l, fmt: v => '×' + v.toFixed(2) + ' rare chance' },
  { id: 'hat', icon: '👷', name: 'Golden Hard Hat', desc: 'Cosmetic: a shiny gold hard hat.', base: 5, growth: 1, max: 1, once: true },
  { id: 'vest', icon: '🦺', name: 'Neon Vest', desc: 'Cosmetic: an electric-green hi-vis vest.', base: 4, growth: 1, max: 1, once: true },
  { id: 'botgold', icon: '✨', name: 'Gold-Plated Bots', desc: 'Cosmetic: your helper bots shine gold.', base: 8, growth: 1, max: 1, once: true },
];
export function certShopCost(perk, level) { return Math.ceil(perk.base * Math.pow(perk.growth, level)); }

// ---- Collection Book (2026-12-01 pm) ----------------------------------------------------
// Every junk type you (or your bots) clear is logged. Permanent: survives recycling.
//   each completed zone set -> +setBonus on every sale
//   each star on an item    -> +starBonus on every sale
// Stars: common items at 10 / 100 / 1,000 found; rares at 1 / 5 / 25.
export const BOOK = { setBonus: 0.05, starBonus: 0.01, starsCommon: [10, 100, 1000], starsRare: [1, 5, 25] };
export function itemStars(type, count) {
  const th = ITEM_TYPES[type].rare ? BOOK.starsRare : BOOK.starsCommon;
  return th.filter(t => count >= t).length;
}
export function zoneSetTypes(zi) { return [...new Set(ZONES[zi].table.map(t => t[0]))]; }
export function bookStats(found) {
  found = found || {};
  let stars = 0, sets = 0, entries = 0;
  for (const t in ITEM_TYPES) { const c = found[t] || 0; if (c > 0) entries++; stars += itemStars(t, c); }
  ZONES.forEach((_, zi) => { if (zoneSetTypes(zi).every(t => (found[t] || 0) > 0)) sets++; });
  return { stars, sets, entries, total: Object.keys(ITEM_TYPES).length, maxStars: Object.keys(ITEM_TYPES).length * 3,
    mult: 1 + BOOK.setBonus * sets + BOOK.starBonus * stars };
}

// ---- Goals (2026-12-01 pm) ------------------------------------------------------------------
// A guided chain that doubles as onboarding, followed by endless generated "contracts".
// kind 'abs': progress = metric(c). kind 'delta': progress = metric(c) minus its value when the goal started.
// metric gets c = { s: state, lvl(id), zoneLevel(zi) (1-based), book: bookStats(...) }.
// Hints: buy -> highlight that upgrade, zone -> gate pointer, book/recycle -> open that screen.
// `tut: true` goals are skipped for veterans migrating from an older save.
export const GOALS = [
  { icon: '🖐️', text: 'Pick up 5 pieces of junk', kind: 'delta', metric: c => c.s.lifetimeItems, target: 5, reward: 5, tut: true },
  { icon: '♻️', text: 'Sell 8 items at the ♻️ station', kind: 'delta', metric: c => c.s.stats.sold, target: 8, reward: 10, tut: true },
  { icon: '🧤', text: 'Buy Better Gloves in the Store', kind: 'abs', metric: c => c.lvl('gloves'), target: 1, reward: 15, buy: 'gloves', tut: true },
  { icon: '🎒', text: 'Upgrade the Backpack to Lv 2', kind: 'abs', metric: c => c.lvl('bag'), target: 2, reward: 30, buy: 'bag', tut: true },
  { icon: '💵', text: 'Earn $500 this run', kind: 'abs', metric: c => c.s.runEarned, target: 500, reward: 60, money: true },
  { icon: '⭐', text: 'Reach Sunny Landfill Lv 3', kind: 'abs', metric: c => c.zoneLevel(0), target: 3, reward: 100 },
  { icon: '🔱', text: 'Buy a Multi-Picker', kind: 'abs', metric: c => c.lvl('multi'), target: 1, reward: 150, buy: 'multi' },
  { icon: '🤖', text: 'Hire a Helper Bot', kind: 'abs', metric: c => c.lvl('helper'), target: 1, reward: 250, buy: 'helper' },
  { icon: '🔓', text: 'Unlock the Rusty Scrapyard', kind: 'abs', metric: c => +!!c.s.zones[1], target: 1, reward: 400, zone: 1 },
  { icon: '✨', text: 'Find a rare item', kind: 'abs', metric: c => c.s.stats.rares, target: 1, reward: 500 },
  { icon: '🧲', text: 'Buy a Junk Magnet', kind: 'abs', metric: c => c.lvl('magnet'), target: 1, reward: 600, buy: 'magnet' },
  { icon: '⭐', text: 'Reach Rusty Scrapyard Lv 3', kind: 'abs', metric: c => c.zoneLevel(1), target: 3, reward: 1500 },
  { icon: '🤖', text: 'Run 3 Helper Bots', kind: 'abs', metric: c => c.lvl('helper'), target: 3, reward: 2000, buy: 'helper' },
  { icon: '💥', text: 'Buy the Area Clearer', kind: 'abs', metric: c => c.lvl('clearer'), target: 1, reward: 2500, buy: 'clearer' },
  { icon: '💵', text: 'Earn $50K this run', kind: 'abs', metric: c => c.s.runEarned, target: 5e4, reward: 5000, money: true },
  { icon: '🔓', text: 'Unlock E-Waste Mountain', kind: 'abs', metric: c => +!!c.s.zones[2], target: 1, reward: 10000, zone: 2 },
  { icon: '📖', text: 'Complete a Collection Book set', kind: 'abs', metric: c => c.book.sets, target: 1, reward: 15000, book: true },
  { icon: '🔓', text: 'Unlock Shipwreck Beach', kind: 'abs', metric: c => +!!c.s.zones[3], target: 1, reward: 250000, zone: 3 },
  { icon: '♻️', text: 'Recycle the yard for certificates', kind: 'abs', metric: c => c.s.prestiges, target: 1, reward: 1000, recycle: true },
];
// Round to a "nice" number: 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^k
export function nice(n) {
  if (n <= 10) return Math.max(1, Math.round(n));
  const k = Math.pow(10, Math.floor(Math.log10(n))), m = n / k;
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(x => x >= m - 1e-9) * k;
}
