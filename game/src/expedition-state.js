// Expedition state machine: travel, scan, mine, dock, upgrade, contracts,
// seeded hazard events, win/lose. Pure logic (no DOM) so qa/test.mjs can
// drive whole expeditions headlessly. Every action returns {ok, msg}.
import { PLANETS, STATION, EXPEDITIONS, UPGRADES, CONTRACTS, resourceById, planetById, makeRng } from "./star-data.js";
import { planRoute } from "./route-planner.js";

export function createState(seed = 1) {
  return {
    seed, rng: makeRng(seed), tick: 0,
    at: "haven", selected: "verdara",
    fuel: 100, maxFuel: 100, oxygen: 100, maxOxygen: 100, hull: 100,
    credits: 220, score: 0,
    cargo: { ferrite: 0, cryo: 0, xenon: 0, spores: 0, crystal: 0 },
    charted: {}, scanned: {}, minesLeft: Object.fromEntries(PLANETS.map((p) => [p.id, 2])),
    upgrades: {}, contractsDone: {}, slingshots: 0, trips: 0,
    log: ["Atlas opened at Haven Dock. 12 worlds await."],
    status: "playing", // playing | won | lost
    endReason: "", lastEvent: "",
  };
}

export const chartedCount = (s) => Object.keys(s.charted).length;
export const cargoTotal = (s) => Object.values(s.cargo).reduce((a, b) => a + b, 0);
export const expeditionTier = (s) => (chartedCount(s) >= 8 ? 3 : chartedCount(s) >= 4 ? 2 : 1);
export const currentExpedition = (s) => EXPEDITIONS[expeditionTier(s) - 1];
export const placeOf = (s, id) => (id === "haven" ? STATION : planetById(id));
export const isUnlocked = (s, planet) => planet.sector <= expeditionTier(s);

function say(s, msg) {
  s.log.push(msg);
  if (s.log.length > 30) s.log.splice(0, s.log.length - 30);
  return msg;
}

function checkContracts(s) {
  const values = {
    charted: chartedCount(s), slingshots: s.slingshots,
    cargo: cargoTotal(s), crystal: s.cargo.crystal,
  };
  for (const c of CONTRACTS) {
    if (!s.contractsDone[c.id] && values[c.kind] >= c.need) {
      s.contractsDone[c.id] = true;
      s.credits += c.reward;
      s.score += c.reward;
      say(s, `Contract paid +${c.reward}cr: ${c.text}.`);
    }
  }
}

function checkEnd(s) {
  if (s.status !== "playing") return;
  if (chartedCount(s) >= 12) {
    s.status = "won";
    s.endReason = "Atlas complete — all 12 worlds charted.";
    s.score += 500 + s.fuel * 2 + s.hull * 2;
    say(s, "★ ATLAS COMPLETE. The sector is yours, Cartographer.");
  } else if (s.hull <= 0) {
    s.status = "lost"; s.hull = 0;
    s.endReason = "Hull breached. The atlas drifts unfinished.";
  } else if (s.fuel <= 0 && s.at !== "haven") {
    s.status = "lost"; s.fuel = 0;
    s.endReason = "Fuel exhausted, adrift between worlds.";
  } else if (s.oxygen <= 0) {
    s.status = "lost"; s.oxygen = 0;
    s.endReason = "Oxygen exhausted. The log ends mid-sentence.";
  }
}

/** Seeded travel hazard, scaled by the destination's expedition tier. */
function travelEvent(s, dest) {
  const roll = s.rng();
  const tier = dest.sector || 1;
  const shield = s.upgrades.shield ? 0.5 : 1;
  if (roll < 0.10 + tier * 0.05) {
    const dmg = Math.round((6 + tier * 3) * shield);
    s.hull -= dmg; s.oxygen -= 3;
    s.lastEvent = `Solar flare! Hull −${dmg}, O2 −3.`;
    say(s, `☀ Solar flare on approach — hull −${dmg}.`);
  } else if (roll < 0.20 + tier * 0.06) {
    const dmg = Math.round((5 + tier * 3) * shield);
    s.hull -= dmg;
    s.lastEvent = `Asteroid strike! Hull −${dmg}.`;
    say(s, `☄ Asteroid clipped the hull — −${dmg}.`);
  } else if (roll > 0.93) {
    s.credits += 70; s.score += 40;
    s.lastEvent = "Derelict cache salvaged +70cr.";
    say(s, "Derelict cache salvaged: +70cr.");
  } else {
    s.lastEvent = "";
  }
}

/** Fly from the current place to a planet (or back to Haven Dock). */
export function travelTo(s, destId) {
  if (s.status !== "playing") return { ok: false, msg: "Expedition over — press N to restart." };
  if (destId === s.at) return { ok: false, msg: "Already here." };
  const from = placeOf(s, s.at), dest = placeOf(s, destId);
  if (!dest) return { ok: false, msg: "No such destination." };
  if (destId !== "haven" && !isUnlocked(s, dest)) {
    return { ok: false, msg: `${dest.name} is Expedition ${["", "I", "II", "III"][dest.sector]} — chart more worlds first.` };
  }
  const route = planRoute(from, dest, dest.sector || 1);
  if (route.fuel > s.fuel) return { ok: false, msg: `Need ${route.fuel} fuel, have ${s.fuel}. Dock at Haven or slingshot.` };
  s.fuel -= route.fuel;
  s.oxygen -= route.oxygen;
  s.at = destId; s.selected = destId === "haven" ? s.selected : destId;
  s.trips++;
  if (route.slingshot) {
    s.slingshots++;
    s.score += 60;
    say(s, `↺ SLINGSHOT around Solace: saved ${route.saved} fuel (−40%).`);
  }
  say(s, destId === "haven" ? "Docked at Haven. Cargo sold, tanks serviced." : `Arrived at ${dest.name} (${dest.biome}).`);
  travelEvent(s, dest);
  if (destId === "haven") dockServices(s);
  checkContracts(s); checkEnd(s);
  return { ok: true, msg: s.lastEvent || `Arrived: ${dest.name}.`, route };
}

/** Docking sells cargo and tops up for credits (never below a playable floor). */
export function dockServices(s) {
  let sold = 0;
  for (const [id, n] of Object.entries(s.cargo)) {
    sold += n * resourceById(id).price;
    s.cargo[id] = 0;
  }
  if (sold > 0) { s.credits += sold; say(s, `Cargo sold for ${sold}cr.`); }
  const service = Math.min(s.credits, 40);
  s.credits -= service;
  s.fuel = s.maxFuel; s.oxygen = s.maxOxygen;
  s.hull = Math.min(100, s.hull + 35);
  return sold;
}

/** Scan the planet you are orbiting: charts it into the atlas. */
export function scanHere(s) {
  if (s.status !== "playing") return { ok: false, msg: "Expedition over." };
  const p = planetById(s.at);
  if (!p) return { ok: false, msg: "Docked — pick a world and travel (T)." };
  if (s.charted[p.id]) return { ok: false, msg: `${p.name} is already charted.` };
  const cost = s.upgrades.scanner ? 0 : 4;
  if (s.oxygen < cost) return { ok: false, msg: "Not enough O2 to scan." };
  s.oxygen -= cost;
  s.charted[p.id] = true; s.scanned[p.id] = true;
  s.score += 120 + p.sector * 40;
  const res = resourceById(p.resource);
  say(s, `✦ Charted ${p.name}: ${p.biome}, ${res.name} ×${p.yield}. ${p.note}.`);
  checkContracts(s); checkEnd(s);
  return { ok: true, msg: `${p.name} charted (${chartedCount(s)}/12).` };
}

/** Mine the charted planet you orbit. Two rich seams per world. */
export function mineHere(s) {
  if (s.status !== "playing") return { ok: false, msg: "Expedition over." };
  const p = planetById(s.at);
  if (!p) return { ok: false, msg: "Nothing to mine at the dock." };
  if (!s.charted[p.id]) return { ok: false, msg: `Scan ${p.name} first (C) to find a seam.` };
  if (s.minesLeft[p.id] <= 0) return { ok: false, msg: `${p.name}'s seams are exhausted.` };
  s.minesLeft[p.id]--;
  const got = p.yield + (s.upgrades.scanner ? 1 : 0);
  s.cargo[p.resource] += got;
  s.oxygen -= 3;
  const wear = Math.max(0, p.hazard - 1) * 2;
  s.hull -= wear;
  s.score += got * 15;
  const res = resourceById(p.resource);
  say(s, `⛏ Mined ${got} ${res.name} at ${p.name}${wear ? ` (hull wear −${wear})` : ""}.`);
  checkContracts(s); checkEnd(s);
  return { ok: true, msg: `+${got} ${res.name}.` };
}

/** Buy a station upgrade (Haven Dock only). */
export function buyUpgrade(s, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return { ok: false, msg: "Unknown upgrade." };
  if (s.at !== "haven") return { ok: false, msg: "Upgrades are fitted at Haven Dock." };
  if (s.upgrades[id]) return { ok: false, msg: `${up.name} already fitted.` };
  if (s.credits < up.cost) return { ok: false, msg: `Need ${up.cost}cr, have ${s.credits}cr.` };
  s.credits -= up.cost;
  s.upgrades[id] = true;
  if (id === "tank") { s.maxFuel += 30; s.fuel = s.maxFuel; }
  if (id === "scoop") { s.maxOxygen += 30; s.oxygen = s.maxOxygen; }
  if (id === "shield") s.hull = Math.min(100, s.hull + 20);
  say(s, `⚙ Fitted ${up.name} (−${up.cost}cr).`);
  return { ok: true, msg: `${up.name} fitted.` };
}

export { checkEnd, say as logLine };
