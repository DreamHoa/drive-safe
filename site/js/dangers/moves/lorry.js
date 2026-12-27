// A parked lorry gets going again.
import { dirOf, shift, laneOf } from '../../sim/around.js';
import { KMH } from '../../sim/ego.js';
import { ENVS } from '../../sim/rules.js';
import { way } from '../kit/scene.js';

export function lorry(S, a, dt, e) { // parked half in the lane: it gets going again once told to (a.leave), but never while the player is beside it
  if (!a.leave || S.t < a.leave) return; const d = a.s - e.s; if (d < 16 && d > -45 && (dirOf(a) < 0 || d < 7.5 || Math.abs(e.x) > 0.9)) { a.leave = S.t + 0.5; return; } const v0 = Math.min(17, ENVS[S.env].limit * KMH);
  Object.assign(a, { leave: 0, fx: undefined, role: 'traffic', v0, T: 1.5, think: 2, hazard: false, big: true }); shift(a, dirOf(a) > 0 ? laneOf(S, a.x) : way(S).opp[0], 3.5);
}
