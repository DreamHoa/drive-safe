// 路变窄，对面正好来车
import { leader, add, byID, dirOf, gapTo, shift } from '../../sim/around.js';
import { rnd, pick, range, clamp } from '../../sim/random.js';
import { CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { moveOn, drop, way, room, mine } from '../kit/scene.js';
import { inView, inSight } from '../kit/sight.js';

export const narrow = {
  id: 'narrow', clear: 1, env: ['rural'], stage: moveOn, name: '路变窄，对面正好来车',
  tip: '前面被大车占住半边、对面又有车来，就在宽的地方停下让它先过。别抢着同时挤过去，也不要停得太近，留出绕行的角度。',
  arm(S, E) {
    const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 120)) return false; drop(S, 0, 115); S.hold = { all: 1 }; E.far = rnd(S) < 0.35; const D = inView(S, 235, 100), s = e.s + D, tp = D / e.v; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > s));
    const kind = pick(S, ['truck', 'flatbed']); E.b = add(S, { kind, x: E.far ? way(S).opp[0] - 0.85 : 0.95, lane: 99, s, h: E.far ? Math.PI : 0, hazard: true, role: 'static', fx: 'lorry' }).id; put(S, 'sign', E.far ? way(S).maxX - 0.3 : way(S).edges[1] + 0.85, s - (E.far ? 60 : 34), { sign: 'narrow' }); if (!E.far) put(S, 'triangle', 0.7, s - 45);
    const u = range(S, 14, 18); E.a = add(S, { kind: pick(S, CARS), x: way(S).opp[0], lane: way(S).opp[0], s: s + (E.far ? 30 : 5) + u * tp * (E.far ? 0.62 : 1), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9 }).id;
    if (E.far) byID(S, E.a).blind = E.b;
  },
  tick(S, E, tt) {
    const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s;
    if (!E.far) { // the player's side is blocked: the other car has the right of way
      if (d > 12 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 4) + 0.3, 1), 12, 19); if (E.onset === null) { if (g < Math.min(room(S, E, 1.15), S.look === 'fog' ? 65 : 999) && inSight(S, b)) { if (mine(S, b, 2.6)) live(S, E, b, c); else cancel(S); } return; }
      if (d > -8 && S.t - E.onset < 10.5) E.calm = Math.min(E.calm, 0.4); return;
    }
    if (E.onset === null) { c.v0 = d > 34 ? clamp((d - 26) / Math.max((g - 88) / Math.max(e.v, 4), 0.8), 10, 19) : 13; if (d > 30) return; if (c.s - e.s < 62 + e.v * 2.4 || g < 25 || !inSight(S, c)) { c.force = -5; later(S, c, [9, { ...free, blind: undefined }]); return cancel(S); } shift(c, way(S).mid + 0.6, 1.6); c.force = 1.2; live(S, E, c, b); return; } // it comes round the lorry on the player's side
    if (c.u > 17) c.force = 0; if (d < -8 && !E.back) { E.back = 1; shift(c, way(S).opp[0], 1.3); c.force = 0; later(S, c, [1.5, { ...free, blind: undefined }]); }
  },
};
