// 前方封道，车辆都在并线
import { laneOf, byID, gapTo } from '../../sim/around.js';
import { range } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put, stopper } from '../kit/put.js';
import { way, room, mine } from '../kit/scene.js';

export const closure = {
  id: 'closure', env: ['hwy'], name: '前方封道，车辆都在并线',
  tip: '看到施工牌、锥桶或者前车成排往一边并，就尽早打灯并过去，不要开到最后一刻。并之前看清旁边和后面，进不去就先减速等空档。',
  arm(S, E) {
    const e = S.ego; if (e.v < 12) return false; const x = laneOf(S, e.x); if (Math.abs(e.x - x) > 0.8) return false; E.vary = range(S, 1, 1.3); const T0 = 345, c = [], d = x > 1 ? -1 : 1; E.x = x;
    S.actors = S.actors.filter((a) => !(a.role === 'traffic' && (Math.abs(a.x - x) < 2 || (a.lat && Math.abs(a.lat.x1 - x) < 2)) && a.s > e.s + T0 - 40)); for (const a of S.actors) if (a.plan === x && a.s > e.s + T0 - 250) a.plan = undefined; S.hold = { x }; // nor anybody on the way into it
    if (x) { for (let i = 0; i < 9; i++) c.push([d * (-1.75 + (i / 8) * 3.45), i * 7]); for (let i = 1; i < 9; i++) c.push([d * 1.7, 56 + i * 9]); } // slanting across, then along the line
    else { for (let i = 0; i < 6; i++) for (const k of i ? [-1, 1] : [0]) c.push([k * i * 0.34, i * 7]); for (let i = 1; i < 6; i++) c.push([-1.7, 35 + i * 9], [1.7, 35 + i * 9]); }
    const s = e.s + T0, k = x ? 64 : 48; E.a = put(S, 'board', x, s + k, { solid: true, dir: x ? d : 2 }).id; E.k = put(S, 'cones', x, s, { list: c, down: {}, l: 140, fx: 'cones' }).id; E.b = stopper(S, x, s + (x ? 26 : 10)).id; if (x) put(S, 'truck', x, s + k + 24, { solid: true, hazard: true });
    put(S, 'sign', way(S).shoulder + 0.6, s - 150, { sign: 'works' }); put(S, 'sign', way(S).shoulder + 0.6, s - 60, { sign: 'lane', dir: x ? d : 2 });
  },
  tick(S, E, tt) {
    const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const g = gapTo(S, b);
    if (E.onset === null && g < Math.min(room(S, E, 1.5), S.look === 'fog' ? 80 : 230)) { if (mine(S, b)) live(S, E, b, byID(S, E.a)); else cancel(S); }
  },
};
