// 横向车辆闯红灯
import { add, byID } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { range } from '../../sim/random.js';
import { CROSS, sight } from '../../sim/road.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, fake, way } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const red_runner = {
  id: 'red_runner', patience: 14, sit: 1, env: ['city'], name: '横向车辆闯红灯',
  tip: '绿灯过路口也要左右各扫一眼，尤其是视线被楼房或大车挡住时。看不清，就先降速。',
  arm(S, E) {
    const hs = Math.ceil((S.ego.s + 25) / CROSS) * CROSS, D = hs + 1.4 - S.ego.s - EGO.l / 2, T = D / Math.max(S.ego.v, 1); if (!onRoad(S) || T < 3.9 || T > 5.4) return false; // drives in along the side street, hidden by the corner building until late
    const tight = S.country === 'ph', u = tight ? range(S, 2.6, 3.4) : range(S, 6, 7.8); // houses right at the corner: it creeps out, or nobody could stop
    E.a = add(S, { kind: carKind(S), x: S.ego.x + u * (T + 0.05), lane: 99, s: hs + 2.4, h: -Math.PI / 2, u, role: 'crosser' }).id; E.hs = hs; E.fake = fake(S, E, 0.25);
  },
  tick(S, E) {
    const a = byID(S, E.a); if (!a) return cancel(S); const d = E.hs - 10 - S.ego.s, tight = S.country === 'ph'; // past the corner?
    if (E.fake && a.x < (tight ? way(S).verge + 2.2 : 11) + (a.u * a.u) / 14 && a.u > 0) a.a = -7;
    if (E.onset === null) { if (tight ? sight(S, a.s - a.w / 2, a.x - a.l / 2) : d < 5 || a.x < 11.5 + (11.5 * 14) / Math.max(d - 5, 1)) { if (E.fake) { if (a.u < 0.5) cancel(S); return; } live(S, E, a); } }
  },
};
