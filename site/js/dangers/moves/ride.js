// Two-wheelers between the lanes.
import { past } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { clamp } from '../../sim/random.js';

export function ride(S, a, dt) { // two-wheelers threading between the lanes; they give way late, and only to what is right in front of them
  const seen = past(S, 0.5), v0 = a.v0; let g = 1e9, v = 99; for (const b of [...S.actors, { s: S.ego.s, x: seen.x, l: EGO.l, w: EGO.w, u: S.ego.v, h: 0, solid: true }]) { if (b === a || !b.solid || b.hidden || b.y > 1.3 && b.kind !== 'block' || b.kind === 'block') continue; const d = b.s - a.s - (b.l + a.l) / 2; if (d < -a.l || d > g || b.s < a.s || Math.abs(b.x - a.x) > (b.w + a.w) / 2 + 0.02) continue; g = d; v = b.u * Math.cos(b.h); }
  const cl = a.u - v; a.a = g < 60 && cl > 0 && (cl * cl) / (2 * Math.max(g - 1, 0.3)) > 2 ? -Math.min(6.5, (cl * cl) / (2 * Math.max(g - 1, 0.3)) * 1.2) : g < 2 ? -3 : clamp((v0 - a.u) * 0.8, -2, 1.6); a.brake = a.a < -1;
  if (a.keep && Math.abs(a.s - S.ego.s) < 14) { const want = clamp(seen.x + a.keep * 1.52, a.lo, a.hi); a.x += clamp(want - a.x, -0.8 * dt, 0.8 * dt); }
}
