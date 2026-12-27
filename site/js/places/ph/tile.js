// One stretch of road that is being filled: put a thing, grow a plant, hang a sign or a cable; done() joins everything.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../../models/kit/tex.js';
import { piece } from '../kit/ground.js';
import { rr, pin, V, SOFT, half, merge } from './kit.js';
import { SIGN, GEO, PLOT, PARKED } from './stock.js';
import { model, stand } from '../kit/model.js';
import { materials } from './materials.js';
import { PLANT } from './plants/index.js';

const SMALL = /^(junk|pots|cart|iron|block|post|bamboo|corner)/, DETAIL = 230; // beyond this many metres small things are left out

// ---- one stretch of road being filled with things
const PASTEL = [0xf3e6c4, 0xe9c98f, 0xbfd8c4, 0xe6b9a4, 0xa9c8d6, 0xe8e4da, 0xd9d3c6, 0xc9a184, 0xd98f7a, 0xf0d9a0, 0x9fbfae, 0xcdbfd4, 0xe2e6e4, 0xc4cdb0, 0xb9b2a6];
export class Tile {
  constructor(w, P) { this.w = w; this.P = P; this.k = materials(w); this.g = new THREE.Group(); this.l = new Map(); this.pl = new Map(); this.sg = { shop: [], road: [] }; this.wr = { p: [], a: [], i: [] }; }
  put(n, x, z, ry = 0, o = {}) { if (n === 'pots') for (const q of [-1.1, -0.55, 0, 0.55, 1.1]) this.grow(T.rand() < 0.25 ? 'bloom' : 'bush', x + q * Math.cos(ry), z - q * Math.sin(ry), { y: (o.y || 0) + 0.2, s: rr(0.4, 0.62), sy: rr(0.4, 0.95) }); let l = this.l.get(n); if (!l) this.l.set(n, (l = [])); l.push([x, o.y || 0, z, ry, o.s || 1, o.tint ?? 0xffffff, o.sy || 0]); return this; }
  grow(n, x, z, o = {}) { let l = this.pl.get(n); if (!l) this.pl.set(n, (l = [])); l.push([x, o.y || 0, z, o.ry ?? rr(0, 6), o.s || 1, o.sy || 0]); return this; }
  tree(kind, x, z, h, y = 0, slim = 1) { // slim: narrower crown, for trees pruned beside a street
    const n = kind === 'ash' ? 'rain' : T.rand() < 0.5 ? 'mango0' : 'mango1'; return this.grow(n, x, z, { y, s: (h / 9) * rr(0.92, 1.12) * slim, sy: h / 9 }); }
  mesh(geo, mat, cast = false, detail = false) { const m = piece(this.w, this.g, geo, mat, cast); m.userData.detail = detail; return m; }
  // a picture from the sign sheets, facing +z before turning; its grey back is seen in the mirrors
  sign(n, x, y, z, ry, wd, hg, o = {}) { const [at, u0, v0, u1, v1, asp] = SIGN[n], h = hg || wd / asp, blank = at === 'road' ? 0.008 : 0.02, L = this.sg[at], shape = o.shape, g = shape === 'disc' ? new THREE.CircleGeometry(0.5, 28) : shape === 'tri' ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.39, 0, 0.5, -0.39, 0, 0, 0.5, 0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0.0, 0.11, 1.0, 0.11, 0.5, 1], 2)).setIndex([0, 1, 2]) : new THREE.PlaneGeometry(1, 1), u = g.attributes.uv; if (o.back !== false) { const b = g.clone(), bu = b.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 0.5 + bu.getX(i) * 0.01, blank + bu.getY(i) * 0.005); b.rotateY(Math.PI).scale(wd, h, 1).translate(0, 0, -(o.t ?? 0.03)).rotateY(ry).translate(x, y, z); L.push(pin(b, ...(this.pinAt || [x, z, 0.2]))); } for (let i = 0; i < u.count; i++) u.setXY(i, u0 + (u1 - u0) * (o.flip ? 1 - u.getX(i) : u.getX(i)), v0 + (v1 - v0) * u.getY(i)); L.push(pin(g.scale(wd, h, 1).rotateY(ry).translate(x, y, z), ...(this.pinAt || [x, z, 0.2]))); return this; }
  cable(a, b, sag, r = 0.012, n = 8) { const W = this.wr, d = b.clone().sub(a), s0 = W.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, y = -4 * sag * t * (1 - t), tg = V(d.x, d.y - 4 * sag * (1 - 2 * t), d.z).normalize(); for (const s of [r, -r]) { W.p.push(a.x + d.x * t, a.y + d.y * t + y, a.z + d.z * t); W.a.push(tg.x, tg.y, tg.z, s); } if (i < n) { const q = s0 + i * 2; W.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  done(env, off) { // off: where this tile sits in the A/B pair, for the trees that swap to a detailed model close by
    const w = this.w, k = this.k, o = new THREE.Object3D(), c = new THREE.Color();
    const one = {}; for (const [n, l] of this.l) { // houses share a picture per kind of road, street furniture another: joined into one mesh each; small things that may vanish at a distance apart
      const pose = ([x, y, z, ry, s, , sy]) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); return o.matrix; };
      if (model(n)) { for (const q of l) for (const m of stand(w, this.g, model(n), pose(q), SOFT.test(n) ? null : [q[0], q[2], half(n, q[3], q[4])])) m.userData.detail = SMALL.test(n); continue; } // a file of its own
      const G = GEO[n], nv = G.attributes.position.count, bag = (one[PLOT[n] ? PLOT[n][0] : /^t\d/.test(n) ? 'sky' : PARKED.includes(n) ? 'veh' : SMALL.test(n) ? 'small' : 'props'] ??= []); for (const q of l) { const g = G.clone().applyMatrix4(pose(q)), a = new Float32Array(nv * 3); c.set(q[5]); for (let i = 0; i < nv; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!SOFT.test(n)) pin(g, q[0], q[2], half(n, q[3], q[4])); bag.push(g); } }
    for (const n in one) this.mesh(merge(one[n], true), n === 'small' ? k.xprops : k['x' + n], n !== 'small' && n !== 'sky', n === 'small' || n === 'veh');
    const green = [[], []], M4 = o.matrix; for (const [n, l] of this.pl) { // simple plants of a tile are joined; those that are swapped for a detailed one close by carry where they stand
      const t = PLANT[n], shade = (x, z) => 0.84 + 0.3 * ((Math.sin(x * 12.9 + z * 7.3) + 1) / 2);
      if (t.detail) { const im = new THREE.InstancedMesh(t.far, k.leafSmall, l.length); l.forEach(([x, y, z, ry, s, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); im.setMatrixAt(i, M4); im.setColorAt(i, c.setScalar(shade(x, z))); }); im.frustumCulled = false; im.receiveShadow = true; im.userData.detail = true; this.g.add(im); continue; }
      for (const [x, y, z, ry, s, sy] of l) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); const g = t.far.clone().applyMatrix4(M4), a = g.attributes.color, f = shade(x, z); for (let i = 0; i < a.count * 3; i++) a.array[i] *= f; const q = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { q[i * 2] = z; q[i * 2 + 1] = t.swap || 0; } g.setAttribute('org', new THREE.BufferAttribute(q, 2)); pin(g, x, z, 0.5); green[t.swap ? 0 : 1].push(g); }
      if (t.swap) ((t.lists ??= {})[env] ??= []).push(...l.map((q) => { const r = [...q]; r[2] -= off; return r; }));
    }
    green.forEach((q, i) => q.length && this.mesh(merge(q, true, true), k.leafFar, !!i)); // only bushes throw a shadow; tall plants do once they are close and detailed
    for (const n in this.sg) if (this.sg[n].length) this.mesh(merge(this.sg[n]), k[n], true); const W = this.wr; if (W.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W.p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(W.a, 4)); g.setIndex(W.i); const m = new THREE.Mesh(g, k.wire); m.frustumCulled = false; m.renderOrder = 3; m.userData.detail = true; m.userData.reach = 420; this.g.add(m); }
    this.g.userData.detail = this.g.children.filter((q) => q.userData.detail); return this.g;
  }
}
export const TALL = { poleA: 11.5, poleB: 11, poleC: 10.5, poleT: 10.8 }, ARMS = { poleA: 2, poleB: 2, poleC: 1, poleT: 1 };
export { DETAIL, PASTEL };
