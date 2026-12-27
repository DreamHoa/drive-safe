// "Keep your distance".
import * as THREE from '../../../../lib/three.module.js';
import { guideSign } from '../../../models/kit/sign-face.js';
import { piece } from '../../kit/ground.js';
import { plate } from './sign-plate.js';

export function distanceSign(view, g) {
  const m = view.m;
  piece(view, g, new THREE.CylinderGeometry(0.06, 0.06, 3, 12).translate(10.3, 1.5, 0), m.post, true); const s = plate(guideSign([['保持车距', 0.5, 0.52, 150, 'center']], 768, 320), 2.4, 1); s.position.set(10.3, 3, 0.08); g.add(s);
}
