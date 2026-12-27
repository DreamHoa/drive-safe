// Tufts of grass beside the road.
import * as THREE from '../../../lib/three.module.js';
import { mergeG } from '../../models/kit/shape.js';
import * as T from '../../models/kit/tex.js';
import { small } from './ground.js';

export function tufts(view, g, P, n, xs) { // xs: list of [x0, x1, share]
  const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.5, 0.75).translate(0, 0.33, 0).rotateY(i * Math.PI / 2 + 0.4)), geo = mergeG(q), nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); const im = new THREE.InstancedMesh(geo, view.m.tuft, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0; for (const [x0, x1, s] of xs) for (let k = 0; k < Math.floor(n * s) && i < n; k++, i++) { const x = T.rr(x0, x1); o.position.set(x, x > 9 || x < -26 ? 0.0 : 0, T.rr(-P / 2, P / 2)); o.rotation.y = T.rr(0, 6); o.scale.set(T.rr(0.7, 1.4), T.rr(0.35, 1.05), T.rr(0.7, 1.4)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(T.rr(0.5, 0.95), T.rr(0.62, 0.88), T.rr(0.5, 0.85))); } im.count = i; im.frustumCulled = false; im.receiveShadow = true; g.add(small(im));
}
