// Someone at the kerb with a raised arm, or a worker directing traffic.
import * as THREE from '../../../lib/three.module.js';
import { person } from './body.js';

export default function waver(a) { // someone at the kerb with a raised arm
  const g = person({ who: ['f1', 'm1', 'f2', 'm4'][a.id % 4] }), pose = g.userData.pose; let arm = null, fore = null; g.traverse((o) => { if (o.name.endsWith('R_UpperArm')) arm = o; if (o.name.endsWith('R_Forearm')) fore = o; }); if (!arm) return g; const q0 = arm.quaternion.clone(), q1 = fore.quaternion.clone(), e = new THREE.Euler(), q = new THREE.Quaternion(); let t = 0;
  g.userData.pose = (dt, u, s) => { pose(dt, u, s); t += dt; arm.quaternion.copy(q0).multiply(q.setFromEuler(e.set(0, 0, 0))); arm.rotation.z += 0; arm.quaternion.multiply(q.setFromEuler(e.set(a.wx ?? 0, a.wy ?? 0, a.wz ?? -1.9))); fore.quaternion.copy(q1).multiply(q.setFromEuler(e.set(0, 0, 0.25 + 0.3 * Math.sin(t * 6)))); }; return g;
}
