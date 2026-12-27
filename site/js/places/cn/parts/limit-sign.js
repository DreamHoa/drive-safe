// Speed limit of the motorway.
import * as THREE from '../../../../lib/three.module.js';
import { limitSign } from '../../../models/kit/sign-face.js';
import { piece } from '../../kit/ground.js';
import { plate } from './sign-plate.js';

export function limitSign120(view, g) {
  const m = view.m;
  piece(view, g, new THREE.CylinderGeometry(0.06, 0.06, 3.2, 12).translate(10.1, 1.6, 0), m.post, true); const s = plate(limitSign(120), 1.2, 1.2); s.geometry = new THREE.CircleGeometry(0.62, 40); s.position.set(10.1, 3.2, 0.08); g.add(s);
}
