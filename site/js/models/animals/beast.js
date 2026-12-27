// Animals with bones: how a dog and a cow move their legs.
import { clone as cloneSkinned } from '../../../lib/SkeletonUtils.js';
import * as THREE from '../../../lib/three.module.js';
import { blob } from '../kit/materials.js';
import { WHO } from '../people/body.js';

export function beast(id, cow) {
  const who = WHO[id], g = new THREE.Group(), b = cloneSkinned(who.scene); b.rotation.y = Math.PI; g.add(b); b.traverse((q) => { if (q.isMesh) q.castShadow = true; }); const p = cow ? 'cow' : 'dog', B = {}, get = (n) => { const q = b.getObjectByName(`${p}_${n.replace(/ /g, '_')}`); if (q) B[n] = [q, q.quaternion.clone()]; }; ['L Thigh', 'R Thigh', 'L Calf', 'R Calf', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm', 'Neck', 'Spine1', 'Tail'].forEach(get);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), rot = (n, a) => { if (B[n]) B[n][0].quaternion.copy(B[n][1]).multiply(q.setFromEuler(e.set(0, 0, a))); }; let ph = 0;
  g.userData.pose = (dt, u) => { ph += u * dt * (cow ? 4.6 : 3.1); const go = Math.min(1, u / (cow ? 0.8 : 2)), A = go * (cow ? 0.32 : 0.75), leg = (n, m, o) => { rot(n, Math.sin(ph + o) * A); rot(m, -Math.max(0, Math.cos(ph + o)) * A * 1.2); }; const o = cow ? [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5] : [0, 0.5, Math.PI, Math.PI + 0.5]; leg('L Thigh', 'L Calf', o[0]); leg('R Thigh', 'R Calf', o[1]); leg('L UpperArm', 'L Forearm', o[2]); leg('R UpperArm', 'R Forearm', o[3]); if (!cow) { rot('Spine1', Math.sin(ph) * 0.16 * go); b.position.y = Math.abs(Math.sin(ph)) * 0.07 * go; } rot('Neck', Math.sin(ph * 0.5) * 0.05); };
  return blob(g, cow ? 2.2 : 1.1, cow ? 0.8 : 0.4);
}
