// 路边车突然起步并线
import { gapTo, byID, shift } from '../../sim/around.js';
import { rnd } from '../../sim/random.js';
import { onRoad, nearest, fake, room } from '../kit/basic.js';
import { when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { inSight } from '../kit/sight.js';

export const pull_out = {
  id: 'pull_out', patience: 14, env: ['city'], name: '路边车突然起步并线',
  tip: '留意路边车的转向灯、尾灯和转动的前轮。它没看到你的概率很高，先减速，必要时鸣笛。',
  arm(S, E) { if (!onRoad(S) || S.ego.x < -1.6) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && gapTo(S, a) > room(S, E) + S.ego.v && gapTo(S, a) < room(S, E) + S.ego.v + 60 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s < a.s + 11)); if (!c) return false; E.a = c.id; c.ind = -1; E.lamp = rnd(S) < 0.7; E.fake = fake(S, E, 0.25); if (!E.lamp) { c.ind = 0; c.brake = true; } },
  tick(S, E, tt) {
    const c = byID(S, E.a); if (!c) return cancel(S);
    if (E.go && E.onset === null) { if (inSight(S, c) || c.x < 1.6) live(S, E, c); return; }
    if (E.onset === null) { const R = room(S, E, 0.8), go = when(S, E, gapTo(S, c) - (inSight(S, c) ? 0 : S.ego.v * 0.5), R, R / E.vary, () => S.ego.x > -1.6 && !S.actors.some((a) => a !== c && a.role === 'traffic' && a.s > S.ego.s && Math.abs(a.x) < 1.9 && a.s - c.s < (a.l + c.l) / 2 + 5 && c.s - a.s < 9 + a.u * 2.5)); if (!go) return; if (E.fake || go < 0) { c.brake = false; return cancel(S); } Object.assign(c, { role: 'traffic', v0: 12, T: 1.2, u: 1, force: 1.8, ind: -1, script: 1, think: 3 }); shift(c, 0, 2.1); E.t1 = tt; E.go = 1; return; } // counts from when it shows beside the cars parked behind it
    if (tt - E.t1 > 3.5 && c.script) { c.force = undefined; c.script = 0; }
  },
};
