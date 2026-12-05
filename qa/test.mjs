// Headless QA for Starward Cartographer: drives the pure logic modules
// (route planner + expedition state) through routes, slingshots, scan/mine,
// upgrades, contracts, win/lose and edge cases. Run: node qa/test.mjs
import { PLANETS, RESOURCES, planetById, STATION } from "../game/src/star-data.js";
import { planRoute, isSlingshot, routePoints, pointAlong } from "../game/src/route-planner.js";
import {
  createState, travelTo, scanHere, mineHere, buyUpgrade,
  chartedCount, cargoTotal, expeditionTier,
} from "../game/src/expedition-state.js";

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log(`ok   ${name}`); }
  else { failed++; console.log(`FAIL ${name}`); }
}

// Catalogue depth
check("12 named planets", PLANETS.length === 12 && new Set(PLANETS.map((p) => p.name)).size === 12);
check("5 resources, all used", RESOURCES.length === 5 && RESOURCES.every((r) => PLANETS.some((p) => p.resource === r.id)));
check("4 planets per expedition tier", [1, 2, 3].every((t) => PLANETS.filter((p) => p.sector === t).length === 4));

// Slingshot geometry: Lumenreef -> Nacredeep grazes Solace; short hops do not.
const lumen = planetById("lumenreef"), nacre = planetById("nacredeep");
check("cover route is a slingshot", isSlingshot(lumen, nacre));
const quote = planRoute(lumen, nacre, 2);
check("slingshot saves ~40% fuel", quote.slingshot && quote.fuel <= Math.ceil(quote.rawFuel * 0.62) && quote.saved > 0);
check("short hop is not a slingshot", !isSlingshot(STATION, planetById("verdara")));
const pts = routePoints(lumen, nacre);
check("route arc endpoints match", Math.hypot(pts[0].x - lumen.x, pts[0].y - lumen.y) < 1 &&
  Math.hypot(pts.at(-1).x - nacre.x, pts.at(-1).y - nacre.y) < 1);
check("pointAlong clamps", pointAlong(pts, 2).x === pts.at(-1).x && pointAlong(pts, -1).x === pts[0].x);

// Basic expedition loop
const s = createState(1);
check("locked sector III refused", travelTo(s, "meridian").ok === false);
check("travel to Verdara", travelTo(s, "verdara").ok && s.at === "verdara" && s.fuel < 100);
check("mine before scan refused", mineHere(s).ok === false);
check("scan charts the world", scanHere(s).ok && chartedCount(s) === 1);
check("rescan refused", scanHere(s).ok === false);
const cargoBefore = cargoTotal(s);
check("mine yields cargo", mineHere(s).ok && cargoTotal(s) > cargoBefore);
check("second seam mines, third exhausted", mineHere(s).ok && mineHere(s).ok === false);
check("same-place travel refused", travelTo(s, "verdara").ok === false);
check("unknown destination refused", travelTo(s, "nowhere").ok === false);

// Docking sells cargo, refuels; upgrades only at the dock.
const creditsBefore = s.credits;
check("dock sells cargo + refuels", travelTo(s, "haven").ok && cargoTotal(s) === 0 &&
  s.fuel === s.maxFuel && s.credits !== creditsBefore);
check("upgrade away from dock refused", (() => { travelTo(s, "brinefall"); return buyUpgrade(s, "tank").ok === false; })());
travelTo(s, "haven");
s.credits = 500;
check("buy tank raises max fuel", buyUpgrade(s, "tank").ok && s.maxFuel === 130 && s.fuel === 130);
check("double-buy refused", buyUpgrade(s, "tank").ok === false);
s.credits = 10;
check("unaffordable upgrade refused", buyUpgrade(s, "shield").ok === false);

// Fuel gate + lose conditions
const broke = createState(2);
broke.fuel = 1;
check("insufficient fuel refused, state unchanged", travelTo(broke, "cindermaw").ok === false && broke.at === "haven");
const doomed = createState(3);
travelTo(doomed, "verdara");
doomed.hull = 1; doomed.charted.verdara = true;
mineHere(doomed); // hazard-1 world: no wear, still alive
check("gentle mining does not kill", doomed.status === "playing");
doomed.oxygen = 2;
scanHere(doomed); // already charted manually? scan refused, no drain
doomed.charted = {}; doomed.oxygen = 3;
scanHere(doomed); // costs 4 O2 guard: refused below cost... oxygen 3 < 4
check("scan refused without O2", chartedCount(doomed) === 0);
const suffocated = createState(4);
travelTo(suffocated, "cindermaw");
suffocated.oxygen = 4;
scanHere(suffocated); // spends last O2 -> lost
check("oxygen exhaustion loses", suffocated.status === "lost");

// Determinism: same seed + same actions => identical outcome.
function scriptedRun(seed) {
  const g = createState(seed);
  for (const id of ["verdara", "cindermaw", "lumenreef", "brinefall"]) {
    travelTo(g, id); scanHere(g); mineHere(g);
  }
  return JSON.stringify({ f: g.fuel, o: g.oxygen, h: g.hull, c: g.credits, sc: g.score, log: g.log });
}
check("seeded run is deterministic", scriptedRun(7) === scriptedRun(7));
check("expedition tier rises at 4 charted", (() => {
  const g = createState(5);
  for (const id of ["verdara", "brinefall", "cindermaw", "lumenreef"]) g.charted[id] = true;
  return expeditionTier(g) === 2;
})());

// Full winning playthrough with generous supplies (logic path, not balance).
const win = createState(11);
win.credits = 9999;
for (const p of PLANETS) {
  win.fuel = win.maxFuel = 400; win.oxygen = win.maxOxygen = 400; win.hull = 100;
  const t = travelTo(win, p.id);
  if (!t.ok) { check(`win path reaches ${p.name}`, false); break; }
  scanHere(win); mineHere(win);
}
check("charting all 12 wins", win.status === "won" && chartedCount(win) === 12 && win.score > 0);
check("actions after win refused", travelTo(win, "haven").ok === false);
check("slingshot counter can rise", (() => {
  const g = createState(1);
  for (const id of ["verdara", "brinefall", "cindermaw", "lumenreef"]) g.charted[id] = true;
  g.at = "lumenreef";
  const r = travelTo(g, "nacredeep");
  return r.ok && r.route.slingshot && g.slingshots === 1;
})());

console.log(`\n${passed}/${passed + failed} checks passed`);
process.exit(failed ? 1 : 0);
