# Changelog: Junkyard Tycoon

## 2026-12-12 (Saturday evening): 🗺️ compact area title card, ♻️ hopper label stops repeating the goal, 🛎️ stepping up to a till brings a customer (game18, 🚀 LIVE, SW `junkyard-yard-v23`)

Built as **`game18/`** from game17 (only `main.js` and `ui.js` changed), local `index.html` → `./game18/main.js`, `sw.js` → **`junkyard-yard-v23`**,
`style.css` gets the compact-card rules (scoped to `.c2`, so game17's markup looks the same). Save format unchanged (v7): nothing new is saved.

### Play-test first (live game17 vs local, real touch, 390×844)
- `am-play` tour on **live game17**: everything as in the afternoon (1-item pickup, belt drops away from the hopper, right-side shops, Pip trade / Ned hire / Greta
  taps, walking past Pip sells nothing, $0 player digs the Trash Wall by hand in ~201 s with scrap, $350 catch-up bundle to the start of The Slopes, stations,
  dense areas 8 → 26 pickups/min with upgrades, reload keeps progress, no console errors), **but the hub till served 0 customers again** while the player
  stood on it with stock for 60 s of game time (the screenshot shows "1 customer — stand here to serve" and the 🛎️ pill pointing at the Foothills kiosk instead).

### Changed
- **🛎️ Store customer timing.** With several shops open, one walk-in every ~20 s was shared by up to 8 tills (half to the shop nearest you, half at random) and
  each needs ~10 s to walk in, so standing at a till with stock could mean a minute or more of nothing. Now stepping up to a till with stock on the shelves,
  when nobody is queueing or walking to it, brings the next walk-in within 3–5 s, heading for your till. At most once per normal walk-in interval, so hopping
  on and off a till can't call a stream of customers; prices, patience and the overall walk-in rate are unchanged. The first stock after empty shelves also
  brings the first walk-in within 3–6 s (the timer used to keep running for nobody).
  Measured (`tools/sat-eve/store-stat.mjs`, 30 trials, all 7 areas open, norender): time from stepping onto the hub till to the first sale
  **median 22 s → 10.5 s, worst 97.5 s → 17.5 s** (3/30 over a minute → 0/30). `am-play` store check: live game17 **0 served** → local game18 **3 served** (all stock).
- **🗺️ Compact area title card.** It was 4–5 stacked lines and, with the HUD and the goal card, covered the top ~250–290 px on arrival. The area number now
  sits beside the name ("2/7 · ▲3 m The Slopes", 19 px), and the status, a short "⚠️ Dense: upgrades help" chip and the tool chips share one wrapping row.
  The Slopes card **94 → 69 px** tall (bottom edge 249 → 224 px), The Condemned Heights **132 → 87 px** (287 → 242 px). Same facts; `.at-name` / `.at-st` kept.
- **♻️ Hopper label doesn't repeat the goal card.** While the goal card says "Drop it on the ♻️ conveyor (anywhere along the belt)", the world label over the
  belt just says "♻️ Conveyor"; after the first drop it explains again as before (until 3 sold / when the pack is full).
- **Test upkeep:** `wed-eve/eve-test` check C now waits longer for the Quarantine Tip card (walking in once more if it never came) and samples until the card is
  up and the ⏸️ badge has had a frame to move under it. `am-play` logs who the customers are and how far you are from the till when the store check runs.

### Verified
- **Regression on local game18** (sequential, one browser at a time, `tools/sat-eve/seq-regress.sh`): new `sat-eve/eve18-test` **8/8** (same test on live game17:
  5/8, the three new behaviours missing), `sat-am/sat-test` 16/16, `tue-test` 15/15, `mon2-test` 18/18, `eve7-test` 17/17, `pm-tue-test` 15/15, `lots-test` 32/32,
  `gate-test` 26/26, `wed-eve/new-test15` 7/7, `wed-eve/eve-test` 10/10 (with the check C fixes; one run in between failed C's tap check because the tap
  landed while the badge was gliding back up as the card faded, fixed in the test by tapping once the badge has stopped). `am-play` tour on local game18 clean,
  store check 3 served. No console errors anywhere. Logs: `shift-notes/sat-eve-logs/`.
- **🚀 Published** to bfhappyboy-stack.github.io (branch main) with the GitHub connector: `game18/` staged in 3 commits (main/ui/audio; config/meshes/minigames/save;
  story/record), then `index.html` (→ `./game18/main.js`), `style.css`, `sw.js` (`junkyard-yard-v23`) in one switch commit.
- **Live verified** (Playwright 390×844 touch, SW on, `tools/sat-pm/live-verify.mjs … game18`): page loads `./game18/main.js` and all 9 game18 modules, no console /
  page errors, no HTTP ≥ 400, SW controls the page with cache `junkyard-yard-v23` only, tap-to-walk moves the player. Byte-for-byte: index.html, sw.js, style.css,
  manifest, vendor three.js and all 9 `game18/*.js` fetched from live match local. `eve18-test` against live: **8/8**.
  Screenshots: `screenshots-review/2026-12-12-eve-live18-test-02-slopes-compact-card.png`, `2026-12-12-eve-live18-02-play.png`.
- **Mirror** bfhappyboy-stack/junkyard-tycoon synced (game18 + index/style/sw + docs).

## 2026-12-12 (Saturday afternoon): 🚀 game17 is LIVE (brings game13–game17 to players), SW `junkyard-yard-v22`

No new game code this shift: the job was getting the unpublished work out. Live had been on `game12/` / v19 since 7 Dec.

- **Published** to bfhappyboy-stack.github.io (branch main) with the GitHub connector: `game17/` staged first in 3 commits (main/ui/audio;
  config/meshes/minigames/save; story/record), then `index.html` (→ `./game17/main.js`), `style.css`, `sw.js` (`junkyard-yard-v22`, never live before) in
  one switch commit. `manifest.webmanifest`, `.nojekyll`, `vendor/three.module.min.js` were already identical on live. Icons are data URIs (no `icons/` needed).
- **Live verified** (Playwright, 390×844 touch, SW enabled, `tools/sat-pm/live-verify.mjs`): page loads `./game17/main.js` and all 9 game17 modules,
  no console / page errors, no HTTP ≥ 400, SW controls the page with cache `junkyard-yard-v22` only, `#floats` z-index 5 (game17 change), tap-to-walk moves the
  player. Byte-for-byte: index.html, sw.js, style.css, manifest, vendor three.js and all 9 `game17/*.js` fetched from live match local.
  Screenshot: `screenshots-review/2026-12-12-pm-live17-02-play.png`.
- **Mirror** bfhappyboy-stack/junkyard-tycoon synced (game17 + index/style/sw).
- **Pre-publish regression on local game17** (sequential, one browser at a time): `sat-am/sat-test` 16/16, `am-play` tour clean (1-item pickup, belt drops,
  right shops, Pip/Ned taps, walking past Pip sells nothing, $0 hand-dig of the Trash Wall ~201 s with scrap, $350 catch-up bundle, dense areas 8 → 26
  pickups/min, reload keeps progress, no console errors), `gate-test` 26/26. Morning run on the same code: tue 15/15, mon2 18/18, eve7 17/17, pm-tue 15/15,
  lots 32/32, new-test15 7/7, wed-eve/eve-test 9/10 (check C timing: title card not up yet when sampled; passed on reruns). Logs: `shift-notes/sat-pm-logs/`.
- game18 was not started (shift time ran out after the deploy).

## 2026-12-12 (Saturday morning): 🪧 toast queue tidy, 💰 cash pops over labels, 🎒 pack-full says how far the belt is (game17, NOT published)

Built as **`game17/`** (local index.html → game17, sw.js → `junkyard-yard-v22`), **not published**: shift stopped before the deploy.
**Correction:** the 10 Dec entry below says game16 / v21 shipped. It never did: live is still **`game12/`**, SW **`junkyard-yard-v19`** (checked 12 Dec,
live repo's last commit is 7 Dec). game13–game17 are all unpublished.

- **Toast queue behind a title card:** toasts now have a kind. Context hints (needs a tool, pack full, spot not playable, trade needs junk) are merged
  (newest hint wins), dropped if they waited > 6 s, and dropped first when the queue is full; medals/finds are kept. Queued toasts show shorter (≤ 2.6 s) while more wait.
- **Cash pops draw over world labels** (`#floats` z-index 5; Pip's "+$3" was hidden behind his name tag).
- **Pack full far from the belt** (> 30 m): toast gives the distance ("conveyor is 404 m back: follow the green arrow") and, at most every 3 min when
  the conveyor can be extended, points at 🛒 Upgrades → Conveyor.
- Tests: new `tools/sat-am/sat-test.mjs` 16/16; `tue-test` 15/15, `mon2-test` 18/18 (title-card checks updated to "one banner at a time"),
  `eve7-test` 17/17; `wed-eve/eve-test` check B now waits for its own toast. pm-tue/lots/gate/new-test15/eve-test regression run was cut off by the end of shift.
- Play-test: `am-play` on local game16 clean (all tour checks pass, no console errors); running live + local at once starves swiftshader (cause of Thursday pm's screenshot timeouts).

## 2026-12-10 (Thursday morning): 🗺️ one banner at a time, finished: toasts no longer pop up in the gap before the area title card

Shipped as **`game16/`**, offline cache **`junkyard-yard-v21`**. This deploy also brings the unpublished 8 Dec morning → 9 Dec evening work
(`game13/`, `game14/`, `game15/`) to players for the first time. Save format unchanged (v7, optional `objWork`).

### Play-test (local game16 + live game12, real touch, 390×844)
- `am-play` tour on local game16 and on live game12: both clean and the same. 1-item pickup, single drops on the belt away from the hopper, right-side
  shops (Foothills, Slopes), Pip trade / Ned hire / Greta taps, walking past Pip sells nothing, $0 player digs the Trash Wall by hand (~200 s, spills scrap),
  catch-up conveyor bundle to the start of The Slopes ($350), stations, till + customers, dense areas with and without upgrades (9 → 27 pickups/min in
  Contempt Peak), reload keeps progress. No console errors.
- Save migration: a save written by **live game12** (v7) loads in game16 with cash, areas, belt, tools and cleared objects kept; with part-done wall
  progress (`wallWork` 42%) and a part-done big object (`objWork` 37%) added, both come back, also after a reload (`tools/thu-am/migrate*.mjs`, 5/5 + 4/4).
- Last evening's failing checks were re-run on the unchanged game15 code (as game16 before edits): `wed-eve/eve-test` **10/10**, `wed-eve/new-test15` **7/7**.
  Both failures were timing in the tests, not bugs: the headless browser runs the game at ~5 fps, game time (`state.t`) advances at ~¼ of real time, and the
  title card is scheduled on game time, so the card came seconds late and the checks sampled before it was up; the ⏸️ pointer tap check wanted >2 m in 3 s
  of real time, and in dense junk at ~5 fps the player covered ~2–3.5 m. The same traces did show one real gap (below).

### Fixed
- **A toast no longer pops up in the gap before the area title card.** Walking from one area into the next took the old card down, and a toast that had
  stepped aside for it came straight back, only to step aside again ~0.4 s later when the new card arrived (toast → card → toast flicker). Now, while a
  title card is on its way, waiting toasts keep waiting, and a new toast waits too.
- **The area title card arrives on time on a slow phone.** Its 0.4 s delay (and the once-a-minute rule for showing it again) ran on game time, which runs
  slower than real time when frames are slow, and it was only checked every 0.5 s of game time. Both now use real time and are checked every frame.
- **Waiting toasts come back when the card fades, not 0.6 s later.** The card's 4.2 s CSS animation fades out over its last 15%, but the card still counted
  as "up" until the 4.2 s timer, so held toasts waited behind an invisible card. The card now counts as up only while it is clearly visible (before the
  fade-out, or opacity ≥ 0.2 during it).
- **A toast that stepped aside is no longer lost** when it had under 1.2 s left; it comes back and shows for at least 1.6 s. The same hint waiting twice
  (e.g. the "needs the Mini Digger" hint) is queued once.
- A letter opening in the last 0.6 s of the card used to leave the card up behind the letter (the card tracking stopped at 3.6 s); now 4.2 s.

### Verified
- `wed-eve/eve-test` 9/10 on game16: the one fail is check B "waiting toast shows after the card", where a 🎮 mini-game-spot toast ("Broken Arcade Cabinet")
  that the game queued first came back before the test's own toast. Both came back, in order, so this is the test expecting one specific text.
- `wed-eve/new-test15` 7/7, `tue-test` 15/15, `pm-tue-test` 15/15, `eve7-test` 17/17, `lots-test` 32/32, `gate-test` 26/26.
- `mon2-test` 16/18: its two title-card/toast checks expect the old layout (card placed below a visible toast). Since the 9 Dec evening "one banner at a time"
  change the toast waits instead, so they fail on game15 as well (16/18). Outdated checks, not a bug.

## 2026-12-09 (Wednesday evening): 🪧 one banner at a time under the HUD, ⏸️ edge pointer clear of the title card

Built as **`game15/`**, not published (live stayed `game12/`). Save format unchanged (v7). Logged on 10 Dec from the code comments and `shift-notes/wed-eve-logs/`.

- **One banner at a time.** Walking into a dense area shows the 🗺️ area title card, and the "needs the Mini Digger" hint (or the backup-code tip) often
  popped up at the same moment: objective card + toast + title card stacked over ~40% of the phone screen. While the title card is on screen a new toast waits;
  a toast already showing steps aside and comes back with its remaining time once the card has gone.
- **⏸️ edge pointer vertical safe band.** The badge used a fixed top limit (210 px), so with the part-done object ahead of you it sat under the area title card
  (z-index 6 over the badge's 5). The band now starts under whatever is showing at the top (HUD, toast, title card) and ends above the bottom buttons; on the
  bottom edge it slides sideways clear of 🛒 Upgrades / 🛎️ bell. Dark outer ring so the badge reads on yellow buses / containers.
- **Title card "% cleared · N pieces left" updated every frame** (it ran on the 0.5 s story tick, so it lagged the HUD pill, and on a slow phone the ~4 s card
  could fade before the update came).
- Tests that evening (`shift-notes/wed-eve-logs/`): `eve-test` 7–9/10 and `new-test15` 5–7/7 over several runs (timing, see 10 Dec); `pm-tue` regression 15/15;
  `am-play` clean.

## 2026-12-09 (Wednesday morning + afternoon): ⏸️ edge pointer to part-done big objects, pieces-left counts pieces, ⏸️ label clamp

Built into **`game14/`** (the folder was updated in place on 9 Dec), not published. Save format unchanged (v7). Logged on 10 Dec from the code comments and
`shift-notes/wed-am-logs/`, `shift-notes/wed-pm-logs/`.

- **⏸️ off-screen edge pointer (pm):** the ⏸️ label only shows within 16 m; in the big dense areas (up to 88×84 m) walking off to sell left the half-done
  container / bus with no hint. When no ⏸️ label is on screen but a part-done big object exists in this area, a yellow edge badge "⏸️ NN%" points at the
  nearest one; tap it to walk back. Pointer only, the work is unchanged.
- **Title card in step with the HUD pill (pm):** the card's "% cleared · N pieces left" was a snapshot from when you walked in, so e.g. "94% cleared ·
  72 pieces left" sat next to the pill "🔍 70 left". It now updates while on screen.
- **Pieces, not objects (am):** the finder pill and the title card's "pieces left" counted objects, so a fresh Quarantine Tip said "980 pieces left" while the
  Yard tab said 1,406 pieces. Both now count pieces (including what heavy objects still hold).
- **⏸️ label clamp (am):** a ⏸️ label whose object was ahead of you, up under the HUD, slid down to just under the HUD instead of vanishing.
- Tests: `wed-pm` `pm-tue` 15/15 final, `mon2` 18/18 baseline; `am-play` clean.

## 2026-12-08 (Tuesday afternoon + evening): 💾 part-done big objects saved, 🧲 eased magnet lift, 🔍 finder starts at 95%

Built as **`game14/`**, not published. Save format still v7 (new optional field `objWork`). Logged on 10 Dec from the code comments and `shift-notes/tue-pm-logs/`,
`shift-notes/tue-eve-logs/`.

- **Part-done big objects are saved** (`objWork`: [[area, object id, work]], still save v7), so a half-lifted container or half-broken bus survives a reload or
  iOS throwing the page away, like `wallWork` for walls. Saves without it load unchanged.
- **🧲 Magnet lift on resume:** walking off a part-lifted container / beam stack used to drop it straight to the ground, and coming back it jumped straight up
  to its lifted height. The visual height now eases down over ~0.5 s and back up over ~0.4 s. Cosmetic only.
- **Finder counts pieces:** the limit was 3% of the area's objects, fewer than the ~5% of pieces left at 95% in the dense areas, so e.g. The Quarantine Tip only
  got its finder at ~97.9%. Pieces left ≤ 5% of the area's pieces is exactly "≥95% cleared", so the finder now starts at ~95% in every area and for every
  clearing order. Same pieces, same tools: only the hint comes earlier.
- Tests (8 Dec evening): `tue-test` 15/15, `mon2` 15/18 (its finder checks still expected the old object-count limits).

## 2026-12-08 (Tuesday morning): ⏸️ big yard objects keep their progress, 🔊 the belt toss is audible on a phone

Built as **`game13/`**. **Never published on its own**: it went live later inside `game16/` (10 Dec morning, SW `junkyard-yard-v21`).
Save format unchanged (v7; nothing new is saved).

### Play-test (local + live, real touch, 390×844)
- Live `eve7-test` 17/17 on game12. Local `am-play` tour clean: 1-item pickup, drops on the belt away from the hopper, right-side shops (Foothills, Slopes), Pip trade / Ned hire / Greta taps,
  walking past Pip sells nothing, $0 player digs the Trash Wall by hand (201 s, spills scrap), catch-up conveyor bundle to the start of The Slopes ($350), stations, till + customers,
  dense areas with and without upgrades (8 → 26 pickups/min in Contempt Peak), reload. No console errors.
- New probe in The Quarantine Tip found the real annoyance in the dense areas: a tap-walk away from a 📦 container brushed past a second container, the magnet started on that
  one, and the first silently **lost half its progress**. Big objects sit next to each other in these areas, so this happened all the time.
- Sound check (`tools/tue-sfx-level.mjs`, offline render, band an iPhone speaker plays): the belt-toss landing peaked ~30 dB under the cash chime there, so on a phone it was silent.

### Fixed
- **Big yard objects keep their progress when you step away** (containers, beam stacks, buses, heaps, slabs, wrecks, bales, mounds, barrels…), like the walls since last night.
  The work needed is exactly the same (same rate, same total time), so no area is easier; you just don't lose work you already did. Loose items still lose half (1-second lifts).
  Kept in memory only (not saved; the jobs are 3–60 s).
- **Toss landing is audible on a phone.** Added a short mid "clack" (band-passed ~1–1.6 kHz, lower for heavier junk) over the low thud. Phone-band level is now ~15 dB under the
  cash chime and close to the station "craft" sound (was ~30 dB under). A dumped pack lands as a burst, so at most one landing sound plays every 45 ms.

### Added
- **⏸️ part-done label.** Up to 3 nearby big objects you left part-done show a small yellow-edged label, "⏸️ 📦 35%" with a mini bar. Tap it to walk back; the job carries on
  from where it was. The label goes when the job is done.

### Verified
- New `tools/tue-test.mjs` (real touch): **15/15** locally (game13 loaded, 4 single drops on the belt, land-sound throttle, container progress kept, ⏸️ label shown + tap walks
  back + resumes, same work rate, finishes, labels cleared, items still halve, walls still keep, reload same save format, no errors).
- Regressions on local game13 (8 Dec morning, `shift-notes/tue-logs/regress-summary.txt`): 20 suites all green, e.g. `tue-test` 15/15,
  `eve7-test` 17/17, `mon2-test` 18/18, `mon-test` 23/23, `lots-test` 32/32, `gate-test` no errors; `am-play` tour no errors.
- Live: not published on 8 Dec. Live stayed `game12/` (SW v19) until 10 Dec morning, when `game16/` (which contains game13–game15) went live.

## 2026-12-07 (Monday evening): 🧱 walls keep their progress + progress bar and time left, 🎯 junk is tossed onto the belt

Shipped as **`game12/`**, offline cache **`junkyard-yard-v19`**. Save format still v7 (one new optional field, `wallWork`; old saves load unchanged).

First finished the afternoon shift: `game11` (SW v18) had already gone live at 14:34 London; re-ran `mon2-test` (18/18) and live `sun-pm` (14/14, the afternoon run had
hit a one-off reload abort), checked all 12 live files match local byte for byte, filled in the afternoon entry's test results and committed it.

### Fixed
- **Walls no longer lose half their progress when you step away.** Any job you walked away from lost 50% of its progress. That is fine for a 1-second pickup,
  but walls take minutes by hand (Trash Wall ~3 min, Quarantine Barrier ~18 min, Scrap Barricade ~35 min with bare hands), and the shop bell, a customer,
  a trader or a letter could pull a broke player away and cost them minutes. Walls now keep their progress (other jobs still lose half, as before).
- **Wall progress survives a reload.** It was in memory only, so if iOS threw the page away during a long hand-dig the wall went back to 0%.
  It is now saved (`wallWork`, capped below 100%, cleared when the wall falls and on a new contract). The work needed is exactly the same.

### Changed
- **Wall labels show a progress bar and the time left.** Before digging: "🧱 Trash Wall · ~4 min by hand · it's free, just slow · 🪏 Shovel: ~28s — much faster".
  While digging by hand: "10% ▰▱▱ · ~3 min left by hand · progress kept". With the tool: "5% ▰▱▱ · ~2 min left". The time comes from the real work rate
  (Gloves, boosts and tool level included). Labels fit at 390 px (widest: Quarantine Barrier, 247 px).

### Added (juice)
- **Dropped junk is tossed onto the belt.** Items arc from the top of your stack onto the belt (~0.3 s, a little spin), land with a squash and a puff of dust,
  and make a soft thud (heavier items thud lower). A dumped pack spreads across the belt in 6 lanes instead of one blob. Yard hands toss their loads too,
  and goods pop out of stations with a squash. Purely visual: the item counts on the belt from the moment you drop it, so pay, stations and timing are unchanged.

### Verified
- New `tools/eve7-test.mjs` (real touch, 390×844): **17/17** locally and **17/17 on the live site**.
- Regressions on local game12 (sequential): all pass — mon2 18/18, mon 23/23 (2 timing checks failed once under a load average of ~8 from other jobs on the box and passed on a quiet re-run), sun-eve 14/14 (its folder check now accepts game11 or newer), sun-pm 14/14, sun 19/19, sat-eve 8/8, sat-pm 16/16, sat 12/12, fri 16/16, pm2 20/20, eve2 10/10, morn 15/15, eve 17/17, pm 12/12, sun-eve-medals 7/7, gate (root + `/junkyard-tycoon/`) no errors, lots 32/32, am-play tour (1-item pickup, drops on the belt, right-side shops, Pip/Ned/Greta taps, walking past never sells, $0 wall by hand, catch-up belt, stations, till, dense areas with/without upgrades, reload) no errors. Logs: `shift-notes/eve7-logs/`
- Live: `game12/` staged in 3 commits, then index/style/sw (SW `junkyard-yard-v19`) at ~20:35 London. All 12 live files byte-identical to local (md5); live boot check no console/HTTP errors; live `eve7-test` 17/17. Source mirror `junkyard-tycoon` synced to game12 (was on game10).

## 2026-12-07 (Monday): 🗺️ area title cards, ground texture, adaptive resolution (morning) + 🔍 finder for the big areas, 2 medals for the last gaps, card/toast overlap fix (afternoon)

Shipped together with the unpublished Sunday-evening work (away allowance on app switch, iPhone sound recovery, 2 medals) as **`game11/`**, offline cache **`junkyard-yard-v18`**. Save format unchanged (v7).

### Morning session (07:46–08:35, logged here because it had no entry; not published then)
- **🗺️ Area title card.** Walking into an open area shows a short card that fades by itself: "AREA 3 / 7 · ▲ 6 m", the name, % cleared and pieces left,
  and the tools the remaining junk still needs (🔒 not owned / ✓ owned). In the dense areas it adds "⚠️ Dense junk slows you down. Upgrades help:" with the pickup helpers.
  It never blocks taps, waits while a letter or mini-game is open, shows at most once a minute per area, and not on load. A certified area just says ✅ Certified clean.
- **Ground texture.** The terraces, hub and ramps get a soft procedural dirt texture (patches, tyre ruts, hairline cracks, gravel), plus more oil stains in the big areas, so the yards don't read as flat colour.
- **Adaptive resolution for slow phones.** If the median frame over 3 s is slower than ~28 fps, the pixel ratio steps down 2 → 1.75 → 1.5 → 1.25 (never lower, never back up, so no flicker). 28 fps so Low Power Mode's 30 fps cap doesn't trigger it.
- Tests: `tools/mon-test.mjs` 23/23.

### Afternoon session (13:48–, this shift)
#### Changed
- **🔍 Last-bits finder now helps in the big dense areas.** It used to start at ≤20 pieces left. In the Tip / Heights / Peak (980–2,105 pieces) that was past 99%,
  and certification (99.5%) came a few pieces later, so the finder hardly ever showed where hunting stragglers is hardest. It now starts at ≤3% of the area's pieces
  (Tip 30, Heights 46, Peak 64; the four small areas keep 20) and still needs ≥95% cleared. Green arrows go on the **nearest 20** (re-sorted as you move), the pill counts all of them,
  and tapping it walks you to the nearest. The work itself is unchanged: same pieces, same tools, same 99.5% certification.
- **Area pill uses the short name while finding** ("Tip · 🔍 30 left", "Peak · 🔍 64 left"). "The Quarantine Tip · 🔍 30 l…" was cut off at 390 px.

#### Fixed
- **Area title card and toasts no longer print over each other.** The card sat at a fixed 168 px and the toast under the HUD, so e.g. the backup-code tip covered the card's name.
  The card now sits under the HUD, or under a toast while one is showing, and glides back up when the toast goes.

#### Added
- **Two cosmetic medals (35 in total)** after measuring the medal gaps past 1 h with a bot that also trades with the left-side characters and hires one of every staff kind
  (`tools/mon2-medals.mjs`, `?bottrade=1`; bot-only, no effect on play). That bot still had two ~32-min gaps (84→115 and 156→188 min):
  💸 **Half a Million** (earn $500K in one contract; 92 min in the trading run, 116 min in the plain run) and 🧗 **Contempt of Court** (clear a quarter of Contempt Peak; 172 / 181 min).
  Longest gap after: 29 min (trading run), 26 min (plain run; was 41 min on Sunday). Outfit thresholds unchanged. Logs: `shift-notes/mon2-logs/medals-*.txt`, `medal-gaps-summary.txt`.

#### Verified
- New `tools/mon2-test.mjs` (real touch, 390×844): **18/18** (14:11, re-run 19:57 London: 18/18)
- Regressions on local game11 (sequential; parallel runs on this box time out under software GL): all pass — mon 23/23, sun-eve 14/14, sun-pm 14/14, sun 19/19, sat-eve 8/8, sat-pm 16/16, sat 12/12, fri 16/16, pm2 20/20, eve2 10/10, morn 15/15, eve 17/17, pm 12/12, sun-eve-medals 7/7, gate (root + `/junkyard-tycoon/`) no errors, lots 32/32, am-play tour no errors. Logs: `shift-notes/mon2-logs/`
- Live: published as `game11/` (3 staged commits) + index/style/sw (SW `junkyard-yard-v18`) at 14:34 London. All 12 live files byte-identical to local (md5). Live mon2 18/18, live mon 23/23, live boot check no console/HTTP errors; live sun-pm hit a one-off `page.reload` abort at 14:37 and passed 14/14 on re-run in the evening shift (19:58 London).

## 2026-12-06 (Sunday evening): 🏛️ away allowance when you come back to the app, iPhone sound after app switches, 2 more medals

### Fixed
- **The away allowance now pays when you switch back to the game, not only after a reload.** On iPhone, switching apps and coming back
  usually resumes the page without reloading it. Before this fix the council allowance for the time away was only paid when iOS had thrown the page
  away, so most real breaks paid nothing. Tested at 390×844: after 2 h in the background the old build paid $0. Now:
  - a break shorter than 15 min gets a toast ("🏛️ Allowance while you were away (5m): +$60"), a cash sound and a cash bump, but no letter in your way;
  - a longer break gets the usual 🏛️ Welcome back letter;
  - the rate is the same as before (50% of the allowance, capped at 6 h, nothing under 60 s), so it isn't easier than a reload. It can't pay twice
    (repeated visibility/pageshow events), and it also covers Safari's back/forward cache restore.
- **Sound comes back after a phone call, Siri or an app switch on iPhone.** Safari can leave the audio context "interrupted", and the game only
  retried while it was "suspended". It now retries on any non-running state, on every tap end (iOS counts touchend as a gesture, but not always pointerdown)
  and when the context changes state. Mute is still respected. *Only partly testable headless:* the suspend/resume path is tested, but the iOS "interrupted" state isn't.

### Added
- **Two more cosmetic medals (33 in total)** in the longest gaps between medals in a fresh 230-min bot run (`shift-notes/sun3-logs/medals-stats.txt`):
  💵 **Quarter Million** (earn $250K in one contract, ~86 min, in the 78→101 min gap) and 🛍️ **Corner-Shop Legend** (serve 1,000 customers, ~200 min,
  in the 165→220 min gap). They're cosmetic only. Outfit thresholds are unchanged. An old save that's already past them gets the normal medal toast once.

### Changed
- Code is now in **`game11/`**. Offline cache is `junkyard-yard-v18`. Save format unchanged (v7).

### Verified
- New `tools/sun-eve-test.mjs` (real touch, 390×844): 14/14 (`shift-notes/sun3-logs/`). This work was **not published on Sunday**; it stayed local in
  `game11/` and went live with the Monday 7 Dec afternoon shift (see that entry), re-tested there (sun-eve 14/14, medals test updated to 35 medals).

## 2026-12-06 (Sunday): 🏁 Certified Clean ending (morning) + 🔍 last-bits finder (afternoon)

### Morning session (07:46–08:33, game9, SW v16): logged here because it had no entry
- An unlogged morning session built **`game9/`**, tested it (`tools/sun-test.mjs` 19/19, all regressions in `shift-notes/sun-logs/`) and **published it**
  (live commits 08:28–08:30 London: game9 in 3 parts, then index/style/sw with cache `junkyard-yard-v16`). It never wrote the CHANGELOG, DESIGN or a shift note, and it didn't commit to git locally.
  This afternoon I checked it: the live files were byte-identical to local `game9/`, and sun-test passed again 19/19. What it added:
  - **🏁 Certified Clean.** When an open area reaches spotless (≥99.5%, the same rule as the Spotless medals), the inspector stamps it. You get a big
    non-blocking "✅ CERTIFIED CLEAN" stamp banner with a one-line quip and "n / 7 areas certified", a stamp sound + haptic, confetti, a waving green flag
    rising at the area entrance (left of the ramp), "· ✅ Clean" in the area pill and "✅ Certified clean" on the Yard card. **No cash**: it's a story beat, not a reward.
    The stamp waits until any open letter/mini-game is closed, and it shows one area at a time. Old saves that already have spotless areas get their flags silently on load (no banner storm).
  - **⚖️ CASE CLOSED ending**: once all 7 areas are certified, a letter from Inspector Grimshaw drops the charges and shows your total time. It only shows once per contract tier.
  - The first "🎒 Pack full!" toast is skipped (the objective card already says "Drop it on the conveyor"). Later it says "Drop **them**" when you carry more than one.
  - A mini-game spot you walked to now waits for an open letter to close before its prompt opens.
  - Save: new optional `clean` field (list of certified areas), sanitized on load; still v7, no migration needed.
  - The session's last probe (`tools/sun-summit-left.mjs`) was checking why the pacing bot sat at 99% in the Summit for 70+ min. Re-run this afternoon:
    the Summit reached 100% and got certified (`shift-notes/sun2-logs/summit-left.txt`). So it was the bot wandering, not a softlock. That stall led to the finder below.

### Added (afternoon, game10, SW v17)
- **🔍 Last-bits finder.** When the area you're in is ≥95% cleared and has ≤20 pieces left (and isn't certified yet), each remaining piece gets a bobbing
  green arrow with a faint light beam. The area pill turns green and reads e.g. "The Summit · 🔍 3 left". If the nearest piece is off screen, a round green
  arrow sits on the screen edge pointing at it. **Tap the green pill to walk to the nearest piece** (round buildings and up/down ramps, like the bell).
  Clearing works exactly as before: same items, same tools, same walls. The finder only stops the "where's the last can?" hunt that was keeping areas from being certified.
  The pill only takes taps while it's green (otherwise taps go through to the game as before). In the dense areas the finder only appears near the end, because ≤20 pieces is usually ≥99.5% there.

### Fixed
- The CASE CLOSED letter's button said "A free worker!", but there's no worker. It now says "Free at last! 🎉".

### Changed
- Code is now in **`game10/`**. Offline cache is `junkyard-yard-v17`. Save format unchanged (v7).

### Checked, no change
- **Shop chip over capacity** (roadmap): stock is only added while it's below capacity, and capacity never shrinks in play (a new contract empties the shop).
  So "10/4" can only come from tests that push stock directly. Closed.
- **Medal pacing past 55 min** (roadmap; 323-min bot run in `shift-notes/sun-logs/medals-300.txt`): #10 55.5, #11 58.9, #12 68.6, #13 94.7, #14 95.8, #15 119.9, #16 126.2, #17 145.9, #18 153.5,
  #19 194.3, #20 197.1, then the Spotless medals at 232–316 min. The biggest gaps are 26 min (69→95) and 41 min (154→194). The bot never trades or hires every staff kind,
  so Regular and Full Crew would fill some of that for real players. No thresholds changed; noted under "what's next".

### Verified
- New `tools/sun-pm-test.mjs` (real touch, 390×844): 14/14 locally and **14/14 on the live site**. It checks no finder at 50%, 3 arrows + "🔍 3 left" pill, the pill fits at 390 px
  and only takes taps while green, the off-screen edge arrow, a real tap on the pill walks to the nearest piece and clears it, finder off + ✅ Clean once certified,
  Contempt Peak with 30 left (none) and with 10 left (10 arrows), the finder after a reload, the case-closed button, and 0 console/HTTP errors.
- Regressions, local with game10: sun 19/19, sat-eve 8/8, sat-pm 16/16, sat 12/12, fri 16/16, pm2 20/20, eve2 10/10, morn 15/15, eve 17/17, pm 12/12,
  gate 26/26 (root and `/junkyard-tycoon/`), lots 32/32.
- `am-play` real-touch tour on game10: 0 errors. It checked one item at a time, mid-belt drops, the right-side shop (Foothills till tap), Pip trade, Ned hire card, that walking past Pip doesn't sell,
  that a $0 player breaks the Trash Wall by hand in 201 s, the $350 catch-up extend to the start of The Slopes, Greta, stations, a hub till serve (+$833), Contempt Peak 9 vs 25.9 picks/min without/with upgrades, and reload.
- **Live**: game10 staged in 3 commits and loaded from the live origin first (morn-prelive: 9 modules, v7, 0 errors), then index/style/sw switched.
  morn-live: SW controls the page, cache `junkyard-yard-v17`, script `./game10/main.js`, all 13 files byte-identical, 0 errors. Live: sun-pm 14/14, sun 19/19, sat 12/12, live-check 0 errors.
- `bfhappyboy-stack/junkyard-tycoon` synced (game10 + index/style/sw + CHANGELOG).

## 2026-12-05 (evening shift): readable cash pops, labels clear of the buttons, bell pill names (+ the afternoon game8 polish)

### Finished (from an unlogged 5 Dec afternoon session)
- A `game8/` folder from 5 Dec afternoon (13:53–14:28) wasn't in git or the CHANGELOG. It was game7 plus small polish, and its own test (`tools/sat-pm-test.mjs`) was there.
  I checked it (diff against game7, all suites) and it was finished and working, so it ships in this release:
  - **The camera starts on the player** after a reload. It used to swoop up from terrace height 0, so high up (Contempt Peak) you sat under the HUD for a second or two.
  - **🛎️ The bell pill has an arrow** pointing towards the waiting till (8 directions), and the pill + arrow fit next to a one-line Upgrades button.
  - **🛎️ Shop bell chime setting** (🛒 Upgrades → 🗺️ Yard): mutes just the chime. Saved, survives reload, old saves default to on (new `noChime` save field, no version change).
  - **📦 Stocked Up medal now needs 8 items** (was 10). At 10 the pacing bot got it in the same minute as medals #4–#7, so it didn't fill the gap; at 8 it lands at ~51 min
    between craft100 and serve50 (`shift-notes/medals-2026-12-05-pm-{before,after}.txt`).
  - A toast fired while the game loads no longer sits on the objective card; "1 hand"/"1 hauler" wording; Lv badges never wrap; cash pops have a thicker outline and dark halo.

### Fixed
- **Cash pops no longer print over each other.** Two sales at a till in the same moment, a 💎 VIP second item or a wish tip used to stack the numbers on one spot
  ("+$$5̶2̶0"). Pops that start on top of a young one now stack upwards, one line each, spaced by their own height. They also appear in place at once (no first-frame jump).
- **World labels stay clear of the bottom buttons.** Station pad labels near the bottom edge (Glass Kiln, Tyre Shredder, Can Crusher…) used to sit half under the
  🛒 Upgrades button or the 🛎️ bell pill, where you couldn't read or tap them. The buttons now count as already-placed labels, so a label moves up clear of them at once,
  or hides if it would have to move too far.
- **Bell pill names are never cut off.** "Junk & Treasu…", "Condemned Heights ki…" etc. were clipped at 390 px. The pill now uses short names (Hub shop, Foothills/Slopes/Ridge/
  Summit/Quarantine/Heights/Contempt kiosk) and slightly tighter padding; all 8 fit beside the Upgrades button.

### Changed
- Code is now in **`game8/`**. Offline cache is `junkyard-yard-v15`. Save format still v7 (`noChime` is just a new optional field).

### Verified
- New `tools/sat-eve-test.mjs` (real touch, 390×844): 8/8 locally. Against the old live build (game7) it fails the 3 checks it should (pops overlap 100%, pad labels under Upgrades).
- `tools/sat-pm-test.mjs` (afternoon checks) 16/16; it now retries opening the Yard tab if a late letter swallows the taps (it flaked once under heavy CPU load, like eve2 did).
- Regressions, local (all with game8): sat 12/12, fri 16/16, pm2 20/20, eve2 10/10, morn 15/15, eve 17/17, pm 12/12, gate 26/26 (root and `/junkyard-tycoon/`), lots 32/32.
  (eve-test flaked once when a late letter popped up between closing modals and the 📳 tap; it now retries that tap.)
- `am-play` real-touch tour: 0 errors. One item at a time, mid-belt drops, right-side shops (Foothills, Slopes), Pip trade, Ned hire card, walking past Pip doesn't sell,
  a $0 player breaks the Trash Wall by hand in 201 s, $350 catch-up extend, stations, hub till tap, Contempt Peak picks 9 vs 25.9 per minute without/with upgrades, reload.
- **Live**: game8 staged in 3 commits and loaded from the live origin first (morn-prelive: 9 modules, v7, 0 errors), then index/style/sw switched.
  morn-live: SW controls the page, cache `junkyard-yard-v15`, script `./game8/main.js`, all 13 files byte-identical, 0 errors. Live: sat-eve 8/8, sat-pm 16/16, sat 12/12, live-check 0 errors.

## 2026-12-05 (morning shift): 🛎️ kiosk queue bell, 📦 Stocked Up medal, hub awning fade

### Finished (from an unlogged 4 Dec afternoon session)
- A `game7/` folder from 4 Dec afternoon had the kiosk-queue logic in `main.js` but not the HUD part (`ui.setBell`, `sfx.bell` didn't exist).
  That build would have thrown an error every frame, so it was never published. This shift finished it, tested it and shipped it.

### Added
- **🛎️ Kiosk queue bell.** If you have no Cashier and customers are queueing at a shop you're not standing at, a white pill appears bottom left,
  for example "🛎️ 2 waiting · at the Slopes kiosk". A bar along its bottom shows how much patience the most impatient customer has left (it turns red when low),
  and a soft two-note chime plays (at most once every 25 s per shop). **Tap the pill to walk there.** You go round the shop and, if it's one terrace up or down, up or down the ramp.
  It only shows for shops 9–75 m away and at most one terrace from you. It hides while you stand at that till, and whenever you have a Cashier.
  It's only a hint: prices, patience and how often customers come are unchanged.
- **📦 Stocked Up medal**: have 10 items on your shop shelves at once (needs two 🗄️ Shelves upgrades, $290 total). It fills the 23–50 min gap between
  medals #3 and #6. Cosmetic only. There are now 31 medals. Outfit thresholds are unchanged, so Yard Legend still needs 28.

### Changed
- **The hub shop's awning stripes and sign board now fade with the roof and walls** while you're under or behind the shop, so the rack is clear from behind.
- Code is now in **`game7/`**. Offline cache is `junkyard-yard-v14`. No save-format change (still v7; a new medal id just shows up in the record).

### Verified
- New `tools/sat-test.mjs` (real touch, 390×844): 12/12 locally and 12/12 on the live site. It checks that the bell shows for a Slopes queue seen from the Foothills,
  that it sits bottom left clear of Upgrades, and that a tap walks you via the ramp to the right till and the customer gets served. It also checks that the bell hides at the till and with a Cashier,
  the Stocked Up medal, the awning/sign fade in and out, reload, and that there are 0 console/HTTP errors.
- Regressions, local: fri 16/16, gate 26/26 (root and `/junkyard-tycoon/`), lots 32/32, pm 12/12, eve 17/17, morn 15/15, pm2 20/20 (now expects 31 medals), eve2 10/10.
- `am-play` real-touch tour: 0 errors. It checked one item at a time, drops mid-belt, right-side shops in the Foothills and Slopes, Pip trade, the Ned hire card, that walking past Pip doesn't sell,
  that a $0 player breaks the Trash Wall by hand in 201 s, the $350 catch-up extend, stations, the hub till tap (served, +$743), Contempt Peak picks 9 vs 25.9 per minute without/with upgrades, and reload.
- **Live**: game7 was staged and loaded from the live origin first (morn-prelive: 9 modules, v7, 0 errors), then index/style/sw were switched.
  morn-live: SW controls the page, cache `junkyard-yard-v14`, script `./game7/main.js`, all 13 files byte-identical, 0 errors. Live results: sat 12/12, fri 16/16, pm2 20/20, live-check 0 errors.

## 2026-12-04 (morning shift): hub shop you can actually use, smarter tap-to-walk, kiosk crowds, outfit previews

### Fixed
- **Tapping the hub shop now takes you to the till.** The big roof hides the counter from the default camera, so a tap on the shop
  (roof, walls, counter or display rack) used to walk you into its back wall and stop. Now any tap on the shop, or on its
  🏪 *Junk & Treasure* sign, walks you to the yellow serve ring. Branch kiosks work the same way. Characters still come first, so a tap on Pip, Ned or Greta still opens their trade/hire,
  and empty ground still just walks.
- **Tap-to-walk goes round buildings.** If the straight line to where you tapped crosses the hub shop, counter, rack, a kiosk, a camp
  or the depot, you now walk round its corner (one or two waypoints) instead of stopping at the wall.
- **The hub roof and walls fade** to see-through while you stand under or behind the shop, so you can see yourself, the rack and the counter.
  They go solid again when you step out.
- Two review scripts were stale. `am-play` tapped the hub till from off-screen, so it never served anyone. It now stands in view and serves.
  `eve2-test` flaked once when a late letter swallowed the Upgrades taps under heavy CPU load; it now retries.

### Changed
- **Customers come to you.** Half of all walk-ins head for the open shop nearest you; the rest pick any open shop at random, as before.
  With all 7 areas open, 6 in 7 customers used to queue at kiosks you couldn't see, and most walked off. Prices, patience and how often customers come are unchanged.
- **Each kiosk has its own crowd** (looks only). You'll see bikers on the Slopes, mechanics on the Ridge, hikers on the Summit, clinic staff at the Quarantine Tip,
  a demolition crew in hi-vis lime/blue on the Condemned Heights (never orange/yellow, so they don't look like you) and suits at Contempt Peak.
  The hub keeps its mixed town crowd.
- **Outfit chips show a preview** (🛒 Upgrades → 🗺️ Yard): a little worker in each outfit's hat and vest colours instead of just an emoji.
  Locked outfits show greyed out.
- **Safety Green unlocks at 2 medals** (was 3). A pacing check with the autoplay bot found the first outfit arrived at 23 min; it now arrives at about 7 min.
  Medals stay cosmetic only. Yard Legend (28) still only comes after Contempt Peak.
- Code is now in **`game6/`**. Offline cache is `junkyard-yard-v13`. No save-format change (still v7).

### Verified
- New `tools/fri-test.mjs` (real touch at 390×844): 16/16 locally and 16/16 on the live site.
- Regressions, local: gate 26/26 (root and `/junkyard-tycoon/`), lots 32/32, pm 12/12, eve 17/17, morn 15/15, pm2 20/20, eve2 10/10.
- Full `am-play` real-touch tour before and after the changes: 0 errors. Checked: one item at a time, drops mid-belt, right-side shops in the Foothills and Slopes,
  Pip trade and Ned hire card, walking past Pip doesn't sell, a $0 player breaks the Trash Wall by hand in 201 s sim, the $350 catch-up
  extend, stations, the hub till tap (now serves a customer: +$585), Contempt Peak picks 8 vs 25.9 per minute without/with upgrades, reload.
- `tools/fri-medals.mjs` medal pacing (bot, fresh yard): medals #2 at 6.7 min, #6 at 50 min, #10 at 79 min, #20 at 199 min. All 7 areas were 100% by about 265 min.
- **Live** (https://bfhappyboy-stack.github.io/): game6 was staged and exercised from the live origin before the switch (0 errors). After the switch,
  the service worker controls the page with cache `junkyard-yard-v13` and runs `./game6/main.js`. All 13 files match local byte for byte,
  with 0 console/HTTP errors. Live results: fri 16/16, pm2 20/20, eve2 10/10.

## 2026-12-03 (evening shift): Service Record, branch-kiosk assistants, tidier labels, broke-player wall hint

*Most of this was built in an afternoon session that wasn't logged or published. This shift checked it, fixed and finished it, and published it.*

### Added
- **📜 Service Record** (🛒 Upgrades → 🗺️ Yard). 30 medals for yard milestones, such as your first sale, 1,000 pieces picked,
  breaking a wall without its tool, a Spotless medal for clearing each area, 100 customer wishes, every station built and $1M in one contract.
  Medals are **cosmetic only**: they unlock 7 hard-hat and vest outfits (Safety Green, Night Shift, Inspector, Recycler, Chrome Dome,
  Yard Legend) and never change prices, speeds or walls. A new medal plays a chime and shows a toast. A 📜 badge sits on the Upgrades
  button until you look. Medals and your outfit carry over to a new Ministry contract.
- **🎯 Closest** line in the Service Record shows the three medals you're nearest to. Spotless medals show "% cleared".
- **Shop Assistants at the branch kiosks.** Once hired, she also stands at every open right-side kiosk and waves when she steers a
  customer to something you stock.
- **Broke-player hint.** If you can't afford the purchase on your objective card, your pack is empty and nothing workable is left
  in your open areas, the card now says *"Short of $2,000? Break the Wreck Pile-up by hand: slow, but free (it spills scrap)"*,
  so a $0 player always sees the free way up. The card goes back to the purchase as soon as you can afford it.

### Changed
- **Less label clutter** in the dense areas. Overlapping world labels (stalls, pads, spots, characters) stack instead of piling up.
  Tappable labels keep their place and plain info labels hide for a moment if there's no room. The test scan of areas 5–7 found 0 overlaps.
- The Upgrades list only redraws when something on it changes, so a tap no longer lands on a button that was just replaced.
- Code is now in **`game5/`**. Offline cache is `junkyard-yard-v12`. **Save v7** (adds the record and the outfit). v6 saves migrate,
  and medals you'd already earned are awarded quietly with one summary toast.
- Old `v2-test` / `summit-test` scripts (pre-Phase-3 economy) moved to `tools/retired/`.

### Fixed
- Vibration is skipped until your first tap. Before that, Chrome blocked it and logged a console error, seen once on the live tour (iPhone has no web vibration anyway).
- `pm2-test` had two timing flakes: the store opening during a letter, and the migration check running before the first record check. Both fixed.

### Verified
- New `tools/eve2-test.mjs`: 10/10 locally (the hint shows only when it should, Pile-up hand work at $0, Closest line, Spotless %, reload,
  no console errors). `pm2-test` 20/20. gate 26/26, lots 32/32, pm 12/12, eve 17/17, morn 15/15. Full `am-play` real-touch tour
  before and after: 0 errors.
- **Live** (https://bfhappyboy-stack.github.io/): the service worker controls the page with cache `junkyard-yard-v12`, runs `./game5/main.js`, and all 13 files
  match local byte for byte with 0 console/HTTP errors. Live results: eve2 10/10, pm2 20/20, full am-play tour 0 errors.

## 2026-12-03 (morning shift): x-ray silhouette, save backup codes, Shop Assistant

### Added
- **X-ray silhouette.** When a scrapped bus, junk heap, container, shop roof or wall stands between the camera and your worker,
  the hidden parts draw as a soft blue outline on top, so you never lose yourself in the dense areas. It uses a stencil mask so
  your own arms and hat never tint the rest of you. About 14 extra draw calls, no extra shadows.
- **💾 Save backup codes** (🛒 Upgrades → 🗺️ Yard → Save backup). iPhone Safari can clear a website's data after a few weeks
  unplayed, so you can now copy your whole yard as a text code (about 0.6 KB for a new yard, ~13 KB late game; keep it in Notes) and paste it back
  with **Restore from code**. Restore shows *Backup vs Now* (cash, highest area, tier, earned) and needs a red confirm. The replaced
  save is kept aside on the phone, damaged or foreign codes are refused with a clear message, and codes from older versions migrate
  as normal. A restored code gets no offline allowance for the time it sat in Notes. One toast (never a popup) suggests a backup once
  The Ridge is open. The game also asks the browser to keep its storage (`navigator.storage.persist()`).
- **🛍️ Shop Assistant** (Shop → Staff, $6,000, max Lv 3, needs The Ridge). This is the wish-aware staff from the roadmap. When a customer's
  💭 wish isn't on your shelves, there's a 30% chance per level that the assistant steers them to a kind of good or find you do stock,
  so they still pay the +30% tip (🛍️🤩 float). Also +5 s queue patience per level. She stands beside the hub queue. It never adds stock or
  raises base prices.

### Changed
- Code moved to **`game4/`** (breaking module change: new exports in `save.js`). Offline cache `junkyard-yard-v11`.
  No save-format change (still v6; the Shop Assistant is a new key in `staff`, backup timestamps live outside the save).
- Typing in a text box no longer feeds the keyboard movement keys.

### Verified
- `tools/morn-test.mjs` (new, real touch at 390×844): 15/15 locally and 15/15 on the live site. Covers x-ray parts, copying the backup code, a bad code,
  restore + reload, the old save kept aside, hiring the Shop Assistant by tap, steered wishes, reload, and no console errors.
- `tools/am-play.mjs` full real-touch tour (one item at a time, drop mid-belt, right-side shops, Pip trade / Ned hire card, walking past Pip
  doesn't sell, $0 player breaks the Trash Wall by hand in 201 s sim, $350 catch-up bundle to the Slopes start, stations, store, dense areas,
  reload). Run before and after the changes, locally and live, with 0 errors.
- Regressions: gate-test 26/26, lots-test 32/32, pm-test 12/12, eve-test 17/17. v2-test is still 14/18, and the same 4 checks fail on the
  pre-shift live build (it tests the old pre-Phase-3 economy).
- Live: game4/ was staged and exercised from the live origin before the switch (`tools/morn-prelive.mjs`). After the switch, every live file
  (index, style, sw, manifest, all 8 game4 modules) matches local byte for byte. The service worker controls the page with cache v11, and there are no
  console errors (`tools/morn-live.mjs`).

## 2026-12-02 (evening shift): Bullion Refinery, sound pass, instanced dense areas
*(Entry backfilled on 2026-12-03 from the evening commit `f94b594`. That shift did not write a changelog entry.)*

### Added
- **⚗️ Bullion Refinery**, a Summit-tier **chain** station ($45,000, needs The Summit). It sits last on the belt and takes Repair Bench /
  Metal Forge goods made from junk worth ≥ $120, and refines Gold or Copper Bullion (×1.35 +0.1/level, 2.2× slower, small buffer).
- **Sound pass + haptics:** yard ambience, per-tool hit sounds, a 🔊 → 🔉 (effects only) → 🔇 mute cycle, and Sound & feel toggles in 🛒 Upgrades → Yard.
  Vibration where the browser allows it (iPhone Safari doesn't).
- **Instanced junk meshes** in the dense areas (fewer draw calls in Contempt Peak).

### Fixed
- Pad-label and HUD-label tap fixes (labels hidden under the HUD don't catch taps).

### Changed
- Code moved to `game3/`, offline cache `junkyard-yard-v10`.

## 2026-12-02 (afternoon shift): controls, customer wishes, HUD polish

### Fixed
- **Tapping near the yard-entrance station pads no longer pops Upgrades open.** An unbuilt pad's price label is big and sits on the
  main path, so tap-to-walk taps kept landing on it. Now a pad label tapped from more than ~4.5 m away walks you to the pad; tapped up
  close it opens that station's card. While you carry junk the label still lets taps through, so you can walk to the belt and drop.
- **Hiring asks first.** A tap on a hire character (Ned, Mina, Brick, Lila, Harlan, Suki, Bertha) or their label opens a hire card
  with the price and what the level does (*Not now* / *Hire · $600*). A stray tap near the left camp used to spend $600+ at once.
  Trades (Pip, Greta, Cora, Ivo, Quinn, Morris, Vale) never cost cash, so they stay one tap.
- **A drag that starts on a world label (a station, stall, character or till name) now moves the joystick**, instead of being
  swallowed or opening the label on release. A short tap still fires the label.
- **Ghost taps:** the browser's follow-up click after a label tap can no longer close the sheet it just opened or press a Buy
  button / modal button that appeared under your finger.
- World labels near the screen edge are kept fully on screen (long character labels used to be cut off).
- **HUD:** the allowance (🏛️ +$14/s) no longer gets cut off in The Condemned Heights. When the area pill is tight its progress
  bar hides first, then the name ellipsizes. Allowance shows short (+$0.40/s, +$1.5/s, +$14/s).
- **Toasts** ("Packed Junk Heap: needs the Bulldozer") sit just under the HUD instead of on top of the objective card.
- The objective card wraps onto two lines instead of cutting off ("Drop it on the ♻️ conveyor (anywhere along the …").

### Added
- **Customer wishes 💭.** About 45% of customers come in for something specific: 💎 a rare find, or one kind of crafted good
  (🫙 Glassware, 🟫 Rubber Mats, ✨ Refurbished, 🗿 Scrap Art) from a station you've built. A thought bubble over their head shows it
  (green ring when it's on your shelves). If it's in stock they take it and add a **+30% tip** (🤩 float). If not, they buy any item
  as before, so a wish never makes a sale worse. It rewards stocking a mix of finds and goods from several stations.
  🛒 Upgrades → 🏪 Shop lists what the waiting customers want right now (✓ when you have it).

### Changed
- Customer patience bars update in 5% steps (fewer label re-layouts per frame with several queues open).
- Offline cache `junkyard-yard-v9`. No save-format change (save v6; wishes live on the customer, which isn't saved).

### Verified
- `tools/pm-test.mjs` (new, real touch at 390×844): 10/10. Covers the pad label from afar and up close, a till tap, a wish
  bubble and a tipped sale, the shop-tab wish list, the Condemned Heights HUD, toast placement, reload, and no console errors.
- `tools/am-play.mjs` full real-touch review, plus the regression suites (see the shift notes).

## 2026-12-02: Mini-game spots and timed boosts

### Added
- **34 mini-game spots hidden in the yard** (2 / 3 / 3 / 4 / 6 / 7 / 9 per area, more in the denser ones): 🕹️ Broken Arcade Cabinet, 🎰 Rusty
  Slot Machine, 🧰 Locked Toolbox, 🎱 Old Pinball Table and 🛞 Tyre-Stack Toss. They glow and show a label when you get close, and
  about 40% are buried under junk (half sunk and locked until you clear the junk on top).
- **Four quick touch games (5–20 s):** stop the needle in the zone, tap rush, repeat the pattern, and whack the bolts (not the bombs).
- **Timed boosts with a HUD countdown:** ⚡ Speed (×1.2–1.45 walking and pickup), 💪 Strength (×1.4–1.8 on *everything* you break: walls by
  tool and by hand, heavy objects, slabs, buses…), 🍀 Lucky (×1.1–1.2 sell value). A better score gives a stronger and longer boost,
  a poor score gives nothing. Playing the same boost again adds time up to a cap (never multiplies).
- Each spot has a 5-minute cooldown and 3 plays, then it is worn out. Boost timers only run while you play (nothing ticks offline).

### Changed
- The yard is paused (and the 3D draw skipped) while a mini-game is open.
- Save version 6 (v5 saves migrate with no spot state and no boosts; all progress kept). Offline cache junkyard-yard-v8.
- Spots reset with a new prestige contract, and a new tier rolls a different spot layout.

## 2026-12-02: Prestige — Ministry contracts, Merit Badges and tiers

### Added
- **New contracts (prestige):** clear 85% of Contempt Peak and the Ministry offers a new contract on a harder copy of the yard.
  Sign it in 🛒 Upgrades → 🏛️ Yard. A danger dialog lists what you keep and lose and the new tier's difficulty, and needs an
  "I understand" tick before it resets anything.
- **Tiers:** each contract is harder. Prices +40%, walls +30% and pickup time +12% per tier. More junk (+20% loose, +10% heavy per
  tier, up to tier IV). Item values rise only +10% per tier. Same 7 areas, 1 pickup at a time, no respawns.
- **Merit Badges 🎖️** (4 + up to 10 for how much of the yard you cleared + 2 per tier + 1 per bond) buy small permanent perks:
  Haggler, Head-Start Belt, Rainy-Day Fund, Calloused Hands, Old Friends, a Golden Hard Hat and a Ministry Hi-Vis vest.
- HUD tier chip, two new Ministry letters, and a final objective pointing at the new contract.

### Changed
- Save version 5 (v4 saves migrate to tier I with no badges and keep all progress). Offline cache junkyard-yard-v7.
- Bond amounts and their objective text follow the tier's prices.

## 2026-12-02: Phase 3 — three bigger, much denser areas, plus new pickup tools, staff and store upgrades

### Added
- **Three new areas above The Summit:** 🚫 **The Quarantine Tip** (66×64 m), 🏚️ **The Condemned Heights** (76×74 m) and ⚖️ **Contempt Peak** (88×84 m).
  - They hold 1,406, 2,217 and 3,056 pieces of junk. The Summit holds 402.
  - Junk is packed into stacked piles, and wading through a pile slows you down.
  - New heavy junk: washing machines, vending machines, generators, anchor chains and gas cylinders. New big objects: concrete slabs, packed junk heaps and scrapped buses.
- **New walls, no fees:**
  - Quarantine Barrier: 🔨 Jackhammer.
  - Junk Landslide: 🛻 Bulldozer.
  - Scrap Barricade: ⚡ Plasma Cutter.
  - Each is 11–21 minutes by hand even with max Gloves, or 70–110 s with the right tool.
- **Pickup upgrades:**
  - 🦾 Grabber Arm (more reach).
  - 🤲 Multi-Grab Rake (several items per grab).
  - 🛸 Auto-Grab Drone (picks junk up for you).
  - Five more carry levels, up to a 96-capacity Mega Hauler.
  - Higher Vacuum and Magnet caps.
- **Staff:** 🦺 Heavy Hauler, 🧮 Belt Sorter and 📋 Foreman.
- **Store:** 🏬 Back-Room Warehouse, 🪧 Motorway Billboard and 💎 VIP Collectors.
- **New characters:** Quinn, Harlan, Old Morris, Suki, Warden Vale and Big Bertha. Each new area also has a branch shop on the right.
- **Conveyor catch-up** into each new area: $1,600 / $2,700 / $8,000 from a full belt.
- **Story:** new letters and objectives for each new area.

### Saves
- Save v4. Old saves keep everything (money, tools, staff, stations, open areas, belt). The new areas start locked and full. Service worker cache: `junkyard-yard-v6`.

### Tests
- `tools/p3-test.mjs` (43 checks) covers:
  - areas, sizes, density and walls;
  - catch-up belt;
  - every new upgrade, the new characters and no-respawn;
  - v3→v4 migration.
- `gate-test`, `tap-reach-test` and `lots-test` are updated for 7 areas.

## 2026-12-02 (early): tap-to-trade fix, cheaper conveyor catch-up to a new area

A player on The Slopes found that "tap to trade" on Greta and Mina only moved their character, and that extending the conveyor into the next area felt too expensive.

### Fixed
- **Tap to trade / hire actually works on iPhone.** World labels were often created while you were still far away, with `pointer-events: none` and no click handler; walking close later showed the name but taps fell through to the canvas and issued a walk. Labels now keep their handler and become tappable when they appear. A touch on the person or their stall also opens trade or hire. Empty ground still walks you there. If your pack is empty or has no matching junk, they say so instead of walking you.

### Changed
- **Extend to the start of a newly opened area is a reasonable bundle.** Once the wall is down, if the hopper has not reached that area's entrance, 🛤️ Conveyor → Extend buys every remaining segment to that start in one go, at $35 / $70 / $140 per segment (Slopes / Ridge / Summit). From the depot that is $350 to the Slopes entrance; from the end of the Foothills it is $840 to the Ridge entrance. Segments further *into* an area keep the old $20 / $120 / $400 / $700 × 1.16ⁿ prices, so the rest of the belt stays a progression. There is still no cash fee to enter an area.

### Tests
- `tools/tap-reach-test.mjs`: iPhone touch (pointerType touch) at 390×844 — label/character/stall taps trade or hire, empty-pack explains what is needed, empty ground still walks, conveyor catch-up is affordable and in-area prices remain.


## 2026-12-01 (late): drop anywhere, shops on the right, characters on the left

Players asked to drop junk onto the conveyor at any point, to have a shop they can still see on the right of every area, and to meet interesting characters on the left who can be hired or traded with.

### Added
- **Drop on the conveyor anywhere along the built belt**, not only at the green hopper. Items land where you stand and ride on through the stations to the depot. The hopper still works. You cannot drop on unbuilt belt past the end. A green ring and a “Drop junk on the conveyor” label follow the nearest built segment. Yard hands use the nearest built point too.
- **A shop on the right of every area.** The original HQ shop stays at the entrance. Each terrace gets a branch kiosk on the east side, sharing the same stock. Customers can visit any open branch. A hired cashier serves every till; without one you can stand at any branch to serve.
- **A wayside camp on the left of every area**, with distinct hire and trade characters. Stand close and tap their name (walking past does not auto-sell):
  - **Pip** (Foothills) buys pack junk at ×1.15 depot price.
  - **Ned**, **Mina**, **Brick** and **Lila** hire or train Yard Hands and the Cashier at the same prices as 🛒 Shop → Staff.
  - **Greta** (Slopes) crafts matching junk into goods at ×2 — worse than a real station (×2.5–3).
  - **Cora** (Ridge) pawns a find or shop good instantly at ×1.25 — below the shop’s ×1.5 markup.
  - **Ivo** (Summit) buys pack junk at ×1.2, handy at the top of the mountain.
- Trading is useful when the belt is a long walk, but it is never a free win or a softlock: rates stay below the craft-and-shop path, and nobody buys from you and sells back cheaper.

### Unchanged
- No cash fees to reach the next area. Walls are still the only gates. Phase 3 stays coming soon.

### Tests
- `tools/lots-test.mjs`: mid-belt drops in the hub and the Foothills, no drop on unbuilt belt, shops on the right, characters on the left, hire and trade rates, at 390×844, with no console errors.


## 2026-12-01 (late night): no cash permits — walls are the gate

A player reached the next stage with no money after picking the area clean, and could not move on.
Cash fees to enter the next area are gone.

### Changed
- **No cash permits.** The $600 Slopes, $2,000 Ridge and $2,500 Summit permits are removed. Breaking the
  wall opens the next terrace for free. The $25K Phase 1 bond and $120K Summit bond are optional honours
  and no longer lock the next area.
- **Walls are hard, not impossible.** The Trash Wall, Wreck Pile-up and Fallen Crane can be dug by hand
  (about 3, 7 and 9 minutes). The right tool is many times faster (28 s / 40 s / 55 s at level 1), and
  higher tool levels are faster still.
- **Walls spill junk** when they come down, so a broke player who already cleared the loose rubbish can
  still earn and walk up.
- **Pack HUD:** carrying one heavy item over capacity (you can always carry one thing) no longer reads
  as e.g. 5/1. It shows 5/5 and a full bar.
- The store's 🗺️ Yard tab lists area progress and optional bonds; there is no buy-a-permit button.
- Save **v3**: refunds already-paid permit fees once, and opens the next area immediately if its wall
  was already cleared. Progress is kept. A letter explains the refund.

### Tests
- `tools/gate-test.mjs`: 26 checks, including a scripted $0 / area-cleared / unpaid-permit save, at
  390×844, with no console errors. Passes at `/` and `/junkyard-tycoon/`.

## 2026-12-01 (night): Phase 2 — The Summit, veteran welcome letter, home-screen icons

### Added
- **Phase 2: The Summit** (area 4, y 10, 58×54 m), the old industrial tip on top of the mountain. It opens only
  after Phase 1 is certified: a **🏗️ Fallen Crane** (🚜 digger, 55 s) blocks the ramp from the Ridge, then a
  $2,500 permit. Phase 2 ends at **90% cleared + a $120,000 Summit Bond**. A closed "Phase 3: Beyond the Summit"
  gate and a higher junk terrace sit behind it.
- **🧲 Crane Magnet** tool ($12,000 × 2.0ⁿ, max 6, Summit permit needed). It lifts **📦 shipping containers**
  (34 s; servers, air-con, motors, transformers) and **🏗️ steel beam stacks** (18 s) with a mobile magnet-crane
  animation (the load rises as it works), and it pulls metal junk of any weight into your pack (red radius ring).
- **New junk:** 🔆 Solar Panel (→ Glass Kiln), ❄️ Air-Con Unit and 🗄️ Server Rack (→ Repair Bench), 🏗️ Steel Beam,
  ⚡ Electric Motor, 🔌 Transformer (→ Metal Forge). New finds: 🏆 Gold Trophy ($5K), 🔐 Old Safe ($8K), ☄️ Meteorite ($12K).
  Summit raw value ≈ $70K over 402 pieces (Ridge ≈ $29K).
- Letters: Summit permit, Summit bond, **Phase 2 certified**. Objectives continue past Phase 1 (crane, permit,
  magnet, lift 3 containers, 90%, bond). The Permits tab now lists each phase certificate under its area.
- **💌 Veteran welcome letter:** players who still have a save from the old game (`junkyard-save-v1`) get a one-off
  letter after the enforcement notice. It explains the rebuild, says their old save is kept on the device (it is
  only read, never changed), and pays a **$150 veteran's grant**. Shown once (`legacySeen`).
- **Home-screen icons:** new vector-drawn icon (terraced junk mountain, conveyor, recycle badge) at 180/192/512.
  Because the GitHub connector can't push binary files, `index.html` (apple-touch-icon, favicon) and
  `manifest.webmanifest` reference them as inline `data:` PNGs (3.7–9 KB each); `icons/*.png` stay in the repo.
  `tools/make-icons.mjs` + `tools/embed-icons.py` regenerate them.
- Tests: `tools/summit-test.mjs` (23 checks: veteran letter + grant + old save untouched + no repeat, v1→v2
  migration, Summit gating, Fallen Crane, magnet lift and pull, Phase 2 bond, Phase 3 gate, no console/HTTP errors).
  `tools/live-check.mjs <url> <shot>` smoke-tests any URL.

### Changed
- Code folder is now **`game2/`** (was `game/`), so the live site switches atomically: new files are staged in a
  new folder and `index.html` flips last. The old `game/` folder stays on the live repo, unused.
- Hazmat helmet shows on the Ridge and above. Autoplay bot and pacing sim cover Phase 2.
- Service worker cache `junkyard-yard-v2`; on activate it deletes only old `junkyard-yard-*` caches (other apps on
  the same github.io origin are left alone).

### Balance (autoplay bot, 2 runs, sim time)
- Phase 1 unchanged: 68.0 / 70.4 min. Summit open 68.5 / 70.8 min, magnet 72.2 / 74.2 min,
  **Phase 2 certified 118.8 / 102.7 min** (Phase 2 ≈ 32–51 min for the bot; real players roughly 1–1.5 h).
- Tuning: first pass (containers 16 s, $90K bond) finished the Summit in 23 min. A $200K bond was more than the
  whole Summit pays once you've upgraded, so the bot waited 80+ min on the allowance. Final: containers 34 s,
  beams 18 s, magnet $12K, bond $120K, Summit allowance $4/s. Logs in `shift-notes/pace-n2-*.txt`.

### Save format
- **v2** (same key `junkyard-yard-v1`): area arrays grow to 4 (padded, so v1 progress is kept exactly),
  `phase2Done`, `vetGift`, `stats.lifted`. v1 saves migrate (tested).

## 2026-12-01 (late): Phase 1 rebuild — first 3 areas

The user found the old game "completed" after one run, so the game was rebuilt around a finite, climbing yard.
Only the first three areas ship; later areas are roadmap only (see DESIGN.md).

### Added
- **Story:** the Department of Waste Enforcement orders you to clear and recycle the whole yard or go to prison.
  Government letters at each step (notice, allowance, inspections, permits, hazmat warning, bond, certificate).
- **Three terraced areas climbing north:** The Foothills (y 0), The Slopes (y 3), The Ridge (y 6), joined by
  ramps blocked by a 🧱 Trash Wall (shovel) and a 🚧 Wreck Pile-up (digger), and gated by council permits that need
  70% of the previous area cleared. A closed "Phase 2: The Summit" gate sits behind the Ridge.
- **No respawn:** fixed seeded layouts; clearance % per area.
- **Start with 1 item at a time.** Carrying upgrades (Bucket → Dumper) with item weights.
- **Tools that unlock content:** 🪏 Shovel (mounds), 🌀 Vacuum (litter patches + pulls light junk), 🚜 Mini Digger
  (car wrecks, bales; with an excavator model), ☣️ Hazmat Suit (toxic barrels, $300 bounty).
- **Conveyor:** extendable belt (28 segments) brings the drop-off hopper into the yard, climbing the ramps;
  belt speed upgrades.
- **Crafting stations:** Can Crusher, Glass Kiln, Tyre Shredder, Repair Bench, Metal Forge.
- **Your shop:** goods and finds go on the shelves; customers walk in from the road, queue and buy at a markup.
  Upgrades: Shelves, Advertising, Fancy Displays. **Staff:** Cashier, Yard Hands.
- Council allowance (renewable safety income, offline at 50%), Phase 1 Clean Land Bond ($25K).
- Objective chain card, world labels, guide arrows, progress rings, vacuum radius ring.
- Tests/tools: `tools/v2-test.mjs`, `tools/pace2.mjs`, `tools/v2-shots.mjs`, autoplay bot (`?autoplay=1`).

### Removed (from this build)
- Zones 1–4, prestige/Recycling Certificates, Certificate Shop, Collection Book, the area clearer, helper bots.
  They're in git history (`2170c50`).

### Save format
- New key `junkyard-yard-v1` (v1). The old save is not touched or migrated, because the game is different.
- Service worker cache `junkyard-yard-v1`.
- Game code now lives in `game/` (was `src/`), so the live site can switch to the new build in one commit.

## 2026-12-01 (evening): user decisions + GitHub Pages prep

### Added
- **🏪 Certificate Shop** in Store → ♻️ Recycle (the user chose "add a certificate shop"). Seven permanent perks
  (Seed Money, Head-Start Kit, Mega Magnet, Blast Charge, Bot Dock, Night Shift, Lucky Finds) and three cosmetics
  (Golden Hard Hat, Neon Vest, Gold-Plated Bots, all toggleable). Costs escalate, and the perks are bought with
  **unspent** certificates, which are also the +10% bonus, so every buy is a trade-off shown in the confirm modal.
  See DESIGN.md → Certificate Shop.
- GitHub Pages: `.github/workflows/pages.yml` (deploys only the game files from `main`), `.gitignore`, `README.md`.
- `tools/serve.mjs [port] [basePath]` can serve under a project-page base like `/junkyard-tycoon/`.
- `tools/certshop-test.mjs`: subpath load, manifest resolution, v1/v2/v3 → v4 migration, shop buys via taps,
  run-start perks after a recycle, and no console errors.

### Changed
- **E-Waste Mountain back to $250,000** (the user asked for more than $100K). Bot sim: Scrapyard 5.3 min,
  E-Waste 12.8 min, Beach 19.9 min, which means roughly 17–22 min to E-Waste for a real player.
- `index.html` and the manifest use explicit `./` relative paths. Service worker cache is now `junkyard-v4`.
- The recycle screen's "Keeps" note mentions perks, cosmetics and the Collection Book.

### Save format
- Save **v4** adds `cshop`, `cosm`, `certsEarned` and `certsSpent`. v1, v2 and v3 saves migrate (tested).

## 2026-12-01 (afternoon shift)

### Added
- **Goals (doubles as onboarding).** A goal card under the zone pill shows an icon, the task, a progress bar,
  `cur / target` and the cash reward. When it's done, it turns green and glows ("🎁 Goal complete! Tap to claim").
  Claiming plays a chime, bursts confetti and floats `🎯 +$N`. A 19-step authored chain runs from "Pick up
  5 pieces of junk" to "Recycle the yard", followed by endless contracts priced from your recent
  *organic* income. Tapping an unfinished goal helps: it opens the Store on the right card (🎯 Goal tag,
  flash), the Zones tab, the book or the Recycle tab. While the goal upgrade is affordable, the 🛒 Store
  button bobs and glows.
- **📖 Collection Book.** Every junk type you, your blasts or your bots clear is logged (permanent: it survives
  recycling). ★ at 10/100/1,000 found (rares: 1/5/25), +1% on every sale per ★, and +5% per completed
  zone set. There's a HUD button with a red dot for new entries, a sheet with a page per zone and 4-column tiles
  (silhouettes plus "Lv N+"/"✨ rare" hints for unfound items), and toasts for new entries, stars and sets.
- **Zone 4: 🏖️ Shipwreck Beach ($8M).** Sand, palms, dunes, a solid beached-shipwreck landmark, and the sea
  with animated foam beyond the fence. It brings 8 new junk types (Driftwood, Lost Buoy, Fishing Net, Outboard Motor,
  Ship Anchor, Rusty Cannon, plus the rares 🪙 Pirate Doubloon and 👑 Pirate Crown) with new low-poly meshes.
- **Gate pointer.** A yellow ground chevron points to the next gate when you can afford it, and for 60 s after
  an unlock.
- Tools: `tools/quick.mjs` (boot + errors + eval + screenshot) and `tools/dev-shots.mjs`.

### Changed / fixed
- **The guide arrows were nearly invisible**: the old 3-sided cone was mostly buried in the ground and
  hidden by rocks. Both arrows (green "go sell" and the new yellow pointer) are now flat outlined chevrons
  drawn on top of the scene.
- **Locked gate labels are clamped to the screen edge** (with ➜), so in portrait they're readable and tappable
  from across the zone instead of being cut off until you're within ~3 m.
- The "Nice! Tap Store…" hint hides after 6 s instead of staying up until your first purchase.
- The unlock toast now says "🛒 Store → 🤖 Bots" (the tab was renamed this morning).
- Every sale = Appraiser's Eye × certificates × Collection Book.
- Service worker cache renamed to `junkyard-v3`.

### Save format
- Save **v3** (same key `junkyard-save-v1`) adds `found`, `bookSeen`, `stats{sold,rares,blasts}` and
  `goal{n,base,gen,skipTut}`. Zone arrays are padded to 4 (Beach locked). v1 and v2 saves migrate
  automatically. Veterans (≥50 items cleared) skip the tutorial goals and any goal they already meet. Tested by
  injecting a real v1 save and a real v2 save.

### Balance (bot sim)
- Scrapyard 5.1–6.3 min, E-Waste 9.7–10.9 min (was ~12.5 min; goal rewards and the book speed up onboarding),
  Beach 17.5–18.6 min. With prestige=10, runs recycle at 13.9 / 7.3 / 5.2 / 4.3 min. Without recycling, the late
  game snowballs (~$800M by 40 min). It's flagged on the roadmap.

### Verified
- `tools/shift-test.mjs`: **all checks pass** (the morning checks plus new ones for v2→v3 migration, goal
  claim/guidance via real taps, the book, the Beach gate/walk/spawns/wreck collision, the pointer, and persistence).
  `tools/play.mjs` and `tools/test.mjs`: no console or page errors.

### Not done
- Public hosting: cloudflared got a quick-tunnel hostname but can't reach Cloudflare's edge from this box
  (the egress proxy drops `*.argotunnel.com`), so the game is still local-only. See DESIGN.md → Hosting.

## 2026-12-01 (morning shift)

### Added
- **Prestige: Recycling Certificates.** Once E-Waste Mountain is open, you can recycle the yard
  for `floor(5·√(run cash / $1M))` certificates. Each one adds +10% to every sale, forever. Recycling
  resets cash, tools, bots, zones and zone levels, keeps certificates and lifetime stats, and gives
  a $25-per-certificate head start. New ♻️ Recycle store tab (certificates, multiplier, "recycle now
  for +N", a progress bar to the next certificate, and what resets and what's kept), a confirm modal
  (Not yet / Recycle!), a celebration modal, a HUD chip (`📜 N · ×M` / glowing "♻️ Ready") that opens
  the tab, a red dot on the tab, and a one-time "Recycling unlocked" toast.
- **Bot Depots.** Helper Bots now work in their own zone and no longer follow the player. A new bot
  starts in the zone you're standing in, and Store → 🤖 Bots → Bot Depots lets you move bots between
  zones. Offline earnings are worked out from each bot's own zone.
- Generic modal (several buttons). "Reset progress" now uses it instead of the browser `confirm()`.
- Tools: `tools/play.mjs` (touch-drag play-through) and `tools/shift-test.mjs` (assertions for
  migration, bots, depots, collision and prestige). `tools/pacing.mjs` takes an extra query (`prestige=N`),
  and `tools/test.mjs` takes a screenshot prefix.

### Changed
- **E-Waste Mountain costs $100K (was $250K).** In the bot sim, E-Waste now opens at ~12–13 min instead
  of ~16 min, and the ~2 min dead "saving" stretch after Scrapyard is gone.
- Fence collision rewritten as segment colliders with a 0.5 m player circle, plus a gate assist that
  steers you into an open gap. **This fixes the player snagging on fence/gate corners.**
- Every sale goes through one multiplier (Appraiser's Eye × certificates).
- The store tab "Helpers" is renamed "🤖 Bots" so four tabs fit on a 390 px screen.
- HUD second row: zone pill plus certificate chip. The zone name never truncates; the progress bar shrinks instead.
- Service worker cache renamed to `junkyard-v2`.

### Save format
- Save **v2** under the same key `junkyard-save-v1`. v1 saves migrate automatically: `runEarned` is
  seeded from `totalEarned`, certificates start at 0, and existing bots go to the best unlocked zone.
  Tested by injecting a real v1 save (cash, upgrades, zones, levels, pack, position, mute and offline
  earnings all keep working).

### Verified
- `tools/shift-test.mjs`: all checks pass. `tools/test.mjs` and `tools/play.mjs`: no console or page errors.
- Late-game profile: about 200–235 draw calls with ~780 junk items, so InstancedMesh is deferred.

## 2026-11-30 (initial build)
- First playable build: a mobile-first Three.js (r160, vendored) top-down 3D incremental game. Three zones
  (Sunny Landfill, Rusty Scrapyard, E-Waste Mountain), 17 junk types (4 rare), zone levels, 11 upgrades,
  Helper Bots, Area Clearer, offline earnings, WebAudio SFX, a localStorage save, a PWA manifest and
  service worker, an autoplay pacing sim, and a Playwright iPhone smoke test.
