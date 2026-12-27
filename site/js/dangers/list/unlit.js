// 夜里没开灯的摩托车或行人
import { leader, add, dirOf, byID, gapTo } from '../../sim/around.js';
import { rnd, range, pick } from '../../sim/random.js';
import { CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { moveOn, drop, way, mine } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const unlit = {
  id: 'unlit', clear: 1, env: ['rural'], looks: ['night'], stage: moveOn, name: '夜里没开灯的摩托车或行人',
  tip: '夜里会车时灯光刺眼，对方灯前闪过的黑影可能是人或没开灯的车。会车前就减速，近光只照得到几十米，车速要和它配得上。',
  arm(S, E) {
    const e = S.ego, f = leader(S); if (e.v < 8 || (f && f.gap < 130)) return false; drop(S, 0, 125); S.hold = { x: 0 }; const p = rnd(S) < 0.5, u = p ? 1.3 : range(S, 6, 8);
    E.a = put(S, p ? 'person' : 'moto', way(S).edges[1] - (p ? 0.7 : 1), e.s + (p ? 225 : 175), { role: 'crosser', solid: true, u, dark: true, lamp: 0, fx: 'aside', ax: way(S).shoulder + (p ? 0.3 : -0.8), rt: 0.8 }).id; if (p) put(S, 'bag', way(S).edges[1] - 0.7, e.s + 225, { fx: 'on', on: E.a, ds: 0, dx: pick(S, [-0.27, 0.27]) }); // dark clothes, but the shopping in one hand is pale and hangs where the dipped beam reaches
    if (!S.actors.some((a) => a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + 330 && a.s < e.s + 430)) add(S, { kind: pick(S, CARS), x: way(S).opp[0], lane: way(S).opp[0], s: e.s + 400, u: 16, v0: 16, T: 1.4, h: Math.PI, role: 'traffic', think: 9 }); // its headlights show the silhouette
  },
  tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null) { if (gapTo(S, a) < 55 * (E.vary ??= range(S, 0.9, 1.05)) && inSight(S, a)) { if (mine(S, a, 2.4)) live(S, E, a); else cancel(S); } else if (tt > 45) cancel(S); } },
};
