// Junkyard Tycoon: "Phase 1" (Areas 1-3). Every economy and content number lives here.
// See DESIGN.md for the reasoning. Coordinates: x = east, z = south (+) / north (-), y = up.
// The yard climbs NORTH: each area is a terrace higher than the one before.

export const SAVE_KEY = 'junkyard-yard-v1';
export const SAVE_VERSION = 2;

// ---- Loose items (things you carry) ---------------------------------------------------
// value $, weight (pack units), mat = crafting-station input, find = valuable (goes to your shop)
export const ITEMS = {
  bag:      { name: 'Trash Bag',      value: 2,    w: 1, emoji: '🗑️' },
  can:      { name: 'Soda Can',       value: 3,    w: 1, emoji: '🥫', mat: 'alu' },
  bottle:   { name: 'Glass Bottle',   value: 4,    w: 1, emoji: '🍾', mat: 'glass' },
  box:      { name: 'Cardboard Box',  value: 3,    w: 1, emoji: '📦' },
  toy:      { name: 'Broken Toy',     value: 8,    w: 1, emoji: '🧸' },
  tyre:     { name: 'Old Tyre',       value: 12,   w: 2, emoji: '🛞', mat: 'rubber' },
  scrap:    { name: 'Scrap Metal',    value: 18,   w: 2, emoji: '🔩', mat: 'metal' },
  radio:    { name: 'Old Radio',      value: 22,   w: 2, emoji: '📻', mat: 'elec' },
  litter:   { name: 'Litter Sack',    value: 12,   w: 1, emoji: '🛍️' },
  micro:    { name: 'Microwave',      value: 38,   w: 2, emoji: '♨️', mat: 'elec' },
  tv:       { name: 'Old TV',         value: 48,   w: 3, emoji: '📺', mat: 'elec' },
  pipe:     { name: 'Copper Pipe',    value: 42,   w: 2, emoji: '🪈', mat: 'metal' },
  bike:     { name: 'Old Bicycle',    value: 55,   w: 3, emoji: '🚲', mat: 'metal' },
  fridge:   { name: 'Old Fridge',     value: 75,   w: 4, emoji: '🧊', mat: 'elec' },
  battery:  { name: 'Car Battery',    value: 70,   w: 3, emoji: '🔋' },
  wheel:    { name: 'Alloy Wheel',    value: 85,   w: 3, emoji: '⚙️', mat: 'rubber' },
  copper:   { name: 'Copper Coil',    value: 110,  w: 2, emoji: '🧶', mat: 'metal' },
  laptop:   { name: 'Old Laptop',     value: 140,  w: 2, emoji: '💻', mat: 'elec' },
  engine:   { name: 'Engine Block',   value: 180,  w: 5, emoji: '🛠️', mat: 'metal' },
  // Phase 2: The Summit (industrial / e-waste)
  solar:    { name: 'Solar Panel',    value: 120,  w: 2, emoji: '🔆', mat: 'glass' },
  aircon:   { name: 'Air-Con Unit',   value: 160,  w: 4, emoji: '❄️', mat: 'elec' },
  server:   { name: 'Server Rack',    value: 210,  w: 3, emoji: '🗄️', mat: 'elec' },
  beam:     { name: 'Steel Beam',     value: 150,  w: 4, emoji: '🏗️', mat: 'metal' },
  motor:    { name: 'Electric Motor', value: 240,  w: 3, emoji: '⚡', mat: 'metal' },
  transformer: { name: 'Transformer', value: 320,  w: 5, emoji: '🔌', mat: 'metal' },
  // valuable finds -> your shop (sold to customers with markup)
  watch:    { name: 'Gold Watch',     value: 350,  w: 1, emoji: '⌚', find: true },
  vase:     { name: 'Antique Vase',   value: 1200, w: 2, emoji: '🏺', find: true },
  guitar:   { name: 'Vintage Guitar', value: 2000, w: 2, emoji: '🎸', find: true },
  goldbar:  { name: 'Gold Bar',       value: 2500, w: 2, emoji: '🥇', find: true },
  painting: { name: 'Lost Painting',  value: 4000, w: 2, emoji: '🖼️', find: true },
  trophy:   { name: 'Gold Trophy',    value: 5000, w: 2, emoji: '🏆', find: true },
  safe:     { name: 'Old Safe',       value: 8000, w: 4, emoji: '🔐', find: true },
  meteorite:{ name: 'Meteorite',      value: 12000, w: 3, emoji: '☄️', find: true },
};

// ---- Yard objects (things you work on) ---------------------------------------------------
// tool: what you need. work: base seconds. yields: items that pop out when it breaks.
//   hand = pick up (needs pack space)   shovel = dig a mound   vacuum = suck a litter patch
//   digger = break a car wreck / bale   hazmat = seal a toxic barrel (government bounty)
//   magnet = lift a shipping container / steel beam stack (Phase 2)
export const OBJECTS = {
  mound:   { name: 'Buried Junk',      tool: 'shovel', work: 3.5, emoji: '⛰️' },
  litter:  { name: 'Litter Patch',     tool: 'vacuum', work: 2.6, emoji: '🌫️' },
  wreck:   { name: 'Car Wreck',        tool: 'digger', work: 18,   emoji: '🚗', solid: 1.9 },
  bale:    { name: 'Compacted Bale',   tool: 'digger', work: 12,   emoji: '🧱', solid: 1.2 },
  barrel:  { name: 'Toxic Barrel',     tool: 'hazmat', work: 6,   emoji: '☣️', bounty: 300 },
  wall:    { name: 'Trash Wall',       tool: 'shovel', work: 28,  emoji: '🧱', blocker: true },
  pileup:  { name: 'Wreck Pile-up',    tool: 'digger', work: 40,  emoji: '🚧', blocker: true },
  container: { name: 'Shipping Container', tool: 'magnet', work: 34, emoji: '📦', solid: 1.7 },
  beams:   { name: 'Steel Beam Stack', tool: 'magnet', work: 18,  emoji: '🏗️', solid: 1.2 },
  crane:   { name: 'Fallen Crane',     tool: 'digger', work: 55,  emoji: '🏗️', blocker: true },
};

// ---- The three Phase 1 areas -------------------------------------------------------------
// Each area is a terrace (y = floor height). A ramp (|x| < RAMP_HALF) climbs from the previous
// area's north edge; a blocker sits at the bottom of that ramp and a government gate needs a permit.
// gen lists what gets placed (deterministic, seeded). Nothing respawns.
//   loose: [type, count]   mounds/litter: count + yield pool   heavy: [kind, count, yields]
export const RAMP_HALF = 4.4;
export const RAMP_LEN = 6;
export const HUB = { x0: -20, x1: 20, z0: 0, z1: 24 };
export const AREAS = [
  {
    id: 'foothills', name: 'The Foothills', y: 0, x0: -20, x1: 20, z0: -40, z1: 0,
    ground: 0xc9b37e, ground2: 0xb59f6c, cliff: 0x9b7f5a, mound: 0x8d6e4c,
    permit: 0, needClear: 0, allowance: 0.4,
    gen: {
      loose: [['bag', 46], ['can', 30], ['bottle', 24], ['box', 14], ['toy', 14], ['tyre', 10], ['scrap', 10]],
      mounds: 14, moundPool: ['toy', 'radio', 'scrap', 'can', 'bottle', 'radio'], moundYield: 2,
      litter: 5, litterYield: 2, litterBonus: ['can', 'bottle'],
      heavy: [],
      finds: [['watch', 'mound']],
    },
  },
  {
    id: 'slopes', name: 'The Slopes', y: 3, x0: -23, x1: 23, z0: -90, z1: -46,
    ground: 0xb79473, ground2: 0x9e8a7a, cliff: 0x86705c, mound: 0x6f5a48,
    permit: 600, needClear: 0.7, blocker: 'wall', allowance: 1,
    gen: {
      loose: [['scrap', 18], ['tyre', 12], ['micro', 10], ['tv', 9], ['pipe', 10], ['bike', 6], ['fridge', 6], ['bottle', 12], ['can', 14]],
      mounds: 16, moundPool: ['radio', 'pipe', 'micro', 'scrap', 'toy', 'tv'], moundYield: 2,
      litter: 18, litterYield: 2, litterBonus: ['can', 'bottle', 'radio'],
      heavy: [['wreck', 4, ['engine', 'wheel', 'scrap']], ['bale', 6, ['scrap', 'can', 'pipe']]],
      finds: [['vase', 'litter'], ['watch', 'mound']],
    },
  },
  {
    id: 'ridge', name: 'The Ridge', y: 6, x0: -26, x1: 26, z0: -146, z1: -96,
    ground: 0x9a9aa8, ground2: 0x8a8274, cliff: 0x6e6a70, mound: 0x5e5658,
    permit: 2000, needClear: 0.7, blocker: 'pileup', allowance: 3,
    gen: {
      loose: [['laptop', 10], ['copper', 12], ['battery', 9], ['wheel', 8], ['scrap', 14], ['tv', 6], ['fridge', 5]],
      mounds: 16, moundPool: ['laptop', 'copper', 'radio', 'scrap', 'micro'], moundYield: 2,
      litter: 16, litterYield: 2, litterBonus: ['can', 'radio', 'micro'],
      heavy: [['wreck', 14, ['engine', 'battery', 'wheel', 'wheel', 'scrap']], ['bale', 18, ['scrap', 'copper', 'can', 'scrap']]],
      barrels: 14,
      finds: [['guitar', 'mound'], ['goldbar', 'bale'], ['painting', 'wreck']],
    },
  },
  {
    id: 'summit', name: 'The Summit', y: 10, x0: -29, x1: 29, z0: -206, z1: -152,
    ground: 0xa3a7b5, ground2: 0x8c8f9c, cliff: 0x5e5866, mound: 0x4f4a55,
    permit: 2500, needClear: 0.9, needPhase: 1, blocker: 'crane', allowance: 4, phase: 2,
    gen: {
      loose: [['solar', 12], ['aircon', 8], ['server', 9], ['motor', 9], ['beam', 6], ['transformer', 5], ['copper', 8], ['laptop', 8], ['battery', 6]],
      mounds: 14, moundPool: ['laptop', 'copper', 'motor', 'server', 'solar', 'micro'], moundYield: 2,
      litter: 12, litterYield: 2, litterBonus: ['radio', 'micro', 'laptop'],
      heavy: [['container', 16, ['server', 'aircon', 'motor', 'transformer']], ['beams', 18, ['beam', 'beam', 'scrap']],
        ['wreck', 6, ['engine', 'battery', 'wheel', 'wheel', 'scrap']], ['bale', 8, ['scrap', 'copper', 'copper', 'can']]],
      barrels: 10,
      finds: [['trophy', 'container'], ['safe', 'container'], ['meteorite', 'mound']],
    },
  },
];
// Phases: each ends when its last area is cleared enough AND the council bond is paid.
// Phase 2 (The Summit) opens only after Phase 1 is certified (needPhase). Beyond the Summit: Phase 3 (roadmap).
export const PHASE_END_CLEAR = 0.9; // Phase 1 needs The Ridge 90% cleared...
export const PHASE_BOND = 25000;    // ...and the Clean Land Bond paid to the council
export const PHASES = [
  { n: 1, area: 2, clear: 0.9, bond: 25000, name: 'Phase 1', letter: 'phase1' },
  { n: 2, area: 3, clear: 0.9, bond: 120000, name: 'Phase 2', letter: 'phase2' },
];

// ---- Tools ------------------------------------------------------------------------------------
// cost(level) = ceil(base * growth^level), level = currently owned level
const CARRY = [1, 3, 5, 8, 12, 16, 20, 25, 30, 36];
const CARRY_NAMES = ['Bare Hands', 'Bucket', 'Sack', 'Wheelbarrow', 'Big Barrow', 'Handcart', 'Trolley', 'Skip Cart', 'Mini Dumper', 'Dumper'];
export const TOOLS = [
  { id: 'carry', icon: '🪣', name: 'Carrying', desc: 'Carry more junk per trip (heavy items take more space).',
    base: 12, growth: 2.05, max: 9, value: l => CARRY[l], fmt: v => v + ' space', tier: l => CARRY_NAMES[l] },
  { id: 'gloves', icon: '🧤', name: 'Work Gloves', desc: 'Pick things up faster.',
    base: 15, growth: 1.65, max: 12, value: l => Math.pow(0.86, l), fmt: v => '×' + (1 / v).toFixed(2) + ' pick speed' },
  { id: 'boots', icon: '👟', name: 'Work Boots', desc: 'Walk faster.',
    base: 30, growth: 1.75, max: 10, value: l => 4.0 * (1 + 0.08 * l), fmt: v => v.toFixed(1) + ' m/s' },
  { id: 'shovel', icon: '🪏', name: 'Shovel', desc: 'Dig up buried junk mounds. Needed to break the Trash Wall.',
    base: 150, growth: 1.9, max: 8, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' dig speed' : 'not owned') },
  { id: 'vacuum', icon: '🌀', name: 'Junk Vacuum', desc: 'Suck up litter patches, and pull light junk into your pack.',
    base: 1000, growth: 1.9, max: 8, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' suction' : 'not owned'),
    extra: l => (l ? ' · ' + vacuumRadius(l).toFixed(1) + ' m pull' : '') },
  { id: 'digger', icon: '🚜', name: 'Mini Digger', desc: 'Break car wrecks and compacted bales. Needed for the Wreck Pile-up.',
    base: 2000, growth: 1.9, max: 6, value: l => (l ? Math.pow(1.35, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' dig power' : 'not owned') },
  { id: 'hazmat', icon: '☣️', name: 'Hazmat Suit', desc: 'Seal toxic barrels safely (the council pays a bounty).',
    base: 8000, growth: 2.2, max: 4, value: l => (l ? Math.pow(1.4, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' sealing speed' : 'not owned') },
  { id: 'magnet', icon: '🧲', name: 'Crane Magnet', desc: 'Lift shipping containers and steel beams, and pull metal junk (any weight) into your pack.',
    base: 12000, growth: 2.0, max: 6, needArea: 3, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' lift power' : 'not owned'),
    extra: l => (l ? ' · ' + magnetRadius(l).toFixed(1) + ' m pull' : '') },
];
export function vacuumRadius(l) { return l ? 2.2 + 0.35 * l : 0; }
export function magnetRadius(l) { return l ? 2.4 + 0.4 * l : 0; }

// ---- Conveyor & crafting stations -------------------------------------------------------------
// The belt starts at the Recycling Depot in the hub and runs north along x = 0. Its far end is the
// hopper where you drop junk. Extending it brings the drop-off into the yard.
export const BELT = {
  depotZ: 19, startEnd: 0, segLen: 5,
  // segment cost: area base * 1.16^(segments already built in that area)
  segBase: [20, 120, 400, 700], segGrowth: 1.16,
  speed: { base: 40, growth: 1.8, max: 10, value: l => 1.0 + 0.45 * l },
};
// Stations sit on the belt in the hub. Items of a matching material are pulled in, processed,
// and come back out as a better product. goods -> your shop; otherwise sold at the depot.
export const STATIONS = [
  { id: 'crusher', icon: '🗜️', name: 'Can Crusher',   mat: 'alu',    out: 'Aluminium Bale', outEmoji: '🧊', mult: 2.5, goods: false, cost: 120,  growth: 1.9, color: 0x8d99ae, z: 16.5, side: -1 },
  { id: 'kiln',    icon: '🔥', name: 'Glass Kiln',    mat: 'glass',  out: 'Glassware',      outEmoji: '🫙', mult: 3,   goods: true,  cost: 400,  growth: 1.9, color: 0xe76f51, z: 13,   side: 1 },
  { id: 'shredder',icon: '♻️', name: 'Tyre Shredder', mat: 'rubber', out: 'Rubber Mats',    outEmoji: '🟫', mult: 2.5, goods: true,  cost: 900,  growth: 1.9, color: 0x2a9d8f, z: 9.5,  side: -1 },
  { id: 'bench',   icon: '🔧', name: 'Repair Bench',  mat: 'elec',   out: 'Refurbished',    outEmoji: '✨', mult: 3,   goods: true,  cost: 1500, growth: 1.9, color: 0x4361ee, z: 6,    side: 1 },
  { id: 'forge',   icon: '⚒️', name: 'Metal Forge',   mat: 'metal',  out: 'Scrap Art',      outEmoji: '🗿', mult: 3,   goods: true,  cost: 3500, growth: 1.9, color: 0xc1121f, z: 2.5,  side: -1 },
];
export const STATION_MAX = 6;
export function stationTime(l) { return 3.2 * Math.pow(0.8, l - 1); }      // seconds per item (l >= 1)
export function stationMult(st, l) { return st.mult + 0.3 * (l - 1); }
export function stationBuffer(l) { return 2 + 2 * l; }

// ---- Your shop ----------------------------------------------------------------------------------
export const SHOP = [
  { id: 'shelves', icon: '🗄️', name: 'Shelves', desc: 'Stock more goods and finds.', base: 100, growth: 1.9, max: 8,
    value: l => 4 + 4 * l, fmt: v => v + ' slots' },
  { id: 'ads', icon: '📣', name: 'Advertising', desc: 'More customers visit.', base: 150, growth: 1.9, max: 8,
    value: l => 20 * Math.pow(0.84, l), fmt: v => '1 every ' + v.toFixed(0) + 's' },
  { id: 'display', icon: '💡', name: 'Fancy Displays', desc: 'Customers pay a bigger markup.', base: 250, growth: 2.0, max: 8,
    value: l => 1.5 + 0.15 * l, fmt: v => '×' + v.toFixed(2) + ' price' },
];
export const STAFF = [
  { id: 'cashier', icon: '🧑‍💼', name: 'Cashier', desc: 'Serves customers so you do not have to stand at the till.', base: 300, growth: 2.2, max: 6,
    value: l => (l ? 2.4 * Math.pow(0.8, l - 1) : 0), fmt: v => (v ? v.toFixed(1) + 's per sale' : 'not hired') },
  { id: 'hand', icon: '👷', name: 'Yard Hand', desc: 'Picks up light loose junk and drops it at the hopper.', base: 600, growth: 2.4, max: 4,
    value: l => l, fmt: v => v + ' hands' },
];
export const HAND = { speed: 2.7, carry: 3, maxW: 3, pickTime: 1.2 };
export const CUSTOMER = { patience: 30, maxQueue: 3, playerServe: 0.9, speed: 2.4 };

// ---- Council allowance / offline -------------------------------------------------------------
// The council pays a small allowance while the yard is being cleared (rate of the highest open area).
// It is the only renewable income, so a broke player can never be stuck forever.
export const OFFLINE = { efficiency: 0.5, maxHours: 6, minSeconds: 60 };

export function cost(u, level) { return Math.ceil(u.base * Math.pow(u.growth, level)); }
