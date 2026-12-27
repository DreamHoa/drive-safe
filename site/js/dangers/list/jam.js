// 前方突然堵死
import { add, leader, byID, gapTo } from '../../sim/around.js';
import { range, rnd } from '../../sim/random.js';
import { ENVS, carKind } from '../../sim/rules.js';
import { room } from '../kit/basic.js';
import { live, cancel } from '../kit/live.js';

export const jam = {
  id: 'jam', patience: 14, clear: 1, env: ['hwy'], name: '前方突然堵死',
  tip: '高速上最危险的就是车流尾部。看到前面成片的刹车灯，马上减速并打开双闪，同时盯住后视镜，提醒后车。',
  arm(S, E) {
    if (S.ego.v < 15) return false; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && a.s > S.ego.s + 270)); S.hold = { all: 1 }; E.ids = [];
    for (const x of ENVS.hwy.lanes) { let s = S.ego.s + 368 + range(S, 0, 14); const u = range(S, 2, 5); for (let i = 0; i < 2; i++) { const a = add(S, { kind: x > 0 && rnd(S) < 0.5 ? 'truck' : carKind(S), x, lane: x, s, u, v0: 31, T: 1.2, role: 'traffic', force: 0, brake: true, script: 1, hazard: i === 0 && rnd(S) < 0.5, think: 1 }); E.ids.push(a.id); a.s += a.l / 2; s = a.s + a.l / 2 + range(S, 2.8, 6); } }
  },
  tick(S, E, tt) {
    const as = E.ids.map((i) => byID(S, i)).filter(Boolean), f = leader(S), mine = f && (as.includes(f.a) || f.a.a < -2.2) ? f.a : null; for (const a of as) if (a.force === 0) a.brake = true;
    if (E.onset === null) { if (mine && (gapTo(S, mine) < room(S, E, 1.2) || (!as.includes(mine) && mine.u < S.ego.v - 3))) live(S, E, mine); else if (tt > 40) { go(); cancel(S); } } else if (S.t - E.onset > 3.2 || S.ego.v < 12) go();
    function go() { for (const a of as) { a.force = undefined; a.script = 0; a.hazard = false; } }
  },
};
