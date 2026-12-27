// Gantry with direction signs over the motorway.
import * as THREE from '../../../../lib/three.module.js';
import { mergeG } from '../../../models/kit/shape.js';
import { guideSign } from '../../../models/kit/sign-face.js';
import { box, piece } from '../../kit/ground.js';
import { plate } from './sign-plate.js';

export function gantry(view, g) {
  const m = view.m;
  const l = [box(0.35, 7.6, 0.35, 9.9, 3.8, 0), box(0.35, 7.6, 0.35, -7.9, 3.8, 0)]; for (const y of [6.1, 7.5]) for (const z of [-0.35, 0.35]) l.push(box(18, 0.11, 0.11, 1, y, z)); l.push(box(5.6, 2.8, 0.04, 5.4, 6.9, 0.46), box(5.6, 2.8, 0.04, -2.4, 6.9, 0.46)); // sign backs, seen in the mirrors
  for (let x = -7.9; x < 9.9; x += 1.1) l.push(box(0.06, 1.4, 0.06, x, 6.8, 0.35), new THREE.BoxGeometry(0.05, 1.75, 0.05).rotateZ(0.67).translate(x + 0.55, 6.8, 0.35)); piece(view, g, mergeG(l), m.post, true); const a = plate(guideSign([['滨江  临港', 0.08, 0.3, 120], ['24 km', 0.94, 0.3, 90, 'right'], ['出口 218B', 0.08, 0.7, 92], ['2 km', 0.94, 0.7, 90, 'right']]), 5.6, 2.8); a.position.set(5.4, 6.9, 0.5); g.add(a); const b = plate(guideSign([['云岭  直行', 0.5, 0.36, 120, 'center'], ['↑', 0.5, 0.74, 130, 'center']]), 5.6, 2.8); b.position.set(-2.4, 6.9, 0.5); g.add(b);
}
