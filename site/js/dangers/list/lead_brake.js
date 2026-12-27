// 跟车时前车突然急刹
import { byID } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { rnd, range } from '../../sim/random.js';
import { findLeader, follow, scripted, fake } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const lead_brake = {
  id: 'lead_brake', patience: 14, sit: 1, env: ['hwy', 'city', 'rural'], follow: 1, name: '跟车时前车突然急刹',
  tip: '刹车灯一亮就松油门、踩刹车，同时看一眼后视镜：后面的车跟得近，就别刹得比需要的更狠。平时隔开 3 秒的车程，雨天再加长。',
  stage: findLeader,
  arm(S, E) { const f = follow(S, 3); if (!f) return false; const a = scripted(f.a); E.a = a.id; E.fake = fake(S, E, 0.18); E.cue = rnd(S) < 0.6 ? range(S, 0.7, 1.8) : 0; E.hard = range(S, 0.68, 1); E.full = rnd(S) < 0.25; },
  tick(S, E, tt) {
    const a = byID(S, E.a); if (!a) return cancel(S);
    if (E.onset === null) { // first a touch of the brakes, then the real thing
      if (tt < E.cue || (E.fake && tt < 1.2)) { a.force = tt < 0.35 ? -1.6 : 0; return; } if (E.fake) return cancel(S);
      a.force = -Math.min(9.2, S.mu * G * 0.96) * E.hard; E.t1 = tt; live(S, E, a);
    } else if (E.full ? tt - E.t1 > 4.2 : a.u < E.v0 * 0.42) { a.force = undefined; a.script = 0; }
  },
};
