// The slip road of a motorway exit or entry.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat } from '../kit/materials.js';
import { lay, mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px, sm } from '../kit/tex.js';

// ---- slip road beside the right-hand lane: broken line instead of the solid one, arrows on the asphalt
const tarmac = () => keep('tar', () => { const n = 256, a = T.tileNoise(n, 8), c = T.tileNoise(n, 150); return flat({ map: T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const s = 74 * (0.72 + 0.32 * c[i] + 0.24 * a[i]); return [s, s, s * 1.02, 246 * sm(0, 0.12, Math.min(x, 1 - x))]; }), { repeat: true }), roughness: 0.92 }); });
const white = () => keep('wht', () => flat({ map: T.paint([225, 226, 222], 0.27), roughness: 0.55, polygonOffsetFactor: -5 }));
export default function slip(a) {
  const g = new THREE.Group(), L = a.l, P = [], U = [], quad = (pts) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(pts[i][0], 0.02, pts[i][1]); U.push(pts[i][0], pts[i][1]); } }, bar = (x, z, w, l) => { for (let k = 0; k < l; k += 6) { const e = Math.min(l, k + 6); quad([[x - w / 2, z + l / 2 - k], [x + w / 2, z + l / 2 - k], [x + w / 2, z + l / 2 - e], [x - w / 2, z + l / 2 - e]]); } };
  const t = lay(0.42, L * 0.97, tarmac(), 0.014); { const u = t.geometry.attributes.uv, p = t.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, p.getZ(i) / 2); } g.add(t); // where the old line was scraped off
  for (let z = -L / 2 + 9; z < L / 2 - 6; z += 6) bar(-1.64, z, 0.3, 3); bar(1.45, 0, 0.16, L);
  for (const f of [0.18, 0.42, 0.66]) { const z = L / 2 - L * f, d = a.out ? 1 : -1; bar(0, z, 0.16, 4.6); quad([[0.08, z - 1.5], [-0.08, z - 1.5], [d * 0.62 - 0.05, z - 2.7], [d * 0.62 + 0.05, z - 2.5]]); quad([[d * 0.38, z - 3.1], [d * 1.02, z - 3.35], [d * 0.92, z - 1.95], [d * 0.9, z - 1.96]]); quad([[-0.3, z - 2.2], [0.3, z - 2.2], [0, z - 4], [0, z - 4]]); }
  for (let i = 0; i < 9; i++) { const z = (a.out ? -1 : 1) * (L / 2 + 22 - i * 5), w = 3 * (1 - i / 9); quad([[-1.6, z], [-1.6 + w, z + 1.4], [-1.6 + w, z + 0.7], [-1.6, z - 0.7]]); } // hatched area where the slip road joins or leaves
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const m = mesh(b, white(), 0, 0, 0, false); m.material.side = THREE.DoubleSide; m.receiveShadow = true; m.renderOrder = 2; g.add(m); g.userData.flip = 1; return g;
}
