// 弯道后面有人在路上走
import { leader, byID, gapTo } from '../../sim/around.js';
import { range, rnd, pick } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';
import { moveOn, way, emptied, until, mine } from '../kit/scene.js';
import { blind, shows, reveal, inSight } from '../kit/sight.js';

export const bend_walk = {
  id: 'bend_walk', fits: (R) => R.lanes.length === 1 && !R.walk, clear: 1, env: ['rural'], stage: moveOn, name: '弯道后面有人在路上走',
  tip: '乡村路没有人行道，人就走在车道边上。弯前减速、靠自己车道中间走，看到人先减速再绕，对面有车就跟在后面等。',
  arm(S, E) {
    const e = S.ego, f = leader(S), R = way(S), x = R.edges[1] - range(S, 0.55, 0.95); if (e.v < 6 || (f && f.gap < 75)) return false; const d = blind(S, x, 95, 290, shows(S, 0)); if (!d || !emptied(S, 75)) return false; S.hold = { x: 0 }; E.D = reveal(S, e.s + d, x); const back = rnd(S) < 0.5, n = rnd(S) < 0.4 ? 2 : 1;
    for (let i = 0; i < n; i++) { const p = put(S, 'person', x + i * 0.62, e.s + d + (back ? -1 : 1) * 10 + i * 0.3, { role: 'crosser', solid: true, u: 1.25, v0: 1.25, h: back ? 0 : Math.PI, dark: S.look === 'night' && rnd(S) < 0.5, fx: back ? 'aside' : 'stroll', ax: R.shoulder + 0.2 + i * 0.6, rt: 0.8 }); if (!i) E.a = p.id; else E.p = p.id; if (S.look === 'night') put(S, 'bag', p.x, p.s, { fx: 'on', on: p.id, ds: 0, dx: pick(S, [-0.27, 0.27]) }); /* as in unlit.js: something pale that the dipped beam reaches */ }
  },
  tick(S, E, tt) { const a = byID(S, E.a), p = E.p && byID(S, E.p); if (!a) return cancel(S); until(S, E, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < Math.min(shows(S, 0), E.D + 25) && inSight(S, a)) { if (mine(S, a, 2.4)) live(S, E, a, ...(p ? [p] : [])); else cancel(S); } else if (tt > 45 || g < 0) cancel(S); },
};
