// 超车时大货车压过来
import { gapTo, byID, shift } from '../../sim/around.js';
import { range } from '../../sim/random.js';
import { wantTruck, onRoad, scripted, fake, near } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const truck_drift = {
  // it starts to lean over while there is still room to fall back behind it
  id: 'truck_drift', patience: 14, sit: 1, env: ['hwy'], name: '超车时大货车压过来',
  tip: '货车侧面盲区很大，司机很可能看不到你。不要和货车并排行驶；它一晃就先减速退出，或者快速超过去。',
  stage: (S) => wantTruck(S, false, true),
  arm(S, E) {
    if (!onRoad(S)) return false; const c = S.actors.find((a) => { if (!a.big || a.script || a.lat || a.role !== 'traffic') return false; const dx = Math.abs(a.x - S.ego.x), cl = S.ego.v - a.u, g = gapTo(S, a); return dx > 2.6 && dx < 4.4 && cl > 1 && g > near(S, cl) + cl && g < near(S, cl) + 12 + cl * 3.5; });
    if (!c) return false; scripted(c); E.a = c.id; E.x = c.x; c.force = 0; c.wob = 0.32; E.fake = fake(S, E, 0.18); E.cue = range(S, 0.8, 1.4);
  },
  tick(S, E, tt) {
    const c = byID(S, E.a); if (!c) return cancel(S);
    if (E.onset === null) { const cl = S.ego.v - c.u, g = gapTo(S, c); if (tt < E.cue || g > near(S, cl) + cl * 0.6 + 4) { if (tt > 9) cancel(S); return; } c.wob = 0; if (E.fake || g < near(S, cl)) return cancel(S); const w = E.x; shift(c, S.ego.x + Math.sign(c.x - S.ego.x) * 0.95, range(S, 2.4, 3)); c.lane = w; E.t1 = tt; live(S, E, c); return; }
    const k = tt - E.t1; if ((k > 3.4 || (S.inp.horn && k > 0.4)) && !E.back) { E.back = 1; shift(c, E.x, 2.2); } if (k > 5.7 && c.script) { c.force = undefined; c.script = 0; }
  },
};
