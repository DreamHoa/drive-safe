// On foot along the edge of the road.
import { gapTo, shift } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';

export function stroll(S, a, dt, e) { // on foot at the edge of the road, facing the traffic: steps off it when a car comes, and never walks into one that has stopped
  const g = gapTo(S, a); if (g > 30 || g < -EGO.l) return; if (!a.off1 && (a.held = (a.held || 0) + dt) > 0.7) { a.off1 = 1; shift(a, a.ax, 2); }
  const in_ = Math.abs((a.lat ? a.lat.x1 : a.x) - e.x) < EGO.w / 2 + 0.55; a.u = in_ && g < 5 && e.v < 6 ? 0 : a.v0; if (in_ && g < 5 && e.v < 0.5 && !a.lat && (a.wait = (a.wait || 0) + dt) > 1) { a.wait = 0; shift(a, e.x + (EGO.w / 2 + 0.75) * (a.ax > e.x - 0.6 || e.x < 1 ? 1 : -1), 1.4); }
}
