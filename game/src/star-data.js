// Starward Cartographer — sector catalogue: 12 named worlds, 5 resources,
// 3 expeditions, station upgrades and survey contracts. Pure data + seeded RNG,
// shared by the browser game and the Node QA suite (no DOM in this file).

export const STAR = { x: 448, y: 262, r: 36, name: "Solace" };
export const STATION = { id: "haven", name: "Haven Dock", x: 78, y: 262, r: 13 };

export const RESOURCES = [
  { id: "ferrite", name: "Ferrite", icon: "◆", color: "#f2a65a", price: 14 },
  { id: "cryo", name: "Cryo-ice", icon: "❄", color: "#9be7ff", price: 18 },
  { id: "xenon", name: "Xenon gas", icon: "◎", color: "#c39bff", price: 22 },
  { id: "spores", name: "Bio-spores", icon: "✿", color: "#8fe388", price: 20 },
  { id: "crystal", name: "Star-crystal", icon: "✦", color: "#ffe27a", price: 42 },
];
export const resourceById = (id) => RESOURCES.find((r) => r.id === id);

// x/y are map coordinates on the 1280x480 canvas. sector = expedition tier:
// I is the safe west, II crosses Solace, III is the hazardous far east.
export const PLANETS = [
  { id: "verdara", name: "Verdara", x: 165, y: 130, r: 18, sector: 1, biome: "Jungle canopy", color: "#3fae5a", shade: "#1d5c33", resource: "spores", yield: 3, hazard: 1, note: "Spore towers breathe at dawn" },
  { id: "brinefall", name: "Brinefall", x: 200, y: 365, r: 17, sector: 1, biome: "Salt ocean", color: "#2f7fd0", shade: "#174a7d", resource: "cryo", yield: 2, hazard: 1, note: "Tides ring like bells" },
  { id: "cindermaw", name: "Cindermaw", x: 325, y: 105, r: 16, sector: 1, biome: "Volcanic caldera", color: "#e05a2b", shade: "#7d2a10", resource: "ferrite", yield: 4, hazard: 2, note: "Magma veins, rich and hot" },
  { id: "lumenreef", name: "Lumenreef", x: 300, y: 330, r: 15, sector: 1, biome: "Crystal reef", color: "#39c2b8", shade: "#176b66", resource: "crystal", yield: 2, hazard: 2, note: "Reefs glow in chord tones" },
  { id: "frostmere", name: "Frostmere", x: 590, y: 120, r: 17, sector: 2, biome: "Frozen sea", color: "#bfe9ff", shade: "#5d93b8", resource: "cryo", yield: 4, hazard: 2, note: "Ice sings under the hull" },
  { id: "sirocco", name: "Sirocco", x: 575, y: 382, r: 18, sector: 2, biome: "Glass desert", color: "#e8b34b", shade: "#96690f", resource: "xenon", yield: 3, hazard: 3, note: "Storms polish the dunes" },
  { id: "nacredeep", name: "Nacredeep", x: 720, y: 190, r: 16, sector: 2, biome: "Pearl abyss", color: "#2bb3a3", shade: "#0f5f56", resource: "spores", yield: 4, hazard: 3, note: "Pearl beds in black water" },
  { id: "obsidian", name: "Obsidian Choir", x: 560, y: 285, r: 14, sector: 2, biome: "Basalt spires", color: "#6b4fa1", shade: "#33204f", resource: "ferrite", yield: 5, hazard: 3, note: "Spires hum in minor key" },
];
export const PLANETS_EAST = [
  { id: "hollowcrown", name: "Hollow Crown", x: 800, y: 100, r: 16, sector: 3, biome: "Ruined ringworld", color: "#d9a441", shade: "#7a5410", resource: "crystal", yield: 3, hazard: 4, note: "A crown of broken arches" },
  { id: "vesperine", name: "Vesperine", x: 790, y: 300, r: 17, sector: 3, biome: "Twilight marsh", color: "#b0528f", shade: "#5c2447", resource: "xenon", yield: 5, hazard: 4, note: "Dusk that never finishes" },
  { id: "auricwaste", name: "Auric Waste", x: 688, y: 392, r: 15, sector: 3, biome: "Gilded badlands", color: "#e6c832", shade: "#8a6d08", resource: "ferrite", yield: 6, hazard: 4, note: "Gold dust, razor wind" },
  { id: "meridian", name: "Last Meridian", x: 806, y: 402, r: 14, sector: 3, biome: "Terminator line", color: "#e8e4da", shade: "#8d867a", resource: "crystal", yield: 4, hazard: 5, note: "Half noon, half midnight" },
];
PLANETS.push(...PLANETS_EAST);
export const planetById = (id) => PLANETS.find((p) => p.id === id);

export const EXPEDITIONS = [
  { tier: 1, name: "Expedition I — The Near West", goal: "Chart 4 worlds west of Solace", chartTarget: 4 },
  { tier: 2, name: "Expedition II — Across Solace", goal: "Chart 8 worlds; slingshot to save fuel", chartTarget: 8 },
  { tier: 3, name: "Expedition III — The Far East", goal: "Chart all 12 worlds and finish the atlas", chartTarget: 12 },
];

export const UPGRADES = [
  { id: "tank", name: "Aux Fuel Tank", cost: 160, desc: "+30 max fuel, refilled now" },
  { id: "shield", name: "Aegis Shielding", cost: 180, desc: "Halves flare & asteroid hull damage" },
  { id: "scanner", name: "Deep Scanner", cost: 140, desc: "Scan is free; +1 yield when mining" },
  { id: "scoop", name: "O2 Scoop", cost: 120, desc: "+30 max oxygen, refilled now" },
];

// Contracts pay out automatically the moment their condition is met.
export const CONTRACTS = [
  { id: "first-chart", text: "Chart your first world", reward: 60, kind: "charted", need: 1 },
  { id: "sling", text: "Ride a gravity slingshot", reward: 90, kind: "slingshots", need: 1 },
  { id: "cargo5", text: "Hold 5 cargo at once", reward: 80, kind: "cargo", need: 5 },
  { id: "half", text: "Chart 6 of 12 worlds", reward: 150, kind: "charted", need: 6 },
  { id: "crystal2", text: "Hold 2 star-crystal", reward: 160, kind: "crystal", need: 2 },
  { id: "atlas", text: "Complete the atlas (12 worlds)", reward: 400, kind: "charted", need: 12 },
];

/** Deterministic RNG (mulberry32). Core logic never touches Math.random. */
export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
