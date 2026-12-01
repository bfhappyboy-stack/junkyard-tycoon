# Junkyard Tycoon: Design (Phase 1 + Phase 2)

**Live:** https://bfhappyboy-stack.github.io/ (repo `bfhappyboy-stack/bfhappyboy-stack.github.io`, branch `main`).

> The pre-rebuild design (4 zones, prestige, Certificate Shop, Collection Book) is still in git history on `main`
> (commit `2170c50`). The user finished it once and found it became trivially fast on repeat runs, so the game was
> rebuilt around a finite, climbing junkyard. **Phase 1 (areas 1–3) and Phase 2 (The Summit, area 4)** ship now;
> Phase 3 is roadmap only.

## Story
The Department of Waste Enforcement has found Ridgeback Junkyard in breach of the Clean Land Act. You must
**clear and recycle the whole yard or go to prison**. Your equipment was seized, so you start with bare hands.
Government letters drive the story: the enforcement notice, the council allowance, inspection reports at each
blocker, permits, the hazmat warning, the bond notice, and the Phase 1 certificate.

## Core loop
1. Walk up to junk. Work happens automatically while you're in reach (a progress ring shows the tool).
2. **Bare hands carry 1 item.** Carrying upgrades add space, and heavy items (TV 3, fridge 4, engine 5) take more.
   With an empty pack you can always lift one item, however heavy.
3. Drop items in the ♻️ **hopper** at the end of the conveyor. The belt carries them to the depot.
4. **Crafting stations** on the belt pull in matching materials and output better products.
5. Raw junk turns into cash at the depot. **Goods and valuable finds go to your shop shelves**, and customers buy
   them at a markup.
6. **Nothing respawns.** Every area has a fixed, seeded layout. Clearance % is what you've removed.
7. Spend money on tools (to reach new kinds of junk), the conveyor (to bring the hopper to you), stations,
   the shop, staff, and permits (to climb).

## The three areas (terraces climbing north)
| Area | Height | Size | What's there | To enter |
|---|---|---|---|---|
| 1. The Foothills | y 0 | 40×40 m | 148 loose items (bags, cans, bottles, boxes, toys, tyres, scrap), 14 buried mounds (🪏), 5 litter patches (🌀 teaser), a Gold Watch find | start |
| 2. The Slopes | y 3 | 46×44 m | scrap, tyres, microwaves, TVs, copper pipe, bikes, fridges, 16 mounds, 18 litter patches, 4 car wrecks + 6 bales (🚜), Antique Vase + Gold Watch finds | 🧱 Trash Wall (🪏, 28 s) + $600 permit (Foothills 70%) |
| 3. The Ridge | y 6 | 52×50 m | laptops, copper coils, car batteries, alloy wheels, 14 car wrecks, 18 bales, 14 toxic barrels (☣️, $300 bounty each), 16 mounds, 16 litter, Vintage Guitar / Gold Bar / Lost Painting finds | 🚧 Wreck Pile-up (🚜, 40 s) + $2,000 permit (Slopes 70%) |

**Phase 1 ends** when The Ridge is 90% cleared **and** you lodge the **$25,000 Clean Land Bond** (Permits tab).
Behind the Ridge is a closed "Phase 2: The Summit, coming soon" gate with a junk-mountain terrace.

Total junk value (raw, before crafting/markup, incl. barrel bounties): Foothills ≈ $1.6K (211 pieces), Slopes ≈ $7.1K (259), Ridge ≈ $29.4K (367).

## Phase 2: The Summit (area 4, y 10, 58×54 m)
- Opens after **Phase 1 is certified**. The ramp from the Ridge is blocked by a **🏗️ Fallen Crane** (🚜 digger,
  55 s), then a **$2,500 permit**. Allowance $4/s.
- Contents: solar panels, air-con units, server racks, steel beams, electric motors, transformers, copper, laptops,
  batteries; 14 mounds, 12 litter patches, **16 📦 shipping containers** (🧲, 34 s → server, air-con, motor,
  transformer), **18 🏗️ steel beam stacks** (🧲, 18 s → 2 beams + scrap), 6 wrecks, 8 bales, 10 toxic barrels.
  Finds: 🏆 Gold Trophy ($5K, container), 🔐 Old Safe ($8K, container), ☄️ Meteorite ($12K, mound).
  Raw value ≈ $70K over 402 pieces.
- **🧲 Crane Magnet**: $12,000 × 2.0ⁿ, max 6, ×1.3 per level, needs the Summit permit. Lifts containers and beam
  stacks (magnet-crane vehicle animation) and pulls **metal** junk of any weight within 2.4 m + 0.4 m/level.
- New items map onto existing stations: solar → Glass Kiln, air-con/server → Repair Bench, beam/motor/transformer → Metal Forge.
- **Phase 2 ends** at Summit 90% + the **$120,000 Summit Bond** (Permits tab). A closed "Phase 3: Beyond the
  Summit" gate sits at the far end. The conveyor gets 11 more segments ($700 × 1.16ⁿ) up the Summit.
- Pacing (bot): Summit opens at ~69–71 min, Phase 2 certified at 103–119 min (`shift-notes/pace-n2-final-{a,b}.txt`).
  Bond sizing: the Summit pays roughly $300K+ in total with crafting and shop markup; the bond must stay well
  below that, because nothing respawns (a $200K bond stranded the bot on the allowance for 80 min).

## Old-save players
The pre-rebuild game saved under `junkyard-save-v1`. It is never modified. On first boot of the new game, if that
key exists, a one-off **💌 welcome letter** (after the enforcement notice) explains the rebuild, says the old save
is kept on the device, and pays a **$150 veteran's grant** (`legacySeen`, `vetGift`).

## Yard objects
| Object | Tool | Base work | Yields |
|---|---|---|---|
| Loose item | hands (🧤 faster) | 0.35 + 0.22×weight s | itself |
| Buried mound | 🪏 Shovel | 3.5 s | 2 items (+ sometimes a find) |
| Litter patch | 🌀 Vacuum | 2.6 s | 2 litter sacks + 1 bonus |
| Car wreck | 🚜 Digger | 18 s | engine, battery, wheels, scrap (Ridge) / engine, wheel, scrap (Slopes) |
| Compacted bale | 🚜 Digger | 12 s | scrap, copper, cans, pipe |
| Toxic barrel | ☣️ Hazmat | 6 s | $300 council bounty |
| Trash Wall / Wreck Pile-up | 🪏 / 🚜 | 28 s / 40 s | opens the ramp |

The vacuum also pulls light (weight 1) loose junk into your pack within 2.55 m + 0.35 m per level.

## Tools (cost = base × growth^level)
| Tool | Base | Growth | Max | Effect |
|---|---|---|---|---|
| 🪣 Carrying | $12 | 2.05 | 9 | space 1 → 3 → 5 → 8 → 12 → 16 → 20 → 25 → 30 → 36 (Bucket … Dumper) |
| 🧤 Work Gloves | $15 | 1.65 | 12 | pick time ×0.86 per level |
| 👟 Work Boots | $30 | 1.75 | 10 | 4.0 m/s, +8% per level |
| 🪏 Shovel | $150 | 1.9 | 8 | dig speed ×1.3 per level |
| 🌀 Junk Vacuum | $1,000 | 1.9 | 8 | suction ×1.3 per level, bigger pull radius |
| 🚜 Mini Digger | $2,000 | 1.9 | 6 | ×1.35 per level |
| ☣️ Hazmat Suit | $8,000 | 2.2 | 4 | ×1.4 per level |
| 🧲 Crane Magnet | $12,000 | 2.0 | 6 | ×1.3 per level; lifts containers/beams, pulls metal junk (Summit permit needed) |

## Conveyor & stations
- The belt runs north from the depot (z 19.7) along x = 0. Each **segment** moves the hopper 5 m further in:
  8 segments in the Foothills ($20 × 1.16ⁿ), 10 in the Slopes ($120 × 1.16ⁿ, after the Trash Wall + permit),
  10 in the Ridge ($400 × 1.16ⁿ). It climbs the ramps with the terrain.
- **Belt speed**: 1.0 m/s, +0.45 per level ($40 × 1.8ⁿ, max 10).
- **Stations** (in the yard entrance, on the belt). Items of a matching material are pulled in if there's buffer
  space (2 + 2×level), processed in 3.2 × 0.8^(L−1) s and put back on the belt worth value × (mult + 0.3×(L−1)).

| Station | Input | Output | Mult | Goes to | Cost |
|---|---|---|---|---|---|
| 🗜️ Can Crusher | cans | Aluminium Bale | ×2.5 | depot cash | $120 |
| 🔥 Glass Kiln | bottles | Glassware | ×3 | shop | $400 |
| ♻️ Tyre Shredder | tyres, wheels | Rubber Mats | ×2.5 | shop | $900 |
| 🔧 Repair Bench | radios, microwaves, TVs, fridges, laptops | Refurbished … | ×3 | shop | $1,500 (needs Slopes permit) |
| ⚒️ Metal Forge | scrap, pipe, bikes, copper, engines | Scrap Art | ×3 | shop | $3,500 (needs Slopes permit) |

All stations ×1.9 per level, max level 6.

## Shop & staff
- Goods and finds go on the shelves (4 + 4×level slots, $100 × 1.9ⁿ). When the shelves are full, extras are sold
  at the depot for their crafted value (no markup) and a toast tells you to buy shelves.
- **Customers** walk in from the road every 20 × 0.84^ads s (if there's stock), queue (max 3) with 30 s patience,
  and pay value × (1.5 + 0.15×display level).
- **Serving:** without a cashier you must stand on the yellow ring by the till (0.9 s per sale).
  🧑‍💼 Cashier ($300 × 2.2ⁿ) serves automatically (2.4 s × 0.8^(L−1)).
- 👷 **Yard Hands** ($600 × 2.4ⁿ, max 4) collect light loose junk (weight ≤ 3) anywhere you've opened and carry
  it to the hopper.

## Income safety: council allowance
The only renewable income is a small allowance: $0.40/s (Foothills), $1/s (Slopes open), $3/s (Ridge open).
It also accrues offline at 50% for up to 6 h. It means a player who overspends can never be permanently stuck,
but waiting on it is slow, so planning purchases matters.

## Pacing (autoplay bot, two runs, sim time)
| Milestone | Run A | Run B |
|---|---|---|
| Shovel | 3.6 m | 3.6 m |
| Foothills 70% → Slopes permit | 10.0 m | 9.5 m |
| Vacuum | 17.6 m | 18.0 m |
| Digger → Wreck Pile-up cleared | 33.8 m | 31.1 m |
| Ridge permit | 36.5 m | 35.0 m |
| Hazmat | 57.4 m | 43.0 m |
| Ridge 90% | 63.4 m | 62.5 m |
| **Phase 1 certified (bond)** | **67.7 m** | **67.3 m** |

Per area: Foothills ≈ 10 min, Slopes ≈ 25 min, Ridge ≈ 31 min for the bot, which walks optimally and never
hesitates. A real player should take roughly 1.5–2× that (≈ 1.5–2 h for Phase 1). The Ridge is the longest and
most expensive area: $2K permit, $8K hazmat suit and the $25K bond, with digger-heavy wrecks and bales.

Tuning history (`shift-notes/pace-run*.txt`): early runs stalled for 20–60 min on permits because the Slopes
couldn't pay for the digger + Ridge permit while the Ridge was overflowing with cash. Fixes: wrecks/bales added to
the Slopes, cheaper digger/permit, more junk in the Foothills, a bigger station buffer, and the bond as the
Ridge money sink.

## Controls & UI
Drag anywhere for a floating joystick, or tap to walk there. HUD: cash, pack space, area name + clearance %,
allowance rate, shop chip (stock / waiting customers; glows when you need to serve), objective card (tap to open
the right Upgrades tab). World labels on gates, blockers, unbuilt station pads and the till. A green ground arrow
points to the hopper when your pack is full; a yellow arrow points to the nearest workable junk when it's far.

## Saves
`localStorage['junkyard-yard-v1']`, version 2 (v2 adds the 4th area to every per-area array, `phase2Done`,
`vetGift`, `stats.lifted`; v1 migrates by padding). Fields: cash, tools, shop/staff/stations, belt segments and speed, open
areas, cleared blockers, cleared object ids per area, yields picked, loose items on the ground, pack, shop stock,
items on the belt and in stations, letters seen, stats, position. The pre-rebuild save (`junkyard-save-v1`) is
left untouched.

## Roadmap (not built yet) — what's next
- **Phase 3: Beyond the Summit** (y 14+): the next tier behind the closed gate. Ideas: a scrap-train / cable-car
  tool, belt branches, a second shop floor, more staff types (sorter, driver), and a council inspector who visits.
- **Station chains** (bench output → forge for premium goods) and a Summit-tier station (e.g. ⚗️ precious-metal
  refinery for servers/laptops), so the late game has more crafting decisions.
- **Customer types** with wish lists (collectors pay extra for finds, builders want scrap art).
- Station chains (bench output → forge for premium goods), customer types with wish lists.
- Sound pass, haptics, achievements, cloud save.

## Testing
- `node tools/v2-test.mjs [port] [base]`: 18 functional checks at 390×844 (touch joystick, 1-item limit, hopper
  → belt → cash, no respawn, wall/permit/vacuum gating, kiln crafting, cashier sales, save/reload). Passes at `/`
  and `/junkyard-tycoon/`.
- `node tools/pace2.mjs [speed] [maxMin]`: headless autoplay pacing sim (`?autoplay=1&speed=60&norender=1`).
- `node tools/v2-shots.mjs`: screenshot tour into `screenshots-review/p1-*.png`.
- `node tools/summit-test.mjs [port|url]`: 23 Phase 2 / veteran / migration checks, screenshots `n2-*.png`.
- `node tools/live-check.mjs <url> <shot>`: boot smoke test (console errors, HTTP ≥ 400) + screenshot.

## Publishing (no gh auth; GitHub connector only)
The connector pushes text files only, at most 4 per commit. To avoid a half-updated live site, new code goes into
a **new versioned folder** (`game2/` now; next breaking deploy: `game3/`), pushed first, then `index.html`,
`sw.js` and the manifest in the last commit. Bump the SW cache name each deploy. Icons are inlined as data URIs.
