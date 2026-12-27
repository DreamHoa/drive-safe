// A sign with writing on it: readable from the front, reflected back with left-hand traffic (userData.text).
import * as THREE from '../../../../lib/three.module.js';

export const plate = (t, w, h) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.05 })); q.frustumCulled = false; q.userData.text = 1; return q; };
