// Power poles along the country road.
import * as THREE from '../../../../lib/three.module.js';
import { mergeG } from '../../../models/kit/shape.js';
import { box, piece } from '../../kit/ground.js';

export function poles(view, tile, P) {
  const m = view.m;
  const pl = [], wr = []; for (let z = -P / 2 + 20; z < P / 2; z += 48) pl.push(new THREE.CylinderGeometry(0.11, 0.17, 9, 12).translate(9.9, 4.5, z), box(1.7, 0.1, 0.1, 9.9, 8.4, z)); for (const x of [9.2, 9.9, 10.6]) wr.push(new THREE.BoxGeometry(0.02, 0.02, P, 1, 1, 24).translate(x, 8.5, 0)); piece(view, tile, mergeG(pl), m.concrete, true); piece(view, tile, mergeG(wr), m.dark);
}
