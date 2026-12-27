// Turning left across the road, danger over or not: stops short of the player's lane, and goes on when nobody is in the way.
import { dirOf } from '../../sim/around.js';
import { way } from '../kit/scene.js';

// Somebody passing on the right who can no longer brake, or the player still coming.
const passing = (S, a) => { const e = S.ego, d = a.s - e.s; return (e.v > 3 && d > 0 && d < 8 + e.v * 2) || S.actors.some((b) => { const g = a.s - b.s - b.l / 2 - 1.5; return b.role === 'traffic' && !b.hidden && dirOf(b) > 0 && b.x > a.x + 1.5 && g > -b.l - 3 && (g < 0.5 ? b.u > 0.5 : b.u + (b.u * b.u) / 9 > g); }); };

export function left(S, a) {
  a.t1 ??= S.t; a.yaw = S.t - a.t1 > 0.15 && a.h > Math.PI / 2 ? -a.u / 6.4 : 0; if (a.u > 8 && !a.st) a.a = 0;
  if (!a.st && a.x > S.ego.x - Math.min(2.7, -way(S).opp[0] - 2)) { a.st = S.t; a.a = -9; }
  if (a.st && S.t - a.st > 2.5 && (a.off1 || S.t - a.st > 8 || !passing(S, a))) { a.off1 = 1; a.a = a.u < 6 ? 2.5 : 0; }
}
