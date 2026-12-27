// The far part of the bonnet, seen over the dashboard.
import * as THREE from '../../../lib/three.module.js';
import { paint } from '../kit/paint.js';

export function egoHood(color) { // only the far part of the bonnet shows above the dashboard
  const n = 32, m = 16, pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, u = (i / n) * 2 - 1, w = 0.9 - 0.13 * t ** 3, z = -0.5 - 1.75 * t - 0.16 * (1 - u * u) * t, y = 0.9 - 0.13 * t - 0.12 * t ** 5 - 0.055 * Math.abs(u) ** 5 + 0.022 * Math.exp(-(((Math.abs(u) - 0.6) / 0.09) ** 2)) * (1 - t * 0.5); pos.push(u * w, y, z); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const q = paint(color).clone(); q.side = THREE.DoubleSide; return new THREE.Mesh(g, q);
}
