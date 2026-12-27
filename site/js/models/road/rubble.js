// A small landslide.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat } from '../kit/materials.js';
import { lay } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { pondAlpha } from './pond.js';
import { stoneGeo, rockMat } from './stones.js';

export default function rubble() {
  const g = new THREE.Group(), n = 60, r = new THREE.InstancedMesh(stoneGeo(1), rockMat(), n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const s = 0.05 + 0.24 * T.rand() ** 3, x = T.rr(-2.2, 2.6); o.position.set(x, s * 0.3, T.rr(-3.2, 3.2) * (0.35 + 0.65 * (x + 2.2) / 4.8)); o.scale.set(s * T.rr(0.8, 1.5), s, s * T.rr(0.8, 1.5)); o.rotation.set(T.rr(0, 6), T.rr(0, 6), 0); o.updateMatrix(); r.setMatrixAt(i, o.matrix); r.setColorAt(i, c.setScalar(T.rr(0.75, 1.15))); } r.frustumCulled = false; r.castShadow = true; g.add(r);
  g.add(lay(5.4, 7.4, keep('dust', () => flat({ color: 0xb0a48e, alphaMap: pondAlpha(), opacity: 0.38, roughness: 1 })))); return g;
}
