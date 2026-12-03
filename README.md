# Junkyard Tycoon

A cheerful low-poly 3D incremental game about cleaning up landfills. It's built with Three.js and made for iPhone Safari in portrait.

**Play:** https://bfhappyboy-stack.github.io/

On iPhone, open the link in Safari, then tap Share → **Add to Home Screen** to play full-screen like an app.
Progress saves on the device (localStorage).

- The government says: clear and recycle the whole junkyard, or go to prison. You start with bare hands, one item at a time.
- Drag anywhere to move, or tap a spot to walk there. Walk up to junk to pick it up, then drop it in the ♻️ hopper.
- The conveyor carries junk to the depot; crafting stations turn it into goods for your shop, where customers buy them.
- Spend cash in 🛒 Upgrades on tools (shovel, vacuum, digger, hazmat), the conveyor, stations, the shop, staff and permits.
- Phase 1 has three areas: The Foothills, The Slopes and The Ridge. Junk never respawns.

## Run locally
It's a plain static site with no build step. Serve the folder with any static server, for example
`python3 -m http.server 8080`, and open http://localhost:8080/.

## Files
- `index.html`, `style.css`: UI shell
- `game4/`: game code (versioned folder: each breaking live deploy stages a new folder, then switches `index.html`) (`main.js` game loop, `config.js` all economy numbers, `story.js` letters + objectives, `ui.js`, `meshes.js`, `audio.js`, `save.js`)
- `vendor/three.module.min.js`: Three.js r160
- `manifest.webmanifest`, `sw.js`, `icons/`: PWA (Home Screen) support
- `DESIGN.md`: design and economy, `CHANGELOG.md`: what changed

Deployed by `.github/workflows/pages.yml` on every push to `main`.
