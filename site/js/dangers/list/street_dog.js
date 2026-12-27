// 路边的狗突然跑过街
import { add, byID, gapTo } from '../../sim/around.js';
import { range, rnd } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { street, way, midblock, freeze, room } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const street_dog = {
  id: 'street_dog', fits: street, env: ['city'], name: '路边的狗突然跑过街',
  tip: '街上的狗往往不止一只，也不怕车。看到狗在路边走动就先收油，直线刹车，不要为了躲它猛打方向撞上人或停着的车。',
  arm(S, E) {
    if (S.ego.v < 5.5) return false; const R = way(S), s = S.ego.s + range(S, 62, 85), near = S.actors.filter((a) => a.role === 'parked' && a.s > s - 8 && a.s - a.l / 2 < s + 1); if (midblock(s) < 16 || near.length && near.some((a) => a.s > s - 5)) return false;
    E.a = add(S, { kind: 'dog', x: R.verge, lane: 99, s, h: -0.3, u: 0.4, role: 'crosser' }).id; E.fake = rnd(S) < 0.25 && !S.tries.street_dog; E.u = range(S, 3, 5.5);
  },
  tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.onset === null) { if (d.x < way(S).verge - 0.5) d.u = 0; if (gapTo(S, d) > room(S, E)) return; if (E.fake || !inSight(S, d)) { d.h = 1.9; d.u = 1.5; return cancel(S); } d.h = -Math.PI / 2; d.u = E.u; E.x = S.ego.x; live(S, E, d); } else freeze(S, E, d, E.x + 0.2, 4); },
};
