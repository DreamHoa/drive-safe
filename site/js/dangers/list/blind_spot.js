// 前车变慢，旁边盲区里正好有车
import { laneOf, add, byID } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { rnd, pick, range, clamp } from '../../sim/random.js';
import { ENVS, CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { wide, wantLeader, plain, coax, follow, drop, scripted, steady } from '../kit/scene.js';

export const blind_spot = {
  id: 'blind_spot', fits: wide, sit: 1, env: ['hwy', 'city'], follow: 1, stage(S) { // whoever is beside or a little ahead in the next lane moves on, so that there is room for somebody to come up
    wantLeader(S); const e = S.ego; if (e.v > 8) for (const a of S.actors) if (plain(a) && !a.big && Math.abs(a.x - e.x) > 2.4 && Math.abs(a.x - e.x) < 4.6 && a.s > e.s - 4 && a.s < e.s + 75) coax(S, a, e.v + 7, 0.8);
  }, name: '前车变慢，旁边盲区里正好有车',
  tip: '刚才还在后视镜里的车突然不见了，它多半就在你旁边。前车变慢时先松油门，变道前一定要转头看一眼侧后方。',
  arm(S, E) {
    const e = S.ego, f = follow(S, 4.2, 1.1); if (!f || e.v < 8) return false; const ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)), far = S.env === 'hwy' ? 170 : 110; if (Math.abs(e.x - ls[i]) > 0.7) return false;
    for (const x of rnd(S) < 0.5 ? [ls[i - 1], ls[i + 1]] : [ls[i + 1], ls[i - 1]]) {
      if (x === undefined || S.actors.some((a) => a.solid && a.role !== 'parked' && a.role !== 'walker' && Math.abs(a.x - x) < 1.9 && a.s > e.s - 1 && a.s < e.s + 45)) continue;
      const back = S.actors.filter((a) => plain(a) && Math.abs(a.x - x) < 1 && a.s <= e.s - 1).sort((p, q) => q.s - p.s)[0]; if (back && back.big && e.s - back.s < 90) continue;
      const own = back && !back.big && e.s - back.s < 90; if (!own) drop(S, x, -far - 60, -90); const c = own ? back : add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 105, u: e.v + 7, role: 'traffic', T: 1, think: 9 }); scripted(c); c.v1 = c.v0 || e.v + 3; c.v0 = e.v + 9; c.pace = 99; E.b = c.id; E.fake = rnd(S) < 0.22 && !S.tries.blind_spot; E.wait = range(S, 0.8, 2.2); E.hard = range(S, 0.28, 0.4); return;
    }
    return false;
  },
  tick(S, E, tt) {
    const c = byID(S, E.b), e = S.ego; if (!c) return cancel(S); const back = e.s - c.s, end = () => { c.pace = 0; c.v0 = c.v1; }; if (c.pace) c.v0 = Math.max(5, e.v + (back > 10 ? clamp(back * 0.2, 2.5, 9) : clamp((back - 3.5) * 0.4, -1.5, 2.5)) + 0.7); // comes up quickly, then stays there
    if (E.onset === null) {
      if (Math.abs(c.x - e.x) > 4.9 || Math.abs(c.x - e.x) < 2.2) { end(); return cancel(S); } steady(S); if (back > 1.2 && back < 7.5 && Math.abs(c.u - e.v) < 2) E.t1 ??= tt; if (E.t1 === undefined && tt > 20) { end(); c.script = 0; return cancel(S); } if (E.t1 === undefined || tt - E.t1 < E.wait) return;
      if (E.fake || tt - E.t1 > 14) { end(); return cancel(S); } const f = follow(S, 2.9, 1.1); if (!f) { wantLeader(S); return; } E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; E.t2 = tt; live(S, E, f.a, c);
    } else {
      const a = byID(S, E.a), k = tt - E.t2; if (a && a.script && a.force < 0 && a.u < E.v0 * 0.55) a.force = 0; if (a && a.script && k > 5) { a.force = undefined; a.script = 0; }
      if (e.v < c.u - 1.5 || k > 6) end(); const dx = Math.abs(c.x - e.x); if (dx < 2.9 && back > -2 && !E.t3) E.t3 = tt; if (E.t3 && tt - E.t3 > 0.7) { c.horn = true; c.force = -5; if (tt - E.t3 > 2.2) { c.horn = false; c.force = undefined; c.script = 0; } } // hoots and brakes, a little late
    }
  },
};
