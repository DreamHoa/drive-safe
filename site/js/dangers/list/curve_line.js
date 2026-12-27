// 弯道上对向车压线过来
import { leader, add, byID, dirOf, gapTo, shift } from '../../sim/around.js';
import { range, pick, rnd } from '../../sim/random.js';
import { curve } from '../../sim/road.js';
import { seen } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { later } from '../kit/put.js';
import { way, moveOn, emptied } from '../kit/scene.js';
import { right, inSight } from '../kit/sight.js';

export const curve_line = {
  id: 'curve_line', env: ['rural'], stage: moveOn, name: '弯道上对向车压线过来',
  tip: '进弯之前就把速度降下来，靠自己这边走，不要贴着中线。对方压过来时先减速，再往右让半个车身，方向要稳。',
  arm(S, E) {
    const e = S.ego; if (e.v < 8) return false; const fog = S.look === 'fog', D = 330, sm = e.s + D * 0.47, k = Math.max(...[-30, 0, 30].map((q) => Math.abs(curve(S.env, S.country, sm + q)))), u = Math.min(range(S, 17, 21), right(S, sm - 20) * range(S, 1.05, 1.25)) * (fog ? 0.75 : 1); if (k < 1 / 380 || S.actors.some((a) => a.x < -2 && a.role !== 'works' && a.s > e.s + D - 40 && a.s < e.s + D + 60)) return false;
    const T = (D * 0.62) / (e.v + u), slow = S.actors.filter((a) => a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s && a.s < e.s + D && a.s - a.u * T > e.s + D - u * T - 14); /* it would run into these before it gets here */ if (slow.some((a) => gapTo(S, a) < seen(S) && inSight(S, a))) return false; const f = leader(S); if ((f && f.gap < 60) || !emptied(S, 60)) return false; /* and nobody in front of the player for it to run into */ S.actors = S.actors.filter((a) => !slow.includes(a));
    S.hold = { x: way(S).opp[0] }; E.a = add(S, { kind: pick(S, ['sedan', 'suv', 'hatch', 'mpv']), x: way(S).opp[0], lane: way(S).opp[0], s: e.s + D, u, h: Math.PI, role: 'crosser' }).id; E.fake = rnd(S) < 0.22; E.to = way(S).mid + range(S, 0.2, 0.7) - (3.5 - way(S).width) * 0.9; E.back = rnd(S) < 0.4; E.T = range(S, 4.4, 5.5) * (fog ? 0.85 : 1); // in fog all of it happens nearer, where its lamps show
    E.wake = range(S, 4.4, 5.4); // when the other driver notices: too late for someone who just drives on, in time for someone who brakes; a car that has stopped right ahead is noticed anyway
  },
  tick(S, E) {
    const c = byID(S, E.a), e = S.ego; if (!c) return cancel(S); const g = gapTo(S, c), T = g / (e.v + c.u); if (E.onset === null && T < E.T + 2 && !E.w) { E.w = 1; c.wob = 0.28; } if (E.onset === null) { if (T > E.T || !inSight(S, c) || S.actors.some((a) => a.role === 'traffic' && (dirOf(a) > 0 ? a.s > e.s && a.s < c.s + 6 && Math.abs(a.x) < 1.6 : a.s < c.s && c.s - a.s < 45 + Math.max(0, c.u - a.u) * 3))) { /* nor while somebody else is in its way */ if (T < 2.7) { c.wob = 0; Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); cancel(S); } return; } c.wob = 0; if (E.fake) { Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); return cancel(S); } shift(c, E.to, 1.8); live(S, E, c); return; }
    if (!E.done && !c.lat && (g < -c.l || (E.back && T < 1.1) || S.t - E.onset > E.wake || (e.v < 4 && T < 2.3))) { E.done = 1; shift(c, way(S).opp[0] + 0.1, 1.1); later(S, c, [1.2, { role: 'traffic', v0: c.u, T: 1.4 }]); }
  },
};
