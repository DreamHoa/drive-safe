// The load of a flatbed lorry ("extra": "crates" in fleet.json).
import * as THREE from '../../../lib/three.module.js';
import { std, M } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';

export function crates(g) {
  const P = (geo, m, x, y, z) => { const q = mesh(geo, m, x, y, z); q.receiveShadow = true; g.add(q); return q; }, z0 = -2.35, z1 = 4.72, L = z1 - z0, zc = (z0 + z1) / 2, blue = std({ color: 0x2a4d74, roughness: 0.55, metalness: 0.35 });
  P(new THREE.BoxGeometry(2.42, 0.12, L), M.wood, 0, 1.12, zc); for (const s of [-1, 1]) { P(new THREE.BoxGeometry(0.05, 0.62, L), blue, s * 1.2, 1.47, zc); for (let z = z0 + 0.1; z < z1; z += 0.88) P(new THREE.BoxGeometry(0.08, 0.7, 0.07), M.steel, s * 1.23, 1.45, z); } for (const z of [z0, z1]) P(new THREE.BoxGeometry(2.42, 0.62, 0.05), blue, 0, 1.47, z); for (const x of [-0.8, 0, 0.8]) P(new THREE.BoxGeometry(0.06, 0.62, 0.03), M.steel, x, 1.47, z1 + 0.03);
  const box = new THREE.BoxGeometry(0.75, 0.72, 0.78), im = new THREE.InstancedMesh(box, M.card, 60), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; for (let z = z0 + 0.5; z < z1 - 0.3; z += 0.82) for (let x = -0.78; x < 1; x += 0.78) for (let y = 0; y < (z > 3.6 ? 1 : 2); y++) if (n < 60) { o.position.set(x + T.rr(-0.02, 0.02), 1.55 + y * 0.73, z + T.rr(-0.02, 0.02)); o.rotation.y = T.rr(-0.05, 0.05); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n++, c.setScalar(T.rr(0.75, 1.05))); } im.count = n; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return g;
}
