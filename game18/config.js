// Junkyard Tycoon: "Phase 1" (Areas 1-3). Every economy and content number lives here.
// See DESIGN.md for the reasoning. Coordinates: x = east, z = south (+) / north (-), y = up.
// The yard climbs NORTH: each area is a terrace higher than the one before.

export const SAVE_KEY = 'junkyard-yard-v1';
export const SAVE_VERSION = 7;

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
  // Phase 3: the three crackdown areas above the Summit (dense, heavy, overwhelming)
  rubble:   { name: 'Rubble Sack',    value: 18,   w: 2, emoji: '🪨' },
  medwaste: { name: 'Clinic Scrap',   value: 26,   w: 1, emoji: '💉' },
  glasspane:{ name: 'Glass Panes',    value: 60,   w: 2, emoji: '🪟', mat: 'glass' },
  printer:  { name: 'Office Printer', value: 85,   w: 2, emoji: '🖨️', mat: 'elec' },
  cylinder: { name: 'Gas Cylinder',   value: 95,   w: 3, emoji: '🧯', mat: 'metal' },
  trucktyre:{ name: 'Truck Tyre',     value: 80,   w: 4, emoji: '🛞', mat: 'rubber' },
  washer:   { name: 'Washing Machine',value: 150,  w: 4, emoji: '🫧', mat: 'elec' },
  chain:    { name: 'Anchor Chain',   value: 240,  w: 5, emoji: '⛓️', mat: 'metal' },
  vending:  { name: 'Vending Machine',value: 380,  w: 6, emoji: '🥤', mat: 'elec' },
  generator:{ name: 'Diesel Generator', value: 460, w: 6, emoji: '🏭', mat: 'metal' },
  jukebox:  { name: 'Vintage Jukebox', value: 18000, w: 4, emoji: '🎶', find: true },
  keys:     { name: "Warden's Gold Keys", value: 25000, w: 1, emoji: '🗝️', find: true },
  statue:   { name: 'Bronze Statue',  value: 35000, w: 4, emoji: '🗽', find: true },
  jewel:    { name: 'Lost Crown Jewel', value: 60000, w: 1, emoji: '💎', find: true },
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
  // Blockers can be broken by hand (handWork seconds) but the right tool is many times faster.
  // yields spill out when the wall comes down, so a broke player can still earn.
  wall:    { name: 'Trash Wall',       tool: 'shovel', work: 28,  emoji: '🧱', blocker: true, handWork: 200,
    yields: ['bag', 'bag', 'can', 'bottle', 'box', 'tyre', 'tyre', 'scrap', 'scrap', 'scrap', 'toy', 'radio'] },
  pileup:  { name: 'Wreck Pile-up',    tool: 'digger', work: 40,  emoji: '🚧', blocker: true, handWork: 420,
    yields: ['scrap', 'scrap', 'wheel', 'engine', 'battery', 'tyre', 'pipe', 'copper'] },
  container: { name: 'Shipping Container', tool: 'magnet', work: 34, emoji: '📦', solid: 1.7 },
  beams:   { name: 'Steel Beam Stack', tool: 'magnet', work: 18,  emoji: '🏗️', solid: 1.2 },
  crane:   { name: 'Fallen Crane',     tool: 'digger', work: 55,  emoji: '🏗️', blocker: true, handWork: 540,
    yields: ['beam', 'beam', 'scrap', 'scrap', 'motor', 'copper', 'copper', 'engine'] },
  // Phase 3 (areas 5-7). New heavy kinds and the three walls. Hand-digging a wall is possible but punishing.
  slab:    { name: 'Concrete Slab',    tool: 'jackhammer', work: 9,  emoji: '🧱', solid: 1.1 },
  heap:    { name: 'Packed Junk Heap', tool: 'bulldozer',  work: 14, emoji: '🗑️', solid: 1.5 },
  hulk:    { name: 'Scrapped Bus',     tool: 'torch',      work: 24, emoji: '🚌', solid: 2.0 },
  // handFloor: Gloves can only speed bare-hand work on these walls down to this factor (they stay slow by hand)
  barrier: { name: 'Quarantine Barrier', tool: 'jackhammer', work: 70,  emoji: '🚫', blocker: true, handWork: 1080, handFloor: 0.6,
    yields: ['rubble', 'rubble', 'rubble', 'rubble', 'cylinder', 'cylinder', 'printer', 'medwaste', 'medwaste', 'washer', 'chain', 'copper'] },
  landslide: { name: 'Junk Landslide', tool: 'bulldozer',  work: 90,  emoji: '🌋', blocker: true, handWork: 1500, handFloor: 0.6,
    yields: ['rubble', 'rubble', 'rubble', 'washer', 'washer', 'vending', 'generator', 'chain', 'cylinder', 'trucktyre', 'server', 'motor'] },
  barricade: { name: 'Scrap Barricade', tool: 'torch',     work: 110, emoji: '⛓️', blocker: true, handWork: 2100, handFloor: 0.6,
    yields: ['chain', 'chain', 'generator', 'generator', 'vending', 'transformer', 'beam', 'beam', 'motor', 'cylinder', 'rubble', 'rubble'] },
};

// ---- The three Phase 1 areas -------------------------------------------------------------
// Each area is a terrace (y = floor height). A ramp (|x| < RAMP_HALF) climbs from the previous
// area's north edge; a blocker sits at the bottom of that ramp and the wall is the only gate (no cash permit).
// gen lists what gets placed (deterministic, seeded). Nothing respawns.
//   loose: [type, count]   mounds/litter: count + yield pool   heavy: [kind, count, yields]
export const RAMP_HALF = 4.4;
export const RAMP_LEN = 6;
export const HUB = { x0: -20, x1: 20, z0: 0, z1: 24 };
export const AREAS = [
  {
    id: 'foothills', name: 'The Foothills', y: 0, x0: -20, x1: 20, z0: -40, z1: 0,
    ground: 0xc9b37e, ground2: 0xb59f6c, cliff: 0x9b7f5a, mound: 0x8d6e4c,
    permit: 0, needClear: 0, allowance: 0.4, // no cash toll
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
    permit: 0, needClear: 0, blocker: 'wall', allowance: 1,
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
    permit: 0, needClear: 0, blocker: 'pileup', allowance: 3,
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
    permit: 0, needClear: 0, blocker: 'crane', allowance: 4, phase: 2,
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
  // ---- Phase 3: three crackdown areas above the Summit. Each is bigger than the last and far denser:
  // loose junk is packed into piles (overlapping, stacked), lots of it is heavy, and the big kinds need new tools.
  {
    id: 'quarantine', name: 'The Quarantine Tip', y: 15, x0: -33, x1: 33, z0: -276, z1: -212,
    ground: 0x9fa58f, ground2: 0x8a8f78, cliff: 0x5b6150, mound: 0x4e5446,
    permit: 0, needClear: 0, blocker: 'barrier', allowance: 6, phase: 3,
    gen: {
      dense: { piles: 30, pileR: 2.4, spacing: 0.5, stack: 0.5, mult: 1.35 },
      loose: [['rubble', 170], ['medwaste', 100], ['bag', 60], ['can', 60], ['bottle', 50], ['glasspane', 34], ['printer', 34],
        ['cylinder', 30], ['trucktyre', 22], ['washer', 22], ['laptop', 16], ['server', 10], ['motor', 10]],
      mounds: 30, moundPool: ['medwaste', 'rubble', 'printer', 'cylinder', 'laptop', 'radio'], moundYield: 3,
      litter: 30, litterYield: 3, litterBonus: ['medwaste', 'printer', 'can'],
      heavy: [['slab', 26, ['rubble', 'rubble', 'rubble', 'cylinder']], ['container', 10, ['server', 'washer', 'aircon', 'motor']],
        ['wreck', 6, ['engine', 'battery', 'wheel', 'trucktyre', 'scrap']], ['bale', 10, ['scrap', 'copper', 'can', 'rubble']]],
      barrels: 30,
      finds: [['jukebox', 'slab'], ['keys', 'mound']],
    },
  },
  {
    id: 'condemned', name: 'The Condemned Heights', y: 21, x0: -38, x1: 38, z0: -356, z1: -282,
    ground: 0x8f8a80, ground2: 0x7b766c, cliff: 0x4f4b46, mound: 0x45413c,
    permit: 0, needClear: 0, blocker: 'landslide', allowance: 9, phase: 3,
    gen: {
      dense: { piles: 44, pileR: 2.6, spacing: 0.46, stack: 0.6, mult: 1.4 },
      loose: [['rubble', 300], ['medwaste', 90], ['bag', 110], ['can', 80], ['bottle', 60], ['glasspane', 40], ['printer', 40],
        ['cylinder', 45], ['trucktyre', 35], ['washer', 40], ['chain', 26], ['vending', 18], ['generator', 14], ['server', 14], ['copper', 20]],
      mounds: 36, moundPool: ['rubble', 'printer', 'cylinder', 'copper', 'washer', 'laptop'], moundYield: 3,
      litter: 36, litterYield: 3, litterBonus: ['medwaste', 'printer', 'laptop'],
      heavy: [['heap', 46, ['rubble', 'rubble', 'washer', 'printer', 'cylinder', 'chain']], ['slab', 24, ['rubble', 'rubble', 'rubble', 'cylinder']],
        ['container', 14, ['server', 'washer', 'vending', 'motor']], ['beams', 10, ['beam', 'beam', 'chain']]],
      barrels: 34,
      finds: [['statue', 'heap'], ['keys', 'container']],
    },
  },
  {
    id: 'contempt', name: 'Contempt Peak', y: 28, x0: -44, x1: 44, z0: -446, z1: -362,
    ground: 0x7d7a84, ground2: 0x6a6772, cliff: 0x403d48, mound: 0x37343e,
    permit: 0, needClear: 0, blocker: 'barricade', allowance: 14, phase: 3,
    gen: {
      dense: { piles: 60, pileR: 2.8, spacing: 0.42, stack: 0.7, mult: 1.45 },
      loose: [['rubble', 420], ['bag', 170], ['can', 120], ['medwaste', 110], ['bottle', 70], ['glasspane', 50], ['printer', 50],
        ['cylinder', 60], ['trucktyre', 45], ['washer', 50], ['chain', 40], ['vending', 30], ['generator', 26], ['transformer', 14], ['server', 16], ['motor', 16]],
      mounds: 40, moundPool: ['rubble', 'cylinder', 'copper', 'washer', 'motor', 'server'], moundYield: 3,
      litter: 40, litterYield: 3, litterBonus: ['medwaste', 'printer', 'laptop'],
      heavy: [['hulk', 26, ['generator', 'vending', 'chain', 'washer', 'trucktyre', 'rubble', 'rubble', 'cylinder']],
        ['heap', 50, ['rubble', 'rubble', 'washer', 'printer', 'cylinder', 'chain']], ['slab', 26, ['rubble', 'rubble', 'rubble', 'cylinder']],
        ['container', 14, ['server', 'vending', 'generator', 'transformer']]],
      barrels: 40,
      finds: [['jewel', 'hulk'], ['statue', 'heap'], ['jukebox', 'container']],
    },
  },
];
// Phase certificates (optional honour). Paying a bond does NOT unlock the next area — the wall does.
// Beyond the Summit: Phase 3 (roadmap only, not built).
export const PHASE_END_CLEAR = 0.9;
export const PHASE_BOND = 25000;
export const PHASES = [
  { n: 1, area: 2, clear: 0.9, bond: 25000, name: 'Phase 1', letter: 'phase1' },
  { n: 2, area: 3, clear: 0.9, bond: 120000, name: 'Phase 2', letter: 'phase2' },
];
// Historical cash permit prices, used only to refund v1/v2 saves that already paid them.
export const OLD_PERMIT_PRICES = [0, 600, 2000, 2500];
export const LAST_V3_AREAS = 4; // areas that existed before save v4 (Phase 3 added three more)

// ---- Tools ------------------------------------------------------------------------------------
// cost(level) = ceil(base * growth^level), level = currently owned level
const CARRY = [1, 3, 5, 8, 12, 16, 20, 25, 30, 36, 44, 54, 66, 80, 96];
const CARRY_NAMES = ['Bare Hands', 'Bucket', 'Sack', 'Wheelbarrow', 'Big Barrow', 'Handcart', 'Trolley', 'Skip Cart', 'Mini Dumper', 'Dumper',
  'Skip Truck', 'Tipper Lorry', 'Roll-off Truck', 'Hook-lift Truck', 'Mega Hauler'];
export const TOOLS = [
  { id: 'carry', icon: '🪣', name: 'Carrying', desc: 'Carry more junk per trip (heavy items take more space).',
    base: 12, growth: 2.05, max: 14, value: l => CARRY[l], fmt: v => v + ' space', tier: l => CARRY_NAMES[l] },
  { id: 'gloves', icon: '🧤', name: 'Work Gloves', desc: 'Pick things up faster.',
    base: 15, growth: 1.65, max: 12, value: l => Math.pow(0.86, l), fmt: v => '×' + (1 / v).toFixed(2) + ' pick speed' },
  { id: 'boots', icon: '👟', name: 'Work Boots', desc: 'Walk faster.',
    base: 30, growth: 1.75, max: 10, value: l => 4.0 * (1 + 0.08 * l), fmt: v => v.toFixed(1) + ' m/s' },
  { id: 'shovel', icon: '🪏', name: 'Shovel', desc: 'Dig up buried junk mounds. Makes breaking the Trash Wall much faster.',
    base: 150, growth: 1.9, max: 8, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' dig speed' : 'not owned') },
  { id: 'vacuum', icon: '🌀', name: 'Junk Vacuum', desc: 'Suck up litter patches, and pull light junk into your pack.',
    base: 1000, growth: 1.9, max: 12, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' suction' : 'not owned'),
    extra: l => (l ? ' · ' + vacuumRadius(l).toFixed(1) + ' m pull' : '') },
  { id: 'digger', icon: '🚜', name: 'Mini Digger', desc: 'Break car wrecks and compacted bales. Makes the Wreck Pile-up and Fallen Crane much faster.',
    base: 2000, growth: 1.9, max: 6, value: l => (l ? Math.pow(1.35, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' dig power' : 'not owned') },
  { id: 'hazmat', icon: '☣️', name: 'Hazmat Suit', desc: 'Seal toxic barrels safely (the council pays a bounty).',
    base: 8000, growth: 2.2, max: 4, value: l => (l ? Math.pow(1.4, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' sealing speed' : 'not owned') },
  { id: 'magnet', icon: '🧲', name: 'Crane Magnet', desc: 'Lift shipping containers and steel beams, and pull metal junk (any weight) into your pack.',
    base: 12000, growth: 2.0, max: 9, needArea: 3, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' lift power' : 'not owned'),
    extra: l => (l ? ' · ' + magnetRadius(l).toFixed(1) + ' m pull' : '') },
  // ---- Phase 3 pickup upgrades and tools (all need you to reach the Summit or higher)
  { id: 'reach', icon: '🦾', name: 'Grabber Arm', desc: 'Grab junk (and work objects) from further away.',
    base: 6000, growth: 1.95, max: 6, needArea: 3, value: l => 1.25 + 0.3 * l, fmt: v => v.toFixed(2) + ' m reach' },
  { id: 'multigrab', icon: '🤲', name: 'Multi-Grab Rake', desc: 'Every grab also scoops up nearby junk that fits in your pack.',
    base: 15000, growth: 2.2, max: 5, needArea: 4, value: l => 1 + l, fmt: v => v + ' item' + (v > 1 ? 's' : '') + ' per grab' },
  { id: 'drone', icon: '🛸', name: 'Auto-Grab Drone', desc: 'Hovers over you and grabs junk (weight ≤ 3) into your pack on its own.',
    base: 60000, growth: 2.3, max: 5, needArea: 4, value: l => 0.6 * l, fmt: v => (v ? v.toFixed(1) + ' grabs/s' : 'not owned'),
    extra: l => (l ? ' · ' + droneRadius(l).toFixed(1) + ' m' : '') },
  { id: 'jackhammer', icon: '🔨', name: 'Jackhammer', desc: 'Break concrete slabs. Makes the Quarantine Barrier much faster.',
    base: 30000, growth: 1.9, max: 6, needArea: 3, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' breaking' : 'not owned') },
  { id: 'bulldozer', icon: '🛻', name: 'Bulldozer', desc: 'Shove packed junk heaps apart. Makes the Junk Landslide much faster.',
    base: 90000, growth: 1.9, max: 6, needArea: 4, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' push' : 'not owned') },
  { id: 'torch', icon: '⚡', name: 'Plasma Cutter', desc: 'Cut scrapped buses open. Makes the Scrap Barricade much faster.',
    base: 200000, growth: 1.9, max: 6, needArea: 5, value: l => (l ? Math.pow(1.3, l - 1) : 0), fmt: v => (v ? '×' + v.toFixed(2) + ' cutting' : 'not owned') },
];
export function droneRadius(l) { return l ? 4 + 0.6 * l : 0; }
export function vacuumRadius(l) { return l ? 2.2 + 0.35 * l : 0; }
export function magnetRadius(l) { return l ? 2.4 + 0.4 * l : 0; }

// ---- Conveyor & crafting stations -------------------------------------------------------------
// The belt starts at the Recycling Depot in the hub and runs north along x = 0. Its far end is the
// hopper where you drop junk. Extending it brings the drop-off into the yard.
export const BELT = {
  depotZ: 19, startEnd: 0, segLen: 5,
  // segment cost: area base * 1.16^(segments already built in that area)
  segBase: [20, 120, 400, 700, 1200, 2000, 3500], segGrowth: 1.16,
  // Once an area is open, remaining segments needed to reach its *start* (the entrance)
  // are sold as a bundle at this per-segment catch-up rate — cheap enough at typical
  // arrival cash, without making the rest of the belt in that area free.
  catchup: [0, 35, 70, 140, 400, 900, 2000],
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
  // 2026-12-02 evening: a Summit-tier CHAIN station. It sits last on the belt (just before the depot) and takes
  // high-grade goods that the Repair Bench and Metal Forge made from valuable junk (raw value >= minRaw), and
  // refines the precious metal out of them. Slow and small, so it is a choice about what you feed it, not a free multiplier.
  { id: 'refinery', icon: '⚗️', name: 'Bullion Refinery', chain: ['bench', 'forge'], minRaw: 120, out: 'Bullion', outEmoji: '🪙',
    mult: 1.35, multStep: 0.1, timeMult: 2.2, needArea: 3, goods: true, cost: 45000, growth: 2.1, color: 0xd4a017, z: 17.4, side: 1 },
];
export const STATION_MAX = 6;
export function stationTime(l, st) { return 3.2 * Math.pow(0.8, l - 1) * ((st && st.timeMult) || 1); }      // seconds per item (l >= 1)
export function stationMult(st, l) { return st.mult + (st.multStep != null ? st.multStep : 0.3) * (l - 1); }
export function stationBuffer(l, st) { return st && st.chain ? 1 + l : 2 + 2 * l; }
// what a station accepts from the belt: raw junk of its material, or (chain stations) high-grade goods from listed stations
export function stationTakes(st, b) {
  if (st.chain) return !!(b.src && st.chain.includes(b.src) && ITEMS[b.t] && ITEMS[b.t].value >= st.minRaw);
  return b.src === 'raw' && !!b.mat && b.mat === st.mat;
}
// refinery output name: gold from electronics, copper from metalwork
export function chainOutName(st, t) { const m = ITEMS[t] && ITEMS[t].mat; return (m === 'elec' ? 'Gold ' : 'Copper ') + st.out + ' (' + (ITEMS[t] ? ITEMS[t].name : '') + ')'; }

// ---- Your shop ----------------------------------------------------------------------------------
export const SHOP = [
  { id: 'shelves', icon: '🗄️', name: 'Shelves', desc: 'Stock more goods and finds.', base: 100, growth: 1.9, max: 8,
    value: l => 4 + 4 * l, fmt: v => v + ' slots' },
  { id: 'ads', icon: '📣', name: 'Advertising', desc: 'More customers visit.', base: 150, growth: 1.9, max: 8,
    value: l => 20 * Math.pow(0.84, l), fmt: v => '1 every ' + v.toFixed(0) + 's' },
  { id: 'display', icon: '💡', name: 'Fancy Displays', desc: 'Customers pay a bigger markup.', base: 250, growth: 2.0, max: 8,
    value: l => 1.5 + 0.15 * l, fmt: v => '×' + v.toFixed(2) + ' price' },
  { id: 'warehouse', icon: '🏬', name: 'Back-Room Warehouse', desc: 'Extra stock space behind every shop.', base: 8000, growth: 2.1, max: 5, needArea: 3,
    value: l => 8 * l, fmt: v => '+' + v + ' slots' },
  { id: 'billboard', icon: '🪧', name: 'Motorway Billboard', desc: 'One more customer can queue at each till, and they wait longer.', base: 10000, growth: 2.2, max: 4, needArea: 4,
    value: l => l, fmt: v => '+' + v + ' queue · +' + v * 8 + 's patience' },
  { id: 'vip', icon: '💎', name: 'VIP Collectors', desc: 'Some customers buy a second item.', base: 20000, growth: 2.3, max: 5, needArea: 4,
    value: l => 0.1 * l, fmt: v => Math.round(v * 100) + '% buy two' },
];
export const STAFF = [
  { id: 'cashier', icon: '🧑‍💼', name: 'Cashier', desc: 'Serves customers so you do not have to stand at the till.', base: 300, growth: 2.2, max: 6,
    value: l => (l ? 2.4 * Math.pow(0.8, l - 1) : 0), fmt: v => (v ? v.toFixed(1) + 's per sale' : 'not hired') },
  { id: 'hand', icon: '👷', name: 'Yard Hand', desc: 'Picks up light loose junk and drops it on the conveyor.', base: 600, growth: 2.4, max: 4,
    value: l => l, fmt: v => v + (v === 1 ? ' hand' : ' hands') },
  { id: 'hauler', icon: '🦺', name: 'Heavy Hauler', desc: 'Like a Yard Hand, but lifts heavy junk (weight ≤ 6) and carries 8.', base: 20000, growth: 2.4, max: 3, needArea: 4,
    value: l => l, fmt: v => v + (v === 1 ? ' hauler' : ' haulers') },
  { id: 'sorter', icon: '🧮', name: 'Belt Sorter', desc: 'Sorts raw junk at the depot so it sells for more.', base: 12000, growth: 2.3, max: 5, needArea: 3,
    value: l => 1 + 0.06 * l, fmt: v => '×' + v.toFixed(2) + ' depot price' },
  // 2026-12-03: wish-aware shop staff. Steers collectors toward what is on your shelves, so more wishes end in a +30% tip.
  { id: 'assistant', icon: '🛍️', name: 'Shop Assistant', desc: 'Shows collectors what’s on your shelves: more wishes match your stock (+30% tip), and queues wait longer.', base: 6000, growth: 2.3, max: 3, needArea: 2,
    value: l => l, fmt: v => (v ? Math.round(v * 30) + '% wishes steered · +' + v * 5 + 's wait' : 'not hired') },
  { id: 'foreman', icon: '📋', name: 'Foreman', desc: 'Yard Hands and Haulers walk faster and carry more.', base: 25000, growth: 2.5, max: 4, needArea: 4,
    value: l => l, fmt: v => '+' + Math.round(v * 20) + '% speed · +' + v + ' carry' },
];
export const HAND = { speed: 2.7, carry: 3, maxW: 3, pickTime: 1.2 };
export const HAULER = { speed: 2.4, carry: 8, maxW: 6, pickTime: 1.6 };
export const CUSTOMER = { patience: 30, maxQueue: 3, playerServe: 0.9, speed: 2.4 };

// ---- Side lots: a shop on the RIGHT of every area, wayside folk on the LEFT -----------------
// Shops are branches of the same business (shared stock). Traders pay less than stations / the
// shop markup, so they are convenient, not a free win. Hiring uses the same staff prices as the Store.
export function sideLots(k) {
  const A = AREAS[k];
  const z = (A.z0 + A.z1) / 2 + (A.z1 - A.z0) * 0.06; // a little south of centre, clear of ramps
  return {
    shopX: A.x1 - 3.8, shopZ: z,
    serveX: A.x1 - 7.2, serveZ: z,
    campX: A.x0 + 3.8, campZ: z,
  };
}
// Trade rates are deliberately worse than the "proper" path (stations ×2.5–3, shop markup from ×1.5).
export const WAYSIDE = [
  { id: 'pip',   k: 0, role: 'buy',  name: 'Pip the Swapper',   title: 'Travelling trader', icon: '🤝',
    shirt: 0xc1121f, legs: 0x264653, hat: 0xf4a261, hair: 0x4a2c1a,
    rate: 1.15, blurb: 'Buys junk from your pack at ×1.15 depot price. The conveyor and your shop still pay more if you wait.' },
  { id: 'ned',   k: 0, role: 'hire', hire: 'hand',    name: 'Ned the Yard Hand',  title: 'Looking for work', icon: '👷',
    shirt: 0xff7b00, legs: 0x264653, hat: 0xffd60a, hair: 0x4a2c1a,
    blurb: 'Picks up light junk and drops it on the conveyor. Same crew and prices as 🛒 Shop → Staff.' },
  { id: 'greta', k: 1, role: 'craft', name: 'Greta the Salvager', title: 'Roadside salvager', icon: '🔧',
    shirt: 0x2a9d8f, legs: 0x1d3557, hat: 0x8d99ae, hair: 0x9c6644,
    rate: 2.0, blurb: 'Turns matching junk into goods at ×2. A real crafting station pays ×2.5–3, but Greta works right here.' },
  { id: 'mina',  k: 1, role: 'hire', hire: 'cashier', name: 'Mina the Cashier',   title: 'Till expert', icon: '🧑‍💼',
    shirt: 0x2a9d8f, legs: 0x264653, hat: 0xe76f51, hair: 0x4a2c1a,
    blurb: 'Serves customers at every shop till. Same prices as 🛒 Shop → Staff.' },
  { id: 'cora',  k: 2, role: 'pawn', name: 'Cora the Broker',   title: 'Finds & goods broker', icon: '💎',
    shirt: 0x8338ec, legs: 0x1b263b, hat: 0xffd60a, hair: 0x111111,
    rate: 1.25, blurb: 'Pawns a find or a shop good instantly at ×1.25. Your shop markup starts at ×1.5 if you wait for a customer.' },
  { id: 'brick', k: 2, role: 'hire', hire: 'hand',    name: 'Brick the Hauler',  title: 'Heavy lifter', icon: '🧱',
    shirt: 0x9d0208, legs: 0x343a40, hat: 0xadb5bd, hair: 0x111111,
    blurb: 'Another pair of hands for the yard. Same crew and prices as 🛒 Shop → Staff.' },
  { id: 'ivo',   k: 3, role: 'buy',  name: 'Ivo the Smelter',   title: 'Scrap buyer', icon: '⚒️',
    shirt: 0x6c757d, legs: 0x212529, hat: 0xc1121f, hair: 0x4a2c1a,
    rate: 1.2, blurb: 'Pays ×1.2 for anything in your pack. Handy at the top when the depot is a long walk.' },
  { id: 'lila',  k: 3, role: 'hire', hire: 'hand',    name: 'Lila the Runner',   title: 'Summit runner', icon: '🏃',
    shirt: 0x4361ee, legs: 0x264653, hat: 0xf1faee, hair: 0xe9c46a,
    blurb: 'Will join the yard crew and carry light junk to the conveyor. Same prices as 🛒 Shop → Staff.' },
  { id: 'quinn', k: 4, role: 'buy',  name: 'Quinn the Fumigator', title: 'Quarantine contractor', icon: '🧪',
    shirt: 0xd8f3dc, legs: 0x2d6a4f, hat: 0x95d5b2, hair: 0x6c584c,
    rate: 1.2, blurb: 'Buys anything in your pack at ×1.2 depot price, no questions asked.' },
  { id: 'harlan', k: 4, role: 'hire', hire: 'hauler', name: 'Harlan the Hauler', title: 'Ex-docker', icon: '🦺',
    shirt: 0xffb703, legs: 0x1d3557, hat: 0x023047, hair: 0x111111,
    blurb: 'Lifts the heavy stuff your Yard Hands cannot. Same prices as 🛒 Shop → Staff.' },
  { id: 'morris', k: 5, role: 'craft', name: 'Old Morris the Forger', title: 'Backstreet metalworker', icon: '🔥',
    shirt: 0x6a040f, legs: 0x343a40, hat: 0x212529, hair: 0xadb5bd,
    rate: 2.1, blurb: 'Turns matching junk into goods at ×2.1. Your own stations still pay more.' },
  { id: 'suki', k: 5, role: 'hire', hire: 'sorter', name: 'Suki the Sorter', title: 'Sorting-line wizard', icon: '🧮',
    shirt: 0x7209b7, legs: 0x264653, hat: 0xf72585, hair: 0x111111,
    blurb: 'Sorts raw junk at the depot so it sells for more. Same prices as 🛒 Shop → Staff.' },
  { id: 'vale', k: 6, role: 'pawn', name: 'Warden Vale', title: 'Retired prison warden', icon: '⚖️',
    shirt: 0x14213d, legs: 0x000000, hat: 0x14213d, hair: 0xadb5bd,
    rate: 1.3, blurb: 'Pawns a find or shop good at ×1.3 on the spot. A customer at your shop still pays more.' },
  { id: 'bertha', k: 6, role: 'hire', hire: 'foreman', name: 'Big Bertha the Foreman', title: 'Runs a tight crew', icon: '📋',
    shirt: 0xe85d04, legs: 0x3d405b, hat: 0xffd60a, hair: 0x9c6644,
    blurb: 'Makes Yard Hands and Haulers faster and stronger. Same prices as 🛒 Shop → Staff.' },
];

// ---- Council allowance / offline -------------------------------------------------------------
// The council pays a small allowance while the yard is being cleared (rate of the highest open area).
// It is the only renewable income, so a broke player can never be stuck forever.
export const OFFLINE = { efficiency: 0.5, maxHours: 6, minSeconds: 60, toastUnder: 900 }; // toastUnder: a resume after a break shorter than this (s) gets a toast, not the letter

export function cost(u, level) { return Math.ceil(u.base * Math.pow(u.growth, level)); }

// ---------------------------------------------------------------- prestige: new contracts (2026-12-02)
// After Contempt Peak is (nearly) clean, the Ministry offers a NEW CONTRACT: the same 7-area mountain, refilled,
// at a higher difficulty tier. Tier t (0 = first contract) scales the whole run so it is HARDER, not a speedrun:
// prices climb faster than item values, there is more junk, walls and heavy objects take longer.
// Merit Badges buy small, capped, mostly quality-of-life perks that never outweigh the next tier's difficulty.
export const PRESTIGE = {
  area: 6, clear: 0.85,                                  // Contempt Peak 85% cleared
  priceMult: t => 1 + 0.4 * t,                           // every tool / station / shop / staff / belt / bond price
  valueMult: t => 1 + 0.1 * t,                           // every junk item and find value (and barrel bounties)
  junkMult: t => 1 + 0.2 * Math.min(t, 3),               // loose junk per area (capped at tier 3 for phone performance)
  heavyMult: t => 1 + 0.1 * Math.min(t, 3),              // mounds, litter, barrels, wrecks, containers, slabs, heaps, buses
  wallMult: t => 1 + 0.3 * t,                            // wall work, by hand and with the tool
  workMult: t => 1 + 0.12 * t,                           // time to pick up an item / break a heavy object
  // Merit Badges for signing: 4 + 10 x whole-yard cleared fraction (rounded) + 2 x current tier + 1 per bond certified
  badges: (yardPct, tier, bonds) => 4 + Math.round(10 * Math.max(0, Math.min(1, yardPct))) + 2 * tier + bonds,
};
export const ROMAN = n => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n - 1] || String(n);
export const PERKS = [
  { id: 'haggler', icon: '💰', name: 'Haggler', desc: 'Junk at the depot and goods in your shop sell for a little more.',
    cost: [3, 5, 8], max: 3, value: l => 1 + 0.04 * l, fmt: v => '+' + Math.round((v - 1) * 100) + '% sell value' },
  { id: 'belt', icon: '⏩', name: 'Head-Start Belt', desc: 'Start each new contract with Belt Speed Lv 1.',
    cost: [2], max: 1, value: l => l, fmt: v => (v ? 'Belt Speed Lv 1 at start' : 'Belt Speed Lv 0 at start') },
  { id: 'cushion', icon: '💵', name: 'Rainy-Day Fund', desc: 'A small cash cushion at the start of each contract.',
    cost: [2, 3, 4], max: 3, value: l => 100 * l, fmt: v => '$' + v + ' start cash' },
  { id: 'callous', icon: '✋', name: 'Calloused Hands', desc: 'Dig through walls by hand slightly faster.',
    cost: [4, 6], max: 2, value: l => 1 - 0.05 * l, fmt: v => '−' + Math.round((1 - v) * 100) + '% hand-dig time' },
  { id: 'friends', icon: '🤝', name: 'Old Friends', desc: 'Wayside traders give you a slightly better rate (still below stations and your shop).',
    cost: [3, 5], max: 2, value: l => 0.05 * l, fmt: v => '+' + v.toFixed(2) + ' trade rate' },
  { id: 'goldhat', icon: '👷', name: 'Golden Hard Hat', desc: 'Cosmetic: a gold hard hat that stays with you.',
    cost: [1], max: 1, value: l => l, fmt: v => (v ? 'worn' : 'not owned') },
  { id: 'vest', icon: '🦺', name: 'Ministry Hi-Vis', desc: 'Cosmetic: the Ministry\'s blue contractor vest.',
    cost: [1], max: 1, value: l => l, fmt: v => (v ? 'worn' : 'not owned') },
];
// Apply a difficulty tier to the shared definitions (called once at startup, before the yard is generated).
export function applyTier(t) {
  if (!(t > 0)) return;
  const pm = PRESTIGE.priceMult(t), vm = PRESTIGE.valueMult(t), wm = PRESTIGE.wallMult(t), om = PRESTIGE.workMult(t);
  for (const u of [...TOOLS, ...SHOP, ...STAFF, BELT.speed]) u.base = Math.ceil(u.base * pm);
  for (const st of STATIONS) st.cost = Math.ceil(st.cost * pm);
  BELT.segBase = BELT.segBase.map(v => Math.ceil(v * pm));
  BELT.catchup = BELT.catchup.map(v => Math.ceil(v * pm));
  for (const ph of PHASES) ph.bond = Math.ceil(ph.bond * pm / 1000) * 1000;
  for (const it of Object.values(ITEMS)) it.value = Math.round(it.value * vm);
  for (const o of Object.values(OBJECTS)) {
    if (o.blocker) { o.work *= wm; o.handWork = (o.handWork || 240) * wm; }
    else if (o.work) o.work *= om;
    if (o.bounty) o.bounty = Math.round(o.bounty * vm);
  }
}

// ---- Mini-game spots (v6): broken machines hidden in the junk. Each spot gives a short timed boost for a quick touch game.
// Boosts are timed (counted in play time only, so nothing ticks or pays out while the game is closed), never stack
// multiplicatively (same boost: duration extends up to the cap, strength = the better of the two), and every spot has a cooldown
// and a limited number of plays, so they are an option to speed up, not a permanent win.
export const MINI = {
  counts: [2, 3, 3, 4, 6, 7, 9],     // spots per area (more in the denser areas)
  buriedFrac: 0.4,                    // share of spots buried under junk (locked until the junk on top is cleared)
  coverR: 2.3,                        // radius that counts as "junk on top"
  cooldown: 300,                      // seconds of play time between plays of one spot
  uses: 3,                            // plays before a spot is worn out
  near: 2.6, seeR: 9,                 // play distance, glow/discover distance
  minScore: 0.2,                      // below this a game gives no boost
  boosts: {
    speed:    { icon: '⚡', name: 'Speed',    max: 0.45, base: 20, span: 60, cap: 120, desc: 'walking and pickup speed' },
    strength: { icon: '💪', name: 'Strength', max: 0.80, base: 15, span: 45, cap: 90,  desc: 'breaking and digging speed on everything' },
    lucky:    { icon: '🍀', name: 'Lucky',    max: 0.20, base: 30, span: 60, cap: 120, desc: 'sell value of junk and goods' },
  },
  kinds: {
    arcade:  { icon: '🕹️', name: 'Broken Arcade Cabinet', game: 'rush',   boost: 'speed' },
    pinball: { icon: '🎱', name: 'Old Pinball Table',     game: 'whack',  boost: 'speed' },
    toolbox: { icon: '🧰', name: 'Locked Toolbox',        game: 'simon',  boost: 'strength' },
    tyres:   { icon: '🛞', name: 'Tyre-Stack Toss',       game: 'needle', boost: 'strength' },
    slot:    { icon: '🎰', name: 'Rusty Slot Machine',    game: 'needle', boost: 'lucky' },
  },
};
export const boostMult = (id, score) => 1 + MINI.boosts[id].max * (0.35 + 0.65 * Math.max(0, Math.min(1, score)));
export const boostSecs = (id, score) => Math.round(MINI.boosts[id].base + MINI.boosts[id].span * Math.max(0, Math.min(1, score)));
