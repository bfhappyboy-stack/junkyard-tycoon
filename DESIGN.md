# Junkyard Tycoon: Design Doc

A cheerful, low-poly, top-down 3D incremental game about cleaning up landfills.
It's a mobile-first web game (Three.js r160, vendored) that you play in iPhone Safari
in portrait. You can add it to the Home Screen as a PWA.

All tunable numbers live in `src/config.js`. This doc explains them.

## Core loop

1. **Walk** (drag anywhere for a floating joystick, tap a spot to walk there, or use WASD/arrows on desktop).
2. **Pick up** junk inside your reach ring. Each item flies into your backpack with a short arc animation.
   Grab time comes from Gloves, and the number of items grabbed at once comes from Multi-Picker.
3. **Backpack fills up**. A green arrow then points you to the ♻️ recycling station.
4. **Sell**: step on the green pad. Items are sold one by one, each with a floating `+$` and a coin blip,
   followed by a big total.
5. **Spend** in the 🛒 Store on tools, helpers and zones. More cash per minute takes you back to step 1, faster.
6. **Progress**: each zone levels up as you clear it. Higher levels bring denser piles, a bigger spawn area,
   faster respawn and new junk types. New zones cost cash and hold more valuable junk.
7. **Offline**: Helper Bots keep earning while you're away, at a reduced rate.
8. **Recycle (prestige)**: once E-Waste Mountain is open, trade the whole run for permanent
   Recycling Certificates (each +10% on every sale) and start again, faster.
9. **Goals** (card under the zone pill) guide you through all of the above and pay cash rewards;
   the **📖 Collection Book** logs every junk type you clear, for a permanent sale bonus.

## Item types and base values

Sell price = base value × Appraiser multiplier. "Unlock" is the zone level at which the item starts spawning.
"Weight" is the relative spawn chance.

| Item | Value | Zone (weight, unlock lvl) |
|---|---:|---|
| 🗑️ Trash Bag | $1 | Landfill (40, L1) |
| 🥫 Soda Can | $2 | Landfill (30, L1) |
| 🍾 Glass Bottle | $3 | Landfill (20, L1) |
| 📦 Cardboard Box | $5 | Landfill (16, L2) |
| 🛞 Old Tyre | $9 | Landfill (12, L3), Scrapyard (25, L1) |
| 🔩 Scrap Metal | $16 | Landfill (9, L4), Scrapyard (30, L1) |
| 📺 Old TV | $38 | Landfill (5, L5), Scrapyard (12, L1), E-Waste (12, L1) |
| 🔋 Car Battery | $30 | Scrapyard (16, L1) |
| 🧶 Copper Wire | $45 | Scrapyard (10, L2), E-Waste (16, L1) |
| ⚙️ Engine Block | $90 | Scrapyard (6, L3) |
| 💾 Circuit Board | $70 | E-Waste (28, L1) |
| 💻 Old Laptop | $150 | E-Waste (14, L1) |
| 🗄️ Server Rack | $400 | E-Waste (6, L3) |
| ⌚ Gold Watch ✨ (rare) | $250 | Landfill (0.7, L3), Scrapyard (1.0, L1) |
| 🌟 Golden Hubcap ✨ (rare) | $600 | Scrapyard (0.5, L4) |
| 🥇 Gold Bar ✨ (rare) | $2,000 | E-Waste (0.8, L1) |
| 💍 Diamond Ring ✨ (rare) | $7,500 | E-Waste (0.35, L3) |
| 🪵 Driftwood | $110 | Beach (26, L1) |
| 🛟 Lost Buoy | $130 | Beach (18, L1) |
| 🕸️ Fishing Net | $160 | Beach (22, L1) |
| 🚤 Outboard Motor | $350 | Beach (12, L1) |
| ⚓ Ship Anchor | $550 | Beach (8, L2) |
| 💣 Rusty Cannon | $1,000 | Beach (5, L3) |
| 🪙 Pirate Doubloon ✨ (rare) | $5,000 | Beach (0.8, L1) |
| 👑 Pirate Crown ✨ (rare) | $25,000 | Beach (0.3, L4) |

Rare items bob, spin and sparkle, and they trigger a toast and a chime when picked up.

## Zones

| # | Zone | Unlock cost | Size | Base max items | Base spawn interval |
|---|---|---:|---|---:|---:|
| 1 | 🏜️ Sunny Landfill | free | 36×36 | 46 | 1.0 s |
| 2 | 🏭 Rusty Scrapyard | $2,500 | 42×42 | 62 | 0.9 s |
| 3 | 🖥️ E-Waste Mountain | $100,000 (was $250,000 until 2026-12-01) | 48×48 | 76 | 0.8 s |
| 4 | 🏖️ Shipwreck Beach (2026-12-01 pm) | $8,000,000 | 54×52 | 84 | 0.75 s |

**Shipwreck Beach** sits east of E-Waste Mountain: pale sand, palm trees, low dunes, a beached
shipwreck landmark at (148, −10) (solid: it is a 4.2 m collider in the zone's pile list, so items never
spawn inside it), and the sea past the east fence (wet sand, animated foam line, water). Its junk averages
about 2.2× E-Waste's value. It is deliberately a late run-1 target (bot: ~18.5 min), and the main boost
for later runs.

The zones sit side by side to the east and connect through a gate in the fence. A locked gate has a
red/white barrier and a floating "🔒 name $cost" label that you can tap to buy. You can also buy zones
from the Store's Zones tab. Each zone has its own sell station.

**Fences and gates (collision).** Fences are line-segment colliders, and the player is a 0.5 m circle that
gets pushed out of them. Gate posts therefore behave like rounded corners: you slide past them instead
of snagging. A "gate assist" also steers you into an open gate's gap when you push into the fence within
about 2.5 m of it. A locked zone adds one segment across its gate. `validPos` is only a coarse safety
net (you must be inside an unlocked zone and inside the outer fence).

**Zone levels** (L1–L9, one counter per zone). Clearing `round(20 × L^2.2)` items reaches the next level:
20, 92, 224, 421, 689, 1030, 1449, 1948. Each level gives:
- max items ×(1 + 0.14·L) (denser piles)
- spawn interval ×0.9^L (faster respawn). Empty zones also respawn up to 3× faster.
- spawn area fraction 0.8 + 0.025·L (larger area)
- new junk types, per the "unlock" column above

## Upgrades (Store)

Cost of the next level = `ceil(base × growth^currentLevel)`.

| Upgrade | Effect | Base | Growth | Max |
|---|---|---:|---:|---:|
| 🧤 Better Gloves (Bare Hands, Work Gloves, … Vacuum Claw) | grab time 0.75 s × 0.88^L (min 0.06 s) | $8 | 1.6 | 25 |
| 🎒 Backpack (Pockets, … Mega Skip) | capacity 8 + 4L + ⌊L²/4⌋ | $12 | 1.55 | 30 |
| 👟 Running Boots | speed 4.6 × (1 + 0.09L) m/s | $25 | 1.8 | 12 |
| 🦾 Long Reach | pickup radius 1.7 + 0.32L m | $30 | 1.75 | 10 |
| 🔱 Multi-Picker | grabs 1 + L items at once | $110 | 2.7 | 6 |
| 🧲 Junk Magnet | auto-pulls junk within 2.4 + 0.45L m straight into the pack | $350 | 2.05 | 10 |
| 💰 Appraiser's Eye | all values ×1.2^L | $80 | 1.9 | 40 |
| 💥 Area Clearer | active button: blasts all junk within 3.5 + 0.5L m straight to cash. Cooldown 30 − 2(L−1) s, min 12 s | $1,500 | 2.4 | 10 |
| 🤖 Helper Bot | +1 robot that collects 4 items, sells them, and repeats (earns offline too). It works in the zone you're standing in when you buy it | $500 | 2.8 | 10 |
| ⚡ Bot Overclock | bot speed and grab ×(1 + 0.18L). Needs a Helper Bot | $900 | 2.1 | 10 |
| 🚛 Dump Truck Contract | +10% max items and +25% spawn rate per level (denser piles) | $200 | 2.0 | 10 |

The red dot on the Store button means you can afford something. A red dot on the ♻️ Recycle tab means
you can recycle.

**Bot depots (Store → 🤖 Bots).** Each bot is assigned to one zone (`state.botZones[i]`) and stays there:
bots no longer follow the player. The Bot Depots card lists the open zones with their bots, and
"＋ Move here" moves one bot into that zone, taking it from the zone with the most bots. A moved bot
cashes in what it's carrying, then reappears at the new zone's station.

## Goals (2026-12-01 pm)

A goal card sits under the zone pill: icon, text, progress bar, `cur / target` and the cash reward.
When it's done, it turns green and glows ("🎁 Goal complete! Tap to claim"). Tapping claims the reward
(chime, confetti, floating `🎯 +$N`) and shows the next goal. Tapping an unfinished goal helps instead:
a "buy X" goal opens the Store on that upgrade's card (highlighted with a 🎯 Goal tag and a flash),
a zone goal opens the Zones tab (or says how much to save), and the book/recycle goals open those screens.
While a goal's upgrade is affordable, the 🛒 Store button bobs and glows.

- **Authored chain** (`GOALS` in `src/config.js`, 19 goals, which double as onboarding): pick up 5 → sell 8 →
  gloves → backpack Lv 2 → earn $500 → Landfill Lv 3 → Multi-Picker → Helper Bot → unlock Scrapyard →
  find a rare → Magnet → Scrapyard Lv 3 → 3 bots → Area Clearer → earn $50K → unlock E-Waste →
  complete a book set → unlock Shipwreck Beach → recycle once. Rewards go from $5 to $250K.
- **Endless contracts** after the chain: they rotate clear N junk in your best zone / earn $X / sell N
  items yourself / find rares / use the Clearer N times / earn a new book ★. Rewards are about
  45–120 s of your current *organic* income (a smoothed rate of sale, bot and blast income only, so
  rewards, offline lumps and debug cash can't snowball it). Contracts are re-rolled on recycle.
- Goal progress survives recycling (the chain is lifetime; "earn $X this run" goals use run cash).
- Migrated veterans (v1/v2 saves with ≥50 items cleared) skip the tutorial goals and any goal they
  already meet, and land on the first unmet one (usually "Find a rare item").

**Guide pointer**: a yellow chevron on the ground points at the next gate whenever that zone is
affordable, and for 60 s after an unlock until you walk in. The green "go sell" chevron (pack full) takes
priority. Both are flat outlined arrows drawn on top of the scene, so rocks can't hide them. Locked gate
labels are clamped to the screen edge (with a ➜) so they're readable and tappable in portrait from afar.

## Collection Book (2026-12-01 pm)

📖 button in the HUD (red dot = new entries since you last looked). It's a sheet with one page per zone,
4-column tiles (emoji, name, count, ★★★), and silhouettes plus "Lv N+"/"✨ rare" hints for unfound items.
Everything cleared counts: your pickups, blasts and your bots. **It's permanent and survives recycling.**
- ★ per item: common at 10 / 100 / 1,000 found; rare at 1 / 5 / 25. Each ★ is **+1% on every sale**.
- Each completed zone set (every item in that zone's table found at least once) is **+5% on every sale**.
- Max: 25 items × 3★ = +75%, plus 4 sets = +20%, for ×1.95 in total. `valueMult = Appraiser × certificates × book`.
- Toasts for a new entry, a new ★, and a completed set (with fanfare).

## Offline earnings

On load, and whenever the app comes back to the foreground after 60 s or more away:
`earned = helperRate × min(awaySeconds, 8 h) × 0.3`. `helperRate` is an analytic estimate summed over bots:
`4 items × avg value of THAT bot's zone × appraise × certificate multiplier / cycle time`. With no bots,
the modal suggests buying one. Offline cash counts toward this run's certificates.

## Prestige: Recycling Certificates

Numbers are in `PRESTIGE` in `src/config.js`. The UI is the Store's ♻️ Recycle tab plus a HUD chip next to
the zone pill (it shows `📜 N · ×M`, or glows "♻️ Ready"; tap it to open the tab).

- **Available** once 🖥️ E-Waste Mountain is unlocked and the run is worth at least 1 certificate.
  A one-time toast announces it.
- **Certificates for a run** = `floor(5 × sqrt(runEarned / $1M))`: $40K → 1, $1M → 5, $4M → 10, $9M → 15,
  $16M → 20, $100M → 50. `runEarned` is all cash earned since the last recycle (selling, bots, blasts, offline).
- **Bonus**: every certificate adds +10% to every sale, forever (`×(1 + 0.1 × certs)`), on top of Appraiser's Eye.
- **Resets**: cash, all upgrades, helper bots, zones (back to Landfill only) and zone levels/progress.
- **Keeps**: certificates, recycle count, best run, lifetime cash and items, mute setting and tutorial flags.
- **Head start**: you restart with $25 × certificates owned.
- **Flow**: the Recycle tab shows certificates owned, the current multiplier, cash earned this run,
  "Recycle now for +N → ×M", a progress bar to the next certificate, and what resets and what stays.
  The button opens a confirm modal ("Not yet" / "Recycle!") that also says how much more cash would earn
  one more certificate. Confirming resets the world in place (no page reload) and shows a celebration modal.

## Saves

Saves use the localStorage key `junkyard-save-v1` for every version, so old players keep their progress.
The real version is the `v` field. `save.js` runs `migrate()` (version steps), then `sanitize()`
(fills defaults, clamps bad numbers, and keeps one `botZones` entry per Helper Bot level).
- v1 (2026-11-30): first build.
- v2 (2026-12-01): adds `certs`, `prestiges`, `runEarned` (seeded from v1 `totalEarned`), `bestRunEarned`,
  `seenPrestige` and `botZones` (v1 bots all go to the best unlocked zone).
- v3 (2026-12-01 pm): adds `found` (item → count, the Collection Book), `bookSeen`, `stats`
  (`sold`, `rares`, `blasts`) and `goal` (`n`, `base`, `gen`, `skipTut`). Zone arrays grow to 4 entries
  (sanitize pads them, so Shipwreck Beach starts locked). Older saves start with an empty book, and veterans get
  `skipTut`. sanitize also drops unknown item types from the pack and the book.
  `tools/shift-test.mjs` injects a real v1 save **and** a real v2 save (from the morning build) and checks both.

## Pacing (measured)

`tools/pacing.mjs [seconds] [extraQuery]` runs a greedy autoplay bot (`?autoplay=1&speed=20`). The bot
buys the cheapest upgrade, saves up for zones, and keeps its bots in the best zone. With `prestige=N`,
it recycles as soon as a run is worth N certificates. Game time is shown below; there's run-to-run
randomness of about ±1 min.

**2026-12-01 afternoon (current numbers: goals claimed instantly by the bot, Collection Book on, Beach added)**
Three runs of the first playthrough (`pacing-pm-after-v2.txt`, `pacing-pm-final*.txt` in shift-notes/):
- Scrapyard **5.1–6.3 min**, E-Waste **9.7–10.9 min**, Shipwreck Beach **17.5–18.6 min**.
- Goal rewards plus the book bonus make run 1 about 15% faster to E-Waste than this morning (12.5 min).
  That's intended onboarding generosity, and real players are slower than the bot anyway.
- Without recycling, the Beach takes over the late game: ~$5M at 14 min, ~$73M at 21 min, ~$330M at 29 min,
  ~$800M at 40 min (this morning, without the Beach: ~$90M at 40 min). Every tool except Appraiser's Eye is maxed by ~18 min.
- With `prestige=10`: run 1 recycles at 13.9 min, run 2 at 7.3 min, run 3 at 5.2 min, run 4 at 4.3 min
  (this morning: 17.3 / 9.1 / 6.3 / 4.7).
- An earlier Beach tuning ($2M cost, 3.8× E-Waste value) opened it at 14.7 min and reached $1.5B by 36 min, which
  was far too strong, so it was cut to $8M and ~2.2× value.

**2026-12-01 morning (two runs of the first playthrough)**
- First upgrade (Gloves, $8): ~10 s. Multi-Picker: ~3.5 min. First Helper: ~6.5 min
- Scrapyard unlocked: **6.1–7.2 min**
- E-Waste Mountain unlocked: **11.9–12.8 min** (was 15.9 min this morning before the change).
  The Scrapyard→E-Waste stretch is now **~5.8 min** (was ~8.7 min, including ~2 min of pure saving).
- Recycling is available as soon as E-Waste opens (worth ~3 certificates then). The bot recycles at
  10 certificates ($4M run) at **~17 min**.
- Without recycling: $30M earned by 25 min (the late game still snowballs; recycling is the release valve).
- With `prestige=10`, each later run gets shorter:

| Run | Multiplier | Scrapyard | E-Waste | Recycle (10 certs) |
|---|---:|---:|---:|---:|
| 1 | ×1.0 | 7.2 min | 12.8 min | 17.3 min |
| 2 | ×2.0 | 3.6 min | 7.1 min | 9.1 min |
| 3 | ×3.0 | 2.0 min | 4.4 min | 6.3 min |
| 4 | ×4.0 | 1.3 min | 3.3 min | 4.7 min |

Before this shift (2026-11-30 numbers, re-measured this morning): Scrapyard 7.2 min, E-Waste 15.9 min,
$15.5M by 25 min, no prestige.

A real player is slower than the bot because of walking choices and reading the UI. Expect roughly
Scrapyard at 8–10 min, E-Waste at 16–20 min, and a first recycle at 20–30 min. A real player should wait
for more certificates than the bot does (the √ formula rewards longer runs).

**Performance check (2026-12-01):** in a late-game save with all three zones at max density (~780 junk items),
the frame needs about 200–235 draw calls and about 24K triangles (frustum culling keeps most items out).
That's comfortable for an iPhone, so InstancedMesh for junk is deferred.

## Tech notes

- `index.html`: DOM HUD, store sheet and modal. `style.css`: mobile UI with safe-area insets.
- `src/main.js`: scene, world, player, items, pickup/magnet/sell, helpers, clearer, spawning, camera,
  offline, save hooks, autoplay/debug.
- `src/config.js`: all economy numbers. `src/meshes.js`: low-poly builders. `src/ui.js`: DOM UI.
  `src/audio.js`: WebAudio synth SFX. `src/save.js`: localStorage (`junkyard-save-v1`).
- PWA: `manifest.webmanifest`, `sw.js` (network-first cache), `icons/`, and apple-mobile-web-app meta tags.
  Zoom is blocked with the viewport meta, `touch-action:none`, and by preventing `gesturestart`/`dblclick`.
- Debug: `?speed=N` fast-forwards (up to 20). `?autoplay=1` runs the bot. `?prestige=N` makes the bot recycle
  at N certificates. `window.__game` exposes state plus `doPrestige`, `pendingCerts`, `moveBotTo`,
  `valueMult`, `migrate`, `sanitize` and `renderer` (for draw-call profiling), plus (pm) `claimGoal`,
  `currentGoal`, `goalProgress`, `goalReady`, `logFound`, `pointerTarget`, `gArrowPivot`, `book` and `earnRate`.
  The autoplay bot claims goals as soon as they're ready.
- Tools: `tools/serve.mjs` (static server), `tools/test.mjs [url] [prefix]` (iPhone-viewport smoke test and
  screenshots), `tools/play.mjs [prefix]` (real touch-drag play-through: collect, sell, store, gate unlock,
  corner check, reload, offline), `tools/shift-test.mjs [prefix]` (assertions for save migration, bot zones,
  depots, gate collision and prestige, plus (pm) v2→v3 migration, the goal flow with real taps, the book,
  the Beach, the pointer and persistence; exits non-zero on failure), `tools/pacing.mjs` (balance sim),
  `tools/quick.mjs [shot] [js] [waitMs]` (boot, errors, optional eval and screenshot), `tools/dev-shots.mjs`
  (dev screenshots of the new features), `tools/make-icons.mjs`.
- `src/meshes.js` (pm): the 8 Beach junk builders, `buildWreck()` and `buildPalm()`. `main.js` builds the
  ground arrows with `makeGroundArrow()`.

## Hosting

**Current public URL: none.** The game is **local-only at http://localhost:8080** (`node tools/serve.mjs 8080`,
running in the background).

Re-tested on 2026-12-01 at 13:52 UTC: `cloudflared tunnel --url http://localhost:8080` still gets a quick-tunnel
hostname assigned (e.g. `sas-military-membrane-gloves.trycloudflare.com`), but it can never connect to Cloudflare's
edge. QUIC times out, and HTTP/2 to the edge ends in "TLS handshake with edge error: EOF" because the box's egress
proxy drops connections to `*.argotunnel.com` on both 7844 and 443. That hostname therefore never served
anything and is dead. The tunnel was stopped, and its log is in `tools/cloudflared.log`.

Making the game public needs a user decision: allow the tunnel egress, or pick a host (for example GitHub
Pages from a repo, or any static host; the game is plain static files). The service worker only registers
over https, so it starts working once the game is hosted.

## Roadmap (next features)

Done on 2026-12-01 (morning): Prestige / Recycling Certificates, per-zone helper bots with depots, the fence/gate
snag fix, and a softer Scrapyard→E-Waste gap.
Done on 2026-12-01 (afternoon): Goals chain plus endless contracts (onboarding), the Collection Book, the
Shipwreck Beach zone, the gate pointer and on-screen gate labels, and visible ground arrows. See CHANGELOG.md.

1. **Hosting decision (user)**: the box can't run a public tunnel (see Hosting). This blocks item 2.
2. **Real-iPhone test pass**: Safari and Home Screen PWA. Check frame rate, safe areas, touch feel, audio
   unlock and how readable the goal card is. Nothing has been tested on a real device yet.
3. **Certificate shop**: spend certificates on permanent perks (start with a bot, keep a zone, faster zone
   levels) alongside the flat +10%. Runs 3+ are short (~5 min), so they need new decisions.
4. **Late-game balance pass**: with the Beach open, run 1 snowballs (~$800M by 40 min, which would be ~140 certificates).
   Consider a soft cap on certificates per run or a steeper Beach cost once real-player data exists.
   The bot's recycle-at-10 runs never open the Beach.
5. **Pile mining**: big mounds with HP that you dig into and that burst into junk (a good Beach/dune mechanic).
6. **Events**: golden hour (×2 for 60 s), rare-item rain, and a beach tide that washes up a junk wave.
7. **Vehicles**: a forklift or bulldozer as a mid-game movement upgrade.
8. **Better helpers**: conveyor belts to stations, a visual upgrade per level, and a cap on helper scaling.
9. **Book polish**: tap a tile for details/lore, set completion medals, and a "missing items" hint arrow.
10. **Settings panel**: graphics quality (shadows off and a lower pixel ratio for older iPhones), left-handed layout,
    and a reset button moved out of the Zones tab.
11. **Audio**: music loop, and haptics (`navigator.vibrate` doesn't work on iOS, so look into a native wrapper).
12. **Native wrapper**: Capacitor build for the App Store, iCloud save sync and Game Center achievements
    (the goals and book map onto these).
13. **Performance**: InstancedMesh for junk only if real-device profiling needs it (currently ≈60–240 draw calls).
