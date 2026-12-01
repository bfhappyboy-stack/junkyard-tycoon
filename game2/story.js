// Story letters from the Department of Waste Enforcement (DWE) and the objective chain.
// Letters are shown once each (state.letters). Objectives guide the player; they pay nothing,
// because this yard's economy is finite and should feel earned.

export const LETTERS = {
  intro: {
    title: '📜 NOTICE OF ENFORCEMENT',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><br><small>Ref DWE/RB/0001</small><hr>
      Ridgeback Junkyard has been found in <b>gross breach</b> of the Clean Land Act.<br><br>
      You are ordered to <b>clear and recycle the entire yard</b>. Failure to comply will result in
      <b>prosecution and imprisonment</b>.<br><br>
      Your equipment has been seized as evidence. You will start with your <b>bare hands</b>,
      one piece of junk at a time. Drop everything in the ♻️ <b>hopper</b>: the conveyor takes it to the depot.<br><br>
      <i>Phase 1: The Foothills, The Slopes and The Ridge.</i><br>— Inspector R. Grimshaw</div>`,
    btn: 'Get to work',
  },
  allowance: {
    title: '🏛️ Council allowance granted',
    html: `<div class="letter">The council has noted your first delivery.<br><br>
      You will receive a small <b>cleanup allowance</b> while work continues (shown as 🏛️ in the corner).
      It goes up as you open higher areas, and it keeps paying while you're away.<br><br>
      Spend wisely: <b>junk does not grow back</b>. Every piece you sell is gone for good.</div>`,
    btn: 'Understood',
  },
  wall: {
    title: '📜 Inspection report: The Foothills',
    html: `<div class="letter">Progress has been noted.<br><br>
      The ramp to <b>The Slopes</b> is blocked by a <b>Trash Wall</b>. You'll need a 🪏 <b>Shovel</b> to dig through it.<br><br>
      Entry also requires a <b>Clearance Permit</b>, issued only once The Foothills are <b>70% cleared</b>.</div>`,
    btn: 'OK',
  },
  slopes: {
    title: '📜 Permit granted: The Slopes',
    html: `<div class="letter">The Slopes are thick with <b>litter patches</b> that no shovel will shift.
      A 🌀 <b>Junk Vacuum</b> is strongly advised.<br><br>
      Tip from the inspector: there is <b>money in making things</b>. Crafting stations on your conveyor turn junk
      into goods your shop can sell at a markup.</div>`,
    btn: 'OK',
  },
  digger: {
    title: '📜 Inspection report: The Slopes',
    html: `<div class="letter">Good work, but the road to <b>The Ridge</b> is jammed by a <b>pile-up of car wrecks</b>.<br><br>
      Only a 🚜 <b>Mini Digger</b> will move it. It also breaks the car wrecks and bales lying around The Slopes, and The Ridge is full of them.</div>`,
    btn: 'OK',
  },
  ridge: {
    title: '☣️ HAZARD WARNING: The Ridge',
    html: `<div class="letter">Toxic barrels have been detected on The Ridge. Handling them without a
      ☣️ <b>Hazmat Suit</b> is prohibited. The council pays a <b>bounty</b> for every barrel sealed.<br><br>
      Phase 1 is complete when <b>The Ridge is 90% cleared</b> and you have paid the council's
      <b>$25,000 Clean Land Bond</b>. Make every piece of junk count.</div>`,
    btn: 'OK',
  },
  bond: {
    title: '📜 Final inspection booked',
    html: `<div class="letter">The Ridge meets the 90% standard. To close Phase 1 you must lodge the
      <b>Clean Land Bond</b> of <b>$25,000</b> (🛒 Upgrades → 🏛️ Permits).<br><br>
      Your shop and crafting stations are your best way to raise it. Any junk left on the yard still counts.</div>`,
    btn: 'OK',
  },
  phase1: {
    title: '🏅 PHASE 1 CERTIFIED',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><hr>
      The Foothills, The Slopes and The Ridge meet the Clean Land Act standard.<br><br>
      <b>Prosecution is suspended.</b><br><br>
      However, the yard continues up the mountain. <b>Phase 2: The Summit</b> is now open for permits
      (🛒 Upgrades → 🏛️ Permits). A <b>Fallen Crane</b> blocks the ramp: bring your 🚜 Mini Digger.<br><br>— Inspector R. Grimshaw</div>`,
    btn: '🎉 Phew!',
  },
  summit: {
    title: '📜 Permit granted: The Summit',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><br><small>Ref DWE/RB/0200</small><hr>
      The Summit is the old industrial tip: <b>shipping containers</b>, <b>steel beam stacks</b>, scrapped servers,
      motors and transformers.<br><br>
      Containers and beams are far too heavy to lift by hand. You will need a 🧲 <b>Crane Magnet</b>
      (🛒 Tools). It also pulls metal junk of any weight into your pack.<br><br>
      <i>Phase 2 is complete when The Summit is 90% cleared and the $120,000 Summit Bond is lodged.</i></div>`,
    btn: 'Up we go',
  },
  bond2: {
    title: '📜 Final inspection booked: The Summit',
    html: `<div class="letter">The Summit meets the 90% standard. To close Phase 2, lodge the
      <b>Summit Bond</b> of <b>$120,000</b> (🛒 Upgrades → 🏛️ Permits).<br><br>
      Crafted goods and rare finds in your shop are the quickest way to raise it.</div>`,
    btn: 'OK',
  },
  phase2: {
    title: '🏆 PHASE 2 CERTIFIED',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><hr>
      The Summit meets the Clean Land Act standard. Ridgeback Junkyard is <b>cleared to the top of the mountain</b>.<br><br>
      <b>All charges are dropped.</b><br><br>
      The council is surveying what lies beyond the Summit. <b>Phase 3</b> will open in a future update.
      Your shop, staff and stations keep working in the meantime.<br><br>— Inspector R. Grimshaw</div>`,
    btn: '🏆 Free at last!',
  },
};

// One-off letter for players who still have a save from the old (pre-1 Dec) game.
export function veteranLetter(old, gift, fmt) {
  const bits = [];
  if (old.earned) bits.push(`earned <b>$${fmt(old.earned)}</b>`);
  if (old.prestiges) bits.push(`recycled <b>${old.prestiges}×</b>`);
  const past = bits.length ? `Your old yard ${bits.join(' and ')}. ` : '';
  return {
    title: '💌 A new Junkyard Tycoon',
    html: `<div class="letter">Thanks for playing the first version of Junkyard Tycoon!<br><br>
      ${past}The game has been <b>rebuilt from the ground up</b>: one huge junkyard that climbs up a mountain,
      junk that never grows back, tools to unlock, a conveyor, crafting stations and your own shop.<br><br>
      Because the game is different, it starts a <b>fresh yard</b>. Your old save has <b>not</b> been deleted;
      it is kept safely on this device.<br><br>
      As a thank-you for being an early player, here is a <b>veteran's grant</b>:
      <div class="big">+$${fmt(gift)}</div></div>`,
    btn: 'Thanks!',
  };
}

// Objective chain. c = { s: state, tool(id), st(id), shop(id), staff(id), pct(area) }
// open: which Store tab to open when the card is tapped.
export const OBJECTIVES = [
  { icon: '🖐️', text: 'Walk up to some junk to pick it up', done: c => c.s.stats.picked >= 1 },
  { icon: '♻️', text: 'Drop it in the green ♻️ hopper', done: c => c.s.stats.sold >= 1 },
  { icon: '🪣', text: 'Buy a Bucket so you can carry 3', done: c => c.tool('carry') >= 1, open: 'tools' },
  { icon: '🛤️', text: 'Extend the conveyor into the yard', done: c => c.s.segs[0] >= 1, open: 'belt' },
  { icon: '🗜️', text: 'Build a Can Crusher on the conveyor', done: c => c.st('crusher') >= 1, open: 'belt' },
  { icon: '🪏', text: 'Buy a Shovel', done: c => c.tool('shovel') >= 1, open: 'tools' },
  { icon: '⛰️', text: 'Dig up 3 buried junk mounds', done: c => (c.s.stats.dug || 0) >= 3 },
  { icon: '🧱', text: 'Dig through the Trash Wall (north ramp)', done: c => c.s.blockers[1] },
  { icon: '📊', text: 'Clear 70% of The Foothills', done: c => c.pct(0) >= 0.7, prog: c => [c.pct(0), 0.7] },
  { icon: '🏛️', text: 'Buy the Clearance Permit for The Slopes', done: c => c.s.areas[1], open: 'permits' },
  { icon: '🔥', text: 'Build a Glass Kiln (glassware sells in your shop)', done: c => c.st('kiln') >= 1, open: 'belt' },
  { icon: '🧑‍💼', text: 'Hire a Cashier for your shop', done: c => c.staff('cashier') >= 1, open: 'shop' },
  { icon: '🔧', text: 'Build a Repair Bench: refurbished electronics sell for 3×', done: c => c.st('bench') >= 1, open: 'belt' },
  { icon: '🌀', text: 'Buy the Junk Vacuum', done: c => c.tool('vacuum') >= 1, open: 'tools' },
  { icon: '📊', text: 'Clear 70% of The Slopes', done: c => c.pct(1) >= 0.7, prog: c => [c.pct(1), 0.7] },
  { icon: '🚜', text: 'Buy the Mini Digger', done: c => c.tool('digger') >= 1, open: 'tools' },
  { icon: '🚧', text: 'Smash the Wreck Pile-up (north ramp)', done: c => c.s.blockers[2] },
  { icon: '🏛️', text: 'Buy the Clearance Permit for The Ridge', done: c => c.s.areas[2], open: 'permits' },
  { icon: '☣️', text: 'Buy a Hazmat Suit', done: c => c.tool('hazmat') >= 1, open: 'tools' },
  { icon: '📊', text: 'Clear 90% of The Ridge', done: c => c.pct(2) >= 0.9, prog: c => [c.pct(2), 0.9] },
  { icon: '🏅', text: 'Pay the $25K Clean Land Bond to certify Phase 1', done: c => c.s.phaseDone, open: 'permits', prog: c => [Math.min(c.s.cash, 25000) / 25000, 1] },
  { icon: '🏗️', text: 'Move the Fallen Crane off the Summit ramp', done: c => c.s.blockers[3] },
  { icon: '🏛️', text: 'Buy the Clearance Permit for The Summit', done: c => c.s.areas[3], open: 'permits' },
  { icon: '🧲', text: 'Buy the Crane Magnet', done: c => c.tool('magnet') >= 1, open: 'tools' },
  { icon: '📦', text: 'Lift 3 shipping containers or beam stacks', done: c => (c.s.stats.lifted || 0) >= 3 },
  { icon: '📊', text: 'Clear 90% of The Summit', done: c => c.pct(3) >= 0.9, prog: c => [c.pct(3), 0.9] },
  { icon: '🏆', text: 'Pay the $120K Summit Bond to certify Phase 2', done: c => c.s.phase2Done, open: 'permits', prog: c => [Math.min(c.s.cash, 120000) / 120000, 1] },
  { icon: '🏆', text: 'Phase 2 certified! Phase 3 is coming soon', done: () => false },
];
