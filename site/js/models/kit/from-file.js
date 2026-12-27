// A whole model out of one .glb file, for kinds that need no code of their own ("file" in things.json or fleet.json).
// Metres, on the ground, front towards -z in three.js (in Blender: front towards +y). Parts with one of these names move:
//   roll    turns while the thing rolls (origin in its middle)      hinge   opens and shuts (origin on the hinge)
import * as THREE from '../../../lib/three.module.js';
import { glb } from './files.js';
import { blob } from './materials.js';

const MOVING = ['roll', 'hinge'];
export async function fromFile(path, [l, w] = [0, 0]) {
  const { scene } = await glb(path.replace(/\.glb$/, '')); scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  return () => { const g = new THREE.Group(), s = scene.clone(true); g.add(s); for (const k of MOVING) { const o = s.getObjectByName(k); if (o) g.userData[k] = o; } return l ? blob(g, l, w) : g; };
}
