// Trees along the motorway, and the hedge in the middle of it.
import * as T from '../../../models/kit/tex.js';
import { hill } from '../../kit/land.js';
import { plant } from '../../kit/plants.js';

export function belt(view, tile, P) {
  const env = 'hwy', rr = T.rr, k = (Math.PI * 2) / P;
  const y = (x, z) => (x > 0 ? hill(x - 9, x, z * k, 9) : hill(-26.6 - x, x, z * k, 9)) - 0.25, hedge = [], L = { oak: [], ash: [], pine: [], bush: [], bush2: [] }; for (let z = -P / 2; z < P / 2; z += 2.1) hedge.push([-8.7 + rr(-0.12, 0.12), z, rr(1.25, 1.6), rr(0, 6), -0.12]); plant(view, tile, env, 'bush2', hedge);
  // a planted belt of trees along both sides, thick with a few gaps, bushes under its edge, loose trees behind
  const put = (s, d, z, kind, h) => { const x = s > 0 ? 9 + d : -26.6 - d; L[kind].push([x, z, h, rr(0, 6), y(x, z)]); }, thick = (s, z) => 0.62 + 0.5 * Math.sin(z * k * 2 + s) + 0.3 * Math.sin(z * k * 5 + s * 2.2), tree = () => { const q = T.rand(); return q < 0.46 ? 'oak' : q < 0.86 ? 'ash' : 'pine'; };
  for (const s of [1, -1]) { [6.8, 11, 15, 20, 26, 33, 42].forEach((d, i) => { for (let z = -P / 2; z < P / 2; z += i ? 5.2 : 7.5) { const zz = z + rr(-2, 2); if (T.rand() > thick(s, zz) + i * 0.05) continue; const q = tree(); put(s, d + rr(-1.4, 1.4), zz, q, (q === 'pine' ? rr(9, 14) : rr(7, 11.5)) * (i ? 1 : 0.85)); } }); for (let i = 0; i < 60; i++) put(s, 50 + 130 * T.rand(), rr(-P / 2, P / 2), tree(), rr(8, 14)); for (let i = 0; i < 95; i++) { const z = rr(-P / 2, P / 2); if (T.rand() < thick(s, z) + 0.15) put(s, rr(8, 14), z, i % 3 ? 'bush' : 'bush2', rr(1.4, 3.2)); } for (let i = 0; i < 26; i++) put(s, rr(3.5, 7), rr(-P / 2, P / 2), i % 3 ? 'bush2' : 'bush', rr(0.7, 1.5)); }
  for (const q in L) plant(view, tile, env, q, L[q]);
}
