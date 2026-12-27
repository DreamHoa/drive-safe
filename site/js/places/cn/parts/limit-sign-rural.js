// Speed limit of the country road.
import * as THREE from '../../../../lib/three.module.js';
import { limitSign } from '../../../models/kit/sign-face.js';
import { piece } from '../../kit/ground.js';

export function limitSign70(view, g) {
  const t70 = limitSign(70); piece(view, g, new THREE.CylinderGeometry(0.05, 0.05, 2.8, 12).translate(4.6, 1.4, 0), view.m.post, true); const s = new THREE.Mesh(new THREE.CircleGeometry(0.4, 40), new THREE.MeshStandardMaterial({ map: t70, roughness: 0.5, emissiveMap: t70, emissive: 0xffffff, emissiveIntensity: 0.05 })); s.position.set(4.6, 2.6, 0.07); s.userData.text = 1; piece(view, g, new THREE.CylinderGeometry(0.4, 0.4, 0.02, 32).rotateX(Math.PI / 2).translate(4.6, 2.6, 0.04), view.m.post); g.add(s);
}
