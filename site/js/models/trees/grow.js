// Makes a tree out of its file: the full model for close by, finer leaves, light in the crown, and two crossed pictures for further off.
import * as THREE from '../../../lib/three.module.js';
import { col } from '../kit/colour.js';
import { mergeG, V3 } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { leafy } from './leaves.js';
import { portrait } from './portrait.js';

export const NEAR_X = 21.5; // m either side of the middle of the road where trees are full models

// ---- trees: full models close by, two crossed pictures of the same model further off, painted here when the game loads
export function growTree(view, m, bin, bark, leaf) {
  let o = 0; const geo = m.parts.map(([k, ni, small]) => { const g = new THREE.BufferGeometry(), al = (n) => { const s = o; o += (n + 3) & ~3; return s; }; g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, al(k * 8), k * 4), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, al(k * 4), k * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, al(k * 8), k * 2), 2)); const s = al(ni * (small ? 2 : 4)); g.setIndex(new THREE.BufferAttribute(small ? new Uint16Array(bin, s, ni) : new Uint32Array(bin, s, ni), 1)); return g; });
  for (const g of geo) { const a = g.attributes.position, n = g.attributes.normal, f = new Float32Array(a.count * 3), h = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i) * 2; f[i * 3 + 1] = a.getY(i) * 2; f[i * 3 + 2] = a.getZ(i) * 2; h[i * 3] = n.getX(i); h[i * 3 + 1] = n.getY(i); h[i * 3 + 2] = n.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(h, 3)); }
  if (m.aspect > 0.8 && m.aspect < 1) prune(geo); const fine = crown(denser(geo[1], 5, 0.52)); geo[1] = crown(denser(geo[1], 2, 0.78)); bark.repeat.set(m.rep[0], m.rep[1]); const bm = new THREE.MeshStandardMaterial({ map: bark, color: m.tint[0], roughness: 0.95 }), lm = leafy(new THREE.MeshStandardMaterial({ map: leaf, color: col(m.tint[1]).multiplyScalar(0.8), vertexColors: true, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.8 }), 0.34);
  const w = m.aspect * 1.08, [imp, bumps] = portrait(view, [[geo[0], bark, bm.color], [fine, leaf, lm.color]], w), q = [0, 1].map((i) => { const p = new THREE.PlaneGeometry(w, 1.05).translate(0, 0.525, 0), u = p.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (u.getX(j) + i) / 2); return p.rotateY(i * Math.PI / 2); }), cross = mergeG(q), n = cross.attributes.normal, ps = cross.attributes.position; for (let i = 0; i < n.count; i++) { const v = V3(ps.getX(i) * 0.9, (ps.getY(i) - 0.35) * 1.1 + 0.35, ps.getZ(i) * 0.9).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const near = m.aspect > 0.95 ? 24 : 50, im = leafy(new THREE.MeshStandardMaterial({ map: imp, color: 0xf4f4f4, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.9 }), 0.3, bumps); im.defines = { HIDE_NEAR: near.toFixed(1), NEAR_X: NEAR_X.toFixed(1) };
  const cap = near < 40 ? 60 : 14, inst = [new THREE.InstancedMesh(geo[0], bm, cap), new THREE.InstancedMesh(geo[1], lm, cap)]; for (const x of inst) { x.castShadow = true; x.scale.x = view.sd; x.frustumCulled = false; x.count = 0; view.scene.add(x); } return { near, cap, cross, im, inst, lists: {} };
}
export function prune([bark, leaf]) {
  const keep = (g, n, ok) => { const ix = g.index.array, l = []; for (let i = 0; i < ix.length; i += n) if (ok(g.attributes.position, ix.subarray(i, i + n))) l.push(...ix.subarray(i, i + n)); return l; }, far = (p, j) => p.getY(j) < 0.34 && Math.hypot(p.getX(j), p.getZ(j)) > 0.075;
  bark.setIndex(keep(bark, 3, (p, t) => !t.some((j) => far(p, j)))); const p = leaf.attributes, l = [], f = { position: 3, normal: 3, uv: 2 }, out = { position: [], normal: [], uv: [] }, ix = leaf.index.array; let n = 0;
  for (let q = 0; q < p.position.count / 4; q++) { let low = 0; for (let j = 0; j < 4; j++) low += p.position.getY(q * 4 + j) < 0.36; if (low > 1) continue; for (const k in f) for (let j = 0; j < 4 * f[k]; j++) out[k].push(p[k].array[q * 4 * f[k] + j]); for (let j = 0; j < 6; j++) l.push(ix[q * 6 + j] - q * 4 + n); n += 4; }
  for (const k in f) leaf.setAttribute(k, new THREE.Float32BufferAttribute(out[k], f[k])); leaf.setIndex(l);
}
// every spray of leaves becomes n smaller ones scattered over the same spot: finer foliage from the same small file
export function denser(g, n, k) {
  const p = g.attributes.position.array, m = g.attributes.normal.array, t = g.attributes.uv.array, Q = p.length / 12, P = new Float32Array(Q * n * 12), N = new Float32Array(Q * n * 12), U = new Float32Array(Q * n * 8), I = [], src = g.index.array, r = T.rand; let o = 0;
  for (let q = 0; q < Q; q++) { const b = q * 12, c = [0, 1, 2].map((i) => (p[b + i] + p[b + 3 + i] + p[b + 6 + i] + p[b + 9 + i]) / 4), e = [0, 1, 2].map((i) => p[b + 3 + i] - p[b + i]), f = [0, 1, 2].map((i) => p[b + 9 + i] - p[b + i]);
    for (let j = 0; j < n; j++) { const a = (r() - 0.5) * 1.5, u = (r() - 0.5) * 0.95, v = (r() - 0.5) * 0.95, w = (r() - 0.5) * 0.35, ca = Math.cos(a) * k, sa = Math.sin(a) * k; for (let h = 0; h < 4; h++, o++) { const x = h === 0 || h === 1 ? -0.5 : 0.5, y = h === 1 || h === 2 ? 0.5 : -0.5, X = x * ca - y * sa + u, Y = x * sa + y * ca + v; for (let i = 0; i < 3; i++) { P[o * 3 + i] = c[i] + f[i] * X + e[i] * Y + m[b + i] * w * Math.hypot(...e); N[o * 3 + i] = m[b + h * 3 + i]; } U[o * 2] = t[q * 8 + h * 2]; U[o * 2 + 1] = t[q * 8 + h * 2 + 1]; } const z = o - 4; for (let i = 0; i < 6; i++) I.push(z + (src[q * 6 + i] - q * 4)); } }
  const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(P, 3)); d.setAttribute('normal', new THREE.BufferAttribute(N, 3)); d.setAttribute('uv', new THREE.BufferAttribute(U, 2)); d.setIndex(I); return d;
}
// Leaves lit as one round crown rather than each by itself, and darker towards the inside.
export function crown(g) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = V3(), s = V3(), v = V3(), q = V3(), m = V3(), ao = new Float32Array(N * 3); for (let i = 0; i < N; i++) c.add(v.fromBufferAttribute(p, i)); c.divideScalar(N); for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).sub(c); s.x += v.x * v.x; s.y += v.y * v.y; s.z += v.z * v.z; } s.set(Math.sqrt(s.x / N), Math.sqrt(s.y / N), Math.sqrt(s.z / N)).multiplyScalar(1.9);
  for (let i = 0; i < N; i += 4) { m.set(0, 0, 0); for (let j = 0; j < 4; j++) m.add(v.fromBufferAttribute(p, i + j)); m.divideScalar(4); q.copy(m).sub(c).divide(s); const r = Math.min(1, q.length()), k = (0.3 + 0.7 * r * r) * (0.82 + 0.18 * Math.max(-1, Math.min(1, q.y))); q.normalize(); for (let j = 0; j < 4; j++) { v.fromBufferAttribute(n, i + j).multiplyScalar(0.7).add(q).normalize(); n.setXYZ(i + j, v.x, v.y, v.z); ao.fill(k, (i + j) * 3, (i + j) * 3 + 3); } }
  g.setAttribute('color', new THREE.BufferAttribute(ao, 3)); return g;
}
