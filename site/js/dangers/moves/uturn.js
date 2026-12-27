// Turning round in the street.
import { shift } from '../../sim/around.js';
import { way } from '../kit/scene.js';

export function uturn(S, a) { // turns round in the street until it points the other way
  if (a.u > 2.3) a.a = 0; a.yaw = -a.u / a.r; if (Math.cos(a.h) > -0.985) return; Object.assign(a, { fx: undefined, yaw: 0, a: 0, h: Math.PI, role: 'traffic', v0: 6.5, T: 1.3, lane: way(S).opp[0], think: 5 }); shift(a, way(S).opp[0], 1.5);
}
