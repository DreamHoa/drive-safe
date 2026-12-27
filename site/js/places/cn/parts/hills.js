// Hills on the horizon.
import * as THREE from '../../../../lib/three.module.js';
import { still } from '../../kit/ground.js';
import { beyond } from '../../kit/land.js';

export function hills(view, root, env) {
  const pos = [], idx = [], nn = 220; for (let i = 0; i <= nn; i++) { const a = (i / nn) * Math.PI * 2, R = 2300, h = 90 + 70 * Math.sin(a * 5 + 1) + 55 * Math.sin(a * 11) + 24 * Math.sin(a * 23 + 2) + 12 * Math.sin(a * 47) + 6 * Math.sin(a * 101); pos.push(Math.sin(a) * R, -30, Math.cos(a) * R, Math.sin(a) * R * 1.12, Math.max(18, h) * (env === 'rural' ? 0.8 : 1.1), Math.cos(a) * R * 1.12); } for (let i = 0; i < nn; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); view.hillM ??= still(new THREE.MeshBasicMaterial({ color: 0x88a0ac, side: THREE.DoubleSide, fog: false })); const h = new THREE.Mesh(g, view.hillM); h.frustumCulled = false; h.renderOrder = -5; root.add(h); root.userData.hills = h; beyond(view, h, -1.5, env === 'rural' ? 0x464b1b : 0x3d4419);
}
