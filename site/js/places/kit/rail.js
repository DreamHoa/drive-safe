// Guard rail.
import * as THREE from '../../../lib/three.module.js';
import { mergeG } from '../../models/kit/shape.js';
import { piece, small, box } from './ground.js';

export function guardRail(view, g, P, x, side) {
  const sh = [[0, 0.52], [0.02, 0.535], [0.07, 0.56], [0.08, 0.59], [0.07, 0.62], [0.02, 0.655], [0, 0.69], [0.02, 0.725], [0.07, 0.76], [0.08, 0.79], [0.07, 0.82], [0.02, 0.845], [0, 0.86]], K = sh.length, n = P / 10, pos = [], idx = []; for (let j = 0; j <= n; j++) for (const [dx, y] of sh) pos.push(x - side * dx, y, -P / 2 + j * 10); for (let j = 0; j < n; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i; idx.push(a, a + 1, a + K, a + 1, a + K + 1, a + K); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); piece(view, g, q, view.m.rail, true);
  const l = [], j = []; for (let z = -P / 2 + 2; z < P / 2; z += 4) { l.push(box(0.12, 0.9, 0.14, x + side * 0.15, 0.4, z), box(0.12, 0.2, 0.2, x + side * 0.07, 0.69, z)); j.push(box(0.012, 0.3, 0.012, x - side * 0.082, 0.69, z + 1.95)); } piece(view, g, mergeG(l), view.m.post, true); small(piece(view, g, mergeG(j), view.m.dark));
}
