// Banana plants.
import { Strips, merge, rr, V } from '../kit.js';
import { LEFT, trunk, frond, BANA } from './parts.js';

export function banana(near) {
  const L = new Strips(LEFT), B = new Strips(); for (const [x, z, h, m] of [[0, 0, 2.5, 8], [0.7, 0.35, 1.9, 6], [-0.55, 0.5, 1.5, 5], [0.1, -0.7, 2.1, 7]]) { const lean = rr(-0.15, 0.15); trunk(B, [V(x, 0, z), V(x + lean * 0.5, h * 0.5, z), V(x + lean, h, z)], 0.14, 0.07, near ? 7 : 4, [0.62, 0.72, 0.36]); const k = near ? m : Math.ceil(m * 0.6); for (let i = 0; i < k; i++) { const g = rr(0.85, 1.12), old = i > k * 0.8; frond(L, V(x + lean, h - 0.05, z), i * 2.4 + rr(-0.3, 0.3) + x * 3, 1.38 - (i / k) * 1.0, rr(1.7, 2.5) * (h / 2.3), 1.0 + (i / k) * 1.3, 0.33 * (near ? 1 : 1.15), BANA, near ? 6 : 3, 0.35, old ? [1.25 * g, 1.0 * g, 0.55 * g] : [g, g, g]); } } return merge([B.geo(), L.geo()], true);
}
