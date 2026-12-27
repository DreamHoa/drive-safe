// 弯道后面停着车或慢车
import { leader, add, byID, gapTo } from '../../sim/around.js';
import { rnd, pick, range } from '../../sim/random.js';
import { CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { moveOn, emptied, way, until, wake, roundIt, mine } from '../kit/scene.js';
import { blind, shows, reveal, inSight } from '../kit/sight.js';

export const bend_stop = {
  id: 'bend_stop', fits: (R) => R.lanes.length === 1, clear: 1, env: ['rural', 'city'], stage: moveOn, name: '弯道后面停着车或慢车',
  tip: '弯后看不见的地方，就当那里停着一辆车。进弯前先减到看得见的距离内刹得住的速度，弯里只收油、不加速。',
  arm(S, E) {
    const e = S.ego, f = leader(S), slow = rnd(S) < 0.4, lit = rnd(S) < 0.5; if (e.v < 6 || (f && f.gap < 75)) return false; const d = blind(S, 0.4, 95, 290, shows(S, 1)); if (!d || (!emptied(S, 75) && slow)) return false; S.hold = { x: 0 };
    const cn = S.country === 'cn', kind = slow ? (cn && S.env === 'rural' && rnd(S) < 0.5 ? 'tractor' : 'tricycle') : pick(S, ['truck', 'tricycle', ...CARS.slice(0, 4)]), u = slow ? range(S, 2.2, 4) : 0;
    E.a = add(S, { kind, x: slow ? 0.15 : range(S, 0.2, 0.7), lane: slow ? 0 : 99, s: e.s + d, v0: u, T: 1.6, big: true, hazard: !slow && lit, role: 'static', script: slow ? 1 : 0, think: 9, fx: slow ? 'aside' : 'lorry', ax: way(S).shoulder ?? way(S).park.x }).id; if (!slow) S.actors = S.actors.filter((a) => !(a.role === 'parked' && Math.abs(a.s - e.s - d) < 13)); /* not among parked cars, out of sight anyway */ E.slow = slow; E.D = reveal(S, e.s + d, 0); if (slow) E.nap = E.D;
  },
  tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); wake(S, E, a); if (!E.slow) roundIt(S, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < Math.min(shows(S, S.look !== 'fog' || a.hazard), E.D + 12) && inSight(S, a)) /* a glimpse from far across the bend does not count */ { if (mine(S, a, 2.4)) live(S, E, a); else cancel(S); } else if (tt > 45 || g < 0) cancel(S); },
};
