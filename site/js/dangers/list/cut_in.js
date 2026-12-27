// 旁车突然加塞
import { gapTo, leader, dirOf, byID, shift, laneOf } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { range, rnd } from '../../sim/random.js';
import { nearest, ease, own, free, onRoad, scripted, fake } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const cut_in = {
  id: 'cut_in', patience: 14, fits: (R) => R.lanes.length > 1, sit: 1, env: ['hwy', 'city'], name: '旁车突然加塞',
  tip: '你比旁边车道快很多时，它随时可能被前面的慢车逼过来。超车前先收油，看它的转向灯和车头有没有往你这边偏。',
  stage(S) { const c = nearest(S, (a) => free(a) && Math.abs(a.x - S.ego.x) > 2.6 && Math.abs(a.x - S.ego.x) < 4.4 && gapTo(S, a) > 12); if (c && gapTo(S, c) < 160) ease(S, c, Math.max(S.cruise - 4, own(c) * 0.7), 3); },
  arm(S, E) {
    if (!onRoad(S)) return false; const v = S.ego.v, b = S.mu * G * 0.75;
    // room to answer it: a second of closing, plus slowing to its speed, plus a little
    const c = S.actors.find((a) => { if (a.role !== 'traffic' || a.script || a.lat || dirOf(a) < 0 || a.u < 5) return false; const dx = Math.abs(a.x - S.ego.x); if (dx < 2.6 || dx > 4.4) return false; const g = gapTo(S, a), cl = Math.max(0, v - a.u); return g > 3 + cl * 2.5 + (cl * cl) / (2 * b) && g < 20 + cl * 4.5 + (cl * cl) / (2 * b); });
    if (!c) return false; const f = leader(S); if (f && f.gap < gapTo(S, c) + c.l + 4) return false; scripted(c); E.a = c.id; E.cue = range(S, 0.7, 1.4); E.lamp = rnd(S) < 0.6; E.fake = fake(S, E, 0.18); E.soft = rnd(S) < 0.4; c.ind = E.lamp ? Math.sign(S.ego.x - c.x) : 0; c.force = 0;
  },
  tick(S, E, tt) {
    const c = byID(S, E.a); if (!c) return cancel(S);
    if (E.onset === null) { // it edges towards the line first
      c.wob = 0.3; if (S.inp.horn) E.fake = true; if (tt < E.cue) return; c.wob = 0; const g = gapTo(S, c), cl = Math.max(0, S.ego.v - c.u); const x = laneOf(S, S.ego.x), taken = S.actors.some((b) => { if (b === c || b.role !== 'traffic' || b.s < S.ego.s || Math.abs((b.lat ? b.lat.x1 : b.x) - x) > 1.6) return false; const d = b.s - c.s, r = (b.l + c.l) / 2 + 2, k = b.u - c.u; return d > 0 ? Math.min(d, d + k * 3) < r : Math.max(d, d + k * 2) > -r; }); if (E.fake || taken || g < 2 + cl * 1.3 + (cl * cl) / (2 * S.mu * G * 0.75)) return cancel(S);
      shift(c, x, range(S, 1.4, 2.1)); E.t1 = tt; live(S, E, c);
    } else { const k = tt - E.t1; if (k < 2.2) c.force = k > 0.8 && !E.soft ? -3 : 0; else if (c.script) { c.force = undefined; c.script = 0; c.ind = 0; } }
  },
};
