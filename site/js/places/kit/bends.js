// Signs before sharp bends, the arrows on their outer side and the thick growth on the inner one. Where the bends are: sim/countries/.
import * as THREE from '../../../lib/three.module.js';
import { mergeG } from '../../models/kit/shape.js';
import * as T from '../../models/kit/tex.js';
import * as ROAD from '../../sim/road.js';
import { box } from './ground.js';
import { treeTint } from './plants.js';

// Warning signs before sharp bends and the row of arrows on their outer side.
export function bendSigns(view, root, env, country = 'cn', o = {}) { // o: { warn, arrow: textures, x: [right, left] edge of the verge, from: radius below which a bend is signed }
  const town = env === 'city', x = o.x || (env === 'hwy' ? [10.3, -7.9] : town ? [4.5, -14.45] : [4.7, -8.3]), from = o.from || (env === 'hwy' ? 960 : town ? 60 : 175), step = env === 'hwy' ? 32 : 9, m = view.m, D = ROAD.bends(env, country);
  const warnT = o.warn || T.canvasTex(256, 256, (g) => { const tri = (k, c) => { g.fillStyle = c; g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 26 * k; g.beginPath(); g.moveTo(128, 128 - 92 * k); g.lineTo(128 + 98 * k, 128 + 78 * k); g.lineTo(128 - 98 * k, 128 + 78 * k); g.closePath(); g.fill(); g.stroke(); }; tri(1, '#111'); tri(0.84, '#f2b90f'); g.strokeStyle = '#111'; g.lineWidth = 17; g.lineCap = 'butt'; g.beginPath(); g.moveTo(108, 192); g.lineTo(108, 150); g.quadraticCurveTo(108, 122, 140, 112); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(170, 98); g.lineTo(132, 88); g.lineTo(146, 134); g.fill(); });
  const arrowT = o.arrow || T.canvasTex(128, 192, (g) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#1550a8'; g.fillRect(6, 6, 116, 180); g.fillStyle = '#f4f6f8'; g.beginPath(); g.moveTo(22, 26); g.lineTo(62, 26); g.lineTo(108, 96); g.lineTo(62, 166); g.lineTo(22, 166); g.lineTo(68, 96); g.fill(); });
  const face = (t, w, h, y, cut) => { const g = new THREE.PlaneGeometry(w, h).translate(0, y, 0.04), q = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.5, alphaTest: cut ? 0.5 : 0 }); const k = g.clone(), u = k.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); return [[g, q], [k, q]]; }, post = (h, w, b) => mergeG([new THREE.CylinderGeometry(0.035, 0.035, h, 8).translate(0, h / 2, 0), ...(b ? [box(w, b[1] - b[0], 0.02, 0, (b[0] + b[1]) / 2, 0.02)] : [])]);
  const set = (list, n) => list.map(([g, q]) => { const i = new THREE.InstancedMesh(g, q, n); i.count = 0; i.frustumCulled = false; i.receiveShadow = true; root.add(i); return i; });
  const big = env === 'hwy' ? 1.5 : 1, W = set([[post(2.9 * big, 0), m.post], ...face(warnT, 1.05 * big, 1.05 * big, 2.5 * big, true)], 8), A = set([[post(1.55 * big, 0.6 * big, [0.62 * big, 1.5 * big]), m.post], ...face(arrowT, 0.6 * big, 0.88 * big, 1.06 * big)], 60);
  const w = [], a = []; for (const b of D) if (b.r < from) { w.push([b.s - (env === 'hwy' ? 220 : town ? 45 : 65), x[0], b.dir]); for (let s = b.s + b.ease * 0.4; s < b.end + 4; s += step) a.push([s, b.dir > 0 ? x[1] : x[0], b.dir]); }
  const hedge = {}; for (const h of ROAD.hedges(env, country)) { // thick growth on the inner side of sharp bends
    const x0 = h.side > 0 ? 7.1 : -10.6, d = h.side, add = (k, x, s, tall) => (hedge[k] ??= []).push([x, -s, tall, T.rr(0, 6), -0.15]);
    for (let s = h.from; s < h.to; s += 1.7) { add(T.rand() < 0.5 ? 'bush' : 'bush2', x0 + T.rr(-0.25, 0.35), s + T.rr(-0.4, 0.4), T.rr(2.3, 3.3)); if (T.rand() < 0.6) add('bush', x0 + d * T.rr(1.6, 3), s, T.rr(2.8, 4)); } for (let s = h.from + 3; s < h.to; s += T.rr(5, 9)) add(T.rand() < 0.5 ? 'oak' : 'ash', x0 + d * T.rr(3.5, 9), s, T.rr(6, 9.5)); }
  const grown = Object.entries(hedge).map(([k, l]) => { const t = view.trees[k], i = new THREE.InstancedMesh(t.cross, t.im, 420); t.lists[env + '*'] = l; i.count = 0; i.frustumCulled = false; i.userData.far = 1; i.setColorAt(0, new THREE.Color(1, 1, 1)); root.add(i); return [l, i]; });
  return { W, A, w, a, grown, at: null, mats: [W[1].material, A[1].material] };
}
export function placeSigns(view, u, s) { // those from 70 m behind to 420 m ahead
  if (u.at !== null && Math.abs(s - u.at) < 25) return; u.at = s; const o = (view.o3 ??= new THREE.Object3D()), L = ROAD.WRAP; o.rotation.set(0, 0, 0);
  for (const [l, i] of u.grown) { let n = 0; const c = (view.c3 ??= new THREE.Color()); for (const [x, tz, h, ry, y] of l) { const d = ((((-tz - s + 200) % L) + L) % L) - 200; if (d > 520 || n >= 420) continue; o.position.set(x, y, -(s + d)); o.rotation.y = ry; o.scale.setScalar(h); o.updateMatrix(); i.setMatrixAt(n, o.matrix); i.setColorAt(n++, treeTint(c, x, tz)); } i.count = n; i.visible = n > 0; i.instanceMatrix.needsUpdate = i.instanceColor.needsUpdate = true; } o.rotation.y = 0;
  for (const [list, set] of [[u.w, u.W], [u.a, u.A]]) { const n = [0, 0, 0], add = (i) => set[i].setMatrixAt(n[i]++, o.matrix); for (const [q, x, dir] of list) { const d = ((((q - s + 100) % L) + L) % L) - 100; if (d > 450 || n[0] >= set[0].instanceMatrix.count) continue; o.position.set(x, 0, -(s + d)); o.scale.setScalar(1); o.updateMatrix(); add(0); add(dir > 0 ? 1 : 2); } set.forEach((i, j) => { i.count = n[j]; i.visible = n[j] > 0; i.instanceMatrix.needsUpdate = true; }); }
}
