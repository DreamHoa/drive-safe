// A reflective vest, as the law asks of whoever gets out on a motorway: fluorescent cloth with two bands that shine back in headlights.
import * as THREE from '../../../lib/three.module.js';
import { keep, std } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';

const tube = (y0, y1, k) => new THREE.CylinderGeometry(0.222 * k, 0.216 * k, y1 - y0, 20, 1, true).scale(1, 1, 0.92).translate(0, (y0 + y1) / 2, 0);
export function vest(g) {
  const cloth = keep('vest', () => std({ color: 0xc8e020, emissive: 0xb8d818, emissiveIntensity: 0.06, roughness: 0.8, side: THREE.DoubleSide })), band = keep('vestband', () => std({ color: 0xd8dcdc, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.35, side: THREE.DoubleSide })), v = new THREE.Group();
  v.add(mesh(tube(0.93, 1.42, 1), cloth), mesh(tube(1.02, 1.08, 1.02), band), mesh(tube(1.2, 1.26, 1.02), band)); g.add(v); g.updateMatrixWorld(true);
  let spine = null; g.traverse((o) => { if (!spine && /_Spine1$/.test(o.name)) spine = o; }); if (spine) { const p = spine.getWorldPosition(new THREE.Vector3()); v.position.set(p.x, 0, p.z - 0.01); v.updateMatrixWorld(true); spine.attach(v); } // leans and turns with the body
  g.traverse((o) => (o.frustumCulled = false)); g.userData.lights = (o) => { cloth.emissiveIntensity = 0.06 + 0.5 * (o.night || 0); band.emissiveIntensity = 0.05 + 2.2 * (o.night || 0); }; return g;
}
