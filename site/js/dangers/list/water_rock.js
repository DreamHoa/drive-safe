// 积水或落石挡在路上
import { leader, laneOf, byID, gapTo } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { plain, coax, way, openLane, until, room, near, mine } from '../kit/scene.js';
import { inView, inSight } from '../kit/sight.js';
import { victim } from '../kit/victim.js';

export const water_rock = {
  id: 'water_rock', clear: 1, env: ['rural', 'hwy'], stage(S) { if (S.env === 'rural') for (const a of S.actors) if (plain(a) && Math.abs(a.x - S.ego.x) < 2 && a.s > S.ego.s + 15 && a.s < S.ego.s + 260) coax(S, a, S.ego.v + 7); }, name: '积水或落石挡在路上',
  tip: '路面发亮、映出天空，就是积水。提前松油门，握直方向慢慢过，水里不要刹车打方向。看到落石标志就降速，石头后面可能还有。',
  arm(S, E) {
    const e = S.ego, f = leader(S), x = laneOf(S, e.x), hw = S.env === 'hwy', wet = S.look === 'rain' ? rnd(S) < 0.75 : S.look === 'overcast' ? rnd(S) < 0.4 : false; if (e.v < 9 || (f && f.gap < 60 && wet)) return false; const s = e.s + inView(S, 250), sx = way(S).maxX + (hw ? 0.7 : -0.3); if (S.actors.some((a) => ['water', 'rock'].includes(a.kind) && a.s > e.s)) return false; if (!wet && !openLane(S, x, 125)) return false; E.wet = wet;
    if (wet) { const l = range(S, 14, 22); E.a = put(S, 'water', x + 0.2, s, { l, fx: 'water' }).id; put(S, 'sign', sx, s - 75, { sign: 'water' }); if (hw) victim(S, E, x, s); else if (S.look === 'rain') put(S, 'cones', way(S).edges[1] - 0.25, s - l / 2 - 2, { list: [[0, 0], [-0.1, 4]], down: {}, l: 6, fx: 'cones', one: 1 }); return; } // in the rain the whole road shines: a car that slid off it, or cones at its edge, show where the deep water is
    S.hold = { x }; const k = hw ? range(S, -0.5, 0.6) : range(S, -0.7, 0.1); // on a narrow road there is room to pass on the right
    E.a = put(S, 'rock', x + k, s, { solid: true, role: 'debris', size: 1 }).id; put(S, 'rock', x + k + 1.35, s + 2.2, { solid: true, role: 'debris', size: 0.6, l: 0.55, w: 0.55 }); put(S, 'rubble', x + 1.5, s + 1, {}); put(S, 'sign', sx, s - 80, { sign: 'rocks' }); victim(S, E, x, s);
  },
  tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E, 1.1), (E.wet ? (S.look === 'rain' ? 50 : 75) : 115 * near[S.look]))) && inSight(S, a)) { if (mine(S, a, 2.5)) live(S, E, a); else cancel(S); } },
};
