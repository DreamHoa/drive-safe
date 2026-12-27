// Holes in the road, for every danger that has some.
import { leader, laneOf } from '../../sim/around.js';
import { put } from './put.js';

// Holes in the lane the player is in. list: [metres right of the lane centre, metres further on, width, length]
export function holes(S, E, s, list, max, clear = 26) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 7 || Math.abs(e.x - x) > 0.8 || (f && f.gap < clear) || S.actors.some((a) => a.kind === 'pothole' && a.s > e.s)) return false;
  list.forEach(([dx, ds, w, l], i) => { const a = put(S, 'pothole', x + dx, s + ds, { w, l, max, fx: 'hole', wet: S.look === 'rain' }); if (!i) E.a = a.id; });
}
