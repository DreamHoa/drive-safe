// Pieces the three roads share: houses with their signs, poles and cables, bunting, posts.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../../models/kit/tex.js';
import { small, box, piece } from '../kit/ground.js';
import { Bag, names, merge, R90, rr, sm, Strips, V, half, pick } from './kit.js';
import { SLOT, SIGN } from './stock.js';
import { Tile, PASTEL, TALL, ARMS } from './tile.js';

export function street(w, P) { // a tile plus helpers for houses, poles and their cables
  const t = new Tile(w, P), bag = { big: new Bag(names('big', 12)), small: new Bag(names('small', 16)), blade: new Bag(names('blade', 4)), none: new Bag(names('tarp', 6)), mural: new Bag(names('mural', 2)), sari: new Bag(['small0', 'small1']) }, tone = new Bag(PASTEL); t.lampL = []; t.poolL = []; t.haloL = []; t.night = [];
  t.tufts = (n, l, gy) => {
    const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.5, 0.75).translate(0, 0.34, 0).rotateY(i * R90 + 0.4)), geo = merge(q); q.forEach((g) => g.dispose()); geo.attributes.normal.array.forEach((_, i, a) => (a[i] = i % 3 === 1 ? 1 : 0)); const im = new THREE.InstancedMesh(geo, t.k.tuft, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (const [x0, x1, s] of l) for (let k = 0; k < Math.floor(n * s) && i < n; k++) { const x = rr(x0, x1), z = rr(-P / 2, P / 2), v = Math.sin(x * 0.9 + z * 0.21) + Math.sin(z * 0.53 + x * 0.3 + 2) + rr(-0.8, 0.8), dry = sm(0.3, 1.6, v); if (v < -1.5) continue; o.position.set(x, gy(x, z) - 0.03, z); o.rotation.y = rr(0, 6); { const e = s < 0.13 ? 0.55 : 1; o.scale.set(rr(0.6, 1.3) * e, (rr(0.35, 0.8) + 0.3 * sm(-0.5, 1, v)) * e, rr(0.6, 1.3) * e); } o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i++, c.setRGB(rr(0.9, 1.1) + 0.3 * dry, rr(0.88, 1.05) + 0.1 * dry, rr(0.8, 1) + 0.45 * dry)); }
    im.count = i; im.frustumCulled = false; im.receiveShadow = true; t.g.add(small(im));
  };
  // washing on a line
  t.washing = (a, b) => { const F = (t.flags ??= new Strips()), d = b.clone().sub(a), L = d.length(), e = V(d.x, 0, d.z).normalize(), nn = V(-e.z, 0.3, e.x).normalize(), c = new THREE.Color(); t.cable(a, b, 0.12, 0.006, 5); for (const q of [a, b]) t.cable(V(q.x, q.y + 0.1, q.z), V(q.x, q.y - 1.9, q.z), 0, 0.025, 2);
    for (let u = 0.25; u < L - 0.4; ) { const wd = rr(0.35, 0.75), h = rr(0.45, 0.95), at = (k, y, m) => F.vert(V(a.x + e.x * k, a.y + (d.y * k) / L - 0.4 * (k / L) * (1 - k / L) - y, a.z + e.z * k), nn, 0, 0, m), col = c.set(pick([0xe8e6de, 0x9fb6cc, 0x3f5a80, 0xb8463e, 0xd9b45a, 0x54705a, 0xd8a0a8, 0x2c2e34, 0xe8e6de])).toArray(), lo = col.map((v) => v * 0.75), k = wd * rr(0.02, 0.1); if (u + wd > L - 0.1) break; const p = at(u, 0, col), q = at(u + wd, 0, col), r = at(u + wd - k, h, lo), s = at(u + k, h * rr(0.92, 1), lo); F.quad(p, s, r, q); u += wd + rr(0.05, 0.25); } };
  // the tops of a rice crop, seen from the road: spots = [x, y, z, [r, g, b], height]
  t.crop = (spots) => {
    const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.15, 0.6).translate(0, 0.26, 0).rotateY(i * R90 + 0.5)), geo = merge(q); q.forEach((g) => g.dispose()); geo.attributes.normal.array.forEach((_, i, a) => (a[i] = i % 3 === 1 ? 1 : 0)); const im = new THREE.InstancedMesh(geo, t.k.tuft, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
    spots.forEach(([x, y, z, k, h = 1], i) => { o.position.set(x, y, z); o.rotation.y = rr(0, 6); o.scale.set(rr(0.8, 1.15), rr(0.65, 1.0) * h, rr(0.8, 1.15)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(...k.map((v) => v * rr(0.88, 1.1)))); }); im.frustumCulled = false; im.receiveShadow = true; t.g.add(small(im));
  };
  // fiesta bunting: little flags on a string
  t.bunting = (a, b, sag, set = 0) => {
    const F = (t.flags ??= new Strips()), C = [[0xc8202a, 0x1f4fa8, 0xf0c62c, 0xf2f2ec], [0xe04a86, 0x35a067, 0xf2a42a, 0x3f8fd0, 0xf4f1e8]][set], d = b.clone().sub(a), L = d.length(), n = Math.floor(L / 0.34), e = V(d.x, 0, d.z).normalize(), nn = V(-e.z, 0.4, e.x).normalize(), c = new THREE.Color(); t.cable(a, b, sag, 0.005, 10);
    for (let i = 1; i < n; i++) { if (T.rand() < 0.06) continue; const k = i / n, p = V(a.x + d.x * k, a.y + d.y * k - 4 * sag * k * (1 - k), a.z + d.z * k), h = rr(0.24, 0.3), sw = rr(-0.09, 0.09), col = c.set(C[i % C.length]).toArray().map((q) => q * rr(0.8, 1)); F.i.push(F.vert(p.clone().addScaledVector(e, -0.12), nn, 0, 0, col), F.vert(p.clone().add(V(-e.z * sw, -h, e.x * sw)), nn, 0, 0, col), F.vert(p.clone().addScaledVector(e, 0.12), nn, 0, 0, col)); }
  };
  t.at = (X, Z, ry, lx, lz) => [X + lx * Math.cos(ry) + lz * Math.sin(ry), Z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  t.house = (n, x, z, ry, o = {}) => {
    t.put(n, x, z, ry, { tint: o.tint ?? tone.next(), y: o.y, s: o.s }); if (o.signs === false) return t; t.pinAt = [x, z, half(n, ry, o.s)]; // its signs turn with it
    for (const [x0, x1, y0, y1, d, kind] of SLOT[n] || []) { const nm = o[kind] || (n === 'c6' ? pick(['big1', 'big6', 'big5']) : bag[kind].next()), asp = SIGN[nm][5], h = y1 - y0, y = (y0 + y1) / 2 + (o.y || 0);
      if (kind === 'blade') { const wd = h * asp, [bx, bz] = t.at(x, z, ry, (x0 + x1) / 2, -d); t.sign(nm, bx, y, bz, ry + R90, wd, h, { back: false }); t.sign(nm, bx, y, bz, ry - R90, wd, h, { back: false }); }
      else { const wd = Math.min(x1 - x0, h * asp * 1.12), [px, pz] = t.at(x, z, ry, (x0 + x1) / 2, -d + 0.05); t.sign(nm, px, y, pz, ry, wd, Math.min(h, (wd / asp) * 1.12), { t: 0.05 }); } } t.pinAt = null; return t;
  };
  t.pole = (n, x, z, side, y = 0) => { t.put(n, x, z, side > 0 ? -R90 : R90, { y }); if (n === 'poleA' || n === 'poleC') t.light(x - side * 2.3, y + TALL[n] * 0.62 + 1.225, z); };
  t.light = (x, y, z) => { t.haloL.push(x, y - 0.1, z); t.lampL.push(box(0.62, 0.035, 0.24, x, y, z)); t.poolL.push(new THREE.PlaneGeometry(t.wideLight ? 15 : 9, 21).rotateX(-R90).translate(x - Math.sign(x + 1.5) * 0.4, 0.03, z)); };
  // cables from pole to pole along the road: power on the arms, a tangle of telephone and internet lines below
  t.span = (a, b, x, side, n, o = {}) => {
    const ha = TALL[a[0]], hb = TALL[b[0]], y0 = o.y || 0, c = (qa, h0, h1, sag, r, m = 9, qb = qa) => t.cable(V(x + qa, y0 + h0, a[1]), V(x + qb, y0 + h1, b[1]), sag, r, m); for (const q of [1.07, 0.52, -0.52, -1.07]) c(q, ha - 0.03, hb - 0.03, 0.5 + rr(0, 0.12), 0.008);
    if (ARMS[a[0]] > 1 && ARMS[b[0]] > 1) for (const q of [0.82, -0.82]) c(q, ha - 1.08, hb - 1.08, 0.55 + rr(0, 0.15), 0.008); for (let i = 0; i < 3; i++) c(-side * 0.16, ha - 2.9 - i * 0.22, hb - 2.9 - i * 0.22, 0.6 + rr(0, 0.2), 0.011, 8);
    const lo = o.low ?? 0.56; for (let i = 0; i < n; i++) { const q = rr(-0.22, 0.22), h = rr(-0.45, 0.55); c(q, ha * lo + h, hb * lo + h + rr(-0.1, 0.1), o.tight ? rr(0.1, 0.3) : rr(0.35, 0.75) + (T.rand() < 0.2 ? rr(0.3, 0.7) : 0), T.rand() < 0.35 ? 0.022 : 0.009, 9, q + rr(-0.05, 0.05)); }
    if (n > 8) for (const [q, h, r] of [[0.1, 0.1, 0.042], [-0.12, -0.25, 0.03]]) c(q, ha * lo + h, hb * lo + h, rr(0.45, 0.65), r, 9);
  };
  t.mess = (n, x, z, y0 = 0) => { const h = TALL[n] * 0.6; for (let i = 0; i < 5; i++) { const a = rr(-1.4, 1.4), y = y0 + h + rr(-0.6, 0.7); t.cable(V(x + rr(-0.12, 0.12), y, z + a), V(x + rr(-0.12, 0.12), y + rr(-0.5, 0.5), z + a + rr(0.8, 2.6)), rr(0.25, 0.9), T.rand() < 0.3 ? 0.018 : 0.008, 7); } for (let i = 0; i < 2; i++) t.cable(V(x + 0.17, y0 + h, z + 0.1 * i), V(x + 0.2, y0 + rr(1.2, 3), z + rr(-0.15, 0.15)), 0, 0.012, 3); };
  t.drop = (x, y, z, x1, y1, z1, n = 2) => { for (let i = 0; i < n; i++) t.cable(V(x, y + rr(-0.3, 0.3), z), V(x1, y1 + rr(-0.15, 0.15), z1 + rr(-0.4, 0.4)), rr(0.15, 0.5), 0.008, 6); };
  const done = t.done.bind(t); t.done = (env, off) => { if (t.flags) t.mesh(t.flags.geo(), t.k.flag, false, true); if (t.lampL.length) { t.mesh(merge(t.lampL), w.m.lamp, false, true); if (w.m.halo) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(t.haloL, 3)); const q = new THREE.Points(h, w.m.halo); q.frustumCulled = false; t.g.add(q); t.night.push(q); } const q = piece(w, t.g, merge(t.poolL), w.m.pool, false, false); q.renderOrder = 2; t.night.push(q); t.g.userData.night = t.night; } return done(env, off); };
  return t;
}
export const post = (t, n, sign, x, y, z, ry, wd, o = {}) => { for (const d of o.two ? [-wd * 0.32, wd * 0.32] : [0]) t.put(n, x + d * Math.cos(ry), z - d * Math.sin(ry) - 0.08 * Math.cos(ry), ry, { sy: o.sy || (y + 0.3) / 3 }); return t.sign(sign, x, y, z + 0.02 * Math.cos(ry), ry, wd, 0, o); };
export const markers = (w, P, l) => l.map(([every, off, f]) => { const t = new Tile(w, P); f(t); const g = t.done('', 0), all = new THREE.Group(); all.add(g); return { g: all, every, off }; });
