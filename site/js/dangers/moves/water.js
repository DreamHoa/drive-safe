// Standing water.
import { clamp } from '../../sim/random.js';
import { LOOKS } from '../../sim/rules.js';

export function water(S, a, dt, e) { // too fast and the tyres float: hardly any steering or braking until the far side
  const on = Math.abs(a.s - e.s) < a.l / 2 && Math.abs(a.x - e.x) < a.w / 2 + 0.6;
  if (on) { a.in = 1; const k = clamp((e.v - 13) / 12, 0, 1); S.mu = LOOKS[S.look].mu * (1 - 0.8 * k); e.v = Math.max(0, e.v - (1.2 + 3.5 * k) * dt * Math.min(1, e.v / 10)); e.r += clamp(a.x - e.x, -0.5, 0.5) * 0.5 * k * dt; S.spray = S.t; }
  else if (a.in) { a.in = 0; S.mu = LOOKS[S.look].mu; }
  a.sp = undefined; for (const b of S.actors) if (b.role === 'traffic' && b.u > 6 && Math.abs(b.s - a.s) < a.l / 2 && Math.abs(b.x - a.x) < (a.w + b.w) / 2 - 0.3) { a.sp = { x: b.x - a.x, ds: b.s - a.s, w: b.w, v: b.u }; break; } // whoever goes through throws it up: seen from far off
}
