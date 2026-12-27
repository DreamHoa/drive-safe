// Back to its own side.
import { byID, shift } from '../../sim/around.js';
import { later, free } from '../kit/put.js';
import { way } from '../kit/scene.js';

export function dodge(S, a) { // out over the middle line round a parked vehicle: back to its own side once past it, danger over or not
  const b = byID(S, a.by); if (b && a.s - b.s > -(b.l + a.l) / 2 - 1) return; a.fx = undefined; shift(a, way(S).opp[0], 1.4); later(S, a, [1.4, { ...free, blind: undefined }]);
}
