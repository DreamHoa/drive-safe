// 电动车突然横穿
import { add, gapTo, byID } from '../../sim/around.js';
import { range } from '../../sim/random.js';
import { seen } from '../../sim/rules.js';
import { way, onRoad, fake, room, startle } from '../kit/basic.js';
import { clash, when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';

export const scooter = {
  id: 'scooter', patience: 14, sit: 1, env: ['city'], name: '电动车突然横穿',
  tip: '超越电动车前先减速，左右至少留 1 米以上。骑车人回头、减速或车身一歪，都是要拐弯的信号。',
  stage(S) { if (!S.actors.some((a) => a.rider && gapTo(S, a) > 40 && gapTo(S, a) < 200)) add(S, { kind: 'scooter', x: way(S).rider, lane: 99, s: S.ego.s + seen(S) + 10, u: range(S, 4.6, 6), role: 'rider', rider: 1 }); },
  arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const cl = S.ego.v - a.u, g = gapTo(S, a); return a.rider && !a.script && cl > 1.5 && g > room(S, E) - 6 + cl * 1.2 && g < room(S, E) + cl * 2 + 25 && a.x > S.ego.x; }); if (!c) return false; c.script = 1; c.wob = 0.35; c.a = -0.8; E.a = c.id; E.fake = fake(S, E, 0.2); },
  tick(S, E) {
    const c = byID(S, E.a); if (!c) return cancel(S);
    if (E.onset === null) { if (c.u < 4) c.a = 0; const R = room(S, E), go = when(S, E, gapTo(S, c), R, R / E.vary, () => !clash(S, c.s + 3, c.x - 0.6, 3, -1)); if (!go) return; c.wob = 0; c.a = 0; if (E.fake || go < 0) { c.script = 0; return cancel(S); } c.yaw = -2.4; E.x = S.ego.x; live(S, E, c); return; }
    if (c.h < -1.15) c.yaw = 0; startle(S, E, c, E.x + 0.4, 4);
  },
};
