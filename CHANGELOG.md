# Changelog: Junkyard Tycoon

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
