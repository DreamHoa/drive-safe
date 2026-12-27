// Traffic lights change.
import { dirOf } from '../../sim/around.js';
import { stopper } from '../kit/put.js';

export function signal(S, a) { // amber, then red: whoever can still stop does
  const k = S.t - a.t0; a.st = k < 0 ? 0 : k < 3 ? 1 : k < a.dur ? 2 : 0; if (a.st) for (const L of a.lines) {
    if (L.on) continue; const [x, d] = L.at, s = a.s - d * 14.1, c = S.actors.filter((b) => b.role === 'traffic' && Math.abs(b.x - x) < 1.6 && dirOf(b) === d && (s - b.s) * d > -b.l / 2 && (s - b.s) * d < 90).map((b) => ({ d: (s - b.s) * d - b.l / 2, u: b.u }));
    if (c.some((q) => q.d < 1.5 || (q.u * q.u) / (2 * q.d) > 4.4)) continue; L.on = 1; stopper(S, x, s + d * 0.5, { leave: a.t0 + a.dur + (x === 0 ? 0.6 : 1) });
  }
}
