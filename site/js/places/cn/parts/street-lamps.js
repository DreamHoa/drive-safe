// Street lamps with their light on the ground, and litter bins. Where the light falls is in view/shaders.js (every 30 m).
import * as THREE from '../../../../lib/three.module.js';
import { mergeG, rb } from '../../../models/kit/shape.js';
import { box, piece, small } from '../../kit/ground.js';

export function streetLamps(view, tile) {
  const m = view.m;
  const lp = [], lh = [], pools = [], bin = []; for (const s of [1, -1]) for (const z of [15, 45, 75, 105]) for (const [x, d] of [[4.9, -1], [-14.8, 1]]) { lp.push(new THREE.CylinderGeometry(0.06, 0.11, 8.5, 14).translate(x, 4.2, s * z), new THREE.CylinderGeometry(0.16, 0.18, 0.7, 14).translate(x, 0.45, s * z), new THREE.CylinderGeometry(0.035, 0.05, 2.4, 10).rotateZ(Math.PI / 2 - d * 0.12).translate(x + d * 1.15, 8.55, s * z)); lh.push(box(0.75, 0.08, 0.26, x + d * 2.4, 8.62, s * z)); pools.push(new THREE.PlaneGeometry(19, 25).rotateX(-Math.PI / 2).translate(x + d * 3, 0.03, s * z)); } for (const s of [1, -1]) for (const z of [31, 72]) bin.push(rb(0.5, 0.95, 0.42, 0.05).translate(6.8, 0.62, s * z), rb(0.5, 0.95, 0.42, 0.05).translate(-16.6, 0.62, s * z)); piece(view, tile, mergeG(lp), m.dark, true); piece(view, tile, mergeG(lh), m.lamp); { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(lh.flatMap((g) => { g.computeBoundingBox(); const b = g.boundingBox; return [(b.min.x + b.max.x) / 2, b.min.y - 0.05, (b.min.z + b.max.z) / 2]; }), 3)); const q = new THREE.Points(h, m.halo); q.frustumCulled = false; q.renderOrder = 5; tile.add(q); } piece(view, tile, mergeG(pools), m.pool, false, false); small(piece(view, tile, mergeG(bin), m.dark, true));
}
