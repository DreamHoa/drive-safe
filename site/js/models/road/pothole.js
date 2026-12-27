// A hole in the road, dry or full of water.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat } from '../kit/materials.js';
import { lay } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px, sm, mix } from '../kit/tex.js';
import { pond } from './water.js';

// ---- road surface -------------------------------------------------------
// A hole seen from a driver's height: near edge in shade, the far wall catching the light, loose stones round it.
const holeTex = (v, wet) => keep(`hole${v}${wet}`, () => { const n = 256, a = T.tileNoise(n, 7 + v), b = T.tileNoise(n, 34), c = T.tileNoise(n, 110); return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => {
  const dx = (x - 0.5) * 2, dy = (y - 0.5) * 2, r = Math.hypot(dx, dy) + (a[i] - 0.5) * 0.62 + (b[i] - 0.5) * 0.2, in_ = sm(0.72, 0.665, r); // 1 inside
  const wall = sm(0.44, 0.66, r) * in_, far = sm(0.15, -0.75, dy), stone = 0.75 + 0.5 * c[i] * b[i] * 2;
  let v0 = mix(30, 21, a[i]) * stone; if (wet && !wall) v0 = 15; v0 = mix(v0, mix(9, 84 * stone, far), wall); const rim = sm(0.98, 0.74, r) * (1 - in_), chip = c[i] > 0.7 && b[i] > 0.45 ? 1 : 0;
  if (in_ > 0.02) return [v0 * 1.04, v0, v0 * 0.93, 255 * in_]; return [mix(38, 150, chip), mix(36, 144, chip), mix(33, 132, chip), 255 * rim * (chip ? 0.95 : 0.6 * (0.3 + a[i]))]; })); });
export default function pothole(a) {
  const g = new THREE.Group(), v = a.id % 3, m = lay(a.w * 1.42, a.l * 1.42, keep(`mhole${v}`, () => flat({ map: holeTex(v, false) }))); m.rotation.y = (a.id * 1.7) % 0.5 - 0.25; g.add(m);
  if (a.wet) { const w = lay(a.w * 0.86, a.l * 0.86, pond(), 0.02, 2); g.add(w); } return g;
}
