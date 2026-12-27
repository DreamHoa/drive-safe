// Roofs of the town beyond, seen through the gaps where a street turns.
import * as THREE from '../../../../lib/three.module.js';
import * as T from '../../../models/kit/tex.js';
import { still } from '../../kit/ground.js';
import { beyond } from '../../kit/land.js';

export function skyline(view, root) {
  const rr = T.rr;
  const pos = [], put = (a, da, R, h) => { const c = [Math.sin(a) * R, Math.cos(a) * R], d = [Math.sin(a + da) * R, Math.cos(a + da) * R]; pos.push(c[0], -20, c[1], d[0], -20, d[1], d[0], h, d[1], c[0], -20, c[1], d[0], h, d[1], c[0], h, c[1]); };
  for (const [R, lo, hi] of [[1500, 40, 190], [1100, 22, 95]]) for (let a = 0; a < 6.283; ) { const w = rr(0.018, 0.05); put(a, w, R, T.rand() < 0.2 ? rr(hi * 0.6, hi) : rr(lo, hi * 0.6)); a += w; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); view.townM ??= still(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false })); const h = new THREE.Mesh(g, view.townM); h.frustumCulled = false; h.renderOrder = -5; root.add(h); root.userData.hills = h; beyond(view, h, -0.2, 0x62594c);
}
