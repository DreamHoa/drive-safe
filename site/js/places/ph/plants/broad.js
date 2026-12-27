// Mango and rain trees.
import * as T from '../../../models/kit/tex.js';
import { Strips, rr, V, merge, TAU, sm } from '../kit.js';
import { RIGHT, trunk, WOOD } from './parts.js';

// Broad trees: a crown of leafy twigs, each a flat picture standing on the surface of a lumpy dome, dark inside and below.
//   mango: tall dense dome on a short trunk; rain: rain tree / acacia, wide flat umbrella on spreading limbs. Both 9 m high.
export function broad(rain, near) {
  const L = new Strips(RIGHT), B = new Strips(), [cy, rx, ry, th] = rain ? [7.0, 5.6, 2.0, 2.3] : [4.9, 4.1, 3.7, 1.3], n = near ? (rain ? 120 : 135) : 30, size = near ? 2.5 : rain ? 4.3 : 3.7, a0 = rr(0, 6), lump = (d) => 1 + 0.13 * Math.sin(2 * Math.atan2(d.z, d.x) + a0) + 0.11 * Math.sin(5.3 * d.y + a0 * 2 + 3 * Math.atan2(d.z, d.x)) + 0.08 * Math.sin(7 * Math.atan2(d.z, d.x) + 4 * d.y), lean = rr(-0.3, 0.3);
  trunk(B, [V(0, -0.2, 0), V(lean * 0.4, th * 0.5, 0), V(lean, th, 0.1)], rain ? 0.32 : 0.27, 0.2, near ? 9 : 5, [0.8, 0.8, 0.8], WOOD);
  for (let i = 0; i < (near ? 6 : 3); i++) { const a = (i / (near ? 6 : 3)) * TAU + a0, k = rx * (i % 2 ? 0.45 : 0.68), y = cy + ry * rr(-0.25, 0.25), p0 = V(lean, th - 0.15, 0.1); trunk(B, [p0, V(Math.cos(a) * k * 0.45, th + (y - th) * (rain ? 0.62 : 0.5), Math.sin(a) * k * 0.45), V(Math.cos(a) * k, y, Math.sin(a) * k)], 0.12, 0.04, near ? 6 : 3, [0.7, 0.7, 0.7], WOOD); }
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.62 * (i + 0.5)) / n, q = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.39996 + rr(-0.25, 0.25), d = V(Math.cos(a) * q, y, Math.sin(a) * q), r = lump(d) * (near ? (i % 4 ? rr(0.84, 1.0) : rr(0.5, 0.75)) : rr(0.72, 0.88)), p = V(d.x * rx * r, cy + d.y * ry * r, d.z * rx * r), w = size * rr(0.85, 1.2), az = a + rr(-0.75, 0.75), tilt = Math.asin(Math.max(-0.4, Math.min(0.95, y * (rain ? 1.15 : 0.95) + rr(-0.25, 0.25)))) * 0.75;
    const R = V(-Math.sin(az), 0, Math.cos(az)), U = V(-Math.cos(az) * Math.sin(tilt), Math.cos(tilt), -Math.sin(az) * Math.sin(tilt)), roll = rr(-0.5, 0.5), X = R.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U, Math.sin(roll)), Y = U.clone().multiplyScalar(Math.cos(roll)).addScaledVector(R, -Math.sin(roll)), nn = d.clone().multiply(V(1, 1.25, 1)).add(V(0, 0.55, 0)).normalize(), u0 = T.rand() < 0.6 ? 0.004 : 0.504, v0 = rain ? 0.02 : 0.52, fl = T.rand() < 0.5, g = (0.86 + 0.6 * sm(-0.7, 0.75, y)) * (0.58 + 0.5 * Math.min(1, r)) * rr(0.86, 1.14);
    L.quad(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, z]) => L.vert(p.clone().addScaledVector(X, x * w).addScaledVector(Y, z * w * 0.94), nn.clone().addScaledVector(X, x * 0.5).normalize(), u0 + 0.492 * (fl ? 0.5 - x : x + 0.5), v0 + 0.46 * (z + 0.5), [g * (rain ? 1.06 : 1), g, g * (rain ? 0.86 : 0.95)])));
  }
  return merge([B.geo(), L.geo()], true);
}
