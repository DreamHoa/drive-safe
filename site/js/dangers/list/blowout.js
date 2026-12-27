// 前面或旁边的车爆胎
import { gapTo, byID, shift } from '../../sim/around.js';
import { range, rnd } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { scripted, plain, berth, slack, way } from '../kit/scene.js';

export const blowout = {
  id: 'blowout', sit: 1, env: ['hwy'], name: '前面或旁边的车爆胎',
  tip: '车身开始晃、轮子冒烟，就离它远一点，不要和它并排。爆胎的车会突然偏向一侧，先松油门拉开距离，再看旁边。',
  arm(S, E) {
    const e = S.ego; if (e.v < 14) return false; const l = S.actors.filter((a) => { if (!plain(a) || a.x < -1 || a.u < 14 || Math.abs(a.x - e.x) > 4.4) return false; const g = gapTo(S, a), cl = Math.max(0, e.v - a.u); return g > berth(S, a) + cl * 1.5 + 4 && g < 45 + cl * 4 && (Math.abs(a.x - e.x) > 2 || slack(S, a) > 1.2); }).sort((p, q) => (q.big ? 1 : 0) - (p.big ? 1 : 0)); if (!l[0]) return false;
    const c = scripted(l[0]); c.force = 0; c.wob = 0.16; E.c = c.id; E.x = c.x; E.w = c.x > 1 ? -1 : 1; E.cue = range(S, 1.5, 2.8); E.fake = rnd(S) < 0.2; E.f = put(S, 'smoke', c.x, c.s, { fx: 'on', on: c.id, ds: -c.l / 2 + 1.1, dx: E.w * (c.w / 2 - 0.15), size: 0.45 }).id; later(S, c, [40, free]);
  },
  tick(S, E, tt) {
    const c = byID(S, E.c), f = byID(S, E.f), e = S.ego; if (!c) return cancel(S); if (E.onset !== null || tt < E.cue) return; c.wob = 0;
    const same = Math.abs(c.x - e.x) < 2; if (E.fake || gapTo(S, c) < berth(S, c, 1.5) || (!same && Math.abs(c.x - e.x) > 4.8)) { if (f) f.leave = S.t + 1; Object.assign(c, { v0: 19, hazard: false }); later(S, c, [0, free]); return cancel(S); } // it was only a hot brake
    c.force = -(same ? 4.4 : 3) * Math.min(1, S.mu + 0.1); if (f) { f.size = 1.5; f.burst = 1; f.leave = S.t + 2.2; } const side = same ? E.w : Math.sign(e.x - c.x); shift(c, E.x + side * (same ? 0.75 : 1.25), 0.95);
    for (let i = 0; i < 6; i++) put(S, 'rubber', c.x + E.w * (c.w / 2), c.s - c.l / 2 + 1, { y: 0.5, u: c.u * range(S, 0.55, 0.9), slide: 7, spin: 0, vx: range(S, -3, 3), vy: range(S, 0.5, 3.2), size: range(S, 0.6, 1.4), role: 'debris', leave: S.t + 25 });
    if (E.x > 1) later(S, c, [1.5, { hazard: true, force: -2 }, [E.x + 0.1, 1.2]], [2.9, { force: c.u < 16 ? -0.3 : -1 }, [way(S).shoulder - 0.15, 3.2]], [6.3, { role: 'shoulder', force: undefined, a: -3, brake: true }]); else later(S, c, [1.5, { hazard: true }, [E.x, 1.3]], [3.4, { ...free, v0: 13, big: true }]);
    live(S, E, c);
  },
};
