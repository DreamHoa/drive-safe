// Where the simulation's s and x are in the picture, and the line of the road for the shaders.
import * as ROAD from '../sim/road.js';

// ---- Road alignment -------------------------------------------------------
// Everything is modelled along a straight axis (x across, z = -s) and turned onto the real centre line of sim/road.js by the vertex
// shader: place, direction and normals. The picture's origin is the player's spot on that line, looking along the road there, so
// nothing near the car moves and all cameras, lamps and shadows share one space. The line is handed over as NODES points
// around the player: x, z (relative), heading, and packed the reach of the land to the right and to the left.
// Three kinds of object: scenery is bent point by point; what carries the attribute pin (x, z, half its length) is turned as one
// stiff piece about that spot (houses); what stands LIFT metres up has been put in its true place by putAt() (traffic).
export const NODES = 96, LIFT = 200, LAND = 170; // LAND: how far out the scenery goes
export const LINE = new Float32Array(NODES * 4), LINE0 = { x: 0, y: 0, z: 0, w: 0 }; // LINE0: s of the player, s of node 0, 1 / spacing (0 = leave everything straight), height of the crests
export const STREET = { x: 0, y: 1, z: 0, w: 0 };
export const OPEN = { x: 0, y: 0 }; // x = 1: seen from above, leaves between the camera and the road are left out
// ---- the road's course
export function layCourse(view, s) { // take s as the picture's origin
  const { env, country, sd } = view, D = env === 'hwy' ? 24 : 14, n0 = Math.floor(s / D) - 26, R = ROAD.reach(env, country), n = ROAD.WRAP / ROAD.REACH, o = (view.from0 = ROAD.point(env, country, s)), c = Math.cos(o.h), k = Math.sin(o.h);
  LINE0.x = s; LINE0.y = n0 * D; LINE0.z = 1 / D; LINE0.w = env === 'city' ? 0 : 3; view.lineN = (view.lineN || 0) + 1; view.course = o.h * sd;
  for (let i = 0; i < NODES; i++) { const q = (n0 + i) * D, p = ROAD.point(env, country, q), f = p.f - o.f, r = p.r - o.r, j = ((Math.round(q / ROAD.REACH) % n) + n) % n, a = R[sd > 0 ? 0 : 1][j], b = R[sd > 0 ? 1 : 0][j]; LINE[i * 4] = (r * c - f * k) * sd; LINE[i * 4 + 1] = -(f * c + r * k); LINE[i * 4 + 2] = (p.h - o.h) * sd; LINE[i * 4 + 3] = Math.floor(Math.min(1000, b)) + Math.min(1000, a) / 1024; }
}
// Where the simulation's s, x, y is in the picture: { x, y, z, h }, h = the road's direction there (an object facing psi gets rotation.y = -(h + psi)).
// Side and bends are already in it. Holds for the player's place of the last sync().
export function placeAt(view, s, x = 0, y = 0) {
  const o = view.from0, sd = view.sd, p = ROAD.point(view.env, view.country, s), c = Math.cos(o.h), k = Math.sin(o.h), f = p.f - o.f, r = p.r - o.r, h = (p.h - o.h) * sd; let X = x * sd;
  if (Math.abs(X) > 12) { const n = ROAD.WRAP / ROAD.REACH, L = ROAD.reach(view.env, view.country)[x > 0 ? 0 : 1][((Math.round(s / ROAD.REACH) % n) + n) % n], q = L * 0.45, a = Math.abs(X) - q; if (a > 0 && L <= LAND) X = Math.sign(X) * (q + a / (1 + a * (1 / (L - q) - 1 / (LAND - q)))); }
  const a = s / 222.817, b = LINE0.x / 222.817; return { x: (r * c - f * k) * sd + Math.cos(h) * X, y: y + LINE0.w * (Math.sin(a) - Math.sin(b) - Math.cos(b) * (a - b)), z: -LINE0.x - (f * c + r * k) + Math.sin(h) * X, h };
}
export function loose(g) { g.traverse((q) => (q.frustumCulled = false)); return g; } // three.js would look for it at its lifted place
export function putAt(view, g, s, x, y, turn) { const q = placeAt(view, s, x, y); g.position.set(q.x, q.y + LIFT, q.z); g.rotation.y = -(q.h + turn * view.sd); return q; } // traffic: placed as a stiff whole, see LIFT
export function spots(view, g, s0, s1, xs) { if (g.userData.spotN === view.lineN && g.userData.spotS === s0) return g.userData.spot; const l = [], n = Math.max(1, Math.ceil((s1 - s0) / 34)); for (let i = 0; i <= n; i++) for (const x of xs) { const q = placeAt(view, s0 + ((s1 - s0) * i) / n, x); l.push(q.x, q.z); } g.userData.spotN = view.lineN; g.userData.spotS = s0; return (g.userData.spot = l); }
