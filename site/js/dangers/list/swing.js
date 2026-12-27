// 对向车绕开路边停车，压到你这边
import { leader, add, dirOf, byID, gapTo, shift } from '../../sim/around.js';
import { range, rnd, pick, clamp } from '../../sim/random.js';
import { seen, SIZE, CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { later, free } from '../kit/put.js';
import { street, moveOn, way, midblock } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const swing = {
  id: 'swing', fits: street, clear: 1, env: ['city'], stage: moveOn, name: '对向车绕开路边停车，压到你这边',
  tip: '对面路边停着车，来车多半会借你的道绕过去。提前松油门、往右让出半米，等它回到自己那边再走，不要抢着同时过。',
  arm(S, E) {
    const e = S.ego, R = way(S), f = leader(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 70) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; // whoever is close ahead would be in the other one's way
    S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + D - 25)); S.hold = { all: 1 }; const u = range(S, 8, 10.5), kind = rnd(S) < 0.35 ? 'truck' : pick(S, [SIZE.jeepney ? 'jeepney' : 'mpv', 'mpv', 'suv']), w = SIZE[kind][1];
    const b = add(S, { kind, x: R.minX + w / 2 + 0.05, lane: 99, s, h: Math.PI, hazard: rnd(S) < 0.6, role: 'static', fx: 'lorry' }); E.b = b.id; E.to = Math.max(R.mid, b.x + w / 2 + 1.25);
    E.a = add(S, { kind: pick(S, CARS), x: R.opp[0], lane: R.opp[0], s: s + 16 + u * ((D - 60) / e.v), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9, blind: b.id }).id;
  },
  tick(S, E, tt) {
    const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s - (c.l + b.l) / 2, go = (t = 1.4) => later(S, c, [t, { ...free, blind: undefined }]), off = () => { b.leave = S.t + 2; go(0); cancel(S); }; // off: the parked one drives on, the other just follows it
    if (E.onset === null) {
      if (g < 6) return off(); c.v0 = clamp((d - 6) / Math.max((g - 70) / Math.max(e.v, 3), 0.6), 3, 11); if (d > Math.max(7, c.u * 1.3 + 0.5)) return; /* out far enough before it reaches the parked one */ const f = leader(S), T = (c.s - e.s - 5) / (e.v + 9);
      if (T < 2.8 || !inSight(S, c) || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) { c.force = c.u > 0 ? -5 : 0; if (T < 2.8 || g < 20) off(); return; }
      if (T > 6.5) { c.force = c.u > 2 ? -3 : 0; return; } c.force = c.u < 8 ? 1.6 : 0; shift(c, E.to, 1.5); c.fx = 'dodge'; c.by = b.id; live(S, E, c, b); return;
    }
    if (c.force !== undefined && (c.u > 9 || S.t - E.onset > 1.3)) c.force = undefined; if (c.fx && gapTo(S, c) > 0) E.calm = 0; // not over while it is still on this side
  },
};
