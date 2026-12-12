// 📜 Service Record (2026-12-03 pm): yard milestones with COSMETIC rewards only (hard-hat / vest outfits).
// Nothing here changes prices, speeds, values or walls, so the areas never get easier. Medals survive a new
// Ministry contract (they are a record of you, not of one yard). Each medal: p(c) -> [current, goal].
export const MEDALS = [
  { id: 'first',    icon: '♻️', name: 'First Haul',        desc: 'Sell your first piece of junk',             p: c => [c.st.sold, 1] },
  // 2026-12-05: fills the gap between medals #3 and #4. Cosmetic only. 5 Dec pm: 10 → 8 items (one 🗄️ Shelves upgrade, full shelves);
  // at 10 the pacing bot only got it at 44.6 min, in the same minute as #4–#7, so it didn't fill the 23→42 min gap.
  { id: 'stocked',  icon: '📦', name: 'Stocked Up',        desc: 'Have 8 items on your shop shelves at once',  p: c => [c.stock || 0, 8] },
  { id: 'pick100',  icon: '🖐️', name: 'Litter Picker',     desc: 'Pick up 100 pieces of junk',                p: c => [c.st.picked, 100] },
  { id: 'pick1k',   icon: '🧤', name: 'Grafter',           desc: 'Pick up 1,000 pieces of junk',              p: c => [c.st.picked, 1000] },
  { id: 'pick5k',   icon: '💪', name: 'Workhorse',         desc: 'Pick up 5,000 pieces of junk',              p: c => [c.st.picked, 5000] },
  { id: 'pick15k',  icon: '🏋️', name: 'Mountain Mover',    desc: 'Pick up 15,000 pieces of junk',             p: c => [c.st.picked, 15000] },
  { id: 'byhand',   icon: '✊', name: 'Bare-Knuckle',      desc: 'Break a wall without its tool',             p: c => [c.st.handWalls || 0, 1] },
  { id: 'byhand3',  icon: '🥊', name: 'Iron Will',         desc: 'Break 3 walls without their tools',          p: c => [c.st.handWalls || 0, 3] },
  { id: 'walls',    icon: '🧱', name: 'Wall Breaker',      desc: 'Break all 6 walls up the mountain',          p: c => [c.walls, 6] },
  ...['Foothills', 'Slopes', 'Ridge', 'Summit', 'Quarantine Tip', 'Condemned Heights', 'Contempt Peak'].map((n, k) => ({
    id: 'clean' + k, icon: ['🏜️', '⛰️', '🏔️', '🗻', '🚫', '🏚️', '⚖️'][k], name: 'Spotless ' + n.replace('Quarantine Tip', 'Tip').replace('Condemned Heights', 'Heights').replace('Contempt Peak', 'Peak'),
    desc: `Clear every last piece of ${k === 6 ? '' : 'The '}${n}`, p: c => [Math.min(100, Math.floor(c.pct(k) * 100 + 0.5)), 100], area: k })),
  { id: 'peak25',   icon: '🧗', name: 'Contempt of Court',  desc: 'Clear a quarter of Contempt Peak',           p: c => [Math.min(25, Math.floor(c.pct(6) * 100)), 25], area: 6 },
  { id: 'craft100', icon: '⚙️', name: 'Maker',             desc: 'Craft 100 goods at the stations',           p: c => [c.st.crafted, 100] },
  { id: 'craft1k',  icon: '🏭', name: 'Industrialist',     desc: 'Craft 1,000 goods at the stations',         p: c => [c.st.crafted, 1000] },
  { id: 'stations', icon: '🔧', name: 'Full Line',         desc: 'Build every crafting station',              p: c => [c.stations, c.stationsN] },
  { id: 'belt',     icon: '🛤️', name: 'End of the Line',   desc: 'Build the conveyor all the way up',         p: c => [c.segs, c.segsMax] },
  { id: 'serve50',  icon: '🛒', name: 'Shopkeeper',        desc: 'Serve 50 customers',                        p: c => [c.st.served, 50] },
  { id: 'serve500', icon: '🏬', name: 'Retail Royalty',    desc: 'Serve 500 customers',                       p: c => [c.st.served, 500] },
  // 2026-12-06 eve: two more cosmetic medals for the long mid/late gaps (bot run: no medal 78→101 min and 165→220 min). Serve 1,000 lands ~200 min.
  { id: 'serve1k',  icon: '🛍️', name: 'Corner-Shop Legend', desc: 'Serve 1,000 customers',                     p: c => [c.st.served, 1000] },
  { id: 'wish25',   icon: '🤩', name: 'Mind Reader',       desc: 'Grant 25 customer wishes (tips)',            p: c => [c.st.wishes || 0, 25] },
  { id: 'wish100',  icon: '💝', name: 'Wish Granter',      desc: 'Grant 100 customer wishes (tips)',           p: c => [c.st.wishes || 0, 100] },
  { id: 'finds5',   icon: '💎', name: 'Treasure Hunter',   desc: 'Dig up 5 valuable finds',                   p: c => [c.st.finds, 5] },
  { id: 'finds15',  icon: '👑', name: 'Archaeologist',     desc: 'Dig up 15 valuable finds',                  p: c => [c.st.finds, 15] },
  { id: 'trade25',  icon: '🤝', name: 'Regular',           desc: 'Trade with the yard characters 25 times',    p: c => [c.st.traded || 0, 25] },
  { id: 'crew',     icon: '👥', name: 'Full Crew',         desc: 'Hire at least one of every kind of staff',   p: c => [c.staff, c.staffN] },
  { id: 'mini20',   icon: '🎯', name: 'Odd Jobs',          desc: 'Play 20 yard mini-games',                   p: c => [c.st.mini || 0, 20] },
  { id: 'earn250k', icon: '💵', name: 'Quarter Million',   desc: 'Earn $250K in one contract',                p: c => [Math.floor(c.earned), 2.5e5] }, // ~86 min in the bot run
  // 2026-12-07 pm: a trading + full-crew bot (tools/mon2-medals.mjs) still had two ~32-min gaps: 84→115 min and 156→188 min. Cosmetic only.
  { id: 'earn500k', icon: '💸', name: 'Half a Million',    desc: 'Earn $500K in one contract',                p: c => [Math.floor(c.earned), 5e5] },
  { id: 'earn1m',   icon: '💰', name: 'Millionaire',       desc: 'Earn $1M in one contract',                  p: c => [Math.floor(c.earned), 1e6] },
  { id: 'earn10m',  icon: '🏦', name: 'Tycoon',            desc: 'Earn $10M in one contract',                 p: c => [Math.floor(c.earned), 1e7] },
];
export const MEDAL_IDS = new Set(MEDALS.map(m => m.id));
// Outfits unlock by medal count. 'std' is the standard kit (prestige cosmetics, if bought, show on it).
export const OUTFITS = [
  { id: 'std',     name: 'Standard Kit',  need: 0,  hat: null,     vest: null,     icon: '🦺' },
  { id: 'green',   name: 'Safety Green',  need: 2,  hat: 0x80ed99, vest: 0x2d6a4f, icon: '🟩' },
  { id: 'night',   name: 'Night Shift',   need: 6,  hat: 0xf1faee, vest: 0x1d3557, icon: '🌙' },
  { id: 'inspect', name: 'Inspector',     need: 10, hat: 0xffffff, vest: 0xd62828, icon: '📋' },
  { id: 'recycle', name: 'Recycler',      need: 15, hat: 0x2a9d8f, vest: 0x52b788, icon: '♻️' },
  { id: 'chrome',  name: 'Chrome Dome',   need: 20, hat: 0xc0c6cc, vest: 0x495057, icon: '🪩', metal: true },
  { id: 'legend',  name: 'Yard Legend',   need: 28, hat: 0xd4af37, vest: 0x7b2cbf, icon: '🏆', metal: true },
];
