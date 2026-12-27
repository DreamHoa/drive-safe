// The door of a parked car, turning on its hinge.
import * as THREE from '../../../lib/three.module.js';
import { M } from '../kit/materials.js';
import { paint } from '../kit/paint.js';
import { mesh, rb } from '../kit/shape.js';

export default function door() {
  const g = new THREE.Group(); const p = new THREE.Group(), d = mesh(rb(1.02, 0.6, 0.07, 0.05).rotateY(Math.PI / 2), paint(0xd6d8d9), 0, 0.6, 0.52), w = mesh(rb(0.86, 0.4, 0.03, 0.08).rotateY(Math.PI / 2), M.darkglass, 0, 1.09, 0.5), i = mesh(rb(0.94, 0.5, 0.03, 0.05).rotateY(Math.PI / 2), M.trim, 0.05, 0.6, 0.52); p.add(d, w, i); g.add(p); g.userData.hinge = p; return g;
}
