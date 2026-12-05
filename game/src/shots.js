// Deterministic screenshot staging (?shot=cover|scan|sector|end&seed=1).
// Each scene mutates a fresh state into a mid-expedition moment, then the
// real renderer draws it — screenshots are genuine renders, never mock-ups.
import { createState } from "./expedition-state.js";

function chart(state, ids) {
  for (const id of ids) { state.charted[id] = true; state.scanned[id] = true; }
}

export function stageShot(name, seed = 1) {
  const s = createState(seed);
  const ui = { panel: "log", inset: null, banner: "", asteroids: false, paused: false };
  if (name === "cover") {
    // Mid Expedition II, about to slingshot across Solace to Nacredeep.
    chart(s, ["verdara", "brinefall", "cindermaw", "lumenreef", "frostmere"]);
    s.at = "lumenreef"; s.selected = "nacredeep";
    s.fuel = 68; s.oxygen = 74; s.hull = 82; s.credits = 340; s.score = 1240;
    s.cargo = { ferrite: 2, cryo: 3, xenon: 0, spores: 2, crystal: 1 };
    s.slingshots = 2; s.trips = 7;
    s.minesLeft.lumenreef = 1; s.minesLeft.cindermaw = 1;
    s.log = [
      "✦ Charted Frostmere: Frozen sea, Cryo-ice ×4.",
      "⛏ Mined 2 Star-crystal at Lumenreef.",
      "↺ SLINGSHOT around Solace: saved 9 fuel (−40%).",
      "Contract paid +90cr: Ride a gravity slingshot.",
    ];
  } else if (name === "scan") {
    chart(s, ["verdara", "brinefall", "cindermaw", "lumenreef", "frostmere", "obsidian"]);
    s.at = "frostmere"; s.selected = "frostmere";
    s.fuel = 54; s.oxygen = 66; s.hull = 88; s.credits = 265; s.score = 1580;
    s.cargo = { ferrite: 3, cryo: 4, xenon: 0, spores: 0, crystal: 1 };
    s.slingshots = 3; s.trips = 9;
    ui.inset = "scan";
    s.log = [
      "✦ Charted Obsidian Choir: Basalt spires, Ferrite ×5.",
      "✦ Charted Frostmere: Frozen sea, Cryo-ice ×4.",
      "Surface scan: rich cryo seams under the ice.",
      "Contract paid +150cr: Chart 6 of 12 worlds.",
    ];
  }
  return { state: s, ui };
}

export function stageShotEast(name, seed = 1) {
  const { state: s, ui } = stageShot("cover", seed);
  if (name === "sector") {
    // Expedition III: flare warning, asteroid field, upgrade bay open.
    chart(s, ["sirocco", "nacredeep", "obsidian", "hollowcrown"]);
    s.at = "vesperine"; s.selected = "meridian";
    chart(s, ["vesperine"]);
    s.fuel = 41; s.oxygen = 52; s.hull = 57; s.credits = 430; s.score = 2680;
    s.cargo = { ferrite: 4, cryo: 2, xenon: 5, spores: 2, crystal: 2 };
    s.slingshots = 5; s.trips = 15;
    s.upgrades = { shield: true, scanner: true };
    ui.panel = "upgrade";
    ui.asteroids = true;
    ui.banner = "☀ SOLAR FLARE WARNING — hull at risk";
    s.log = [
      "✦ Charted Vesperine: Twilight marsh, Xenon ×5.",
      "☄ Asteroid clipped the hull — −9.",
      "Expedition III unlocked: the Far East awaits.",
      "Contract paid +160cr: Hold 2 star-crystal.",
    ];
  } else if (name === "end") {
    chart(s, ["sirocco", "nacredeep", "obsidian", "hollowcrown", "vesperine", "auricwaste", "meridian"]);
    s.at = "meridian"; s.selected = "meridian";
    s.fuel = 33; s.oxygen = 48; s.hull = 61; s.credits = 690; s.score = 4320;
    s.cargo = { ferrite: 2, cryo: 1, xenon: 3, spores: 1, crystal: 4 };
    s.slingshots = 6; s.trips = 19;
    s.status = "won";
    s.endReason = "Atlas complete — all 12 worlds charted.";
    s.log = [
      "✦ Charted Last Meridian: Terminator line, Star-crystal ×4.",
      "Contract paid +400cr: Complete the atlas (12 worlds).",
      "★ ATLAS COMPLETE. The sector is yours, Cartographer.",
    ];
  }
  return { state: s, ui };
}

/** Entry point used by main.js: cover/scan from stageShot, east scenes here. */
export function stage(name, seed = 1) {
  if (name === "sector" || name === "end") return stageShotEast(name, seed);
  return stageShot(name, seed);
}
