// One rock on the road.
import * as THREE from '../../../lib/three.module.js';
import { blob } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import { stoneGeo, rockMat } from './stones.js';

export default function rock(a) { const g = new THREE.Group(), s = a.size || 1, m = mesh(stoneGeo(a.id % 4), rockMat(), 0, 0.31 * s, 0); m.scale.set(0.98 * s, 0.84 * s, 1.04 * s); m.rotation.y = a.id * 1.3; m.receiveShadow = true; g.add(m); return blob(g, 0.95 * s, 0.9 * s); }
