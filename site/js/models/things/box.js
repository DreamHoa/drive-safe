// A cardboard box off a lorry.
import * as THREE from '../../../lib/three.module.js';
import { M } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';

export default function box() {
  const g = new THREE.Group(); const p = new THREE.Group(); p.position.y = 0.38; p.tumble = 1; p.add(mesh(new THREE.BoxGeometry(0.75, 0.72, 0.78), M.card)); g.add(p); g.userData.roll = p; return g;
}
