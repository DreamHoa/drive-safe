// 绿灯变黄，前车突然停下
import { byID } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { CROSS } from '../../sim/road.js';
import { follow } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { wantLeader, way, scripted } from '../kit/scene.js';

export const amber_stop = {
  id: 'amber_stop', sit: 1, env: ['city'], stage: wantLeader, follow: 1, name: '绿灯变黄，前车突然停下',
  tip: '绿灯已经亮了很久或者开始闪，就松开油门，把脚放在刹车上。别指望前车会冲过去，它一停你也得停得下来。',
  arm(S, E) {
    const slow = way(S).limit < 60, f = follow(S, slow ? 4.8 : 3.6, 1); /* where everybody does 30, the car in front is further off in seconds and a junction takes longer to come */ if (!f || f.a.x < way(S).mid) return false; const hs = Math.ceil((f.a.s + 60) / CROSS) * CROSS, D = hs - 14.1 - f.a.s - f.a.l / 2; if (D > (slow ? 210 : 135) || D < f.a.u * 4.4 || S.actors.some((a) => a.kind === 'signal' && a.s >= hs)) return false;
    E.a = scripted(f.a).id; E.fake = rnd(S) < 0.2; E.k = range(S, 3.9, 5.6) * Math.min(1, S.mu + 0.12); E.lag = range(S, 0.3, 0.6); E.g = put(S, 'signal', 0, hs, { fx: 'signal', st: 0, blink: 0, t0: Infinity, dur: 10, lines: [...way(S).lanes.map((q) => [q, 1]).reverse(), ...way(S).opp.map((q) => [q, -1])].map((at) => ({ at })) }).id;
  },
  tick(S, E, tt) {
    const a = byID(S, E.a), g = byID(S, E.g); if (!a || !g) return cancel(S); const D = g.s - 14.1 - a.s - a.l / 2 - 1.1, need = (a.u * a.u) / (2 * Math.max(D, 0.3)), off = () => { g.t0 = -1e9; g.fx = undefined; g.st = g.blink = 0; };
    if (E.onset === null) {
      if (Math.abs(a.x - S.ego.x) > 1.9) { off(); return cancel(S); } if (E.fake && need > E.k * 0.6) { off(); return cancel(S); } g.blink = need > E.k * 0.52 && !E.fake ? 1 : 0; if (a.u < Math.min(6, way(S).limit / 10)) { off(); return cancel(S); }
      if (need < E.k) return; g.t0 = S.t; E.t1 = tt; live(S, E, a); return;
    }
    if (tt - E.t1 < E.lag) return; if (a.script) { a.force = -need * 1.02; if (a.u < 0.4) { a.force = undefined; a.script = 0; } } if (g.st === 1) E.calm = Math.min(E.calm, 0.5);
  },
};
