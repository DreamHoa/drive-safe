// 对向车抢行左转
import { add, byID } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { CROSS } from '../../sim/road.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, way, fake, room } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';
import { busy } from '../kit/scene.js';

export const left_turn = {
  id: 'left_turn', patience: 14, sit: 1, env: ['city'], name: '对向车抢行左转',
  tip: '绿灯不等于安全。过路口前收油备刹，看对向左转车的车轮：轮子一动，就当它会冲过来。',
  arm(S, E) { const hs = Math.ceil((S.ego.s + 95) / CROSS) * CROSS, d = hs - S.ego.s; if (!onRoad(S) || d > 160 || S.actors.some((a) => a.x === way(S).opp[0] && Math.abs(a.s - hs - 14) < 16)) return false; E.a = add(S, { kind: carKind(S), x: way(S).opp[0], lane: way(S).opp[0], s: hs + 9, h: Math.PI, ind: -1, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
  tick(S, E) {
    const c = byID(S, E.a); if (!c) return cancel(S); const D = c.s - 8 - S.ego.s - EGO.l / 2;
    if (E.onset === null) { if (D < room(S, E, 1.08)) { if (E.fake || busy(S, c.s - 5, [0.8, 5], null)) { E.a = null; c.role = 'traffic'; c.v0 = 11; c.T = 1.3; c.ind = 0; c.force = 0; c.u = 0; c.release = S.t + 4; c.script = 1; return cancel(S); } c.u = 1.8; c.a = 3.6; live(S, E, c); } return; }
    const t = S.t - E.onset; if (c.u > 8 && !E.st) c.a = 0; c.yaw = t > 0.15 && c.h > Math.PI / 2 ? -c.u / 6.4 : 0; if (c.x > S.ego.x - Math.min(2.7, -way(S).opp[0] - 2) && !E.st) { E.st = 1; c.a = -9; E.stT = S.t; } if (E.st && S.t - E.stT > 2.5) { c.a = c.u < 6 ? 2.5 : 0; }
  },
};
