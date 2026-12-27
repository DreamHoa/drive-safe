// A road crossing over the motorway.
import * as THREE from '../../../../lib/three.module.js';
import { mergeG } from '../../../models/kit/shape.js';
import { box, piece } from '../../kit/ground.js';

export function overbridge(view, g) {
  const m = view.m;
  piece(view, g, mergeG([box(70, 1.6, 9, -6, 7.0, 0), box(70, 0.35, 9.8, -6, 7.9, 0), box(70, 0.8, 0.2, -6, 8.5, 4.8), box(70, 0.8, 0.2, -6, 8.5, -4.8), ...[-8.7, 13.5, -31].flatMap((x) => [-2.6, 2.6].map((z) => new THREE.CylinderGeometry(0.65, 0.65, 6.3, 24).translate(x, 3.1, z))), ...[-8.7, 13.5, -31].map((x) => box(1.6, 0.7, 8, x, 6.0, 0))]), m.concrete, true);
}
