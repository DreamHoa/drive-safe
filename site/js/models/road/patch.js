// Mended tarmac.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat } from '../kit/materials.js';
import { lay } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px, sm, mix } from '../kit/tex.js';
import { stoneGeo, rockMat } from './stones.js';

// Broken-up surface round a hole. From a driver's height the hole itself is a thin dark line; what shows from far off, by
// day and in the headlights, is the pale stone and sand the wheels have dragged out of it, and the lumps lying about.
const patchTex = () => keep('patch', () => { const n = 512, a = T.tileNoise(n, 6), b = T.tileNoise(n, 26), c = T.tileNoise(n, 160), d = T.tileNoise(n, 19); return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => {
  const e = Math.min(x, 1 - x) * 5 + (a[i] - 0.5) * 0.9, f = Math.min(y, 1 - y) * 9 + (b[i] - 0.5) * 0.8, k = sm(0, 0.5, Math.min(e, f)), cr = Math.min(Math.abs(d[i] - 0.5), Math.abs(b[i] - 0.5)), crack = sm(0.03, 0.006, cr) * sm(0.35, 0.6, a[i]);
  const s = mix(58, 88, a[i]) * (0.78 + 0.44 * c[i]) * (1 - 0.72 * crack), mid = sm(0.5, 0.2, Math.abs(x - 0.5) + (a[i] - 0.5) * 0.25), loose = a[i] * 0.45 + b[i] * 0.4 + c[i] * 0.15, dust = Math.min(0.88, 0.1 + 0.85 * sm(0.38, 0.62, loose) + 0.25 * mid) * sm(0, 0.35, k), q = 0.62 + 0.62 * c[i]; return [mix(s * 1.05, 184 * q, dust), mix(s, 167 * q, dust), mix(s * 0.92, 138 * q, dust), 240 * k * mix(0.55, 1, dust)]; })); });
export default function patch(a) {
  const g = new THREE.Group(), n = 34, r = new THREE.InstancedMesh(stoneGeo(2), rockMat(), n), o = new THREE.Object3D(), c = new THREE.Color(); g.add(lay(3.4, a.l, keep('mpatch', () => flat({ map: patchTex() }))));
  for (let i = 0; i < n; i++) { const s = 0.05 + 0.1 * T.rand() ** 2, x = (T.rand() + T.rand() - 1) * 1.5; o.position.set(x, s * 0.28, T.rr(-0.46, 0.46) * a.l); o.scale.set(s * T.rr(0.9, 1.7), s, s * T.rr(0.9, 1.6)); o.rotation.set(T.rr(-0.4, 0.4), T.rr(0, 6), 0); o.updateMatrix(); r.setMatrixAt(i, o.matrix); r.setColorAt(i, c.setScalar(i % 3 ? T.rr(0.85, 1.2) : 0.42)); } r.frustumCulled = false; r.castShadow = false; r.receiveShadow = true; g.add(r); return g;
}
