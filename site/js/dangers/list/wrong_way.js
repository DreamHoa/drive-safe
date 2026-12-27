// 有车逆行迎面冲来
import { laneOf, add, byID, gapTo, shift, laneFree, me } from '../../sim/around.js';
import { fastKind, ENVS } from '../../sim/rules.js';
import { clearLane, inLane, way } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const wrong_way = {
  id: 'wrong_way', patience: 14, clear: 1, env: ['hwy'], name: '有车逆行迎面冲来',
  tip: '远处的车灯不动、越来越大，就是冲你来的。边减速边让到旁边没车的车道。双方速度相加，120 对 80 就等于每秒接近 55 米。',
  arm(S, E) { const x = laneOf(S, S.ego.x); if (S.ego.v < 15 || !clearLane(S, x, 480)) return false; const a = add(S, { kind: fastKind(S), x, lane: x, s: S.ego.s + 430, u: 21, h: Math.PI, role: 'crosser' }); E.a = a.id; S.hold = { x }; },
  tick(S, E) {
    const a = byID(S, E.a); if (!a) return cancel(S); const g = gapTo(S, a), T = g / (S.ego.v + a.u); a.flash = T < 5;
    if (E.onset === null && T < 3.6) { if (inLane(S, a)) live(S, E, a); else { a.ghost = 1; return cancel(S); } }
    if (E.onset !== null) { a.ghost = 1; const l = ENVS.hwy.lanes, i = l.indexOf(laneOf(S, S.ego.x)); if (T < 2 && !a.lat && inLane(S, a) && ![i - 1, i + 1].some((q) => l[q] !== undefined && laneFree(S, me(S), l[q], 4, 2))) shift(a, way(S).shoulder, 1.6); } // nowhere to go: the other driver takes the shoulder
  },
};
