// The traffic lights over the junctions of the town, always red. Those that change belong to a danger: models/signs/signal.js
import * as THREE from '../../../../lib/three.module.js';
import { mergeG, rb } from '../../../models/kit/shape.js';
import { piece } from '../../kit/ground.js';

export function signals(view, tile) {
  const m = view.m;
  const sg = [], bx = [], gr = [], of = []; for (const s of [-1, 1]) { const px = s < 0 ? 4.9 : -14.8, d = s < 0 ? -1 : 1, z = s * 13.4; sg.push(new THREE.CylinderGeometry(0.09, 0.14, 6.6, 16).translate(px, 3.3, z), new THREE.CylinderGeometry(0.05, 0.08, 6.4, 12).rotateZ(Math.PI / 2).translate(px + d * 3.2, 6.2, z)); for (const k of [3, 5.8]) { const x = px + d * k; bx.push(rb(1.35, 0.46, 0.2, 0.06).translate(x, 6.2, z)); for (let i = 0; i < 3; i++) (i === 2 ? gr : of).push(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 24).rotateX(Math.PI / 2).translate(x - s * (i - 1) * 0.42, 6.2, z - s * 0.12)); } } piece(view, tile, mergeG(sg), m.dark, true); piece(view, tile, mergeG(bx), m.off, true); piece(view, tile, mergeG(gr), m.green); piece(view, tile, mergeG(of), m.off);
}
