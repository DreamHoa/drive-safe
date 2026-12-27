// Spray behind everything that rolls fast on a wet road.
import * as THREE from '../../lib/three.module.js';
import { placeAt } from './course.js';

// Spray behind everything that rolls fast on a wet road.
export function spray(view, S, time, z) {
  const q = view.mist, wet = view.P.rain, m = (view.mm ??= new THREE.Matrix4()); let n = 0; q.visible = wet > 0.02; if (!q.visible) return;
  const trail = (x, back, v, big, dir, id) => { const k = Math.min(1, Math.max(0, v - 7) / 18) * wet; if (k <= 0) return; for (let j = 0; j < 6 && n < 90; j++) { const f = (j + ((time * v) / 2.2 + id * 0.37) % 1) / 6, d = 0.2 + f * (big ? 17 : 11), s = (big ? 0.75 : 0.5) + f * (big ? 2.1 : 1.35), q0 = placeAt(view, back - dir * d, x + (j % 2 ? 0.55 : -0.55)); m.elements.fill(0); m.elements[0] = s; m.elements[5] = k * (big ? 0.3 : 0.22) * Math.min(1, f * 9) * (1 - f) ** 1.3; m.elements[10] = (id * 1.7 + j * 2.3 + Math.floor((time * v) / 2.2 + id * 0.37)) % 6.28; m.elements[12] = q0.x; m.elements[13] = s * 0.62 + q0.y; m.elements[14] = q0.z; m.elements[15] = 1; q.setMatrixAt(n++, m); } };
  const near = S.actors.filter((a) => !a.hidden && a.u > 7 && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 170).sort((a, b) => Math.abs(a.s - S.ego.s) - Math.abs(b.s - S.ego.s)); for (const a of near.slice(0, 9)) { const c = Math.cos(a.h) < 0 ? -1 : 1; trail(a.x, a.s - (c * a.l) / 2, a.u, a.l > 6.5, c, (a.id * 7) % 11); }
  for (const [i, o] of view.opp.entries()) if (o.z > -20 && o.z < 170) trail(o.x, o.z - z + 2.4, o.v, false, -1, i);
  q.count = n; q.instanceMatrix.needsUpdate = true;
}
