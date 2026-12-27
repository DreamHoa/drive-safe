// Puts trees into a tile, and swaps in the full models close to the car.
import * as THREE from '../../../lib/three.module.js';
import { NEAR_X } from '../../models/trees/grow.js';
import * as ROAD from '../../sim/road.js';

export function plant(view, group, env, kind, list) { // list of [x, z, height, yaw, y]
  const t = view.trees[kind]; (t.lists[env] ??= []).push(...list); const im = new THREE.InstancedMesh(t.cross, t.im, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, z, h, ry, y], i) => { o.position.set(x, y, z); o.scale.setScalar(h); o.rotation.y = ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, treeTint(c, x, z)); }); im.frustumCulled = false; im.userData.far = 1; group.add(im);
}
export function treeTint(c, x, z) { const a = Math.sin(x * 12.9 + z * 7.3), b = Math.sin(x * 5.1 - z * 3.7), k = 0.95 + 0.17 * a; return c.setRGB(k * (1.02 + 0.13 * b), k, k * (0.92 - 0.12 * b)); } // no two trees quite the same green
export function growNear(view, env, P0, z) { // lists: those of a tile, repeated every P0, and with a * those that stand at one place of the whole road
  // fill the detailed instances around the car
  const o = (view.o3 ??= new THREE.Object3D()), c = (view.c3 ??= new THREE.Color());
  for (const k in view.trees) { const t = view.trees[k]; let n = 0; for (const [l, P] of [[t.lists[env], P0], [t.lists[env + '*'], ROAD.WRAP]]) if (l) for (const [x, tz, h, ry, y] of l) { if (n >= t.cap) break; const rel = z - tz, w = tz + Math.round((rel - (t.near - 14) / 2) / P) * P, d = z - w; if (d > t.near || d < -14 || Math.abs(x + 4.5) >= NEAR_X) continue; o.position.set(x, y, w); o.scale.setScalar(h); o.rotation.y = ry; o.updateMatrix(); t.inst[0].setMatrixAt(n, o.matrix); t.inst[1].setMatrixAt(n, o.matrix); t.inst[1].setColorAt(n, treeTint(c, x, tz)); n++; } for (const q of t.inst) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = true; } if (t.inst[1].instanceColor) t.inst[1].instanceColor.needsUpdate = true; }
}
