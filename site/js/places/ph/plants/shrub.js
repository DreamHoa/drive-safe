// Bushes, with and without flowers.
import { Strips, rr, V } from '../kit.js';
import { LEFT } from './parts.js';

export function shrub(kind, k = 7) { const L = new Strips(LEFT), [u0, u1, v0, v1] = kind ? [0.545, 0.98, 0.83, 0.99] : [0.01, 0.5, 0.625, 0.995]; for (let i = 0; i < k; i++) { const y = (i / k) * Math.PI + rr(-0.2, 0.2), c = Math.cos(y), s = Math.sin(y), w = rr(0.85, 1.15), h = rr(0.8, 1.05), ox = rr(-0.18, 0.18), oz = rr(-0.18, 0.18), g = rr(0.75, 1.15), t = rr(-0.25, 0.25), id = [[-0.5, 0, u0, v0], [0.5, 0, u1, v0], [0.5, 1, u1, v1], [-0.5, 1, u0, v1]].map(([a, b, u, v]) => L.vert(V(ox + c * a * w - s * t * b, b * h, oz + s * a * w + c * t * b), V(c * a * 1.6, 0.35 + b * 0.8, s * a * 1.6).normalize(), u, v, [g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b)])); L.quad(...id); } return L.geo(); }
