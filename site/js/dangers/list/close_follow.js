// 后车紧贴时，前车刹车
import { chaser, laneOf, add, byID, gapBehind, laneFree, shift } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { range, rnd, pick } from '../../sim/random.js';
import { CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { wantLeader, press, follow, scripted, drop, steady } from '../kit/scene.js';

export const close_follow = {
  id: 'close_follow', sit: 1, env: ['hwy', 'rural'], follow: 1, stage(S) { wantLeader(S); press(S); }, name: '后车紧贴时，前车刹车',
  tip: '后面有车贴得很近，就松一点油门，把前面的车距拉大一倍。前车一减速就早刹、轻刹，给后车留出反应时间；有机会就变道让它先走。',
  arm(S, E) {
    const f = follow(S, S.env === 'rural' ? 6 : 4.5, 1.2), e = S.ego; if (!f || e.v < 11) return false; let c = chaser(S); if (c && (c.a.script || c.a.lat || c.gap < 3)) return false; c = c && c.gap < 95 ? c.a : null;
    if (!c) { const x = laneOf(S, e.x); drop(S, x, -260, -80); c = add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 100, u: e.v + 10, role: 'traffic', think: 9 }); }
    scripted(c); Object.assign(c, { close: true, T: 0.6, v0: Math.max(c.v0 || 0, e.v + 10), rt: range(S, 0.55, 0.8) }); if (S.env === 'rural') c.quick = true; /* takes the bends faster than others, or it would never catch up */ E.b = c.id; E.fake = rnd(S) < 0.2 && !S.tries.close_follow; E.wait = E.fake ? 1.5 : range(S, 1.5, 4); E.hard = range(S, 0.42, 0.64); E.to = range(S, 0.2, 0.5);
  },
  tick(S, E, tt) {
    const c = byID(S, E.b); if (!c) return cancel(S);
    if (E.onset === null) {
      const g = gapBehind(S, c), x = laneOf(S, S.ego.x); if (Math.abs(x - c.x) > 1.5 && !c.lat && (E.after || 0) < 3 && g > 5 && Math.abs(x - S.ego.x) < 1.2 && laneFree(S, c, x, 4, 5)) { E.after = (E.after || 0) + 1; c.ind = Math.sign(x - c.x); shift(c, x, 2.2); } else if (Math.abs(x - c.x) < 1) E.off = undefined; // stays on the bumper
      if (g < -3 || (Math.abs(x - c.x) > 1.5 && !c.lat && (E.after > 2 || g < 5 || S.t - (E.off ??= S.t) > 6))) { c.v0 = Math.max(12, c.u); return cancel(S); }
      steady(S); if (g < 8 + c.u * 0.6) E.t1 ??= tt; if (E.t1 === undefined && tt > 24) { c.v0 = Math.max(12, c.u); return cancel(S); } if (E.t1 === undefined || tt - E.t1 < E.wait) return; if (E.fake) return cancel(S);
      const f = follow(S, 2.9, 1.2); if (!f) wantLeader(S); if (!f || Math.abs(c.x - S.ego.x) > 1.5) { if (tt - E.t1 > 16) cancel(S); return; } E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; live(S, E, f.a);
    } else { const a = byID(S, E.a); if (a && a.script && a.u < E.v0 * E.to) { a.force = undefined; a.script = 0; } }
  },
};
