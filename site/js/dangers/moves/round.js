// Round something standing in the lane, as people do: out over the middle line, and back once past it. Oncoming cars wait that long.
import { byID, dirOf, shift } from '../../sim/around.js';
import { later, free } from '../kit/put.js';

export function round(S, a) {
  const b = byID(S, a.by), past = !b || a.s - a.l / 2 > b.s + b.l / 2 + 0.3;
  for (const o of S.actors) {
    if (past) { if (o.waits === a.id) Object.assign(o, { force: undefined, waits: undefined, pal: undefined }); continue; }
    if (o.role !== 'traffic' || dirOf(o) > 0 || o.s < a.s || Math.abs(o.x - a.x) > 3) continue; const d = o.s - o.l / 2 - Math.max(b.s + b.l / 2 + 4, a.s + a.l / 2 + 2); if (d < -1 || d > 60) continue;
    if (o.waits !== a.id) { o.waits = a.id; o.pal = b.id; later(S, o, [9, { force: undefined, waits: undefined, pal: undefined }]); } // pal: the one going round does not stop for it either
    const need = (o.u * o.u) / (2 * Math.max(d, 0.4)); o.force = o.u < 0.2 && d < 8 ? 0 : need > 1.3 ? -Math.min(7, need * 1.15) : undefined;
  }
  if (past) { a.fx = undefined; shift(a, 0, 1.6); later(S, a, [1.6, { ...free, blind: undefined }]); }
}
