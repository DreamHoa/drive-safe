// Motorcycle with a rider.
import * as THREE from '../../../lib/three.module.js';
import { M, keep, blob, std, sprite, aim } from '../kit/materials.js';
import { paint } from '../kit/paint.js';
import { rb, tube, V3, mesh, box } from '../kit/shape.js';
import { person } from '../people/body.js';
import { thinWheel, helmet } from './parts.js';

export default function moto(a) {
  const g = new THREE.Group(), body = paint(a.dark ? 0x111214 : [0x8f1d1a, 0x1b1d20, 0x23508a, 0xc4c8ca][a.id % 4]), W = [thinWheel(g, -0.68, 0.3, 0.1), thinWheel(g, 0.62, 0.3, 0.12)], P = (geo, m, x, y, z, rx = 0) => { const q = mesh(geo, m, x, y, z); q.rotation.x = rx; g.add(q); return q; };
  P(rb(0.3, 0.28, 0.42, 0.08), M.steel, 0, 0.44, -0.02); P(rb(0.27, 0.24, 0.5, 0.1), body, 0, 0.8, -0.2, 0.12); P(rb(0.27, 0.11, 0.78, 0.05), M.trim, 0, 0.8, 0.42, 0.06); P(rb(0.2, 0.15, 0.4, 0.06), body, 0, 0.7, 0.66, 0.2); P(rb(0.13, 0.05, 0.5, 0.02), body, 0, 0.63, -0.68, 0.05); P(rb(0.13, 0.05, 0.42, 0.02), body, 0, 0.66, 0.7, -0.15); for (const s of [-1, 1]) { P(tube(V3(s * 0.08, 0.3, -0.68), V3(s * 0.08, 0.95, -0.44), 0.02), M.chrome, 0, 0, 0); P(tube(V3(s * 0.1, 0.3, 0.62), V3(s * 0.12, 0.72, 0.5), 0.022), M.steel, 0, 0, 0); P(tube(V3(s * 0.05, 1.02, -0.4), V3(s * 0.36, 1.06, -0.26), 0.014), M.trim, 0, 0, 0); P(tube(V3(s * 0.28, 1.05, -0.3), V3(s * 0.34, 1.22, -0.33), 0.006), M.trim, 0, 0, 0); P(rb(0.12, 0.08, 0.02, 0.025), M.darkglass, s * 0.36, 1.25, -0.33); }
  P(tube(V3(0.13, 0.32, -0.1), V3(0.17, 0.36, 0.72), 0.042, 12), M.chrome, 0, 0, 0); const lens = P(new THREE.SphereGeometry(0.095, 18, 12), a.lamp ? M.head[1] : M.chrome, 0, 0.94, -0.52); lens.scale.z = 0.6; P(rb(0.13, 0.05, 0.04, 0.015), a.lamp ? M.tail[1] : M.tail[0], 0, 0.74, 0.88); P(new THREE.PlaneGeometry(0.2, 0.14), keep('mplate', () => std({ color: 0xe2ad22, roughness: 0.5 })), 0, 0.6, 0.93, -0.15);
  const r = person({ seated: true, who: a.dark ? 'm3' : ['m1', 'm2'][a.id % 2], dark: a.dark }); r.position.set(0, 0.27, 0.24); g.add(r); helmet(g, r, a.dark ? M.trim : paint([0xd6d8d8, 0x1d2126, 0xa3231d][a.id % 3]), M.darkglass);
  if (a.dark) { const q = P(box(0.09, 0.035, 0.012), std({ color: 0x8c1410, emissive: 0xff2a14, emissiveIntensity: 0, roughness: 0.3 }), 0, 0.68, 0.94); q.castShadow = false; g.userData.lights = (o) => { q.material.emissiveIntensity = 0.75 * (o.night || 0); }; } // no light, but the reflector on the tail answers the headlights
  else if (a.lamp) { const h = aim(sprite(g, 0xfff0d8, 0, 0.94, -0.62, 1), '-1.0'), t = aim(sprite(g, 0xff2412, 0, 0.74, 0.95, 0.5), '1.0'); g.userData.lights = (o) => { const n = o.night || 0, d = o.dim ?? 1; h.visible = o.front !== false; h.scale.setScalar(0.95 + n * 1.3); h.material.opacity = (0.8 + 0.2 * n) * d; h.material.color.setRGB(1.6 + n * 2, 1.4 + n * 1.8, 1.15 + n * 1.5); t.visible = o.back !== false && (n > 0 || !!o.brake); t.scale.setScalar(o.brake ? 0.9 : 0.55); t.material.opacity = (o.brake ? 0.9 : 0.5) * d; }; } else g.userData.lights = () => {};
  g.userData.pose = (dt, u) => { for (const w of W) w.rotation.x -= (u * dt) / 0.3; }; return blob(g, 2, 0.6);
}
