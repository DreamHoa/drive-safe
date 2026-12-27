// A bus at the kerb moves off.
import { laneFree, shift } from '../../sim/around.js';
import { later, free } from '../kit/put.js';

export function kerb(S, a) { // stopped at the kerb with half the car in the lane; moves off again when there is room
  if (S.t < a.goT) return; a.ind = -1; if (S.t < a.goT + 1.4 || !laneFree(S, a, 0, 5, 14)) return; a.fx = undefined; a.force = 1.3; shift(a, 0, 3); later(S, a, [3.4, free]);
}
