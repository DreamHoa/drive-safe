// 乡村路上的坑洼和塌陷
import { byID, gapTo } from '../../sim/around.js';
import { pick, rnd } from '../../sim/random.js';
import { holes } from '../kit/holes.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { moveOn, way, until, room, near, mine } from '../kit/scene.js';
import { inView, inSight } from '../kit/sight.js';

export const pothole_rural = {
  id: 'pothole_rural', clear: 1, env: ['rural'], stage: moveOn, name: '乡村路上的坑洼和塌陷',
  tip: '路面颜色突然变深、变花，或者别人都在绕着走，就先减速。看清对面没车再借道绕过去，对面有车就慢慢从坑边压过去。',
  arm(S, E) { const s = S.ego.s + inView(S, 215), k = pick(S, [1, -1]); if (holes(S, E, s, [[0.5 * k, 0, 1.25, 1.9], [-0.55 * k, 5.5, 0.95, 1.3], [0.75 * k, 10.5, 1.15, 1.6], [-0.9 * k, 14, 0.6, 0.8]], 12.5, 60) === false) return false; put(S, 'patch', 0.1, s + 7, { l: 22 }); const dim = !['day', 'overcast'].includes(S.look); if (dim || rnd(S) < 0.5) put(S, 'sign', way(S).maxX - 0.3, s - 55, { sign: 'bump' });
    if (dim) put(S, 'cones', 0.5 * k, s - 1.5, { list: [[0, 0], [-0.5 * k, 3.6]], down: {}, l: 6, fx: 'cones', one: 1 }); }, // somebody has stood a cone or two by it: in the dark or in fog nobody could make out the hole itself in time
  tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < Math.min(room(S, E, 1.05), 72 * near[S.look]) && inSight(S, a)) { if (mine(S, a, 2.3)) live(S, E, a, ...S.actors.filter((b) => b.kind === 'pothole' && b.s > a.s && b.s < a.s + 16 && b.w > 0.7)); else cancel(S); } },
};
