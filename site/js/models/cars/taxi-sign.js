// The lamp on a taxi ("extra": "taxiSign" in fleet.json).
import * as THREE from '../../../lib/three.module.js';
import { std } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import { zh } from '../kit/sign-face.js';
import { canvasTex } from '../kit/tex.js';

export const taxiSignTex = () => canvasTex(256, 64, (c) => { c.fillStyle = '#f0f0ec'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#123'; c.font = `700 42px ${zh}`; c.textAlign = 'center'; c.fillText('出租 TAXI', 128, 47); });
export function taxiSign(g) {
  const s = mesh(new THREE.BoxGeometry(0.58, 0.13, 0.17), std({ map: taxiSignTex(), emissive: 0xffd65a, emissiveMap: taxiSignTex(), emissiveIntensity: 0.6, roughness: 0.4 }), 0, 1.6, 0.0); g.add(s); return g;
}
