// 刚超过的自行车又从右侧上来
import { leader, byID } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { range, rnd } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { wantLeader, way, follow, scripted, steady } from '../kit/scene.js';

export const bike_side = {
  id: 'bike_side', fits: (R) => R.width > 3.1, sit: 1, env: ['city'], stage: wantLeader, name: '刚超过的自行车又从右侧上来',
  tip: '刚超过的自行车并没有消失。前面一慢下来，它就会从右边追上来；减速、靠右之前先看右后视镜，再转头确认一眼。',
  arm(S, E) {
    const e = S.ego, f = leader(S); if (e.v < 7 || Math.abs(e.x) > 0.8 || !f || f.a.role !== 'traffic' || f.head > 6 || f.a.lat) return false; const old = S.actors.find((a) => ['scooter', 'bicycle'].includes(a.kind) && !a.script && a.x > 1.2 && a.s > e.s - 12 && a.s < e.s + 60);
    if (old) E.b = old.id; else { if (S.actors.some((a) => a.x > 1 && a.x < 2.2 && a.s > e.s && a.s < e.s + 170 && a.role === 'rider')) return false; E.b = put(S, 'bicycle', way(S).rider + 0.05, e.s + 85, { role: 'rider', solid: true, u: 5 }).id; } const b = byID(S, E.b); b.script = 1; b.fx = 'ride'; b.v0 = range(S, 5.2, 6.4); b.keep = 1; b.lo = way(S).rider - 0.04; b.hi = way(S).rider + 0.16; E.fake = rnd(S) < 0.2; E.at = range(S, 3, 9);
  },
  tick(S, E, tt) {
    const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const back = e.s - b.s;
    if (E.onset === null) {
      if (Math.abs(e.x) > 1.6 || back > 26 || tt > 34) return cancel(S); if (back < E.at) { steady(S); return; } if (E.fake) return cancel(S); const f = follow(S, 6, 1.1); if (!f) return; const c = scripted(f.a); E.c = c.id; c.ind = -1; c.force = -S.mu * G * range(S, 0.3, 0.42);
      const k = c.u / -c.force; later(S, c, [k * 0.8, { force: -1.5 }, [-0.45, 1.6]], [k + 5, { force: 1.2, ind: 0 }, [0, 2]], [k + 7.5, free]); E.t1 = tt; live(S, E, c, b); return;
    }
    if (back > -4 && back < 25 && tt - E.t1 < 10) E.calm = Math.min(E.calm, 0.3); // not over until the bicycle has gone by
  },
};
