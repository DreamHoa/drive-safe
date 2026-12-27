// Trunk and frond, which several plants share.
import * as THREE from '../../../../lib/three.module.js';
import { V, TAU } from '../kit.js';

// ---- plants. Leaves come from one picture, 8 x 8 units: coconut frond, banana leaf, bamboo, rice, bushes.
const BARK = [0.004, 0.496], WOOD = [0.504, 0.996]; // where the two barks lie in the strip below the leaves
export function trunk(S, pts, r0, r1, n = 7, c = [1, 1, 1], bark = BARK) {
  const ring = pts.map((p, j) => { const r = r0 + (r1 - r0) * (j / (pts.length - 1)) ** 0.7, d = pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), t = [0, 0.5, 1, 0.5][j % 4]; return Array.from({ length: n + 1 }, (_, i) => { const v = V(Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)).applyQuaternion(q); return S.vert(v.clone().multiplyScalar(r).add(p), v, bark[0] + (bark[1] - bark[0]) * t, 0.008 + 0.18 * Math.abs(1 - (2 * i) / n), c); }); });
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) S.quad(ring[j][i + 1], ring[j][i], ring[j + 1][i], ring[j + 1][i + 1]);
}
export function frond(S, base, az, el, L, droop, half, row, seg, fold, c, u0 = 0, u1 = 1) { // an arching leaf folded along its rib. row: [middle of the picture row, half height]
  let p = base.clone(), e = el; const out = V(Math.cos(az), 0, Math.sin(az)), side = V(-Math.sin(az), 0, Math.cos(az)); let last = null;
  for (let j = 0; j <= seg; j++) { const t = j / seg, d = out.clone().multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)), up = out.clone().multiplyScalar(-Math.sin(e)).add(V(0, Math.cos(e), 0)), u = u0 + (u1 - u0) * t, w = half, k = up.clone().multiplyScalar(0.75).add(out.clone().multiplyScalar(0.25)).add(V(0, 0.3, 0)).normalize(), l = p.clone().addScaledVector(side, w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold)), r = p.clone().addScaledVector(side, -w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold));
    const a = [S.vert(l, k.clone().addScaledVector(side, 0.45).normalize(), u, row[0] + row[1], c), S.vert(p, k, u, row[0], c), S.vert(r, k.clone().addScaledVector(side, -0.45).normalize(), u, row[0] - row[1], c)]; if (last) { S.quad(last[0], last[1], a[1], a[0]); S.quad(last[1], last[2], a[2], a[1]); } last = a; p.addScaledVector(d, L / seg); e -= droop / seg * (0.5 + t); }
}
export const LEFT = [0], RIGHT = [0.5]; // halves of the leaf picture
export const COCO = [0.85 / 8, 0.8 / 8], BANA = [2.45 / 8, 0.72 / 8], DRY = [6 / 8, 0.55 / 8];
export { WOOD };
