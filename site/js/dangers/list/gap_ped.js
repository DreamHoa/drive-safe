// 停着的车之间走出行人
import { add, byID, gapTo } from '../../sim/around.js';
import { KMH } from '../../sim/ego.js';
import { range, rnd } from '../../sim/random.js';
import { when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { later } from '../kit/put.js';
import { street, way, room, parkedAt, midblock, freeze, busy, moveOn } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const gap_ped = {
  id: 'gap_ped', fits: street, env: ['city'], clear: 1, stage: moveOn, name: '停着的车之间走出行人',
  tip: '两辆停着的车之间随时会有人走出来。看车底下的脚、车顶上的头，靠近时先把速度降到 30 以下，离停车一侧留出一个车门的宽度。',
  arm(S, E) {
    if (S.ego.v < 5.5) return false; const R = way(S), u = range(S, 1.5, 2.6), wait = (R.verge - R.park.x + 0.9) / u, fast = R.limit * KMH, far = room(S, E) + Math.max(S.ego.v, fast * 0.9) * wait, c = parkedAt(S, far + 4, far + 75, (a) => a.l > 3.8 && (gapTo(S, a) > 80 || !inSight(S, { ...a, w: 0.5, l: 0.5, x: R.verge, s: a.s + a.l / 2 + 0.75 })) /* nobody turns up in plain view */ && midblock(a.s) > 22 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s - b.l / 2 < a.s + a.l / 2 + 1.4)); if (!c) return false;
    E.a = add(S, { kind: 'person', x: R.verge, lane: 99, s: c.s + c.l / 2 + 0.75, h: -Math.PI / 2, role: 'crosser' }).id; E.u = u; E.wait = wait; E.fake = rnd(S) < 0.25 && !S.tries.gap_ped;
  },
  tick(S, E) {
    const p = byID(S, E.a), edge = way(S).park.x - 0.9; if (!p) return cancel(S); if (!E.go) { const R = room(S, E), go = when(S, E, gapTo(S, p) - S.ego.v * (E.wait + 0.4) - 1, R, R / E.vary, () => !busy(S, p.s, [E.wait - 0.5, E.wait + 5], null)); /* lets that car go first */ if (go < 0) return cancel(S); if (go) { E.go = 1; p.u = E.u; E.x = S.ego.x; } return; }
    if (E.onset === null && p.x < edge) { const hid = !inSight(S, p); /* still behind a parked car, in a bend: counts from when it can be seen */ if (hid && !E.fake && p.x > E.x + 0.25 && gapTo(S, p) > (room(S, E) / E.vary) * 0.92) return; if (E.fake || hid) { p.u = 0; p.scared = true; later(S, p, [1.2, { scared: false, h: Math.PI / 2, u: 1.2 }], [1.2 + (way(S).verge - p.x) / 1.2, { u: 0 }]); return cancel(S); } /* has seen the car: waits, then goes back to the pavement */ live(S, E, p); } if (E.onset !== null) freeze(S, E, p, E.x + 0.25, 2);
  },
};
