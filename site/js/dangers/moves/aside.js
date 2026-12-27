// Someone slow lets the car behind go by.
import { gapTo, shift } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';

export function aside(S, a, dt, e) { // someone slow notices the car behind and lets it by
  const g = gapTo(S, a); if (g > 0 && g < 32 && Math.abs(e.x - a.x) < 3 && e.v < a.u + 4.5) a.held = (a.held || 0) + dt; if (a.held > 1.6 && !a.lat) { a.fx = 'verge'; a.v0 ||= a.u; a.role = 'shoulder'; a.a = 0; shift(a, a.ax, a.kind === 'tractor' ? 4.5 : 2); }
}
export function verge(S, a, dt, e) { // carries on along the edge of the road, and waits if the player has stopped there
  const d = e.s - a.s - (a.l + EGO.l) / 2; a.a = d > -a.l && d < 3 + a.u * 2 && Math.abs(e.x - (a.lat ? a.lat.x1 : a.x)) < (a.w + EGO.w) / 2 + 0.3 ? -2.5 : a.u < a.v0 ? 0.6 : 0; a.brake = a.a < 0;
}
