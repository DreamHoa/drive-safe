// 对向车占你的车道超车
import { leader, add, dirOf, byID, gapTo, shift } from '../../sim/around.js';
import { clamp } from '../../sim/random.js';
import { onRoad, way } from '../kit/basic.js';
import { sight } from '../../sim/road.js';
import { cancel, live } from '../kit/live.js';
import { moveOn, emptied } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const overtaker = {
  id: 'overtaker', patience: 14, clear: 1, env: ['rural'], stage: moveOn, name: '对向车占你的车道超车',
  tip: '重刹的同时向右靠，把车道让出来，宁可压路肩也不要正面相撞。千万不要往左躲，对方很可能会回到那一侧。',
  arm(S, E) { if (!onRoad(S) || S.actors.some((a) => dirOf(a) < 0 && a.role === 'traffic' && a.s > S.ego.s + 235 && a.s < S.ego.s + 330)) return false; const f = leader(S); if ((f && f.gap < 60) || !emptied(S, 60)) return false; S.actors = S.actors.filter((a) => !(dirOf(a) < 0 && a.s >= S.ego.s + 330)); S.hold = { x: way(S).opp[0] }; const s = S.ego.s + 380; E.b = add(S, { kind: 'truck', x: way(S).opp[0], lane: way(S).opp[0], s, u: 15, v0: 15, T: 1.4, big: 1, h: Math.PI, role: 'traffic', script: 1, think: 9 }).id; E.a = add(S, { kind: 'sedan', x: way(S).opp[0], lane: way(S).opp[0], s: s + 13, u: 16, h: Math.PI, wob: 0.35, role: 'crosser' }).id; },
  tick(S, E) { const c = byID(S, E.a), b = byID(S, E.b); if (!c || !b) return cancel(S); const T = gapTo(S, c) / (S.ego.v + c.u); if (E.onset === null && !E.go) c.u = b.u + clamp((c.s - b.s - 11) * 0.5, -2, 1); /* close behind it, not into it */ if (E.onset === null && !E.go && T < 5.4) {
      if (!inSight(S, b) || ![-8, 0, 12].every((q) => sight(S, c.s - q, 0)) || S.actors.some((a) => a.role === 'traffic' && dirOf(a) > 0 && a.s > S.ego.s && a.s < c.s + 6 && Math.abs(a.x) < 1.6)) { if (T < 4.5) { c.wob = 0; Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); b.script = 0; cancel(S); } return; }
      E.go = 1; c.wob = 0; c.ind = 1; c.a = 4; shift(c, way(S).opp[0] * 0.1, 1.2);
    }
    if (E.onset === null) { if (E.go && inSight(S, c)) live(S, E, c); else return; } /* it has to come out from behind the lorry first */ if (c.u > 24) c.a = 0; if (!E.back) { if (S.t - E.onset > 1.1) b.force = b.u > 5 ? -4.5 : 0; if (c.s < b.s - 11) { E.back = 1; shift(c, way(S).opp[0], 1); } } if (E.back && c.s < b.s - 25) b.force = undefined; },
};
