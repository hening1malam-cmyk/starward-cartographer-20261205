// Starward Cartographer — game loop, actions, travel animation, and the
// window.render_game_to_text / window.advanceTime test hooks.
import { UPGRADES, planetById } from "./star-data.js";
import { createState, travelTo, scanHere, mineHere, buyUpgrade, chartedCount, cargoTotal, placeOf, expeditionTier } from "./expedition-state.js";
import { routePoints, pointAlong } from "./route-planner.js";
import { drawMap } from "./render-map.js";
import { drawTopStrip, drawPanel, drawOverlays, layoutButtons } from "./render-hud.js";
import { actionForKey, pickInDirection, planetAt, buttonAt } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { stage } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1) || 1;
const shot = params.get("shot");
if (shot) document.body.classList.add("shot");

let state, ui;
if (shot) {
  ({ state, ui } = stage(shot, seed));
  setMuted(true);
} else {
  state = createState(seed);
  ui = { panel: "log", inset: null, banner: "", asteroids: false, paused: false };
}
ui.time = 1200; // fixed phase so staged screenshots are deterministic
ui.best = Number(localStorage.getItem("starward-best") || 0);
if (shot) ui.best = Math.max(ui.best, state.score);
ui.muted = isMuted();
ui.shipPos = null;
ui.shipAngle = -0.5;
let flight = null; // {points, t, destId} while the ship animates a route
let bannerUntil = 0;

function saveBest() {
  if (state.score > ui.best) {
    ui.best = state.score;
    try { localStorage.setItem("starward-best", String(ui.best)); } catch { /* private mode */ }
  }
}

function announce(msg) {
  if (!msg) return;
  ui.banner = /flare|asteroid|hull/i.test(msg) ? msg : "";
  bannerUntil = ui.time + 2600;
}

function afterAction(result, sound) {
  if (result && result.ok && sound) sound();
  if (result && !result.ok) announce(result.msg);
  if (state.lastEvent) { announce(state.lastEvent); sfx.alarm(); }
  if (state.status === "won") sfx.win();
  if (state.status === "lost") sfx.lose();
  saveBest();
}

function startFlight(destId) {
  const from = placeOf(state, state.at);
  const dest = placeOf(state, destId);
  const result = travelTo(state, destId);
  if (!result.ok) { afterAction(result); return; }
  // Animate along the same arc the planner drew, ending at the destination.
  flight = { points: routePoints(from, dest), t: 0 };
  if (result.route && result.route.slingshot) sfx.slingshot(); else sfx.travel();
  ui.inset = null;
  afterAction(result);
}

function doAction(action) {
  if (!action) return;
  if (action.type === "restart") {
    state = createState(seed);
    ui.panel = "log"; ui.inset = null; ui.banner = ""; ui.paused = false;
    flight = null; ui.shipPos = null;
    return;
  }
  if (action.type === "pause") { ui.paused = !ui.paused; return; }
  if (action.type === "help") { ui.panel = ui.panel === "help" ? "log" : "help"; return; }
  if (action.type === "mute") { setMuted(!isMuted()); ui.muted = isMuted(); return; }
  if (ui.paused || ui.panel === "help") return;
  switch (action.type) {
    case "move":
      state.selected = pickInDirection(state.selected, action.dir[0], action.dir[1]);
      sfx.select();
      break;
    case "travel": startFlight(state.selected); break;
    case "dock": startFlight("haven"); break;
    case "scan": {
      const r = scanHere(state);
      if (r.ok) ui.inset = "scan";
      afterAction(r, sfx.scan);
      break;
    }
    case "mine": afterAction(mineHere(state), sfx.mine); break;
    case "upgrades": ui.panel = ui.panel === "upgrade" ? "log" : "upgrade"; break;
    case "buy": {
      const up = UPGRADES[action.index];
      if (up) afterAction(buyUpgrade(state, up.id), sfx.buy);
      break;
    }
  }
}

canvas.addEventListener("pointerdown", (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((ev.clientX - rect.left) / rect.width) * 1280;
  const y = ((ev.clientY - rect.top) / rect.height) * 480;
  const btn = buttonAt(layoutButtons(state, ui), x, y);
  if (btn && btn.enabled) {
    const map = { travel: "travel", scan: "scan", mine: "mine", dock: "dock", upgrades: "upgrades", help: "help" };
    doAction({ type: map[btn.id] });
    return;
  }
  const p = planetAt(x, y);
  if (p) {
    if (state.selected === p.id && state.at !== p.id) startFlight(p.id); // second click flies
    else { state.selected = p.id; sfx.select(); }
  }
});

window.addEventListener("keydown", (ev) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(ev.key)) ev.preventDefault();
  doAction(actionForKey(ev.key));
});

function step(ms) {
  if (ui.paused) return;
  ui.time += ms;
  if (ui.banner && ui.time > bannerUntil && !shot) ui.banner = "";
  if (flight) {
    flight.t += ms / 1100;
    const pos = pointAlong(flight.points, flight.t);
    const ahead = pointAlong(flight.points, Math.min(1, flight.t + 0.02));
    ui.shipPos = pos;
    ui.shipAngle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
    if (flight.t >= 1) { flight = null; ui.shipPos = null; }
  }
}

function render() {
  ctx.fillStyle = "#050d1f";
  ctx.fillRect(0, 0, 1280, 480);
  drawTopStrip(ctx, state, ui);
  drawMap(ctx, state, ui);
  drawPanel(ctx, state, ui);
  drawOverlays(ctx, state, ui);
}

let last = performance.now();
function frame(now) {
  step(Math.min(50, now - last));
  last = now;
  render();
  requestAnimationFrame(frame);
}
render();
if (!shot) requestAnimationFrame(frame);

window.advanceTime = (ms) => { step(ms); render(); };
window.render_game_to_text = () => JSON.stringify({
  game: "Starward Cartographer",
  status: state.status,
  expedition: expeditionTier(state),
  at: state.at, selected: state.selected,
  fuel: state.fuel, oxygen: state.oxygen, hull: state.hull,
  credits: state.credits, score: state.score,
  charted: `${chartedCount(state)}/12`, cargo: cargoTotal(state),
  slingshots: state.slingshots, trips: state.trips,
  log: state.log.slice(-4),
});
