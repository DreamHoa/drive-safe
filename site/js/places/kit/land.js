// The land beside the road and its hills.
import * as THREE from '../../../lib/three.module.js';
import { piece } from './ground.js';

export function land(view, g, P, x0, x1, mat, amp, base = -0.4, dir = 1, shade = 0) { // shade: how dark the ground gets under the trees, from 6 m off the road
  const nx = 30, nz = 28, geo = new THREE.PlaneGeometry(1, P, nx, nz).rotateX(-Math.PI / 2), p = geo.attributes.position, u = geo.attributes.uv, k = (Math.PI * 2) / P; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, z = p.getZ(i), d = Math.abs(x1 - x0) * t * t, x = x0 + dir * d; p.setXYZ(i, x, base + hill(d, x, z * k, amp), z); u.setXY(i, x / 4, z / 4); } if (dir < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } geo.computeVertexNormals(); { const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const d = Math.abs(p.getX(i) - x0), z = p.getZ(i) * k; c.fill(1 - shade * Math.min(1, Math.max(0, (d - 5) / 6)) * Math.min(1, Math.max(0.2, (110 - d) / 50)) + 0.1 * Math.sin(z * 3 + d * 0.09) * Math.sin(z * 7 - d * 0.05), i * 3, i * 3 + 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); } piece(view, g, geo, mat);
}
export function hill(d, x, zk, amp) { return amp * (1 - Math.exp(-d / 60)) * (0.7 + 0.5 * Math.sin(zk + x * 0.021) + 0.35 * Math.sin(zk * 2 + x * 0.045)); }
