// HUD: top stats strip, right-hand panel (objective, selected world, action
// buttons, discovery log / upgrade bay), help + end overlays.
import { RESOURCES, UPGRADES, resourceById, planetById } from "./star-data.js";
import { chartedCount, cargoTotal, currentExpedition, expeditionTier, placeOf } from "./expedition-state.js";
import { planRoute } from "./route-planner.js";
import { roundRect, SECTOR_NAMES } from "./render-map.js";

export const PANEL = { x: 876, y: 60, w: 392, h: 408 };

function statPill(ctx, x, label, value, color, frac) {
  ctx.fillStyle = "#0e1c38";
  roundRect(ctx, x, 8, 128, 44, 9); ctx.fill();
  ctx.strokeStyle = "#2b4a7a"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fb6e8";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(label, x + 10, 25);
  ctx.fillStyle = color;
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText(String(value), x + 10, 47);
  if (frac !== undefined) {
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    roundRect(ctx, x + 62, 34, 56, 9, 4); ctx.fill();
    ctx.fillStyle = frac < 0.25 ? "#ff6b81" : color;
    roundRect(ctx, x + 62, 34, Math.max(4, 56 * Math.min(1, frac)), 9, 4); ctx.fill();
  }
  return x + 136;
}

export function drawTopStrip(ctx, state, ui) {
  ctx.fillStyle = "#0a1730";
  ctx.fillRect(0, 0, 1280, 56);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 21px system-ui, sans-serif";
  ctx.fillText("✦ STARWARD", 14, 26);
  ctx.fillStyle = "#f4f8ff";
  ctx.fillText("CARTOGRAPHER", 14, 49);
  let x = 196;
  x = statPill(ctx, x, "⛽ FUEL", state.fuel, "#ffb84d", state.fuel / state.maxFuel);
  x = statPill(ctx, x, "◉ OXYGEN", state.oxygen, "#9be7ff", state.oxygen / state.maxOxygen);
  x = statPill(ctx, x, "🛡 HULL", state.hull, "#8fe388", state.hull / 100);
  x = statPill(ctx, x, "◈ CREDITS", state.credits, "#ffd94d");
  x = statPill(ctx, x, "✦ CHARTED", `${chartedCount(state)}/12`, "#c39bff", chartedCount(state) / 12);
  x = statPill(ctx, x, "★ SCORE", state.score, "#ffffff");
  ctx.fillStyle = "#8fb6e8";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(ui.muted ? "SOUND OFF (V)" : "SOUND ON (V)", 1266, 26);
  ctx.fillStyle = "#5f7ca6";
  ctx.fillText(`BEST ${ui.best || 0}`, 1266, 47);
}

/** Action buttons shared by drawing and mouse hit-testing. */
export function layoutButtons(state, ui) {
  const bx = PANEL.x + 14, bw = (PANEL.w - 38) / 2, bh = 36, gap = 8;
  const by = PANEL.y + 160;
  const atPlanet = state.at !== "haven";
  const here = planetById(state.at);
  const defs = [
    { id: "travel", label: "➤ TRAVEL [T]", enabled: state.selected !== state.at },
    { id: "scan", label: "✦ SCAN [C]", enabled: atPlanet && here && !state.charted[here.id] },
    { id: "mine", label: "◆ MINE [M]", enabled: atPlanet && here && state.charted[here.id] && state.minesLeft[here.id] > 0 },
    { id: "dock", label: "⚓ DOCK [R]", enabled: atPlanet },
    { id: "upgrades", label: ui.panel === "upgrade" ? "☰ LOG [U]" : "⚙ UPGRADES [U]", enabled: true },
    { id: "help", label: "？ HELP [H]", enabled: true },
  ];
  return defs.map((d, i) => ({
    ...d,
    x: bx + (i % 2) * (bw + gap),
    y: by + Math.floor(i / 2) * (bh + gap),
    w: bw, h: bh,
  }));
}

function truncate(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

export function drawPanel(ctx, state, ui) {
  ctx.fillStyle = "#0e1c38";
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12); ctx.fill();
  ctx.strokeStyle = "#2b4a7a"; ctx.lineWidth = 2; ctx.stroke();
  const x = PANEL.x + 16, w = PANEL.w - 32;
  const exp = currentExpedition(state);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(exp.name.toUpperCase(), x, PANEL.y + 26);
  ctx.fillStyle = "#dbeaff";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(exp.goal, x, PANEL.y + 48);
  // Atlas progress: 12 segments
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i < chartedCount(state) ? "#ffd94d" : "rgba(255,255,255,0.16)";
    roundRect(ctx, x + i * (w / 12), PANEL.y + 56, w / 12 - 4, 10, 4); ctx.fill();
  }
  // Selected world card
  const sel = planetById(state.selected);
  const from = placeOf(state, state.at);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  roundRect(ctx, x - 4, PANEL.y + 74, w + 8, 78, 9); ctx.fill();
  if (sel) {
    const res = resourceById(sel.resource);
    ctx.fillStyle = sel.color;
    ctx.beginPath(); ctx.arc(x + 16, PANEL.y + 98, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText(sel.name, x + 38, PANEL.y + 106);
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillStyle = "#bcd4f5";
    const status = state.charted[sel.id] ? `✓ charted · seams ${state.minesLeft[sel.id]}` : "uncharted";
    ctx.fillText(`${sel.biome} · Exp ${SECTOR_NAMES[sel.sector]} · hazard ${sel.hazard}`, x + 6, PANEL.y + 128);
    ctx.fillStyle = res.color;
    ctx.fillText(`${res.icon} ${res.name} ×${sel.yield}   ${status}`, x + 6, PANEL.y + 148);
    if (state.selected !== state.at) {
      const route = planRoute(from, sel, sel.sector);
      ctx.textAlign = "right";
      ctx.fillStyle = route.slingshot ? "#ffd94d" : "#9be7ff";
      ctx.font = "bold 17px system-ui, sans-serif";
      ctx.fillText(route.slingshot ? `↺ −${route.fuel} fuel (slingshot!)` : `➤ −${route.fuel} fuel`, x + w, PANEL.y + 106);
      ctx.textAlign = "left";
    }
  }
  // Buttons
  for (const b of layoutButtons(state, ui)) {
    ctx.fillStyle = b.enabled ? (b.id === "travel" ? "#b8860b" : "#1d3a6b") : "rgba(255,255,255,0.07)";
    roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = b.enabled ? "#4a74b8" : "#33465f"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = b.enabled ? "#ffffff" : "#7186a3";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 23);
    ctx.textAlign = "left";
  }
  if (ui.panel === "upgrade") drawUpgradeBay(ctx, state, x, w);
  else drawLog(ctx, state, x, w);
  // Cargo strip along the panel foot
  ctx.font = "bold 15px system-ui, sans-serif";
  let cx = x;
  ctx.fillStyle = "#8fb6e8";
  ctx.fillText(`CARGO ${cargoTotal(state)}`, cx, PANEL.y + PANEL.h - 10);
  cx += 92;
  for (const r of RESOURCES) {
    ctx.fillStyle = state.cargo[r.id] ? r.color : "#54677f";
    ctx.fillText(`${r.icon}${state.cargo[r.id]}`, cx, PANEL.y + PANEL.h - 10);
    cx += 52;
  }
}

function drawLog(ctx, state, x, w) {
  const top = PANEL.y + 298;
  ctx.fillStyle = "#9be7ff";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText("📜 DISCOVERY LOG", x, top);
  ctx.font = "16px system-ui, sans-serif";
  const entries = state.log.slice(-4);
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? "#ffffff" : "#b9cbe4";
    ctx.fillText(truncate(ctx, "• " + entry, w), x, top + 20 + i * 20);
  });
}

function drawUpgradeBay(ctx, state, x, w) {
  const top = PANEL.y + 298;
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(state.at === "haven" ? "⚙ UPGRADE BAY — press 1–4" : "⚙ UPGRADES — fit at Haven Dock", x, top);
  UPGRADES.forEach((up, i) => {
    const y = top + 6 + i * 22;
    const owned = !!state.upgrades[up.id];
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillStyle = owned ? "#8fe388" : "#e8f1ff";
    ctx.fillText(`${i + 1}. ${up.name}`, x, y + 14);
    ctx.textAlign = "right";
    ctx.fillStyle = owned ? "#8fe388" : state.credits >= up.cost ? "#ffd94d" : "#ff6b81";
    ctx.fillText(owned ? "✓ FITTED" : `${up.cost}cr`, x + w, y + 14);
    ctx.textAlign = "left";
  });
}

export function drawOverlays(ctx, state, ui) {
  if (ui.panel === "help") {
    ctx.fillStyle = "rgba(4,10,24,0.88)";
    ctx.fillRect(0, 0, 1280, 480);
    ctx.fillStyle = "#0e1c38";
    roundRect(ctx, 290, 52, 700, 376, 14); ctx.fill();
    ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd94d";
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText("HOW TO CHART THE SECTOR", 640, 98);
    ctx.textAlign = "left";
    ctx.font = "18px system-ui, sans-serif";
    const lines = [
      "Click a world (or WASD / arrows) to plot a route, then TRAVEL [T].",
      "↺ Routes grazing Solace SLINGSHOT: −40% fuel. Aim across the star!",
      "SCAN [C] charts a world · MINE [M] harvests its resource (2 seams).",
      "DOCK [R] at Haven sells cargo, refuels, repairs, fits upgrades [U].",
      "Chart 4 worlds → Expedition II · 8 → III · all 12 wins the atlas.",
      "Watch fuel, oxygen and hull: flares & asteroids bite harder east.",
      "Contracts pay automatically. Keys 1–4 buy upgrades at the dock.",
      "P pause · V sound · N new expedition · H close help.",
    ];
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 1 ? "#ffd94d" : "#e8f1ff";
      ctx.fillText(line, 340, 140 + i * 34);
    });
    return;
  }
  if (state.status !== "playing") {
    ctx.fillStyle = "rgba(4,10,24,0.62)";
    ctx.fillRect(0, 56, 1280, 424);
    const won = state.status === "won";
    ctx.fillStyle = "#0e1c38";
    roundRect(ctx, 330, 96, 620, 300, 16); ctx.fill();
    ctx.strokeStyle = won ? "#ffd94d" : "#ff6b81"; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = won ? "#ffd94d" : "#ff6b81";
    ctx.font = "bold 44px system-ui, sans-serif";
    ctx.fillText(won ? "★ ATLAS COMPLETE ★" : "EXPEDITION LOST", 640, 156);
    ctx.fillStyle = "#e8f1ff";
    ctx.font = "19px system-ui, sans-serif";
    ctx.fillText(state.endReason, 640, 190);
    ctx.font = "bold 21px system-ui, sans-serif";
    const stats = [
      `Worlds charted  ${chartedCount(state)}/12`,
      `Slingshots ridden  ${state.slingshots}`,
      `Trips flown  ${state.trips}    Credits  ${state.credits}`,
      `FINAL SCORE  ${state.score}    BEST  ${ui.best || state.score}`,
    ];
    stats.forEach((line, i) => ctx.fillText(line, 640, 232 + i * 36));
    ctx.fillStyle = "#9be7ff";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("Press N for a new expedition", 640, 382);
  } else if (ui.paused) {
    ctx.fillStyle = "rgba(4,10,24,0.55)";
    ctx.fillRect(0, 56, 1280, 424);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.fillText("❚❚ PAUSED", 640, 250);
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText("Press P to resume", 640, 284);
  }
}
