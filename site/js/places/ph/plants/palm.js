// Coconut palms.
import * as THREE from '../../../../lib/three.module.js';
import { Strips, rr, merge, V } from '../kit.js';
import { LEFT, trunk, frond, COCO, DRY } from './parts.js';

export function palm(h, near) {
  const L = new Strips(LEFT), B = new Strips(), lean = rr(-0.9, 0.9), lz = rr(-0.9, 0.9), P = (t) => V(lean * t * t * h * 0.1, h * t, lz * t * t * h * 0.1), n = near ? 9 : 4; trunk(B, Array.from({ length: n + 1 }, (_, i) => P(i / n)), 0.21, 0.125, near ? 9 : 5); const top = P(1), N = near ? 30 : 15;
  for (let i = 0; i < N; i++) { const q = i / N, az = i * 2.4 + rr(-0.15, 0.15), el = 1.38 - q * 1.75 + rr(-0.12, 0.12), g = rr(0.8, 1.12) * (1 - 0.15 * q); frond(L, top.clone().add(V(Math.cos(az) * 0.1, 0.1 - q * 0.25, Math.sin(az) * 0.1)), az, el, rr(3.9, 4.8), 1.35 + 0.35 * q + rr(-0.2, 0.3), near ? 0.7 : 0.8, COCO, near ? 7 : 4, 0.45 + 0.6 * q, [g * (1 + 0.2 * q), g, g * 0.95]); }
  if (near) { for (let i = 0; i < 4; i++) frond(L, top.clone().add(V(0, -0.35, 0)), rr(0, 6), -0.75, rr(2.6, 3.4), 0.9, 0.42, DRY, 4, 0.8, [1, 0.95, 0.9], 0.53, 0.97); for (let i = 0; i < 9; i++) { const a = i * 2.2, g = new THREE.IcosahedronGeometry(0.14, 0), p = g.attributes.position, c = i % 3 ? [0.42, 0.62, 0.22] : [0.75, 0.62, 0.25], o = top.clone().add(V(Math.cos(a) * 0.3, -0.32 - (i % 3) * 0.14, Math.sin(a) * 0.3)); for (let j = 0; j < p.count; j += 3) B.i.push(...[0, 1, 2].map((q) => { const v = V(p.getX(j + q), p.getY(j + q), p.getZ(j + q)); return B.vert(v.clone().add(o), v.normalize(), 0.2, 0.1, c); })); } }
  return merge([B.geo(), L.geo()], true);
}
