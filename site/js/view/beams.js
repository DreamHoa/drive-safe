// The light other cars throw on the road in front of them.
import * as THREE from '../../lib/three.module.js';
import { placeAt } from './course.js';

export function fan(view, S, z) {
  const q = view.fans, p = view.P, k = p.night * 0.055 + Math.max(0, p.lamps - p.night) * 0.01, m = (view.mm ??= new THREE.Matrix4()); let n = 0; q.visible = k > 0.004; if (!q.visible) return;
  const put = (s0, x, turn, half) => { if (n >= 24) return; const p = placeAt(view, s0, x), h = p.h + turn * view.sd, s = Math.sin(h), c = Math.cos(h), Z0 = p.z - c * half, x0 = p.x + s * half; m.set(c * 16, 0, -s * 26, x0, 0, 0, 0, 0.035 + p.y, s * 16, 0, c * 26, Z0, 0, 0, 0, 1); m.elements[4] = k; q.setMatrixAt(n++, m); };
  for (const a of S.actors) if (!a.hidden && a.role !== 'parked' && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 220) put(a.s, a.x, a.h, a.l / 2); for (const o of view.opp) if (o.z > -30 && o.z < 200) put(o.z - z, o.x, Math.PI, 2.3);
  q.count = n; q.instanceMatrix.needsUpdate = true;
}
