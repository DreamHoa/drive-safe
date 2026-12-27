// Electric scooter with a delivery box and its rider.
import * as THREE from '../../../lib/three.module.js';
import { std, M, blob } from '../kit/materials.js';
import { paint } from '../kit/paint.js';
import { rb, mesh } from '../kit/shape.js';
import { zh } from '../kit/sign-face.js';
import * as T from '../kit/tex.js';
import { canvasTex } from '../kit/tex.js';
import { person, WHO } from '../people/body.js';
import { wheel } from './parts.js';

export const deliveryBox = () => canvasTex(128, 128, (g) => { g.fillStyle = '#e2b400'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(20,20,20,.85)'; g.fillRect(0, 100, 128, 9); g.font = `700 30px ${zh}`; g.textAlign = 'center'; g.fillText('外卖', 64, 66); });
export default function scooter() {
  const g = new THREE.Group(), body = paint(T.choose([0xd9dcdd, 0x20262c, 0x9c1f1c, 0x2f5f86])), y = std({ map: deliveryBox(), roughness: 0.7 }), P = (geo, m, x, yy, z, rx = 0) => { const q = mesh(geo, m, x, yy, z); q.rotation.x = rx; g.add(q); return q; }; wheel(g, 0, -0.64, 0.23, 0.1); wheel(g, 0, 0.6, 0.23, 0.11);
  P(rb(0.27, 0.1, 0.62), M.trim, 0, 0.32, -0.12); P(rb(0.3, 0.34, 0.66, 0.1), body, 0, 0.55, 0.42); P(rb(0.3, 0.1, 0.72, 0.05), M.trim, 0, 0.77, 0.32); P(rb(0.36, 0.58, 0.1, 0.05), body, 0, 0.64, -0.46, -0.28); P(rb(0.16, 0.1, 0.34, 0.05), body, 0, 0.5, -0.66, -0.1); P(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), M.steel, 0, 0.62, -0.56, -0.28); P(rb(0.3, 0.18, 0.14, 0.05), body, 0, 0.98, -0.42, -0.3); const hb = P(new THREE.CylinderGeometry(0.015, 0.015, 0.66, 8), M.trim, 0, 1.03, -0.36); hb.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const m = P(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), M.trim, s * 0.26, 1.13, -0.38); m.rotation.z = -s * 0.4; P(rb(0.11, 0.08, 0.02, 0.02), M.darkglass, s * 0.31, 1.23, -0.38); }
  P(rb(0.46, 0.44, 0.46, 0.03), y, 0, 1.03, 0.83); P(rb(0.16, 0.07, 0.04, 0.02), M.tail[1], 0, 0.62, 0.78); const r = person({ seated: true, who: 'm4' in WHO ? T.choose(['m1', 'm2']) : 'm1' }); r.position.set(0, 0.24, 0.32); g.add(r); const hm = P(new THREE.SphereGeometry(0.145, 24, 16, 0, 6.3, 0, 1.9), y, 0, 1.53, 0.2); hm.scale.z = 1.15; return blob(g, 1.8, 0.6);
}
