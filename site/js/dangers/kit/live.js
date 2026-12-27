// The moment a danger can be seen (live) and calling one off (cancel). Every danger uses these two.
import { gapBehind, gapTo } from '../../sim/around.js';

export function live(S, E, ...as) {
  if (E.onset !== null) return; E.onset = S.t; E.haz.push(...as.filter(Boolean).map((a) => a.id)); S.used[E.id] = (S.used[E.id] || 0) + 1; S.waitT = null;
  const f = as[0], back = f && E.rear, g = f ? (back ? gapBehind(S, f) : gapTo(S, f)) : null;
  Object.assign(E, { v0: S.ego.v, gap0: g, rel0: f ? (back ? f.u - S.ego.v : S.ego.v - f.u * Math.cos(f.h)) : null, preBrk: S.inp.brk > 0.1, preSt: Math.sign(S.inp.steer), dist0: S.dist });
}
export function cancel(S) {
  const E = S.ev; if (E) for (const a of S.actors) {
    if (![E.a, E.b].includes(a.id) && !(a.role === 'debris' && a.pal !== undefined && [E.a, E.b].includes(a.pal))) continue; // pal: the second piece of the same load, or it would block the road for good
    if (a.role === 'traffic' && E.onset === null) { a.script = 0; a.force = undefined; a.wob = 0; a.blind = undefined; if (!a.lat) a.ind = 0; }
    if (a.role === 'static' || a.role === 'debris') a.leave = S.t + 0.5;
  }
  S.ev = null; S.hold = null; S.next = Math.max(S.next, S.t + 1.5);
}
