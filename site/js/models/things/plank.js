// Planks.
import * as THREE from '../../../lib/three.module.js';
import { blob, M } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';

export default function plank() {
  const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = mesh(new THREE.BoxGeometry(1.5, 0.04, 0.12), M.wood, T.rr(-0.1, 0.1), 0.05 + (i % 2) * 0.1, i * 0.17 - 0.34); p.rotation.set(T.rr(-0.05, 0.05), (i - 2) * 0.09, T.rr(-0.04, 0.04)); g.add(p); } for (const x of [-0.55, 0.5]) g.add(mesh(new THREE.BoxGeometry(0.09, 0.09, 0.9), M.wood, x, 0.07, 0)); return blob(g, 0.9, 1.6);
}
