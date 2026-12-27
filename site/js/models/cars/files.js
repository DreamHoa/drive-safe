// Reads a vehicle file and gets it ready: levels of detail, wheels, lamps, plates. How such a file is built: 交接/换素材.md
import * as THREE from '../../../lib/three.module.js';
import { filesFor, FILES as META, bigFile } from '../../core/fleet.js';
import { glb } from '../kit/files.js';
import { M } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';

export const CAR = {};
export const CARFILES = filesFor('cn');
// One vehicle file. Missing or broken: a warning, and build() takes another car of the same class (modelOf in fleet.js)
export async function loadCar(n) {
  try { if (!CAR[n]) CAR[n] = prepCar(n, (await glb('cars/' + n)).scene, META[n]); return true; } catch (e) { delete CAR[n]; console.warn(`car file ${n}: ${e?.message || e}; another one takes its place`); return false; }
}

// ---- vehicles
// Node names in a car file: hi, mid, lo (levels of detail), wheel (one front-left wheel around its own axle, placed at
// meta.wheels), tail, brake, ind, head, drl (lamps, lit at run time), shadow (baked dark patch on the road under the car).
const PARTS = ['hi', 'mid', 'lo', 'wheel', 'tail', 'brake', 'ind', 'head', 'drl', 'shadow'], LAMPS = ['tail', 'brake', 'ind', 'head', 'drl'];
export function prepCar(name, scene, meta) {
  scene.updateMatrixWorld(true); const out = { name, hi: [], mid: [], lo: [], wheel: [], meta: { ...meta } };
  const take = (o) => { const g = o.geometry.clone(); if (g.attributes.position.isInterleavedBufferAttribute || g.attributes.position.normalized || !(g.attributes.position.array instanceof Float32Array)) { const a = g.attributes.position, f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); } g.applyMatrix4(o.matrixWorld); return g; };
  scene.traverse((o) => {
    if (!o.isMesh) return; let p = o; while (p && !PARTS.includes(p.name)) p = p.parent; const part = p ? p.name : 'hi', m = o.material, n = m.name; if (LAMPS.includes(part)) { out[part] = take(o); return; }
    if (part === 'shadow') { out.shadow = mesh(take(o), new THREE.MeshBasicMaterial({ alphaMap: m.map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0, 0, false); return; }
    let mat = m; if (/^glassd/.test(n)) mat = out.meta.gen ? M.glassR : M.darkglass; else if (/^glass/.test(n)) mat = out.meta.gen ? M.glassF : M.glass; else if (/^coverr/.test(n)) mat = M.coverR; else if (/^coverl/.test(n)) mat = M.coverL; else if (/^cover/.test(n)) mat = M.cover; else if (n === 'mix') mat = 'mix'; else if (/^led/.test(n)) mat = M.led; else if (/^paint/.test(n)) mat = 'paint'; else if (/^(seat|int|driver)/.test(n)) { m.envMapIntensity = 0.35; m.userData.clean = 1; } else if (/^(chrome|mirror|lens|refl)/.test(n)) m.userData.clean = 1;
    if (mat.isMaterial) { if (!mat.transparent) mat.side = THREE.FrontSide; if (mat.map) mat.map.anisotropy = 8; } if (mat === 'paint') { if (m.aoMap) out.ao = m.aoMap; if (m.map) { out.wear = m.map; m.map.anisotropy = 8; } } const e = { g: take(o), m: mat }; if (n.startsWith('led')) { const a = e.g.attributes.position, b = e.g.attributes.normal, u = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { const back = b.getZ(i) > 0; u[i * 2] = 0.5 + (back ? 1 : -1) * a.getX(i) / (back ? 1.32 : 1.92); u[i * 2 + 1] = (a.getY(i) - 2.43) / 0.56; if (a.getZ(i) > 0) u[i * 2 + 1] = (a.getY(i) - 2.43) / 0.24; else u[i * 2 + 1] = (a.getY(i) - 2.73) / 0.26; } e.g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } out[part].push(e);
  });
  if (!out.hi.length) throw new Error('no parts called hi');
  { const q = out.meta, b = new THREE.Box3(); for (const e of out.hi) { e.g.computeBoundingBox(); b.union(e.g.boundingBox); } const v = b.getSize(new THREE.Vector3()); q.l ??= v.z; q.w ??= v.x; q.h ??= v.y; q.tail ??= [q.w * 0.36, q.h * 0.58, q.l * 0.46]; q.head ??= [q.w * 0.36, q.h * 0.46, -q.l * 0.45]; q.big ??= bigFile(name); if (out.wheel.length && !q.wheels) { console.warn(`car file ${name}: no wheels in fleet.json`); out.wheel = []; } }
  if (!out.lo.length) out.lo = out.hi; if (!out.mid.length) out.mid = null;
  // glare sits in the middle of the lamp glass
  const mid = (g, t) => { if (!g) return t; const a = g.attributes.position, q = [0, 0, 0]; let n = 0; for (let i = 0; i < a.count; i++) if (a.getX(i) > 0.3) { q[0] += a.getX(i); q[1] += a.getY(i); q[2] += a.getZ(i); n++; } return n ? q.map((v) => v / n) : t; };
  const mt = out.meta; out.tp = mid(out.tail, mt.tail); out.hp = mid(out.head, mt.head);
  // find the bodywork behind the plate so the number plate sits flush
  const ray = new THREE.Raycaster(), test = out.hi.map((e) => new THREE.Mesh(e.g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))), L = out.meta.l;
  const probe = (y, d) => { ray.set(new THREE.Vector3(0, y, d * (L / 2 + 1)), new THREE.Vector3(0, 0, -d)); let best = null; for (const x of [-0.2, 0, 0.2]) { ray.ray.origin.x = x; const h = ray.intersectObjects(test)[0]; if (h && (best === null || (h.point.z - best) * d > 0)) best = h.point.z; } return best === null ? d * L / 2 : best; };
  const y1 = out.meta.plate ? out.meta.plate[1] : 0.62, y2 = out.meta.plateF ? out.meta.plateF[1] : 0.42; out.pl = [[y1, probe(y1, 1) + 0.012], [y2, probe(y2, -1) - 0.012], !!mt.big]; if (mt.back) out.backZ = probe(2.2, 1) + 0.012;
  // new cars: lean the plate with the panel and keep all four corners clear of it
  if (out.meta.gen) out.pl.forEach((q, i) => { if (i > 1) return; const d = i ? -1 : 1, at = (y) => Math.max(...[-0.23, -0.12, 0, 0.12, 0.23].map((x) => { ray.set(new THREE.Vector3(x, y, d * (L / 2 + 1)), new THREE.Vector3(0, 0, -d)); const h = ray.intersectObjects(test)[0]; return h ? h.point.z * d : -9; })), a = at(q[0] + 0.065), b = at(q[0] - 0.065), t = Math.max(-0.35, Math.min(0.35, Math.atan2(b - a, 0.13))); q[1] = d * (Math.max((a + b) / 2, at(q[0])) + 0.008); q[2] = t; });
  return out;
}
export { LAMPS };
