// Strips of road, dashed lines, boxes; piece() puts one into a tile, small() marks what only the driver sees, pinAt() what turns as a stiff whole on a bend.
import * as THREE from '../../../lib/three.module.js';
import { M } from '../../models/kit/materials.js';

export const strip = (x0, x1, len, y = 0, uv = 4, seg = 1.5) => { const n = Math.max(1, Math.round(len / seg)), g = new THREE.PlaneGeometry(x1 - x0, len, 1, n).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); return g; };
export const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
export const SMALL = 1, GROUND = 2; // render layers: 0 everything, small things only the driver's eye sees, road surfaces the wet-road reflection must skip
export function still(m) { if (Object.values(M).includes(m)) m = m.clone(); (m.defines ??= {}).NOBEND = ''; m.needsUpdate = true; return m; } // never bent with the road: the car around the driver, far hills
export function pinAt(g, x, z, half) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([x, z, half], i * 3); g.setAttribute('pin', new THREE.BufferAttribute(a, 3)); return g; } // turn as one stiff piece about x, z; half = half its length along the road (at least 0.1). All parts merged into one mesh need it
export function tintAll(g, c, lit = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([c[0], c[1], c[2], lit], i * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; }
export function piece(view, g, geo, mat, cast = false, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; m.frustumCulled = false; if (view.ground.has(mat)) m.layers.set(GROUND); g.add(m); return m; }
export function small(m) { m.layers.set(SMALL); return m; }
export function dashes(P, x, len, gap, w) { const l = []; for (let z = -P / 2; z < P / 2 - 0.1; z += len + gap) l.push(strip(x - w / 2, x + w / 2, len, 0.012, 1, 1.5).translate(0, 0, z + len / 2 + gap / 2)); return l; }
