// Trees and bushes along the country road, loose trees in the fields.
import * as T from '../../../models/kit/tex.js';
import { hill } from '../../kit/land.js';
import { plant } from '../../kit/plants.js';

export function avenue(view, tile, P) {
  const env = 'rural', rr = T.rr, k = (Math.PI * 2) / P;
  const y = (x, z) => (x > 0 ? hill(Math.max(0, x - 5.6), x, z * k, 3) : hill(Math.max(0, -9.2 - x), x, z * k, 3)) - 0.12, L = { aspen: [], oak: [], bush: [], bush2: [], ash: [] };
  for (let z = -P / 2 + 3; z < P / 2; z += 8.5) for (const x of [7.6, -11.2]) if (T.rand() > 0.1) { const zz = z + rr(-1.2, 1.2), xx = x + rr(-0.3, 0.3); L.aspen.push([xx, zz, rr(9, 13), rr(0, 6), y(xx, zz)]); }
  for (let i = 0; i < 60; i++) { const x = i % 2 ? rr(6, 12) : rr(-16, -9.5), z = rr(-P / 2, P / 2); L[i % 3 ? 'bush2' : 'bush'].push([x, z, rr(0.7, 1.7), rr(0, 6), y(x, z)]); }
  for (let i = 0; i < 46; i++) { const x = (i % 2 ? 1 : -1) * rr(48, 190), z = rr(-P / 2, P / 2); L[i % 3 ? 'oak' : 'ash'].push([x, z, rr(7, 12), rr(0, 6), y(x, z)]); }
  for (const q in L) plant(view, tile, env, q, L[q]);
}
