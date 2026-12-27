// A tyre and shreds of rubber.
import * as THREE from '../../../lib/three.module.js';
import { M, blob } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';

export default function tyre() {
  const g = new THREE.Group(); const t = mesh(new THREE.TorusGeometry(0.36, 0.14, 14, 34).rotateX(Math.PI / 2), M.tyre, 0, 0.14); g.add(t); for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(T.rr(0.12, 0.4), 0.03, T.rr(0.1, 0.5)), M.tyre, T.rr(-0.6, 0.6), 0.03, T.rr(-0.9, 0.9)); s.rotation.y = T.rr(0, 3); g.add(s); } return blob(g, 1, 1);
}
