// 路边的狗突然跑过街
import { add, byID, gapTo } from '../../sim/around.js';
import { range, rnd } from '../../sim/random.js';
import { when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { street, way, midblock, freeze, room, busy, moveOn } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const street_dog = {
  id: 'street_dog', fits: street, env: ['city'], clear: 1, stage: moveOn, name: '路边的狗突然跑过街',
  tip: '街上的狗往往不止一只，也不怕车。看到狗在路边走动就先收油，直线刹车，不要为了躲它猛打方向撞上人或停着的车。',
  arm(S, E) {
    if (S.ego.v < 5.5) return false; const R = way(S), clear = (s) => midblock(s) > 16 && !S.actors.some((a) => (a.role === 'parked' || a.x > 1.2) && a.role !== 'walker' && Math.abs(a.s - s - 1) < a.l / 2 + 2); let s = S.ego.s + range(S, 84, 92); for (let k = 0; k < 8 && !clear(s); k++) s += 2; if (!clear(s)) return false; // between two parked cars, with room to run
    E.a = add(S, { kind: 'dog', x: R.verge, lane: 99, s, h: -0.3, u: 0.4, role: 'crosser' }).id; E.fake = rnd(S) < 0.25 && !S.tries.street_dog; E.u = range(S, 3, 5.5);
  },
  tick(S, E) {
    const d = byID(S, E.a); if (!d) return cancel(S); if (E.go && E.onset === null) { if (inSight(S, d) || d.x < E.x + 0.4) live(S, E, d); else return; } // out between the parked cars: it counts from when it can be seen
    if (E.onset === null) { if (d.x < way(S).verge - 0.5) d.u = 0; const R = room(S, E), go = when(S, E, gapTo(S, d) - (inSight(S, d) ? 0 : (S.ego.v * 2) / E.u), R, R / E.vary, () => !busy(S, d.s, [0.35, 5], null)); if (!go) return; if (E.fake || go < 0) { d.h = 1.9; d.u = 1.5; return cancel(S); } d.h = -Math.PI / 2; d.u = E.u; E.x = S.ego.x; E.go = 1; } else freeze(S, E, d, E.x + 0.2, 4);
  },
};
