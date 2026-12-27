// Cargo tricycle.
import * as THREE from '../../../lib/three.module.js';
import { std, M, blob } from '../kit/materials.js';
import { rb, mesh } from '../kit/shape.js';
import { person } from '../people/body.js';
import { wheel } from '../kit/wheel.js';

export default function tricycle() {
  const g = new THREE.Group(), c = std({ color: 0x8e2620, roughness: 0.6, metalness: 0.2 }), P = (geo, m, x, y, z, rx = 0) => { const q = mesh(geo, m, x, y, z); q.rotation.x = rx; g.add(q); return q; };
  for (const s of [-1, 1]) { P(new THREE.BoxGeometry(0.04, 0.38, 1.6), c, s * 0.58, 0.84, 0.62); wheel(g, s * 0.62, 0.72, 0.29, 0.13); } P(new THREE.BoxGeometry(1.2, 0.05, 1.6), M.wood, 0, 0.66, 0.62); for (const z of [-0.18, 1.42]) P(new THREE.BoxGeometry(1.2, 0.38, 0.04), c, 0, 0.84, z); for (let i = 0; i < 9; i++) P(rb(0.34, 0.3, 0.42, 0.08), i % 3 ? M.card : std({ color: 0xc9c2ac, roughness: 1 }), -0.36 + (i % 3) * 0.36, 0.84 + (i > 5 ? 0.18 : 0), 0.08 + Math.floor(i / 3) * 0.48);
  P(rb(0.34, 0.36, 0.7, 0.06), c, 0, 0.56, -0.5); P(rb(0.34, 0.09, 0.5, 0.04), M.trim, 0, 0.78, -0.42); P(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 10), M.steel, 0, 0.72, -1.12, -0.3); P(rb(0.4, 0.42, 0.06, 0.04), c, 0, 0.82, -1.02, -0.3); wheel(g, 0, -1.22, 0.27, 0.11); const h = P(new THREE.CylinderGeometry(0.016, 0.016, 0.74, 8), M.trim, 0, 1.13, -0.96); h.rotation.z = Math.PI / 2; const r = person({ seated: true, who: 'm2' }); r.position.set(0, 0.24, -0.42); g.add(r); return blob(g, 2.9, 1.2);
}
