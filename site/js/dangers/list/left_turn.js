// 对向车抢行左转
import { add, byID, dirOf } from '../../sim/around.js';
import { EGO, KMH } from '../../sim/ego.js';
import { rnd } from '../../sim/random.js';
import { CROSS } from '../../sim/road.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, way, fake, room } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';
import { plain, coax } from '../kit/scene.js';

// Is somebody ahead of the player about to pass where the turning car comes across? It reaches the lane nearest the middle after
// 1 s, the next one after 1.5; lanes beyond the player's stay clear, because it stops in front of the player. Someone in the lane beside
// the player who still has room to stop is no reason to wait: they brake as well (heed in kit/cross.js).
const taken = (S, c) => S.actors.some((a) => { if (a === c || !['traffic', 'rider'].includes(a.role) || a.hidden || dirOf(a) < 0 || a.s < S.ego.s || a.x > S.ego.x + 2) return false; const d = c.s - 5 - a.s, r = a.l / 2 + 1.2; if (a.x < S.ego.x - 2 && (a.u * a.u) / 10 < d - r - 1.5 - a.u) return false; if (a.role === 'rider') return (d + r) / a.u > 1.2 && (d - r) / a.u < 2.6; return a.u < 0.8 ? Math.abs(d) < r + 1.5 : (d + r) / a.u > (a.x < c.x + 4 ? 0.8 : 1.4) && (d - r) / a.u < 5; });

// Going on after the stop: not into somebody passing on the right who can no longer brake.
const passing = (S, c) => S.actors.some((a) => { const d = c.s - a.s - a.l / 2 - 1.5; return a.role === 'traffic' && !a.hidden && dirOf(a) > 0 && a.x > c.x + 1.5 && d > -a.l - 3 && (d < 0.5 ? a.u > 0.5 : a.u * 1 + (a.u * a.u) / 9 > d); });

export const left_turn = {
  id: 'left_turn', patience: 20, sit: 1, env: ['city'], name: '对向车抢行左转',
  tip: '绿灯不等于安全。过路口前收油备刹，看对向左转车的车轮：轮子一动，就当它会冲过来。',
  arm(S, E) { const hs = Math.ceil((S.ego.s + 95) / CROSS) * CROSS, d = hs - S.ego.s; if (!onRoad(S) || d > 160 || S.actors.some((a) => a.x === way(S).opp[0] && Math.abs(a.s - hs - 14) < 16)) return false; E.a = add(S, { kind: carKind(S), x: way(S).opp[0], lane: way(S).opp[0], s: hs + 9, h: Math.PI, ind: -1, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
  tick(S, E) {
    const c = byID(S, E.a); if (!c) return cancel(S); const D = c.s - 8 - S.ego.s - EGO.l / 2;
    if (E.onset === null) for (const a of S.actors) if (plain(a) && a.s > S.ego.s && a.s < c.s && a.x < S.ego.x + 1.9) coax(S, a, Math.max(a.vk ?? a.v0, Math.min(S.ego.v + 4.5, way(S).limit * KMH * 1.2))); // the cars in front move on a little faster, to be through the junction in time
    const near = room(S, E, 1.08) / E.vary, now = D < near * E.vary;
    if (E.onset === null) { if (now || (!E.fake && D < near * 1.35)) { const cut = taken(S, c); if (!now && (cut || rnd(S) > 0.02)) return; if (cut && !E.fake && D > near * 0.96) return; /* sometimes a little early, or a little later: behind a car that goes first, as people do */
      if (E.fake || cut) { E.a = null; c.role = 'traffic'; c.v0 = 11; c.T = 1.3; c.ind = 0; c.force = 0; c.u = 0; c.release = S.t + 4; c.script = 1; return cancel(S); } c.u = 1.8; c.a = 3.6; live(S, E, c); } return; }
    const t = S.t - E.onset; if (c.u > 8 && !E.st) c.a = 0; c.yaw = t > 0.15 && c.h > Math.PI / 2 ? -c.u / 6.4 : 0; if (c.x > S.ego.x - Math.min(2.7, -way(S).opp[0] - 2) && !E.st) { E.st = 1; c.a = -9; E.stT = S.t; } if (E.st && S.t - E.stT > 2.5 && (E.off || S.t - E.stT > 7 || !passing(S, c))) { E.off = 1; c.a = c.u < 6 ? 2.5 : 0; }
  },
};
