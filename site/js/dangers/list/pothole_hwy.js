// 高速路面大坑
import { laneOf, byID, gapTo } from '../../sim/around.js';
import { pick, range, rnd } from '../../sim/random.js';
import { holes } from '../kit/holes.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { way, until, room, near, mine } from '../kit/scene.js';
import { victim } from '../kit/victim.js';

export const pothole_hwy = {
  id: 'pothole_hwy', clear: 1, env: ['hwy'], name: '高速路面大坑',
  tip: '前车突然扭一下、颠一下，路上多半有坑。看到深色缺口先减速，旁边没车再小幅绕开；绕不开就把速度降下来，松开刹车直着压过去。',
  arm(S, E) {
    const s = S.ego.s + 255, x = laneOf(S, S.ego.x); if (holes(S, E, s, [[pick(S, [-0.62, 0.62]), 0, range(S, 1.0, 1.25), range(S, 1.5, 2.3)], [range(S, -1.2, 1.2), range(S, 5, 8), 0.45, 0.6]], 20) === false) return false;
    put(S, 'patch', x, s + 3, { l: 20 }); victim(S, E, x, s); if (E.lit || rnd(S) < 0.6) put(S, 'sign', way(S).maxX + 0.6, s - 110, { sign: 'bump' }); // the broken surface round it shows from further away than the hole
  },
  tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E), 95 * near[S.look]))) { if (mine(S, a, 2.3)) live(S, E, a); else cancel(S); } },
};
