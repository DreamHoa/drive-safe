// Bicycle with a rider who pedals.
import * as THREE from '../../../lib/three.module.js';
import { keep, M, blob, painted } from '../kit/materials.js';
import { paint } from '../kit/paint.js';
import { V3, mesh, join, tube, box } from '../kit/shape.js';
import { person } from '../people/body.js';
import { thinWheel, legs } from './parts.js';

export default function bicycle(a) {
  const g = new THREE.Group(), C = paint([0x23486e, 0x7a1b1b, 0x2b2d30, 0x2d6a55][a.id % 4]), W = [thinWheel(g, -0.54, 0.335, 0.036), thinWheel(g, 0.5, 0.335, 0.036)], hub = V3(0, 0.335, 0.5), bb = V3(0, 0.3, 0.06), seat = V3(0, 0.82, 0.24), head = V3(0, 0.86, -0.34), fork = V3(0, 0.335, -0.54), low = V3(0, 0.7, -0.38);
  g.add(mesh(join([tube(low, bb, 0.019), tube(bb, seat, 0.017), tube(seat, head, 0.016), tube(head, low, 0.02), ...[-1, 1].flatMap((s) => [tube(V3(s * 0.05, 0.335, 0.5), bb, 0.01), tube(V3(s * 0.05, 0.335, 0.5), V3(0, 0.76, 0.22), 0.009), tube(low, V3(s * 0.05, 0.335, -0.54), 0.012)])]), C)); g.add(mesh(join([[tube(seat, V3(0, 0.9, 0.265), 0.013), 0xb9bec2], [tube(head, V3(0, 1.0, -0.31), 0.012), 0xb9bec2], [tube(V3(-0.29, 1.03, -0.22), V3(-0.1, 1.0, -0.33), 0.011), 0xb9bec2], [tube(V3(0.29, 1.03, -0.22), V3(0.1, 1.0, -0.33), 0.011), 0xb9bec2], [tube(V3(-0.1, 1.0, -0.33), V3(0.1, 1.0, -0.33), 0.011), 0xb9bec2], [box(0.17, 0.06, 0.26, 0, 0.93, 0.26), 0x161616], [box(0.32, 0.01, 0.01, 0, 0.7, 0.5), 0x333333], [box(0.12, 0.012, 0.34, 0, 0.71, 0.52), 0x55585b], [box(0.05, 0.05, 0.02, 0, 0.62, 0.72), 0xc01512], ...[[0.34, 0.012, 0.24, 0, 0.74, -0.6], [0.34, 0.2, 0.01, 0, 0.84, -0.72], [0.34, 0.2, 0.01, 0, 0.84, -0.48], [0.01, 0.2, 0.24, 0.17, 0.84, -0.6], [0.01, 0.2, 0.24, -0.17, 0.84, -0.6]].map((b) => [box(...b), 0x6c7174])]), keep('mbike', () => painted({ roughness: 0.45, metalness: 0.4 }))));
  const crank = new THREE.Group(); crank.position.copy(bb); crank.add(mesh(join([new THREE.CylinderGeometry(0.09, 0.09, 0.01, 20).rotateZ(Math.PI / 2).translate(0.05, 0, 0), box(0.02, 0.17, 0.025, 0.08, 0.085, 0), box(0.02, 0.17, 0.025, -0.08, -0.085, 0), box(0.1, 0.02, 0.08, 0.13, 0.17, 0), box(0.1, 0.02, 0.08, -0.13, -0.17, 0)]), M.steel)); g.add(crank);
  const r = person({ seated: true, who: ['m1', 'm2', 'f1'][a.id % 3], dark: a.dark }); r.position.set(0, 0.38, 0.2); g.add(r); legs(r); g.userData.pose = (dt, u) => { for (const w of W) w.rotation.x -= (u * dt) / 0.335; crank.rotation.x -= u * dt * 1.35; r.userData.pedal?.(crank.rotation.x); }; return blob(g, 1.75, 0.5);
}
