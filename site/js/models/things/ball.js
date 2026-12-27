// A ball rolling into the road.
import * as THREE from '../../../lib/three.module.js';
import { std } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import { canvasTex, rand } from '../kit/tex.js';

export const ballTex = () => canvasTex(256, 128, (c) => { c.fillStyle = '#e6e6e1'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#c62a1f'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 32, 128); c.fillStyle = 'rgba(60,50,40,.18)'; for (let i = 0; i < 300; i++) c.fillRect(rand() * 256, rand() * 128, 3, 2); });
export default function ball() {
  const g = new THREE.Group(); const m = mesh(new THREE.SphereGeometry(0.12, 24, 18), std({ map: ballTex(), roughness: 0.55 }), 0, 0.12); g.add(m); g.userData.roll = m; return g;
}
