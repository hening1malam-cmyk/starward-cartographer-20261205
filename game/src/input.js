// Keyboard + mouse mapping. Pure helpers (directional planet picking, button
// hit-testing) live here so they can be reasoned about without the DOM loop.
import { PLANETS } from "./star-data.js";

/** Nearest planet roughly in direction (dx,dy) from the selected one. */
export function pickInDirection(selectedId, dx, dy) {
  const from = PLANETS.find((p) => p.id === selectedId) || PLANETS[0];
  let best = null, bestScore = Infinity;
  for (const p of PLANETS) {
    if (p.id === from.id) continue;
    const vx = p.x - from.x, vy = p.y - from.y;
    const len = Math.hypot(vx, vy) || 1;
    const dot = (vx * dx + vy * dy) / len;
    if (dot < 0.45) continue; // must actually lie that way
    const score = len / (dot * dot);
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best ? best.id : selectedId;
}

/** Planet under a canvas point (generous radius so labels are clickable). */
export function planetAt(x, y) {
  let best = null, bestD = Infinity;
  for (const p of PLANETS) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < Math.max(30, p.r + 14) && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function buttonAt(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}

const DIRECTIONS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};

/** Map a keydown to a game action name (or null). WASD/arrows move selection. */
export function actionForKey(key) {
  if (DIRECTIONS[key]) return { type: "move", dir: DIRECTIONS[key] };
  switch (key.toLowerCase()) {
    case "t": case "enter": return { type: "travel" };
    case "c": return { type: "scan" };
    case "m": return { type: "mine" };
    case "r": return { type: "dock" };
    case "u": return { type: "upgrades" };
    case "h": return { type: "help" };
    case "p": return { type: "pause" };
    case "n": return { type: "restart" };
    case "v": return { type: "mute" };
    case "1": case "2": case "3": case "4": return { type: "buy", index: Number(key) - 1 };
    default: return null;
  }
}
