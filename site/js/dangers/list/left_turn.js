// 对向车抢行左转
import { add, byID, dirOf } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { CROSS } from '../../sim/road.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, way, fake, room } from '../kit/basic.js';
import { when, moveUp } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';

// Is somebody ahead of the player about to pass where the turning car comes across? It reaches the lane nearest the middle after
// 1 s, the next one after 1.5; lanes beyond the player's stay clear, because it stops in front of the player. Someone in the lane beside
// the player who still has room to stop is no reason to wait: they brake as well (heed in kit/cross.js).
const taken = (S, c) => S.actors.some((a) => { if (a === c || !['traffic', 'rider'].includes(a.role) || a.hidden || dirOf(a) < 0 || a.s < S.ego.s || a.x > S.ego.x + 2) return false; const d = c.s - 5 - a.s, r = a.l / 2 + 1.2; if (a.x < S.ego.x - 2 && (a.u * a.u) / 12 < d - r - 1.5 - a.u) return false; if (a.role === 'rider') return (d + r) / a.u > 1.2 && (d - r) / a.u < 2.6; return a.u < 0.8 ? Math.abs(d) < r + 1.5 : (d + r) / a.u > (a.x < c.x + 4 ? 0.8 : 1.4) && (d - r) / a.u < 5; });

export const left_turn = {
  id: 'left_turn', patience: 20, sit: 1, env: ['city'], name: '对向车抢行左转',
  tip: '绿灯不等于安全。过路口前收油备刹，看对向左转车的车轮：轮子一动，就当它会冲过来。',
  arm(S, E) { const hs = Math.ceil((S.ego.s + 95) / CROSS) * CROSS, d = hs - S.ego.s; if (!onRoad(S) || d > 160 || S.actors.some((a) => a.x === way(S).opp[0] && Math.abs(a.s - hs - 14) < 16)) return false; E.a = add(S, { kind: carKind(S), x: way(S).opp[0], lane: way(S).opp[0], s: hs + 9, h: Math.PI, ind: -1, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
  tick(S, E) {
    const c = byID(S, E.a); if (!c) return cancel(S); const D = c.s - 8 - S.ego.s - EGO.l / 2;
    if (E.onset === null) moveUp(S, c.s, (a) => a.x < S.ego.x + 1.9); // from both lanes, to be through the junction in time
    if (E.onset === null) {
      const R = room(S, E, 1.08), go = when(S, E, D, R, R / E.vary, () => !taken(S, c)); if (!go) return; // often just behind a car that goes first, as people do
      if (E.fake || go < 0) { E.a = null; c.role = 'traffic'; c.v0 = 11; c.T = 1.3; c.ind = 0; c.force = 0; c.u = 0; c.release = S.t + 4; c.script = 1; return cancel(S); }
      c.u = 1.8; c.a = 3.6; c.fx = 'left'; live(S, E, c); // from here on: moves/left.js
    }
  },
};
