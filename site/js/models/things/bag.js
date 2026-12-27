// A carrier bag on somebody's arm.
import * as THREE from '../../../lib/three.module.js';
import { keep, std } from '../kit/materials.js';
import { mesh, tube, V3 } from '../kit/shape.js';

export default function bag() { // thin white carrier bag with something in it, swinging a little with the steps
  const g = new THREE.Group(), b = new THREE.Group(), G = new THREE.CylinderGeometry(0.075, 0.13, 0.3, 14, 5), p = G.attributes.position; b.position.y = 0.74; for (let i = 0; i < p.count; i++) { const q = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.13 * Math.sin(q * 5 + p.getY(i) * 22) + 0.08 * Math.sin(q * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.27, p.getZ(i) * k * 0.72); } G.computeVertexNormals();
  b.add(mesh(G, keep('bag', () => std({ color: 0xdfe3e2, roughness: 0.42, side: THREE.DoubleSide })))); for (const s of [-1, 1]) b.add(mesh(tube(V3(s * 0.05, -0.13, 0), V3(0, 0.02, 0), 0.007, 5), keep('bag'), 0, 0, 0, false)); g.add(b); let t = 0; g.userData.pose = (dt, u) => { t += dt * (1 + u * 3.4); b.rotation.x = 0.16 * Math.sin(t) * Math.min(1, u); b.rotation.z = 0.05 * Math.sin(t * 0.5); }; return g;
}
