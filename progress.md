# Starward Cartographer — builder A progress

- Concept: top-down star map, 12 named worlds, 3 expeditions, 5 resources,
  scan/mine/dock/upgrade/contracts, gravity-slingshot routes (−40% fuel)
  drawn as a labelled gold arc around Solace.
- Structure: pure logic modules (star-data, route-planner, expedition-state)
  shared by the browser game and `qa/test.mjs`; canvas renderer split into
  render-map / render-hud; input, audio, shots, main.
- QA: `node qa/test.mjs` — see final numbers below.
- Screenshots: headless Chromium, `?shot=cover|scan|sector|end&seed=1`,
  1280×480, visually inspected (log/cargo overlap and clipped planet labels
  found and fixed in the first pass).

## Final QA results

- `node qa/test.mjs`: **31/31 checks passed**.
- Balance bot (greedy, no cheats, seeds 1–5): won all 5, 12/12 charted,
  14–15 trips, 4 slingshots each — winnable without grinding.
- Screenshots (1280×480 JPEG, all < 256 KiB): `1-cover.jpg` 152,010 B,
  `2-scan.jpg` 146,892 B, `3-sector.jpg` 154,003 B, `4-end.jpg` 113,783 B.
  All four visually inspected after fixes.
- `main.ts` run twice to separate outputs: identical `dossier.json`,
  sha256 `a8e86c2794835cc98d58f51c9f45ee5f9b834875ea3eef4a72f3821363bd5922`.
- `vendor/makefun-game.ts` byte-identical to the kit starter (cmp clean).
- No network URLs in `game/`; core logic uses seeded RNG only.
- README carries the 3 make.fun badges for repo
  `starward-cartographer-20261205`; `.makefun/owner.json` holds the wallet.
