// 前车突然变道，前前车正在急刹
import { ahead, freeSide, byID, shift, gapTo } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { rnd, range } from '../../sim/random.js';
import { findLeader, free, ease, own, roomBeside, follow, slack, scripted, inLane } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const cutout_brake = {
  id: 'cutout_brake', patience: 14, fits: (R) => R.lanes.length > 1, sit: 1, env: ['hwy', 'city'], follow: 1, name: '前车突然变道，前前车正在急刹',
  tip: '前车突然变道，往往是它看到了你看不到的危险。看见它猛打方向，先刹车，不要等看清了再动。',
  stage(S) { const f = findLeader(S), n = f && ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && free(n.a) && n.g > 75) ease(S, n.a, Math.max(S.cruise - 6, own(n.a) * 0.65), 3);
    if (f) roomBeside(S, f.a); },
  arm(S, E) {
    const f = follow(S, 3); if (!f) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (!n || n.a.role !== 'traffic' || n.a.script || n.g > 135 || slack(S, n.a) < 1.4) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
    E.a = scripted(f.a).id; E.b = scripted(n.a).id; E.x = x; E.lo = rnd(S) < 0.6 ? n.a.u * range(S, 0.2, 0.4) : -1; f.a.blind = n.a.id; n.a.force = -Math.min(9, S.mu * G * 0.96);
  },
  tick(S, E) {
    const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S);
    if (E.onset === null) { const g = b.s - a.s - (a.l + b.l) / 2, c = a.u - b.u, m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s) return cancel(S); a.force = 0; // someone moved in between: nothing hidden any more
      if (slack(S, b) < 1.25 || g / Math.max(c, 0.1) < 0.95 || g < 8) { a.force = undefined; shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.1); a.sharp = 1; if (inLane(S, a) && gapTo(S, a) < S.ego.v * 3.2) live(S, E, b); else cancel(S); } }
    if (b.force < 0 && b.u < E.lo) b.force = 0; if (E.onset !== null && b.force === 0 && S.t - E.onset > 2.5) { b.force = undefined; b.script = 0; }
  },
};
