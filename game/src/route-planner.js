// Route planning: fuel maths and the gravity-slingshot rule. A route whose
// straight line grazes Solace (the sector star) bends into an arc around it
// and costs 40% less fuel — the game's visible signature move.
import { STAR } from "./star-data.js";

export const SLINGSHOT_DISCOUNT = 0.4; // −40% fuel
export const SLINGSHOT_BAND = 78; // px from star centre that still bends a route
export const FUEL_PER_PX = 0.055;

export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** Shortest distance from point p to segment a–b. */
export function segmentDistance(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

/** True when travelling a→b can ride Solace's gravity well. */
export function isSlingshot(a, b) {
  if (dist(a, b) < 180) return false; // too short to bend usefully
  const graze = segmentDistance(STAR, a, b);
  return graze > STAR.r * 0.3 && graze < SLINGSHOT_BAND;
}

/** Full route quote: distance, fuel (after any slingshot), oxygen, danger. */
export function planRoute(a, b, sector = 1) {
  const d = dist(a, b);
  const sling = isSlingshot(a, b);
  const rawFuel = Math.max(3, Math.round(d * FUEL_PER_PX));
  const fuel = sling ? Math.max(2, Math.round(rawFuel * (1 - SLINGSHOT_DISCOUNT))) : rawFuel;
  return {
    distance: Math.round(d),
    slingshot: sling,
    rawFuel,
    fuel,
    saved: rawFuel - fuel,
    oxygen: Math.max(1, Math.round(d / 130)),
    danger: sector, // expedition tier scales event odds in expedition-state
  };
}

/**
 * Points along the drawn route. Slingshots bow away from the star so the arc
 * visibly wraps its gravity well; plain routes are a gentle quadratic curve.
 */
export function routePoints(a, b, steps = 28) {
  const sling = isSlingshot(a, b);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  let cx = mx, cy = my;
  if (sling) {
    // Control point pushed to the far side of the star from the chord, so the
    // curve hugs the well instead of cutting through the disc.
    const away = Math.atan2(my - STAR.y, mx - STAR.x);
    const side = Math.hypot(mx - STAR.x, my - STAR.y) < 12 ? away + Math.PI / 2 : away;
    cx = STAR.x + Math.cos(side) * (STAR.r + 92);
    cy = STAR.y + Math.sin(side) * (STAR.r + 92);
  } else {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    cx = mx - (dy / len) * Math.min(26, len * 0.06);
    cy = my + (dx / len) * Math.min(26, len * 0.06);
  }
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push({
      x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
    });
  }
  return pts;
}

/** Point at fraction t (0..1) along routePoints — used to animate the ship. */
export function pointAlong(points, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const f = clamped * (points.length - 1);
  const i = Math.floor(f), frac = f - i;
  const p = points[i], q = points[Math.min(points.length - 1, i + 1)];
  return { x: p.x + (q.x - p.x) * frac, y: p.y + (q.y - p.y) * frac };
}
