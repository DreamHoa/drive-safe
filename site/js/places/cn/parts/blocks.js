// Buildings of the town: detailed fronts, shops at street level, parapets, water tanks and stair heads on the roof.
import * as THREE from '../../../../lib/three.module.js';
import * as T from '../../../models/kit/tex.js';
import { mergeG } from '../../../models/kit/shape.js';
import { box, piece, small, pinAt, tintAll } from '../../kit/ground.js';

export function blocks(view, tile, P) {
  const m = view.m, rr = T.rr, H = P / 2;
  const PAINT = [[1, 0.99, 0.96], [1, 0.93, 0.8], [0.93, 0.95, 0.98], [1, 0.87, 0.78], [0.82, 0.86, 0.9], [1, 0.96, 0.86], [0.8, 0.78, 0.74], [0.97, 0.9, 0.86]]; let last = -1;
  const by = view.fac.map(() => []), sh = [], cap = [], tank = [], aw = [];
  const block = (x, z, w0, d, floors, f) => { const old = [by[f], sh, cap, tank].map((l) => [l, l.length]), h = floors * 3, s0 = 4, g = new THREE.BoxGeometry(w0, h, d).translate(x, s0 + h / 2, z), n = g.attributes.normal, q = g.attributes.uv, du = Math.floor(T.rand() * 4) / 4, dv = Math.floor(T.rand() * 4) / 4; for (let i = 0; i < q.count; i++) { const bays = Math.max(1, Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w0) / 3.6)); q.setXY(i, (q.getX(i) * bays) / 4 + du, (q.getY(i) * floors) / 4 + dv); } by[f].push(tintAll(g, T.choose(PAINT), Math.round(rr(0.25, 1) * 64) / 64));
  for (const [wd, off, ry] of [[d, w0 / 2 + 0.1, Math.PI / 2], [d, w0 / 2 + 0.1, -Math.PI / 2], [w0, d / 2 + 0.1, 0], [w0, d / 2 + 0.1, Math.PI]]) { const n = Math.max(1, Math.round((wd + 0.2) / 5)), b = (wd + 0.2) / n; for (let i = 0; i < n; i++) { let c = Math.floor(T.rand() * 16); if (c === last || (c > 13 && T.rand() < 0.4)) c = (c + 5) % 16; last = c; const p = new THREE.PlaneGeometry(b, s0).translate(-wd / 2 - 0.1 + (i + 0.5) * b, s0 / 2, off).rotateY(ry).translate(x, 0, z), q = p.attributes.uv; for (let j = 0; j < 4; j++) q.setXY(j, ((c % 4) + 0.004 + 0.992 * q.getX(j)) / 4, (3 - (c >> 2) + 0.004 + 0.992 * q.getY(j)) / 4); sh.push(tintAll(p, [1, 1, 1], T.rand() < 0.85 ? rr(0.7, 1) : 0.05)); } }
  const top = s0 + h; cap.push(box(w0 + 0.3, 0.12, d + 0.3, x, s0 + 0.05, z), box(w0 + 0.4, 0.2, d + 0.4, x, top + 0.05, z)); for (const [a, b, c, e] of [[w0 + 0.4, 0.2, 0, d / 2 + 0.1], [w0 + 0.4, 0.2, 0, -d / 2 - 0.1], [0.2, d + 0.4, w0 / 2 + 0.1, 0], [0.2, d + 0.4, -w0 / 2 - 0.1, 0]]) cap.push(box(a, 1.0, b, x + c, top + 0.6, z + e)); cap.push(box(4, 2.8, 5, x + rr(-3, 3), top + 1.5, z + rr(-4, 4))); for (let i = 0; i < 2; i++) tank.push(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 20).translate(x + rr(-5, 5), top + 1.2, z + rr(-7, 7))); for (const [l, n] of old) for (const q of l.slice(n)) pinAt(q, x - (Math.sign(x) * w0) / 2, z, d / 2); };
  for (const [side, x0] of [[1, 11.5], [-1, -21.4]]) for (const s of [1, -1]) { let z = 15; while (z < H - 4) { const d = rr(18, 33), dd = H - z - d < 12 ? H - z : d; block(x0 + side * 7.5, s * (z + dd / 2), 15, dd - 0.8, Math.round(rr(4, 15)), Math.floor(rr(0, 3.6))); z += dd; } for (let i = 0; i < 4; i++) block(x0 + side * (30 + i * 24), s * (25 + rr(0, 4)), 19, 17, Math.round(rr(8, 26)), Math.floor(rr(0, 4))); }
  for (const x of [118, -126]) block(x, 0, 14, 34, 11, x > 0 ? 1 : 2); // what closes the view down the side streets
  by.forEach((l, i) => l.length && piece(view, tile, mergeG(l), view.fac[i], true)); piece(view, tile, mergeG(sh), view.shop[0]); piece(view, tile, mergeG(cap), m.concrete, true); small(piece(view, tile, mergeG(tank), m.rail));
}
