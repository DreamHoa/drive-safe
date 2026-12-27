// 前面有慢吞吞的农用车
import { leader, add, byID, gapTo } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { moveOn, drop, way, wake } from '../kit/scene.js';
import { blind, shows, reveal, inSight } from '../kit/sight.js';

export const slow_farm = {
  id: 'slow_farm', clear: 1, env: ['rural'], stage: moveOn, name: '前面有慢吞吞的农用车',
  tip: '路上有泥、有慢行标志，前面多半有拖拉机。它只有二十来公里的时速，看起来不远，其实接近得很快。先降到它的速度，等视线好、对向没车再超。',
  arm(S, E) {
    const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 55) || S.actors.some((a) => a.kind === 'tractor')) return false; const m = blind(S, 0.15, 235, 370, shows(S, 1), 50); if (!m && rnd(S) < 0.985) return false; drop(S, 0, 140); S.hold = { x: 0 }; const u = range(S, 4.2, 6), D = m || 245; if (m) E.nap = reveal(S, e.s + m, 0); // behind the next bend; on a long straight stretch without one
    E.a = add(S, { kind: 'tractor', x: 0.15, lane: 0, s: e.s + D, u: m ? 0 : u, v0: u, T: 1.6, big: true, role: m ? 'static' : 'traffic', script: 1, think: 9, fx: 'aside', ax: way(S).maxX - 0.25 }).id; put(S, 'mud', 0.2, e.s + D - 40, {}); put(S, 'sign', way(S).maxX - 0.3, e.s + D - 75, { sign: 'farm' });
  },
  tick(S, E, tt) { const t = byID(S, E.a); if (!t) return cancel(S); wake(S, E, t); if (E.onset === null) { const f = leader(S), a = f && f.a.s < t.s ? f.a : t, cl = Math.max(0, S.ego.v - a.u); if (gapTo(S, a) < Math.max(cl * 3.4 + (cl * cl) / 14 + 8, 30) * (E.vary ??= range(S, 0.95, 1.3)) && inSight(S, a)) { if (cl > 2.5) live(S, E, ...(a === t ? [t] : [a, t])); else if (gapTo(S, t) < 25) cancel(S); } else if (tt > 45) cancel(S); } },
};
