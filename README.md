# starward-cartographer-20261205

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hening1malam-cmyk/starward-cartographer-20261205/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hening1malam-cmyk/starward-cartographer-20261205/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starward Cartographer — chart 12 worlds, 3 expeditions, slingshot routes, scan-mine-log.**

A top-down star-map exploration game. You are the cartographer of a small
sector around the star **Solace**: 12 named worlds in three expedition tiers,
five mineable resources, survey contracts, station upgrades, solar flares and
asteroid strikes — and one signature move: routes that graze Solace bend into
a **gravity slingshot** and cost **40% less fuel**, drawn on the map as a gold
arc labelled `↺ SLINGSHOT −40% fuel`.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). The game is fully offline: no network, no CDN, no external fonts.

1. **Plot a route** — click a world, or move the selection with WASD / arrow
   keys. The panel quotes the fuel cost; gold arcs are slingshots.
2. **Travel [T]** (or click the selected world again). Watch fuel, oxygen
   and hull in the top stats strip.
3. **Scan [C]** when you arrive to chart the world into the atlas, then
   **Mine [M]** its resource — two rich seams per world.
4. **Dock [R]** at Haven Dock to sell cargo, refuel, refill oxygen, repair
   hull and fit upgrades.
5. Chart 4 worlds to unlock **Expedition II**, 8 for **Expedition III**,
   and all 12 to complete the atlas and win. Run out of fuel, oxygen or
   hull and the expedition is lost.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Select a world; click again to fly there; click action buttons |
| WASD / arrow keys | Move route selection between worlds |
| T / Enter | Travel to selected world |
| C | Scan (chart) the world you orbit |
| M | Mine the charted world you orbit |
| R | Return to Haven Dock (sell + service) |
| U | Toggle upgrade bay / discovery log |
| 1–4 | Buy upgrade while docked |
| H | Help overlay |
| P | Pause |
| V | Sound on/off |
| N | New expedition (restart) |

## Depth in numbers

- **12 named worlds**, each with its own biome, resource, yield, hazard
  rating (1–5) and discovery note: Verdara, Brinefall, Cindermaw and
  Lumenreef (Expedition I); Frostmere, Sirocco, Nacredeep and Obsidian Choir
  (II); Hollow Crown, Vesperine, Auric Waste and Last Meridian (III).
- **5 resources** — ferrite, cryo-ice, xenon gas, bio-spores and the rare
  star-crystal — with distinct prices when sold at Haven Dock.
- **3 expeditions**: tiers unlock at 4 and 8 charted worlds; hazards scale
  with the destination tier, so the far east genuinely bites harder.
- **Gravity slingshot**: any long route whose line grazes Solace bends
  around the star and saves exactly 40% fuel (rounded), +60 score.
- **6 survey contracts** that pay credits automatically (first chart,
  first slingshot, cargo milestones, half/atlas completion).
- **4 station upgrades**: aux fuel tank (+30), aegis shielding (halves
  hazard damage), deep scanner (free scans, +1 mining yield), O2 scoop (+30).
- **Seeded hazard events** on arrival: solar flares, asteroid strikes and
  occasional derelict salvage, all from a deterministic RNG.
- Discovery log, atlas progress segments, cargo strip, pause/help/restart,
  WebAudio synth sound effects with mute, best score in `localStorage`.

## Screenshots

`screenshots/1-cover.jpg` is a mid-expedition slingshot plot across Solace;
`2-scan.jpg` shows the surface-scan inset at Frostmere; `3-sector.jpg` is
Expedition III under a solar-flare warning with the upgrade bay open;
`4-end.jpg` is the completed atlas. All four are real renders of the game
via its deterministic staging modes: `?shot=cover|scan|sector|end&seed=1`.
The game also exposes `window.render_game_to_text()` and
`window.advanceTime(ms)` for automated checks.

## Project layout

- `main.ts` — entry point: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html`, `game/style.css` — offline shell, 1280×480 canvas.
- `game/src/star-data.js` — 12 worlds, 5 resources, expeditions, upgrades,
  contracts, seeded RNG.
- `game/src/route-planner.js` — fuel maths and the slingshot rule/arc.
- `game/src/expedition-state.js` — pure game logic (travel/scan/mine/dock/
  upgrade/contracts/win-lose), shared with the QA suite.
- `game/src/render-map.js` / `render-hud.js` — star map, stats strip,
  objective panel, buttons, discovery log, overlays.
- `game/src/input.js`, `audio.js`, `shots.js`, `main.js` — keyboard/mouse,
  WebAudio synth, screenshot staging, game loop.

## QA

`node qa/test.mjs` drives the pure logic headlessly: catalogue depth,
slingshot geometry and the −40% saving, travel/scan/mine/dock/upgrade
rules, locked sectors, fuel/O2/hull lose paths, contract and tier
progression, a full 12-world winning playthrough, and seeded determinism.
Screenshots were rendered in headless Chromium at 1280×480 and visually
checked; `main.ts` was run twice and produced identical `dossier.json`.

## License

MIT — see `LICENSE`.
