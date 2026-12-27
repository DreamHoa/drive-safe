// A row of cones; each can be knocked over.
import * as THREE from '../../../lib/three.module.js';
import { keep, painted, sprite, std } from '../kit/materials.js';
import { coneGeo, hot } from './parts.js';

export default function cones(a) {
  const g = new THREE.Group(), n = (a.list ||= [[0, 0]]).length, M = keep('mcone', () => painted({ roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.02 })), m = new THREE.InstancedMesh(coneGeo(), M, n), o = new THREE.Object3D(), fly = {}; m.frustumCulled = false; m.castShadow = true; g.add(m); g.userData.flip = 1;
  const set = (i, x, y, z, rx, rz) => { o.position.set(x, y, z); o.rotation.set(rx, i * 1.1, rz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }; a.list.forEach(([x, s], i) => set(i, x, 0, -s, 0, 0));
  const L = a.list.length > 8 ? a.list.map(([x, s], i) => (i % 3 ? null : { i, s: hot(sprite(g, 0xffa428, x, 0.8, -s, 0.55)) })).filter(Boolean) : [], lamp = L.length && new THREE.InstancedMesh(keep('clamp', () => new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10)), keep('amb', () => std({ color: 0xff8a10, roughness: 0.3, emissive: 0xff7a00, emissiveIntensity: 0.6 })), L.length); // small amber flashers on every third cone of a closed lane
  const shine = (q) => M.color.setScalar(1 + 3 * Math.max(0, 1 - Math.abs((q.night || 0) - 0.75) / 0.25)); g.userData.lights = shine; // fluorescent paint and reflective collars: in dusky light they stand out far more than anything round them
  if (lamp) { L.forEach(({ s }, i) => { o.position.set(s.position.x, 0.76, s.position.z); o.rotation.set(0, 0, 0); o.updateMatrix(); lamp.setMatrixAt(i, o.matrix); }); lamp.frustumCulled = false; g.add(lamp); g.userData.lights = (q) => shine(q) && L.forEach(({ i, s }) => { s.visible = !a.down?.[i] && ((q.time * 1.6 + i * 0.09) % 1) < 0.22; s.scale.setScalar(0.5 + 0.5 * (q.night || 0)); s.material.opacity = (q.dim ?? 1) * (0.55 + 0.45 * (q.night || 0)); }); }
  g.userData.pose = (dt) => { for (const i in a.down || {}) { const f = (fly[i] ??= { t: 0, x: a.list[i][0], s: a.list[i][1] }), [side, v] = a.down[i]; if (f.t > 1.6) continue; f.t += dt; const k = Math.max(0, 1 - f.t / 1.6); f.x += side * (1 + v * 0.1) * k * dt; f.s += v * 0.75 * k * dt; set(+i, f.x, Math.max(0.12 * Math.min(1, f.t * 6), 0.9 * Math.sin(Math.min(1, f.t / 0.7) * 3.14)), -f.s, Math.min(1.5, f.t * 5) + 9 * f.t * k, 0); } }; return g;
}
