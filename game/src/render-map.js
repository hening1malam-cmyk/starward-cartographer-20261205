// Canvas rendering of the star map: sector bands, Solace, 12 labelled worlds,
// the ship, and the route arc (gold + labelled when it is a slingshot).
// Layout is designed at 1280x480 so screenshots stay legible when shrunk.
import { PLANETS, STAR, STATION, resourceById } from "./star-data.js";
import { chartedCount, isUnlocked, placeOf } from "./expedition-state.js";
import { planRoute, routePoints } from "./route-planner.js";

export const MAP = { x: 12, y: 60, w: 852, h: 408 };
export const SECTOR_COLORS = ["", "#57d977", "#ffb84d", "#ff6b81"];
export const SECTOR_NAMES = ["", "I", "II", "III"];

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, time) {
  for (let i = 0; i < 170; i++) {
    // Deterministic pseudo-random field from the index (no Math.random).
    const h1 = Math.sin(i * 127.1) * 43758.5453;
    const h2 = Math.sin(i * 311.7) * 12543.123;
    const x = MAP.x + (h1 - Math.floor(h1)) * MAP.w;
    const y = MAP.y + (h2 - Math.floor(h2)) * MAP.h;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time / 900 + i));
    ctx.fillStyle = `rgba(210,228,255,${(0.25 + 0.6 * tw).toFixed(2)})`;
    ctx.fillRect(x, y, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
  }
}

function drawSectorBands(ctx, state) {
  const bands = [
    { x0: MAP.x, x1: 392, tier: 1, label: "EXPEDITION I" },
    { x0: 392, x1: 660, tier: 2, label: "EXPEDITION II" },
    { x0: 660, x1: MAP.x + MAP.w, tier: 3, label: "EXPEDITION III" },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.tier === 1 ? "rgba(87,217,119,0.05)" : b.tier === 2 ? "rgba(255,184,77,0.05)" : "rgba(255,107,129,0.06)";
    ctx.fillRect(b.x0, MAP.y, b.x1 - b.x0, MAP.h);
    ctx.fillStyle = SECTOR_COLORS[b.tier];
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, (b.x0 + b.x1) / 2, MAP.y + 20);
    if (b.x0 > MAP.x) {
      ctx.strokeStyle = "rgba(140,170,220,0.35)";
      ctx.setLineDash([6, 7]);
      ctx.beginPath(); ctx.moveTo(b.x0, MAP.y + 6); ctx.lineTo(b.x0, MAP.y + MAP.h - 6); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawStar(ctx, time) {
  const glow = ctx.createRadialGradient(STAR.x, STAR.y, 8, STAR.x, STAR.y, 95);
  glow.addColorStop(0, "rgba(255,214,110,0.85)");
  glow.addColorStop(0.4, "rgba(255,160,60,0.32)");
  glow.addColorStop(1, "rgba(255,140,40,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(STAR.x, STAR.y, 95, 0, Math.PI * 2); ctx.fill();
  // Corona rays, slowly rotating.
  ctx.strokeStyle = "rgba(255,196,86,0.75)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + time / 6000;
    const r1 = STAR.r + 4, r2 = STAR.r + 13 + (i % 2) * 7;
    ctx.beginPath();
    ctx.moveTo(STAR.x + Math.cos(a) * r1, STAR.y + Math.sin(a) * r1);
    ctx.lineTo(STAR.x + Math.cos(a) * r2, STAR.y + Math.sin(a) * r2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(STAR.x - 10, STAR.y - 10, 4, STAR.x, STAR.y, STAR.r);
  body.addColorStop(0, "#fff3c4"); body.addColorStop(0.65, "#ffcf5e"); body.addColorStop(1, "#f08c1e");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(STAR.x, STAR.y, STAR.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SOLACE", STAR.x, STAR.y + STAR.r + 20);
}

function drawPlanet(ctx, state, p, time) {
  const unlocked = isUnlocked(state, p);
  const charted = !!state.charted[p.id];
  const selected = state.selected === p.id;
  ctx.save();
  if (!unlocked) ctx.globalAlpha = 0.55;
  // Sector ring
  ctx.strokeStyle = SECTOR_COLORS[p.sector];
  ctx.lineWidth = selected ? 3.5 : 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2); ctx.stroke();
  if (selected) {
    ctx.strokeStyle = `rgba(255,255,255,${0.65 + 0.35 * Math.sin(time / 220)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 11, 0, Math.PI * 2); ctx.stroke();
  }
  // Body with terminator shading + a couple of surface bands
  const g = ctx.createRadialGradient(p.x - p.r * 0.4, p.y - p.r * 0.4, 2, p.x, p.y, p.r);
  g.addColorStop(0, p.color); g.addColorStop(1, p.shade);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.fillRect(p.x - p.r, p.y - p.r * 0.35, p.r * 2, p.r * 0.28);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(p.x - p.r, p.y + p.r * 0.25, p.r * 2, p.r * 0.3);
  ctx.restore();
  if (p.id === "hollowcrown") { // broken ringworld arcs
    ctx.strokeStyle = "#f4cf7d"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 10, (p.r + 10) * 0.36, -0.35, 0.2, 2.6); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 10, (p.r + 10) * 0.36, -0.35, 3.4, 5.6); ctx.stroke();
  }
  // Charted check badge
  if (charted) {
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(p.x + p.r - 1, p.y - p.r + 1, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#24304d";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✓", p.x + p.r - 1, p.y - p.r + 6);
  }
  // Label: name (16px) + resource/sector line (14px)
  ctx.textAlign = "center";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(4,10,24,0.72)";
  const labelW = Math.max(76, ctx.measureText(p.name).width + 14);
  const labelX = Math.max(MAP.x + labelW / 2 + 2, Math.min(MAP.x + MAP.w - labelW / 2 - 2, p.x));
  roundRect(ctx, labelX - labelW / 2, p.y + p.r + 7, labelW, 40, 6); ctx.fill();
  ctx.fillStyle = "#f4f8ff";
  ctx.fillText(p.name, labelX, p.y + p.r + 24);
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillStyle = unlocked ? resourceById(p.resource).color : "#9fb2cc";
  ctx.fillText(unlocked ? `${resourceById(p.resource).icon} ${resourceById(p.resource).name} · ${SECTOR_NAMES[p.sector]}` : `🔒 EXP ${SECTOR_NAMES[p.sector]}`, labelX, p.y + p.r + 41);
  ctx.restore();
}

function drawStation(ctx, state) {
  const s = STATION;
  ctx.strokeStyle = "#8fd0ff"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#d7e9ff";
  ctx.fillRect(s.x - 4, s.y - 14, 8, 28);
  ctx.fillRect(s.x - 16, s.y - 4, 32, 8);
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(4,10,24,0.72)";
  roundRect(ctx, s.x - 52, s.y + 22, 104, 24, 6); ctx.fill();
  ctx.fillStyle = "#bfe3ff";
  ctx.fillText("Haven Dock", s.x, s.y + 39);
}

export function drawShip(ctx, x, y, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.3, 1.3);
  const flame = 10 + Math.sin(time / 60) * 3;
  ctx.fillStyle = "#ff9a3c";
  ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-12 - flame, 0); ctx.lineTo(-12, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#eef4ff";
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2f7fd0";
  ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(-8, -15); ctx.lineTo(-4, -3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, 6); ctx.lineTo(-8, 15); ctx.lineTo(-4, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRoute(ctx, state, ui) {
  if (state.status !== "playing" || state.selected === state.at) return;
  const from = placeOf(state, state.at);
  const dest = placeOf(state, state.selected);
  if (!from || !dest) return;
  const route = planRoute(from, dest, dest.sector || 1);
  const pts = routePoints(from, dest);
  ctx.strokeStyle = route.slingshot ? "#ffd94d" : "rgba(160,200,255,0.85)";
  ctx.lineWidth = route.slingshot ? 4 : 3;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -ui.time / 40;
  ctx.beginPath();
  pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  const mid = pts[Math.floor(pts.length / 2)];
  const label = route.slingshot ? "↺ SLINGSHOT −40% fuel" : `ROUTE −${route.fuel} fuel`;
  ctx.font = "bold 17px system-ui, sans-serif";
  const w = ctx.measureText(label).width + 26;
  let lx = Math.max(MAP.x + w / 2 + 4, Math.min(MAP.x + MAP.w - w / 2 - 4, mid.x));
  if (!route.slingshot && lx > 715) lx -= 88; // keep short east routes clear of their planet
  const ly = Math.max(MAP.y + 34, mid.y - 46);
  ctx.strokeStyle = "rgba(255,217,77,0.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.lineTo(lx, ly + 14); ctx.stroke();
  ctx.fillStyle = route.slingshot ? "#ffd94d" : "#1b3260";
  roundRect(ctx, lx - w / 2, ly - 15, w, 30, 15); ctx.fill();
  ctx.fillStyle = route.slingshot ? "#24304d" : "#dbeaff";
  ctx.textAlign = "center";
  ctx.fillText(label, lx, ly + 6);
  ui.route = route;
}

function drawScanInset(ctx, state) {
  const p = placeOf(state, state.at);
  if (!p || p.id === "haven") return;
  const x = MAP.x + 12, y = MAP.y + MAP.h - 142, w = 322, h = 118;
  ctx.fillStyle = "rgba(8,18,40,0.94)";
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "#39c2b8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#9be7ff";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`SURFACE SCAN — ${p.name.toUpperCase()}`, x + 14, y + 24);
  const res = resourceById(p.resource);
  const rows = [
    [`${res.icon} ${res.name}`, p.yield, 6, res.color],
    ["Hazard rating", p.hazard, 5, "#ff6b81"],
    ["Seams left", state.minesLeft[p.id], 2, "#ffd94d"],
  ];
  rows.forEach(([label, val, max, color], i) => {
    const ry = y + 48 + i * 24;
    ctx.fillStyle = "#e8f1ff";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText(label, x + 14, ry);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(ctx, x + 150, ry - 12, 118, 13, 6); ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, x + 150, ry - 12, Math.max(10, (118 * val) / max), 13, 6); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(String(val), x + 278, ry);
  });
}

export function drawMap(ctx, state, ui) {
  ctx.fillStyle = "#071022";
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 12); ctx.fill();
  ctx.save();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 12); ctx.clip();
  drawSectorBands(ctx, state);
  drawStars(ctx, ui.time);
  if (ui.asteroids) {
    ctx.fillStyle = "#c9b8a3";
    for (let i = 0; i < 26; i++) {
      const h = Math.sin(i * 91.7) * 24634.6;
      const ax = 640 + ((h - Math.floor(h)) * 210);
      const ay = 90 + ((Math.sin(i * 47.3) * 0.5 + 0.5) * 340);
      ctx.beginPath(); ctx.arc(ax, ay, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  drawRoute(ctx, state, ui);
  drawStar(ctx, ui.time);
  drawStation(ctx, state);
  for (const p of PLANETS) drawPlanet(ctx, state, p, ui.time);
  // Ship: animated position while travelling, else parked by current world.
  const here = placeOf(state, state.at);
  const ship = ui.shipPos || { x: here.x - 26, y: here.y - 30 };
  drawShip(ctx, ship.x, ship.y, ui.shipAngle ?? -0.5, ui.time);
  if (ui.inset === "scan") drawScanInset(ctx, state);
  if (ui.banner) {
    ctx.font = "bold 18px system-ui, sans-serif";
    const w = ctx.measureText(ui.banner).width + 36;
    ctx.fillStyle = "rgba(120,26,26,0.92)";
    roundRect(ctx, MAP.x + MAP.w / 2 - w / 2, MAP.y + 30, w, 34, 17); ctx.fill();
    ctx.fillStyle = "#ffe1e1"; ctx.textAlign = "center";
    ctx.fillText(ui.banner, MAP.x + MAP.w / 2, MAP.y + 53);
  }
  ctx.restore();
  ctx.strokeStyle = "#2b4a7a"; ctx.lineWidth = 2;
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 12); ctx.stroke();
  ctx.fillStyle = "#8fb6e8";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`CHARTED ${chartedCount(state)}/12`, MAP.x + 12, MAP.y + MAP.h - 10);
}
