// Bamboo.
import { Strips, merge, rr, V, TAU } from '../kit.js';
import { LEFT, trunk } from './parts.js';

export function bamboo(near) {
  const L = new Strips(LEFT), B = new Strips(), n = near ? 20 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.25 + 0.6 * Math.sqrt(i / n), h = rr(7, 10.5), k = rr(1.6, 3.6), P = (t) => V(Math.cos(a) * (r + k * t ** 2.4), h * (t - 0.12 * t ** 4), Math.sin(a) * (r + k * t ** 2.4)), m = near ? 6 : 3; trunk(B, Array.from({ length: m + 1 }, (_, j) => P(j / m)), 0.055, 0.012, near ? 5 : 3, [0.68, 0.78, 0.36]);
    const q = near ? 7 : 4; for (let j = 0; j < q; j++) { const t = 0.34 + (0.68 * j) / q, p = P(t), w = near ? rr(1.7, 2.5) : rr(2.6, 3.4), y = rr(0, TAU), c = Math.cos(y), s = Math.sin(y), g = rr(0.55, 0.85), nn = V(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6).normalize(), dy = -rr(0.2, 0.7), id = [[0, 0.5, 0.005, 0.24], [1, 0.5, 0.48, 0.24], [1, -0.5, 0.48, 0.4], [0, -0.5, 0.005, 0.4]].map(([u, v, tu, tv]) => L.vert(V(p.x + c * u * w, p.y + (0.25 - v) * w * 0.55 + dy * u * w * 0.4, p.z + s * u * w), nn, tu, 0.36 + (tv - 0.24) * 1.75, [g, g, g])); L.quad(id[3], id[2], id[1], id[0]); } } return merge([B.geo(), L.geo()], true);
}
