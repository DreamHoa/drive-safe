// All plants of this country (PLANT), and the detailed ones close to the car.
import * as THREE from '../../../../lib/three.module.js';
import { GLOW } from '../stock.js';
import { bamboo } from './bamboo.js';
import { banana } from './banana.js';
import { broad } from './broad.js';
import { palm } from './palm.js';
import { rice } from './rice.js';
import { shrub } from './shrub.js';

export const PLANT = {}; // name -> { near, far, swap: distance from which the simple one stands in, cap: most detailed ones at a time }
export function growAll() {
  if (PLANT.palm0) return; [8, 10.5, 13].forEach((h, i) => { PLANT['palm' + i] = { near: palm(h, 1), far: palm(h, 0), swap: 62, cap: 16 }; }); PLANT.banana = { near: banana(1), far: banana(0), swap: 38, cap: 16 }; PLANT.bamboo = { near: bamboo(1), far: bamboo(0), swap: 55, cap: 8 };
  for (const [n, r] of [['mango0', 0], ['mango1', 0], ['rain', 1]]) PLANT[n] = { near: broad(r, 1), far: broad(r, 0), swap: 58, cap: 24 };
  PLANT.bush = { far: shrub(0) }; PLANT.bloom = { far: shrub(1, 8) }; PLANT.rice = { far: rice(), detail: 1 };
}
// every frame: lamps and shop windows follow the time of day; detailed palms, bananas and bamboo stand around the car
export function plantsNear(w, S, z) {
  const env = w.root.userData.env, per = env === 'hwy' ? 840 : 480, k = w.phM, p = w.P, dim = Math.max(0, p.lamps - p.night), e = p.night * 1.5 + dim * 0.55, o = (w.phO ??= new THREE.Object3D()), c = (w.phC ??= new THREE.Color()); for (const n of GLOW) k['x' + n].emissiveIntensity = e * { sky: 0.7, city: 1.5, rural: 1.2 }[n]; k.dark.value = p.night; for (const m of [k.leaf, k.leafSmall, k.leafFar]) m.color.set(0xfff6e2).multiplyScalar(1 + 1.6 * (p.rain || 0)); /* or crowns turn black against a rainy sky */ k.clear.value = Math.exp(-p.fog * 260) * (1 - 0.8 * (p.rain || 0)); k.hillTop.value = 1 - 0.75 * dim; k.hill.color.copy(p.hor); if (w.root.userData.hills) w.root.userData.hills.visible = p.fog < 0.004; /* rain and fog swallow them */ k.glow.value = p.night * (env === 'city' ? 0.28 : env === 'rural' ? 0.035 : 0.05); k.shop.emissiveIntensity = p.night * (env === 'rural' ? 0.13 : 0.5) + dim * 0.12; k.road.emissiveIntensity = p.night * 0.16 + dim * 0.05; k.white.roughness = k.yellow.roughness = 0.6 - p.wet * 0.3;
  for (const n in PLANT) { const t = PLANT[n], l = t.lists?.[env]; if (!t.swap) continue; let i = 0; if (!t.inst) { if (!l) continue; t.inst = [new THREE.InstancedMesh(t.near, k.leaf, t.cap)]; t.pin = new THREE.InstancedBufferAttribute(new Float32Array(t.cap * 3), 3); t.near.setAttribute('pin', t.pin); for (const q of t.inst) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; w.scene.add(q); } }
    if (l) for (const [x, y, tz, ry, s, sy] of l) { if (i >= t.cap) break; const zz = tz + Math.round((z - tz - (t.swap - 14) / 2) / per) * per, d = z - zz; if (d > t.swap || d < -14) continue; t.pin.setXYZ(i, x, zz, 0.5); o.position.set(x, y, zz); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); for (const q of t.inst) { q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.setScalar(0.84 + 0.3 * ((Math.sin(x * 12.9 + tz * 7.3) + 1) / 2))); } i++; } t.pin.needsUpdate = true; for (const q of t.inst) { q.count = i; q.visible = i > 0; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; } }
}
