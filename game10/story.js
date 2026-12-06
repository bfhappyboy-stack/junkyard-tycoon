import { PHASES, PRESTIGE, ROMAN } from './config.js';
const kfmt = n => '$' + (n >= 1000 ? Math.round(n / 1000) + 'K' : n);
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
      one piece of junk at a time. Drop junk on the ♻️ <b>conveyor anywhere along the belt</b> — it rides to the depot.<br><br>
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
      The ramp to <b>The Slopes</b> is blocked by a <b>Trash Wall</b>. You can dig it by hand, but it is
      slow, hard work. A 🪏 <b>Shovel</b> will get you through much faster.<br><br>
      There is no fee to go up. When the wall comes down, <b>junk spills out</b> — useful if your pockets are empty.</div>`,
    btn: 'OK',
  },
  slopes: {
    title: '📜 The Slopes are open',
    html: `<div class="letter">The Slopes are thick with <b>litter patches</b> that no shovel will shift.
      A 🌀 <b>Junk Vacuum</b> is strongly advised.<br><br>
      Tip from the inspector: there is <b>money in making things</b>. Crafting stations on your conveyor turn junk
      into goods your shop can sell at a markup. Each terrace now has a <b>shop on the right</b>, and
      <b>traders and hireable help on the left</b>.</div>`,
    btn: 'OK',
  },
  digger: {
    title: '📜 Inspection report: The Slopes',
    html: `<div class="letter">Good work, but the road to <b>The Ridge</b> is jammed by a <b>pile-up of car wrecks</b>.<br><br>
      A 🚜 <b>Mini Digger</b> will smash through it quickly; by hand it is a long, tough job. Either way,
      scrap comes loose when it moves. There is <b>no fee</b> to go up once the pile is clear.</div>`,
    btn: 'OK',
  },
  ridge: {
    title: '☣️ HAZARD WARNING: The Ridge',
    html: `<div class="letter">Toxic barrels have been detected on The Ridge. Handling them without a
      ☣️ <b>Hazmat Suit</b> is prohibited. The council pays a <b>bounty</b> for every barrel sealed.<br><br>
      You can <b>certify Phase 1</b> when The Ridge is 90% cleared, by lodging a <b>$25,000 Clean Land Bond</b>
      (an honour, not a toll — it does not lock the way up). The Summit ramp is blocked by a
      <b>Fallen Crane</b>; start on it whenever you are ready.</div>`,
    btn: 'OK',
  },
  bond: {
    title: '📜 Final inspection booked',
    html: `<div class="letter">The Ridge meets the 90% standard. You may lodge the
      <b>Clean Land Bond</b> of <b>$25,000</b> (🛒 Upgrades → 🏛️ Permits) to certify Phase 1.<br><br>
      This is a mark of honour, <b>not a gate</b>: the Summit is not locked behind it. The Fallen Crane
      on the north ramp is the only thing between you and The Summit.</div>`,
    btn: 'OK',
  },
  phase1: {
    title: '🏅 PHASE 1 CERTIFIED',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><hr>
      The Foothills, The Slopes and The Ridge meet the Clean Land Act standard.<br><br>
      <b>Prosecution is suspended.</b><br><br>
      The yard continues up the mountain. A <b>Fallen Crane</b> blocks the ramp to <b>The Summit</b>.
      Your 🚜 Mini Digger will move it quickly; you can also take it apart by hand, slowly.
      There is no fee to go up.<br><br>— Inspector R. Grimshaw</div>`,
    btn: '🎉 Phew!',
  },
  summit: {
    title: '📜 The Summit is open',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><br><small>Ref DWE/RB/0200</small><hr>
      The Summit is the old industrial tip: <b>shipping containers</b>, <b>steel beam stacks</b>, scrapped servers,
      motors and transformers.<br><br>
      Containers and beams are far too heavy to lift by hand. You will need a 🧲 <b>Crane Magnet</b>
      (🛒 Tools). It also pulls metal junk of any weight into your pack.<br><br>
      You can now build a ⚗️ <b>Bullion Refinery</b> (🛒 Conveyor). It sits last on the belt and recovers gold and
      copper from the high-grade goods your Repair Bench and Metal Forge make.<br><br>
      <i>You may certify Phase 2 when The Summit is 90% cleared by lodging the $120,000 Summit Bond — an honour, not a toll.</i></div>`,
    btn: 'Up we go',
  },
  bond2: {
    title: '📜 Final inspection booked: The Summit',
    html: `<div class="letter">The Summit meets the 90% standard. You may lodge the
      <b>Summit Bond</b> of <b>$120,000</b> (🛒 Upgrades → 🏛️ Permits) to certify Phase 2.<br><br>
      This is a mark of honour, not a gate.</div>`,
    btn: 'OK',
  },
  refund: {
    title: '🏛️ Permit fees dropped',
    html: `<div class="letter">The council has scrapped cash permits for moving between areas.
      The walls themselves are the gate now: hard work by hand, much faster with the right tools,
      and they spill junk when they come down.<br><br>
      Any permit fees you already paid have been <b>refunded</b>.</div>`,
    btn: 'Collect refund',
  },
  phase2: {
    title: '🏆 PHASE 2 CERTIFIED',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><hr>
      The Summit meets the Clean Land Act standard. Ridgeback Junkyard is <b>cleared to the top of the mountain</b>.<br><br>
      <b>All charges are dropped.</b><br><br>
      But the survey found <b>more junk beyond the Summit</b>: three condemned tips the council had sealed off.
      <b>Phase 3</b> starts at the 🚫 Quarantine Barrier on the north ramp.<br><br>— Inspector R. Grimshaw</div>`,
    btn: '🏆 Free at last!',
  },
  // ---- Phase 3
  barrier: {
    title: '🚫 Notice: Quarantine Zone',
    html: `<div class="letter"><b>Department of Waste Enforcement — Crackdown Unit</b><br><small>Ref DWE/CU/0301</small><hr>
      Beyond the Summit lies <b>The Quarantine Tip</b>, sealed after the clinic-waste scandal. It is <b>bigger</b> than anything
      you have cleared and <b>packed solid</b> with junk.<br><br>
      A concrete 🚫 <b>Quarantine Barrier</b> blocks the ramp. Breaking it by hand will take a very long time;
      a 🔨 <b>Jackhammer</b> (🛒 Tools, needs The Summit) cuts through it quickly.<br><br>
      <i>Tip: the junk up there is dense enough to slow you down. A 🦾 Grabber Arm and a bigger cart will help.</i></div>`,
    btn: 'Understood',
  },
  quarantine: {
    title: '📜 The Quarantine Tip is open',
    html: `<div class="letter"><b>Crackdown Unit</b><br><small>Ref DWE/CU/0302</small><hr>
      Welcome to the Quarantine Tip. Clinic scrap, rubble sacks, gas cylinders, washing machines and
      <b>concrete slabs</b> (🔨 Jackhammer) are piled everywhere. Wading through the piles slows you down.<br><br>
      New help is available: 🤲 <b>Multi-Grab Rake</b>, 🛸 <b>Auto-Grab Drone</b>, 🦺 <b>Heavy Haulers</b> and a 📋 <b>Foreman</b>.
      Quinn and Harlan have set up camp on the left; a shop branch is on the right.<br><br>
      Further up, a 🌋 <b>Junk Landslide</b> has buried the next ramp. A 🛻 <b>Bulldozer</b> will shift it.</div>`,
    btn: 'Get stuck in',
  },
  condemned: {
    title: '📜 The Condemned Heights are open',
    html: `<div class="letter"><b>Crackdown Unit</b><br><small>Ref DWE/CU/0303</small><hr>
      The Condemned Heights were an illegal dumping estate. <b>Packed junk heaps</b> (🛻 Bulldozer) burst into six pieces each,
      and the loose junk here is even heavier: vending machines, generators and anchor chains.<br><br>
      Old Morris and Suki trade on the left. At the very top, a ⛓️ <b>Scrap Barricade</b> of buses and girders
      seals off <b>Contempt Peak</b>. Only a ⚡ <b>Plasma Cutter</b> gets through it in good time.</div>`,
    btn: 'Onwards',
  },
  contempt: {
    title: '⚖️ Contempt Peak is open',
    html: `<div class="letter"><b>Crackdown Unit — Final Notice</b><br><small>Ref DWE/CU/0304</small><hr>
      Contempt Peak: the tip the council pretended did not exist. It is the <b>largest and densest</b> yard on the mountain,
      full of <b>scrapped buses</b> (⚡ Plasma Cutter) and towering piles.<br><br>
      Warden Vale and Big Bertha are camped on the left. Clear it and the Crackdown Unit will finally leave you alone.<br><br>— Inspector R. Grimshaw</div>`,
    btn: '⚖️ Let\'s finish this',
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
// open: which Store tab to open when the card is tapped. buy: [act, id] of the purchase (for the broke-player hint, 2026-12-03 eve).
// 2026-12-06: 🏁 Certified Clean. One line from the inspector when each area is spotless (stamp banner),
// and the story's ending once every area is certified: the case against you is closed.
export const CLEAN_QUIPS = [
  'The Foothills pass inspection. One terrace down, the mountain to go.',
  'The Slopes are clear. The inspector put his clipboard down, briefly.',
  'The Ridge is safe to breathe on again. The barrels are gone.',
  'The Summit is clean. You can see the town from up here now.',
  'The Quarantine Tip is decontaminated. The clinic staff applauded.',
  'Condemned Heights are cleared. The demolition crew owe you a pint.',
  'Contempt Peak is clean. Nobody thought it could be done.',
];
export function caseClosedLetter(tier, t) {
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
  return {
    title: '⚖️ CASE CLOSED',
    html: `<div class="letter"><b>Department of Waste Enforcement</b><br><small>Ref DWE/RB/${tier ? 'T' + (tier + 1) + '/' : ''}9999</small><hr>
      Every terrace of ${tier ? `your Tier ${ROMAN(tier + 1)} yard` : 'Ridgeback Junkyard'} has been inspected and <b>certified clean</b>.<br><br>
      <b>All charges against you are dropped.</b> The prison van has been sent home, and your seized equipment
      is formally returned. Total time on the job: <b>${h ? h + ' h ' : ''}${m} min</b>.<br><br>
      Your shop, stations and staff are yours to keep running. If you want a fresh mountain, the Ministry's
      new-contract offer is in 🛒 Upgrades → 🗺️ Yard.<br><br>— Inspector R. Grimshaw <small>(off the record: well done)</small></div>`,
    btn: 'Free at last! 🎉',
  };
}

export const OBJECTIVES = [
  { icon: '🖐️', text: 'Walk up to some junk to pick it up', done: c => c.s.stats.picked >= 1 },
  { icon: '♻️', text: 'Drop it on the ♻️ conveyor (anywhere along the belt)', done: c => c.s.stats.sold >= 1 },
  { icon: '🪣', text: 'Buy a Bucket so you can carry 3', buy: ['tool', 'carry'], done: c => c.tool('carry') >= 1, open: 'tools' },
  { icon: '🛤️', text: 'Extend the conveyor into the yard', buy: ['seg'], done: c => c.s.segs[0] >= 1, open: 'belt' },
  { icon: '🗜️', text: 'Build a Can Crusher on the conveyor', buy: ['station', 'crusher'], done: c => c.st('crusher') >= 1, open: 'belt' },
  { icon: '🪏', text: 'Buy a Shovel', buy: ['tool', 'shovel'], done: c => c.tool('shovel') >= 1, open: 'tools' },
  { icon: '⛰️', text: 'Dig up 3 buried junk mounds', done: c => (c.s.stats.dug || 0) >= 3 },
  { icon: '🧱', text: 'Dig through the Trash Wall (north ramp)', done: c => c.s.blockers[1] },
  { icon: '📊', text: 'Clear 70% of The Foothills', done: c => c.pct(0) >= 0.7, prog: c => [c.pct(0), 0.7] },
  { icon: '🔥', text: 'Build a Glass Kiln (glassware sells in your shop)', buy: ['station', 'kiln'], done: c => c.st('kiln') >= 1, open: 'belt' },
  { icon: '🧑‍💼', text: 'Hire a Cashier for your shop', buy: ['staff', 'cashier'], done: c => c.staff('cashier') >= 1, open: 'shop' },
  { icon: '🔧', text: 'Build a Repair Bench: refurbished electronics sell for 3×', buy: ['station', 'bench'], done: c => c.st('bench') >= 1, open: 'belt' },
  { icon: '🌀', text: 'Buy the Junk Vacuum', buy: ['tool', 'vacuum'], done: c => c.tool('vacuum') >= 1, open: 'tools' },
  { icon: '📊', text: 'Clear 70% of The Slopes', done: c => c.pct(1) >= 0.7, prog: c => [c.pct(1), 0.7] },
  { icon: '🚜', text: 'Buy the Mini Digger', buy: ['tool', 'digger'], done: c => c.tool('digger') >= 1, open: 'tools' },
  { icon: '🚧', text: 'Smash the Wreck Pile-up (north ramp)', done: c => c.s.blockers[2] },
  { icon: '☣️', text: 'Buy a Hazmat Suit', buy: ['tool', 'hazmat'], done: c => c.tool('hazmat') >= 1, open: 'tools' },
  { icon: '📊', text: 'Clear 90% of The Ridge', done: c => c.pct(2) >= 0.9, prog: c => [c.pct(2), 0.9] },
  { icon: '🏅', get text() { return `Optional: lodge the ${kfmt(PHASES[0].bond)} bond to certify Phase 1`; }, done: c => c.s.phaseDone || c.s.blockers[3], open: 'permits', prog: c => [Math.min(c.s.cash, PHASES[0].bond) / PHASES[0].bond, 1] },
  { icon: '🏗️', text: 'Move the Fallen Crane off the Summit ramp', done: c => c.s.blockers[3] },
  { icon: '🧲', text: 'Buy the Crane Magnet', buy: ['tool', 'magnet'], done: c => c.tool('magnet') >= 1, open: 'tools' },
  { icon: '📦', text: 'Lift 3 shipping containers or beam stacks', done: c => (c.s.stats.lifted || 0) >= 3 },
  { icon: '📊', text: 'Clear 90% of The Summit', done: c => c.pct(3) >= 0.9, prog: c => [c.pct(3), 0.9] },
  { icon: '🏆', get text() { return `Optional: lodge the ${kfmt(PHASES[1].bond)} bond to certify Phase 2`; }, done: c => c.s.phase2Done || c.s.blockers[4], open: 'permits', prog: c => [Math.min(c.s.cash, PHASES[1].bond) / PHASES[1].bond, 1] },
  // ---- Phase 3
  { icon: '🔨', text: 'Buy a Jackhammer (or chip away by hand)', buy: ['tool', 'jackhammer'], done: c => c.tool('jackhammer') >= 1 || c.s.blockers[4], open: 'tools' },
  { icon: '🚫', text: 'Break the Quarantine Barrier (north of The Summit)', done: c => c.s.blockers[4] },
  { icon: '🛤️', text: 'Extend the conveyor to the Quarantine Tip', buy: ['seg'], done: c => c.s.segs.reduce((a, b) => a + b, 0) >= 43, open: 'belt' },
  { icon: '🦾', text: 'Buy a Grabber Arm to reach into the piles', buy: ['tool', 'reach'], done: c => c.tool('reach') >= 1, open: 'tools' },
  { icon: '🧱', text: 'Jackhammer 5 concrete slabs', done: c => (c.s.stats.broke || 0) >= 5 },
  { icon: '📊', text: 'Clear 60% of The Quarantine Tip', done: c => c.pct(4) >= 0.6, prog: c => [c.pct(4), 0.6] },
  { icon: '🛻', text: 'Buy a Bulldozer', buy: ['tool', 'bulldozer'], done: c => c.tool('bulldozer') >= 1 || c.s.blockers[5], open: 'tools' },
  { icon: '🌋', text: 'Shift the Junk Landslide', done: c => c.s.blockers[5] },
  { icon: '🦺', text: 'Hire a Heavy Hauler', buy: ['staff', 'hauler'], done: c => c.staff('hauler') >= 1, open: 'shop' },
  { icon: '📊', text: 'Clear 60% of The Condemned Heights', done: c => c.pct(5) >= 0.6, prog: c => [c.pct(5), 0.6] },
  { icon: '⚡', text: 'Buy a Plasma Cutter', buy: ['tool', 'torch'], done: c => c.tool('torch') >= 1 || c.s.blockers[6], open: 'tools' },
  { icon: '⛓️', text: 'Cut through the Scrap Barricade', done: c => c.s.blockers[6] },
  { icon: '📊', text: `Clear ${Math.round(PRESTIGE.clear * 100)}% of Contempt Peak to earn a new contract`, done: c => c.pct(6) >= PRESTIGE.clear, prog: c => [c.pct(6), PRESTIGE.clear] },
  { icon: '🎖️', text: 'Sign a new Ministry contract for Merit Badges (🏛️ Yard tab)', done: () => false, open: 'permits' },
];

// ---- Prestige letters (built per tier)
export function contractReadyLetter(tier, badges) {
  return {
    title: '🎖️ The Ministry is impressed',
    html: `<div class="letter"><b>Ministry of Land Remediation</b><br><small>Ref MLR/NC/${tier + 1}01</small><hr>
      Contempt Peak meets the clean-land standard. The Crackdown Unit is standing down.<br><br>
      The Ministry is offering you a <b>new contract</b>: a sister yard of the same shape, condemned and
      <b>far fuller</b> — <b>Tier ${ROMAN(tier + 2)}</b>. Prices are higher, walls are tougher and there is more junk.<br><br>
      Signing pays <b>${badges} 🎖️ Merit Badges</b> for permanent perks. Your current yard, cash, tools and staff stay behind.
      <i>There is no rush: you can keep clearing this yard first (more cleared = more badges).</i><br><br>
      See 🛒 Upgrades → 🏛️ Yard.</div>`,
    btn: 'I\u2019ll think about it',
  };
}
export function contractStartLetter(tier, got, total) {
  return {
    title: `📜 Contract ${ROMAN(tier + 1)}: a new yard`,
    html: `<div class="letter"><b>Ministry of Land Remediation</b><br><small>Ref MLR/NC/${tier + 1}00</small><hr>
      Welcome to your <b>Tier ${ROMAN(tier + 1)}</b> yard. Same mountain plan, worse mess: more junk, tougher walls,
      and every supplier has put their prices up. Junk is worth a little more here too.<br><br>
      You earned <b>${got} 🎖️ Merit Badges</b> (you now have <b>${total}</b>). Spend them on perks in
      🛒 Upgrades → 🏛️ Yard. Start small: one item at a time.</div>`,
    btn: 'Get to work',
  };
}
