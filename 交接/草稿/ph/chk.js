// The Philippines: expressway near Metro Manila, a Manila street, a provincial road.
//
// HOW TO PLUG IT IN (world.js does this in loadCountry and setScene; nothing here changes World)
//   FILES               how often load() calls tick
//   await load(tick)    fetch everything; may run while another country is on screen, and again after free()
//   build(env, world)   env 'hwy' | 'city' | 'rural' -> a Group for the scene, see below
//   LOOK                light of its own: replaces single values of the LOOK of world.js
//   free(world)         give back textures, materials and shared shapes (the caller disposes what build() returned)
// The Group's userData is what World.buildEnv returns { P, N, back, side, tiles, marks, hills, text, shops } and three hooks:
//   place(s)                 puts the tiles for road position s
//   sync(world, S, z)        every frame: lamps by time of day, detailed plants near the car (z = -ego.s)
//   draw(world, cam, kind)   before every picture: hides small things far off, in mirrors and in the wet-road reflection
// Philippine traffic drives on the right as the original scenes do; writing is not prepared for the mirrored left-hand mode.
//
// THE SAME RULES AS world.js
//   metres; forward is -z (z = -s), x to the right, 0 = middle of the default lane; lanes, kerbs, barriers and the
//   junctions every 240 m are exactly where the simulation expects them (see EDGE). Roads bend in the shared shader.
//   One tile is 420 m (hwy) or 240 m (city, rural). There are two different tiles, A and B, laid alternately, so the
//   view repeats after 840 or 480 m; both divide the distances after which the simulation wraps around.
// Models are drawn as instances. Their pictures carry baked corner shading and dirt; the alpha channel marks paint that
// may be recoloured, so the same building can be cream here and mint there.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import * as T from './tex.js';
import { BASE } from './models.js';

const HOUSES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'r1', 'r2', 'r3', 'r4', 'r5'], SHEETS = ['city', 'rural', 'props', 'veh', 'sky'], GLOW = ['city', 'rural', 'sky']; // pictures, and those with lit windows at night
const PARKED = ['jeepney', 'trike', 'moto', 'stall', 'guard']; // share the picture 'veh'
const TX = {}, GEO = {}; let SIGN = null, SLOT = null, PLOT = null, ready = null;
export const FILES = SHEETS.length + GLOW.length + 7;

function loadPH(tick = () => {}) {
  return (ready ??= (async () => {
    const TL = new THREE.TextureLoader(), tex = async (n, o = {}) => { const t = await TL.loadAsync(BASE + 'img/ph/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; t.flipY = !o.sheet; TX[n] = t; tick(); }, json = (f) => fetch(BASE + f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
    const model = async () => { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(BASE + 'models/ph/ph.glb'); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const q = new THREE.BufferGeometry(); q.setIndex(o.geometry.index); for (const k of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } q.applyMatrix4(o.matrixWorld); if (o.name === 'billboard') trim(q, -13); if (PLOT[o.name]) { const [, x, y, turn, W, H] = PLOT[o.name], uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, x + W * (turn ? v : u), y + H * (turn ? 1 - u : v)); } } GEO[o.name] = q; }); tick(); };
    const plan = json('img/ph/atlas.json').then((j) => { PLOT = j; tick(); }); await Promise.all([plan.then(model), json('models/ph/ph.json').then((j) => { SLOT = j; tick(); }), json('img/ph/signs.json').then((j) => { SIGN = j; tick(); }), ...SHEETS.map((n) => tex(n, { sheet: 1 })), ...GLOW.map((n) => tex(n + '_e', { aniso: 2, sheet: 1 })), tex('shop'), tex('road'), tex('leaves', { aniso: 4 })]);
  })());
}

// tropical light: a higher sun and a deeper blue sky
export const LOOK = { day: { zen: 0x1f5cad, hor: 0xbdd3e4, sun: [-0.45, 0.78, -0.5], sunI: 4.4, cloud: 0.36 } };

// ---- small geometry helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z), rr = T.rr, pick = T.choose, TAU = Math.PI * 2;
const strip = (x0, x1, len, y = 0, uv = 4, seg = 10) => { const n = Math.max(1, Math.round(len / seg)), g = new THREE.PlaneGeometry(x1 - x0, len, 1, n).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); return g; };
const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
function merge(list, colour = false, org = false) { // indexed merge of position, normal, uv (and colour)
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const at = { position: 3, normal: 3, uv: 2, ...(colour ? { color: 3 } : {}), ...(org ? { org: 2 } : {}) }, out = new THREE.BufferGeometry(), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const k in at) { const f = new Float32Array(nv * at[k]); let o = 0; for (const g of list) { const a = g.attributes[k]; if (a) f.set(a.array, o); else f.fill(1, o, o + g.attributes.position.count * at[k]); o += g.attributes.position.count * at[k]; } out.setAttribute(k, new THREE.BufferAttribute(f, at[k])); }
  let v = 0, i = 0; for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const q of g.index.array) I[i++] = q + v; else for (let q = 0; q < n; q++) I[i++] = q + v; v += n; } out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
function trim(g, x) { const p = g.attributes.position, I = g.index.array, k = []; for (let i = 0; i < I.length; i += 3) if (p.getX(I[i]) > x) k.push(I[i], I[i + 1], I[i + 2]); g.setIndex(k); } // drops a spare piece left over from painting
class Strips { // growing list of quads with position, normal, uv, colour
  constructor(area) { this.area = area; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(p, n, u, v, c = [1, 1, 1]) { if (this.area) { u = this.area[0] + u * 0.5; v = 0.2 + v * 0.8; } this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(...c); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}

// ---- plants. Leaves come from one picture, 8 x 8 units: coconut frond, banana leaf, bamboo, rice, bushes.
const BARK = [0.004, 0.496], WOOD = [0.504, 0.996]; // where the two barks lie in the strip below the leaves
function trunk(S, pts, r0, r1, n = 7, c = [1, 1, 1], bark = BARK) {
  const ring = pts.map((p, j) => { const r = r0 + (r1 - r0) * (j / (pts.length - 1)) ** 0.7, d = pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), t = [0, 0.5, 1, 0.5][j % 4]; return Array.from({ length: n + 1 }, (_, i) => { const v = V(Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)).applyQuaternion(q); return S.vert(v.clone().multiplyScalar(r).add(p), v, bark[0] + (bark[1] - bark[0]) * t, 0.008 + 0.18 * Math.abs(1 - (2 * i) / n), c); }); });
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) S.quad(ring[j][i + 1], ring[j][i], ring[j + 1][i], ring[j + 1][i + 1]);
}
function frond(S, base, az, el, L, droop, half, row, seg, fold, c, u0 = 0, u1 = 1) { // an arching leaf folded along its rib. row: [middle of the picture row, half height]
  let p = base.clone(), e = el; const out = V(Math.cos(az), 0, Math.sin(az)), side = V(-Math.sin(az), 0, Math.cos(az)); let last = null;
  for (let j = 0; j <= seg; j++) { const t = j / seg, d = out.clone().multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)), up = out.clone().multiplyScalar(-Math.sin(e)).add(V(0, Math.cos(e), 0)), u = u0 + (u1 - u0) * t, w = half, k = up.clone().multiplyScalar(0.75).add(out.clone().multiplyScalar(0.25)).add(V(0, 0.3, 0)).normalize(), l = p.clone().addScaledVector(side, w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold)), r = p.clone().addScaledVector(side, -w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold));
    const a = [S.vert(l, k.clone().addScaledVector(side, 0.45).normalize(), u, row[0] + row[1], c), S.vert(p, k, u, row[0], c), S.vert(r, k.clone().addScaledVector(side, -0.45).normalize(), u, row[0] - row[1], c)]; if (last) { S.quad(last[0], last[1], a[1], a[0]); S.quad(last[1], last[2], a[2], a[1]); } last = a; p.addScaledVector(d, L / seg); e -= droop / seg * (0.5 + t); }
}
const LEFT = [0], RIGHT = [0.5]; // halves of the leaf picture
const COCO = [0.85 / 8, 0.8 / 8], BANA = [2.45 / 8, 0.72 / 8], DRY = [6 / 8, 0.55 / 8];
function palm(h, near) {
  const L = new Strips(LEFT), B = new Strips(), lean = rr(-0.9, 0.9), lz = rr(-0.9, 0.9), P = (t) => V(lean * t * t * h * 0.1, h * t, lz * t * t * h * 0.1), n = near ? 9 : 4; trunk(B, Array.from({ length: n + 1 }, (_, i) => P(i / n)), 0.21, 0.125, near ? 9 : 5); const top = P(1), N = near ? 30 : 15;
  for (let i = 0; i < N; i++) { const q = i / N, az = i * 2.4 + rr(-0.15, 0.15), el = 1.38 - q * 1.75 + rr(-0.12, 0.12), g = rr(0.8, 1.12) * (1 - 0.15 * q); frond(L, top.clone().add(V(Math.cos(az) * 0.1, 0.1 - q * 0.25, Math.sin(az) * 0.1)), az, el, rr(3.9, 4.8), 1.35 + 0.35 * q + rr(-0.2, 0.3), near ? 0.7 : 0.8, COCO, near ? 7 : 4, 0.45 + 0.6 * q, [g * (1 + 0.2 * q), g, g * 0.95]); }
  if (near) { for (let i = 0; i < 4; i++) frond(L, top.clone().add(V(0, -0.35, 0)), rr(0, 6), -0.75, rr(2.6, 3.4), 0.9, 0.42, DRY, 4, 0.8, [1, 0.95, 0.9], 0.53, 0.97); for (let i = 0; i < 9; i++) { const a = i * 2.2, g = new THREE.IcosahedronGeometry(0.14, 0), p = g.attributes.position, c = i % 3 ? [0.42, 0.62, 0.22] : [0.75, 0.62, 0.25], o = top.clone().add(V(Math.cos(a) * 0.3, -0.32 - (i % 3) * 0.14, Math.sin(a) * 0.3)); for (let j = 0; j < p.count; j += 3) B.i.push(...[0, 1, 2].map((q) => { const v = V(p.getX(j + q), p.getY(j + q), p.getZ(j + q)); return B.vert(v.clone().add(o), v.normalize(), 0.2, 0.1, c); })); } }
  return merge([B.geo(), L.geo()], true);
}
function banana(near) {
  const L = new Strips(LEFT), B = new Strips(); for (const [x, z, h, m] of [[0, 0, 2.5, 8], [0.7, 0.35, 1.9, 6], [-0.55, 0.5, 1.5, 5], [0.1, -0.7, 2.1, 7]]) { const lean = rr(-0.15, 0.15); trunk(B, [V(x, 0, z), V(x + lean * 0.5, h * 0.5, z), V(x + lean, h, z)], 0.14, 0.07, near ? 7 : 4, [0.62, 0.72, 0.36]); const k = near ? m : Math.ceil(m * 0.6); for (let i = 0; i < k; i++) { const g = rr(0.85, 1.12), old = i > k * 0.8; frond(L, V(x + lean, h - 0.05, z), i * 2.4 + rr(-0.3, 0.3) + x * 3, 1.38 - (i / k) * 1.0, rr(1.7, 2.5) * (h / 2.3), 1.0 + (i / k) * 1.3, 0.33 * (near ? 1 : 1.15), BANA, near ? 6 : 3, 0.35, old ? [1.25 * g, 1.0 * g, 0.55 * g] : [g, g, g]); } } return merge([B.geo(), L.geo()], true);
}
function bamboo(near) {
  const L = new Strips(LEFT), B = new Strips(), n = near ? 20 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.25 + 0.6 * Math.sqrt(i / n), h = rr(7, 10.5), k = rr(1.6, 3.6), P = (t) => V(Math.cos(a) * (r + k * t ** 2.4), h * (t - 0.12 * t ** 4), Math.sin(a) * (r + k * t ** 2.4)), m = near ? 6 : 3; trunk(B, Array.from({ length: m + 1 }, (_, j) => P(j / m)), 0.055, 0.012, near ? 5 : 3, [0.68, 0.78, 0.36]);
    const q = near ? 7 : 4; for (let j = 0; j < q; j++) { const t = 0.34 + (0.68 * j) / q, p = P(t), w = near ? rr(1.7, 2.5) : rr(2.6, 3.4), y = rr(0, TAU), c = Math.cos(y), s = Math.sin(y), g = rr(0.8, 1.2), nn = V(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6).normalize(), dy = -rr(0.2, 0.7), id = [[0, 0.5, 0.005, 0.24], [1, 0.5, 0.48, 0.24], [1, -0.5, 0.48, 0.4], [0, -0.5, 0.005, 0.4]].map(([u, v, tu, tv]) => L.vert(V(p.x + c * u * w, p.y + (0.25 - v) * w * 0.55 + dy * u * w * 0.4, p.z + s * u * w), nn, tu, 0.36 + (tv - 0.24) * 1.75, [g, g, g])); L.quad(id[3], id[2], id[1], id[0]); } } return merge([B.geo(), L.geo()], true);
}
function shrub(kind, k = 7) { const L = new Strips(LEFT), [u0, u1, v0, v1] = kind ? [0.545, 0.98, 0.83, 0.99] : [0.01, 0.5, 0.625, 0.995]; for (let i = 0; i < k; i++) { const y = (i / k) * Math.PI + rr(-0.2, 0.2), c = Math.cos(y), s = Math.sin(y), w = rr(0.85, 1.15), h = rr(0.8, 1.05), ox = rr(-0.18, 0.18), oz = rr(-0.18, 0.18), g = rr(0.75, 1.15), t = rr(-0.25, 0.25), id = [[-0.5, 0, u0, v0], [0.5, 0, u1, v0], [0.5, 1, u1, v1], [-0.5, 1, u0, v1]].map(([a, b, u, v]) => L.vert(V(ox + c * a * w - s * t * b, b * h, oz + s * a * w + c * t * b), V(c * a * 1.6, 0.35 + b * 0.8, s * a * 1.6).normalize(), u, v, [g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b)])); L.quad(...id); } return L.geo(); }
function rice() { const L = new Strips(LEFT); for (let i = 0; i < 3; i++) { const y = i * 1.05 + 0.3, c = Math.cos(y), s = Math.sin(y), id = [[-0.5, 0, 0.545, 0.408], [0.5, 0, 0.965, 0.408], [0.5, 1, 0.965, 0.628], [-0.5, 1, 0.545, 0.628]].map(([a, b, u, v]) => L.vert(V(c * a * 1.3, b * 0.75, s * a * 1.3), V(0, 1, 0), u, v)); L.quad(...id); } return L.geo(); }
// Broad trees: a crown of leafy twigs, each a flat picture standing on the surface of a lumpy dome, dark inside and below.
//   mango: tall dense dome on a short trunk; rain: rain tree / acacia, wide flat umbrella on spreading limbs. Both 9 m high.
function broad(rain, near) {
  const L = new Strips(RIGHT), B = new Strips(), [cy, rx, ry, th] = rain ? [7.0, 5.6, 2.0, 2.3] : [4.9, 4.1, 3.7, 1.3], n = near ? (rain ? 120 : 135) : 30, size = near ? 2.5 : rain ? 4.3 : 3.7, a0 = rr(0, 6), lump = (d) => 1 + 0.13 * Math.sin(2 * Math.atan2(d.z, d.x) + a0) + 0.11 * Math.sin(5.3 * d.y + a0 * 2 + 3 * Math.atan2(d.z, d.x)) + 0.08 * Math.sin(7 * Math.atan2(d.z, d.x) + 4 * d.y), lean = rr(-0.3, 0.3);
  trunk(B, [V(0, -0.2, 0), V(lean * 0.4, th * 0.5, 0), V(lean, th, 0.1)], rain ? 0.32 : 0.27, 0.2, near ? 9 : 5, [0.8, 0.8, 0.8], WOOD);
  for (let i = 0; i < (near ? 6 : 3); i++) { const a = (i / (near ? 6 : 3)) * TAU + a0, k = rx * (i % 2 ? 0.45 : 0.68), y = cy + ry * rr(-0.25, 0.25), p0 = V(lean, th - 0.15, 0.1); trunk(B, [p0, V(Math.cos(a) * k * 0.45, th + (y - th) * (rain ? 0.62 : 0.5), Math.sin(a) * k * 0.45), V(Math.cos(a) * k, y, Math.sin(a) * k)], 0.12, 0.04, near ? 6 : 3, [0.7, 0.7, 0.7], WOOD); }
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.62 * (i + 0.5)) / n, q = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.39996 + rr(-0.25, 0.25), d = V(Math.cos(a) * q, y, Math.sin(a) * q), r = lump(d) * (near ? (i % 4 ? rr(0.84, 1.0) : rr(0.5, 0.75)) : rr(0.72, 0.88)), p = V(d.x * rx * r, cy + d.y * ry * r, d.z * rx * r), w = size * rr(0.85, 1.2), az = a + rr(-0.75, 0.75), tilt = Math.asin(Math.max(-0.4, Math.min(0.95, y * (rain ? 1.15 : 0.95) + rr(-0.25, 0.25)))) * 0.75;
    const R = V(-Math.sin(az), 0, Math.cos(az)), U = V(-Math.cos(az) * Math.sin(tilt), Math.cos(tilt), -Math.sin(az) * Math.sin(tilt)), roll = rr(-0.5, 0.5), X = R.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U, Math.sin(roll)), Y = U.clone().multiplyScalar(Math.cos(roll)).addScaledVector(R, -Math.sin(roll)), nn = d.clone().multiply(V(1, 1.25, 1)).add(V(0, 0.25, 0)).normalize(), u0 = T.rand() < 0.6 ? 0.004 : 0.504, v0 = rain ? 0.02 : 0.52, fl = T.rand() < 0.5, g = (0.6 + 0.8 * sm(-0.7, 0.75, y)) * (0.45 + 0.62 * Math.min(1, r)) * rr(0.86, 1.14);
    L.quad(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, z]) => L.vert(p.clone().addScaledVector(X, x * w).addScaledVector(Y, z * w * 0.94), nn.clone().addScaledVector(X, x * 0.5).normalize(), u0 + 0.492 * (fl ? 0.5 - x : x + 0.5), v0 + 0.46 * (z + 0.5), [g * (rain ? 1.06 : 1), g, g * (rain ? 0.86 : 0.95)])));
  }
  return merge([B.geo(), L.geo()], true);
}
const PLANT = {}; // name -> { near, far, swap: distance from which the simple one stands in, cap: most detailed ones at a time }
function growAll() {
  if (PLANT.palm0) return; [8, 10.5, 13].forEach((h, i) => { PLANT['palm' + i] = { near: palm(h, 1), far: palm(h, 0), swap: 62, cap: 16 }; }); PLANT.banana = { near: banana(1), far: banana(0), swap: 38, cap: 16 }; PLANT.bamboo = { near: bamboo(1), far: bamboo(0), swap: 55, cap: 8 };
  for (const [n, r] of [['mango0', 0], ['mango1', 0], ['rain', 1]]) PLANT[n] = { near: broad(r, 1), far: broad(r, 0), swap: 58, cap: 24 };
  PLANT.bush = { far: shrub(0) }; PLANT.bloom = { far: shrub(1, 8) }; PLANT.rice = { far: rice(), detail: 1 };
}

// ---- materials
const worn = (n, a, b) => { const f = T.tileNoise(n, a), g = T.tileNoise(n, b); return (i) => f[i] * 0.55 + g[i] * 0.45; };
function kerbTex(c1, c2) { const n = 256, f = worn(n, 7, 60), g = T.tileNoise(n, 24); return T.canvasTex(n, n, (q) => { const d = q.createImageData(n, n); for (let i = 0; i < n * n; i++) { const x = i % n, a = x < n / 2 ? c1 : c2, w = Math.min(1, Math.max(0, (f(i) - 0.5) * 7)), k = 0.82 + 0.3 * g[i], con = [132, 128, 120]; for (let j = 0; j < 3; j++) d.data[i * 4 + j] = (a[j] * (1 - w) + con[j] * w) * k; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); }, { repeat: true }); }
// baked pictures: alpha 0.5..1 = how much of the surface takes the instance colour. Rain darkens and polishes them; dark window glass always shines.
function baked(w, n) {
  const m = new THREE.MeshStandardMaterial({ defines: { STANDARD: '', ROAD_FX: 1 }, map: TX[n], vertexColors: n !== 'sky', roughness: 0.92, ...(TX[n + '_e'] ? { emissiveMap: TX[n + '_e'], emissive: 0xffffff, emissiveIntensity: 0 } : {}) });
  m.onBeforeCompile = (s) => { s.uniforms.uWet = w.fx.uWet; s.uniforms.uDark = w.phM.dark; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; uniform float uWet, uDark;')
    .replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); float pm=clamp(tx.a*2.-1.,0.,1.), glz=(1.-pm)*smoothstep(.030,.012,dot(tx.rgb,vec3(.33))); diffuseColor.rgb*=tx.rgb;')
    .replace('#include <color_fragment>', '#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)\n diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,pm);\n#endif\n diffuseColor.rgb*=mix(1.,.72,uWet)*mix(1.,mix(.10,1.,smoothstep(17.,3.,vRaw.y)),uDark); /* street light does not reach up there */')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,uWet),.16,glz);'); }; m.customProgramCacheKey = () => 'phbaked'; return m;
}
function signMat(n) { return new THREE.MeshStandardMaterial({ map: TX[n], emissiveMap: TX[n], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55 }); }
// Cables: a ribbon always turned to the eye. Far away it keeps a minimum width and fades instead, so it does not flicker.
function wireMat() {
  const m = new THREE.MeshBasicMaterial({ color: 0x0b0c0d, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 along; varying float vThin;').replace('#include <begin_vertex>', 'vec3 wp=(modelMatrix*vec4(position,1.)).xyz, vd=cameraPosition-wp; float dd=length(vd), hw=max(abs(along.w),dd*.00062); vThin=min(1.,abs(along.w)/hw+.12); vec3 transformed=position+normalize(cross(vd,along.xyz))*hw*sign(along.w);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <color_fragment>', 'diffuseColor.a*=vThin;'); }; m.customProgramCacheKey = () => 'phwire'; return m;
}
// Road surface. Based on World.roadFx (tyre tracks, stains, water film), with what is typical here: concrete slabs with tarred
// joints, slabs replaced by asphalt, utility trenches, alligator cracks, an asphalt overlay that ends in a ragged edge.
function roadMat(w, tex, o) {
  const m = w.surface({ color: o.color }, tex, o.uv ?? 1.35, o.bump ?? 0.9), f = (x) => Number(x).toFixed(3), W = o.w, key = 'phroad' + JSON.stringify(o); m.defines = { ...(m.defines || {}), ROAD_FX: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, w.fx); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; float gPud=0.;
      float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      float cells(vec2 p){ vec2 n=floor(p),f=fract(p),g,r,mr; float d=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ g=vec2(i,j); r=g+vec2(hh(n+g),hh(n+g+57.))-f; if(dot(r,r)<d){ d=dot(r,r); mr=r; } } d=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ g=vec2(i,j); r=g+vec2(hh(n+g),hh(n+g+57.))-f; if(dot(mr-r,mr-r)>.0001) d=min(d,dot(.5*(mr+r),normalize(r-mr))); } return d; } // distance to the nearest edge of a crazed pattern
      float ln(float d,float r){ float a=fwidth(d)*.75+1e-4; return smoothstep(r+a,r-a,d)*min(1.,r/a*1.2); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 rp=vec2(vRaw.x,mod(-vRaw.z,${f(o.zmod)})); float far=smoothstep(160.,40.,length(vRaw-cameraPosition)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4; diffuseColor.rgb*=.80+.40*big;${o.slab ? ' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.04,1.,.93),.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.262,.255,.238),.5)*1.18;' : ''}
      float lx=abs(fract((vRaw.x-(${f(o.x0)}))/${f(W)}+.5)-.5)*${f(W)}; float tr=exp(-pow((lx-.8)/.32,2.));
      ${o.slab ? `
      float jw=.03*(vn(rp*vec2(.9,7.))-.5), row=floor((vRaw.x-(${f(o.x0 + W / 2)}))/${f(W)}); vec2 id=vec2(row+20.,floor(rp.y/${f(o.slab)})); float jz=abs(fract(rp.y/${f(o.slab)}+.5)-.5)*${f(o.slab)}, jx=${f(W / 2)}-lx, r1=hh(id*1.7+3.), r2=hh(id*2.3+11.);
      diffuseColor.rgb*=.86+.26*r1; diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,1.,.93),r2);
      diffuseColor.rgb*=1.-.13*tr-.20*exp(-lx*lx*5.)*(.6+.5*vn(rp*vec2(.8,.12)));
      float e=min(jz,jx); diffuseColor.rgb*=1.-.22*smoothstep(.5,.0,e)*vn(rp*2.3+4.); // edges of the slabs wear first
      float ck=cells(rp*vec2(.34,.27)+id*3.7+.16*vn(rp*2.7)+.05*vn(rp*12.)); float crk=ln(ck*3.,.016)*step(.55,r2)*far; crk=max(crk,.7*ln(cells(rp*vec2(3.4,2.9)+.4*vn(rp*4.)),.03)*step(.9,r1)*far); diffuseColor.rgb*=1.-.55*crk;
      float ed=.10*(vn(rp*3.7)-.5)+.05*(vn(rp*11.)-.5), pat=step(.905,hh(id*3.1+5.))*smoothstep(0.,.05,min(jz,jx)-.03+ed); float tx0=rp.x-(${f(o.trench ?? 99)}); pat=max(pat,smoothstep(.62,.56,abs(tx0)+ed*.8)*step(.3,vn(vec2(rp.y*.021,3.))));
      vec3 asph=vec3(.050,.051,.053)*(.75+.6*texture2D(map,vMapUv*2.3).g)*(.8+.5*vn(rp*vec2(.7,.3)+2.)); diffuseColor.rgb=mix(diffuseColor.rgb,asph,pat*.93);
      float jt=max(ln(abs(jz+jw*.4),.016+.02*r2),ln(abs(jx+jw*.3),.012)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),jt*.85*(1.-pat));` : `
      diffuseColor.rgb*=1.-.16*tr-.13*exp(-lx*lx*8.);
      float seam=ln(abs(lx-${f(W / 2)}+.12+.03*vn(rp*vec2(0.,.6))),.012); diffuseColor.rgb*=1.-.35*seam;
      float al=smoothstep(.60,.76,vn(rp*vec2(.16,.045)+31.))*smoothstep(1.2,.5,abs(lx-.8))*far; if(al>.02) diffuseColor.rgb*=(1.-.12*al)*(1.-.5*al*ln(cells(rp*vec2(7.6,6.2)+.5*vn(rp*6.)),.045)); // alligator cracks in the wheel tracks
      float cr=cells(rp*vec2(.46,.13)+.22*vn(rp*vec2(3.1,1.7))+.05*vn(rp*13.)); diffuseColor.rgb*=1.-.5*ln(cr*3.,.017)*${f(o.crack ?? 1)}*smoothstep(.42,.5,vn(rp*vec2(.3,.09)+9.))*far;
      vec2 pc=floor(vec2(rp.x/2.4,rp.y/6.)), pf=fract(vec2(rp.x/2.4,rp.y/6.))-.5; float ph=hh(pc+17.); vec2 ps=vec2(.22+.24*hh(pc+3.),.14+.32*hh(pc+8.)); float pe=max((abs(pf.x)-ps.x)*2.4,(abs(pf.y)-ps.y)*6.)+.05*(vn(rp*6.)-.5); float pat=step(${f(1 - (o.patch ?? 0.06))},ph)*smoothstep(.02,-.02,pe); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(hh(pc+2.)>.5?.62:1.28),pat); diffuseColor.rgb*=1.-.5*step(${f(1 - (o.patch ?? 0.06))},ph)*ln(abs(pe),.018);
      ${o.shoulder ? `float sx=max(rp.x-(${f(o.shoulder[1])}),(${f(o.shoulder[0])})-rp.x)+.16*(vn(rp*vec2(0.,1.3))-.5)+.06*(vn(rp*5.)-.5); float sh=smoothstep(-.015,.03,sx); vec3 con=vec3(.40,.385,.355)*(.62+.75*texture2D(map,vMapUv*.7).g)*(.78+.42*vn(rp*vec2(.9,.2)+40.)); float sj=abs(fract(rp.y/3.+.5)-.5)*3.; con*=1.-.6*ln(sj+.02*vn(rp*3.),.012); con*=1.-.5*ln(cr*2.,.012)*step(.45,vn(rp*vec2(.4,.13)+61.)); con=mix(con,vec3(.21,.175,.125),smoothstep(.5,.8,vn(rp*vec2(.55,.10)+80.)+max(0.,sx-1.2)*.35)*.7); diffuseColor.rgb=mix(diffuseColor.rgb,con,sh); tr*=1.-sh;` : ''}`}
      gPud=uWet*smoothstep(.42,.74,vn(rp*vec2(.5,.13)+21.)*.62+vn(rp*vec2(2.1,.6))*.2+tr*.24); diffuseColor.rgb*=mix(1.,${o.slab ? '.62' : '.5'},uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor-.12*tr, mix(.42,.07,gPud), min(1.,uWet*1.2));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35,0.,.97)));')
      .replace('#include <opaque_fragment>', `if(uWet*uReflOn>.02){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5; vec2 jig=(normal.xy)*.02*(1.-gPud)+ (vn(rp*9.+vec2(0.,uTime*7.))-.5)*.006*gPud; vec3 vd=normalize(cameraPosition-vBent); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec3 rf=vec3(0.); float lod=mix(4.2,1.2,gPud); for(int i=-2;i<=2;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.011*(1.6-gPud)),.002,.998),lod).rgb*(.2); outgoingLight=mix(outgoingLight,rf,clamp(fr*uWet*(.42+.58*gPud),0.,.92)); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => key; return m;
}
// large soft stains on plain ground so the small repeated picture does not show
function macro(m, k, uWet, gray = 0, gain = 1, bare = 0) { // bare: [middle of the road, distance where grass begins]
  m.defines = { ...(m.defines || {}), ROAD_FX: 1 }; m.onBeforeCompile = (s) => { s.uniforms.uWet = uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n vec2 rp=vec2(vRaw.x,mod(-vRaw.z,2400.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),${gray.toFixed(2)})*${gain.toFixed(2)}; float mq=vn(rp*.13)*.45+vn(rp*.55+9.)*.35+vn(rp*2.1+4.)*.2; diffuseColor.rgb*=mix(1.,.45+1.1*mq,${k.toFixed(2)})*mix(1.,.72,uWet); ${bare ? `float bd=abs(rp.x-(${bare[0].toFixed(2)}))-${bare[1].toFixed(2)}, br=max(smoothstep(.35,-.35,bd+1.3*(vn(rp*vec2(1.1,.45)+5.)-.5)+.7*(vn(rp*3.7)-.5)), .75*smoothstep(.60,.74,vn(rp*vec2(.5,.33)+70.)+.12*(vn(rp*5.)-.5))*smoothstep(9.,3.,bd)); float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.315,.262,.190)*(.55+2.2*lm+.35*vn(rp*vec2(.6,.2)+3.)),br);` : ''}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor*=mix(1.,.6,uWet);'); }; m.customProgramCacheKey = () => 'phmacro' + k + gray + gain + bare; return m;
}
const SMALL = /^(junk|pots|cart|iron|block|post|bamboo|corner)/, DETAIL = 230; // beyond this many metres small things are left out
function materials(w) {
  if (w.phM) return w.phM; growAll(); const S = (o) => new THREE.MeshStandardMaterial(o), k = (w.phM = { w, near: { value: 1 }, dark: { value: 0 } });
  for (const n of SHEETS) k['x' + n] = baked(w, n); /* x: a picture made in Blender */ k.shop = signMat('shop'); k.road = signMat('road'); k.wire = wireMat();
  const leaf = (o, thr) => w.leafy(S({ map: TX.leaves, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.5, vertexColors: true, ...o }), thr); k.leaf = leaf({}, 0.3); k.leafSmall = leaf({}, 0.4); k.leafSmall.defines = { HIDE_FAR: '150.0' }; k.leafFar = leaf({}, 0.3); {
    const own = k.leafFar.onBeforeCompile; k.leafFar.onBeforeCompile = (s) => { own(s); s.uniforms.uNear = k.near; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 org; uniform float uNear;').replace('#include <project_vertex>', '#include <project_vertex>\n { float dz = cameraPosition.z - (modelMatrix * vec4(0., 0., org.x, 1.)).z; if (dz < org.y * uNear && dz > -14. * uNear) gl_Position = vec4(0., 0., -2., 1.); }'); }; k.leafFar.customProgramCacheKey = () => 'phfar'; }
  k.kerb = S({ map: kerbTex([206, 152, 30], [30, 30, 32]), roughness: 0.85 }); k.kerbRed = S({ map: kerbTex([142, 62, 46], [150, 70, 52]), roughness: 0.85 }); k.kerbW = S({ map: kerbTex([205, 203, 194], [196, 196, 190]), roughness: 0.85 });
  k.city = roadMat(w, 'concrete', { color: 0xd6d8da, x0: 0, w: 3.3, slab: 4.5, zmod: 3600, trench: 2.9, uv: 0.8, bump: 0.7 }); k.side = roadMat(w, 'concrete', { color: 0xcfd0d0, x0: 0, w: 4, slab: 4.5, zmod: 3600, uv: 0.8, bump: 0.7 });
  k.rural = roadMat(w, 'asphalt', { color: 0xf4f4f4, x0: 0, w: 3.5, zmod: 2400, shoulder: [-6.5, 3.0], patch: 0.05 }); k.hwy = roadMat(w, 'asphalt', { color: 0xd6d8dc, x0: 0, w: 3.75, zmod: 2400, patch: 0.012, crack: 0.4 });
  const G = (color, t, uv, b, q, gray, gain, o, bare) => macro(w.surface({ color, ...o }, t, uv, b), q, w.fx.uWet, gray, gain, bare);
  k.walk = G(0xb3aea4, 'concrete', 0.7, 0.8, 0.8, 0.8, 1.15); k.tiles = G(0xa8a199, 'pave', 0.6, 1, 0.7, 0.5, 1.1); k.verge = G(0x93a35e, 'grass', 1.5, 0.8, 0.8); k.vergeR = G(0x93a35e, 'grass', 1.5, 0.8, 0.8, 0, 1, {}, [-1.75, 8.2]); k.flag = S({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); k.tuft = w.m.tuft.clone(); k.tuft.onBeforeCompile = w.m.tuft.onBeforeCompile; k.tuft.color.set(0xb0b496); k.tuft.defines = { HIDE_FAR: '95.0' }; k.earth = G(0xd8c9ae, 'dirt', 2.6, 1, 0.8); k.crop = G(0xffffff, 'grass', 1.2, 0.7, 0.45, 0.85, 1.35, { vertexColors: true }); k.conc = G(0xb0ada4, 'concrete', 0.5, 0.7, 0.9, 0.8); k.water = S({ color: 0x4b4a3a, roughness: 0.07, metalness: 0.0, envMapIntensity: 1.6 });
  k.white = w.m.white.clone(); k.white.map = T.paint([214, 214, 206], 0.5); k.yellow = w.m.yellow.clone(); k.yellow.map = T.paint([206, 150, 40], 0.5);
  for (const m of [k.city, k.side, k.rural, k.hwy, k.walk, k.tiles, k.verge, k.earth, k.crop, k.kerb, k.kerbRed, k.kerbW, k.water, k.white, k.yellow]) w.ground.add(m); return k;
}

// ---- one stretch of road being filled with things
const PASTEL = [0xf3e6c4, 0xe9c98f, 0xbfd8c4, 0xe6b9a4, 0xa9c8d6, 0xe8e4da, 0xd9d3c6, 0xc9a184, 0xd98f7a, 0xf0d9a0, 0x9fbfae, 0xcdbfd4, 0xe2e6e4, 0xc4cdb0, 0xb9b2a6], VIVID = [0xd8563f, 0x3f86b8, 0x4f9a63, 0xe0b23c, 0x8a5b9e];
class Tile {
  constructor(w, P) { this.w = w; this.P = P; this.k = materials(w); this.g = new THREE.Group(); this.l = new Map(); this.pl = new Map(); this.sg = { shop: [], road: [] }; this.wr = { p: [], a: [], i: [] }; }
  put(n, x, z, ry = 0, o = {}) { if (n === 'pots') for (const q of [-1.1, -0.55, 0, 0.55, 1.1]) this.grow(T.rand() < 0.25 ? 'bloom' : 'bush', x + q * Math.cos(ry), z - q * Math.sin(ry), { y: (o.y || 0) + 0.2, s: rr(0.4, 0.62), sy: rr(0.4, 0.95) }); let l = this.l.get(n); if (!l) this.l.set(n, (l = [])); l.push([x, o.y || 0, z, ry, o.s || 1, o.tint ?? 0xffffff, o.sy || 0]); return this; }
  grow(n, x, z, o = {}) { let l = this.pl.get(n); if (!l) this.pl.set(n, (l = [])); l.push([x, o.y || 0, z, o.ry ?? rr(0, 6), o.s || 1, o.sy || 0]); return this; }
  tree(kind, x, z, h, y = 0) { const n = kind === 'ash' ? 'rain' : T.rand() < 0.5 ? 'mango0' : 'mango1'; return this.grow(n, x, z, { y, s: (h / 9) * rr(0.92, 1.12), sy: h / 9 }); }
  mesh(geo, mat, cast = false, detail = false) { const m = this.w.mesh(this.g, geo, mat, cast); m.userData.detail = detail; return m; }
  // a picture from the sign sheets, facing +z before turning; its grey back is seen in the mirrors
  sign(n, x, y, z, ry, wd, hg, o = {}) { const [at, u0, v0, u1, v1, asp] = SIGN[n], h = hg || wd / asp, blank = at === 'road' ? 0.008 : 0.02, L = this.sg[at], shape = o.shape, g = shape === 'disc' ? new THREE.CircleGeometry(0.5, 28) : shape === 'tri' ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.39, 0, 0.5, -0.39, 0, 0, 0.5, 0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0.0, 0.11, 1.0, 0.11, 0.5, 1], 2)).setIndex([0, 1, 2]) : new THREE.PlaneGeometry(1, 1), u = g.attributes.uv; if (o.back !== false) { const b = g.clone(), bu = b.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 0.5 + bu.getX(i) * 0.01, blank + bu.getY(i) * 0.005); b.rotateY(Math.PI).scale(wd, h, 1).translate(0, 0, -(o.t ?? 0.03)).rotateY(ry).translate(x, y, z); L.push(b); } for (let i = 0; i < u.count; i++) u.setXY(i, u0 + (u1 - u0) * u.getX(i), v0 + (v1 - v0) * u.getY(i)); L.push(g.scale(wd, h, 1).rotateY(ry).translate(x, y, z)); return this; }
  cable(a, b, sag, r = 0.012, n = 8) { const W = this.wr, d = b.clone().sub(a), s0 = W.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, y = -4 * sag * t * (1 - t), tg = V(d.x, d.y - 4 * sag * (1 - 2 * t), d.z).normalize(); for (const s of [r, -r]) { W.p.push(a.x + d.x * t, a.y + d.y * t + y, a.z + d.z * t); W.a.push(tg.x, tg.y, tg.z, s); } if (i < n) { const q = s0 + i * 2; W.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  done(env, off) { // off: where this tile sits in the A/B pair, for the trees that swap to a detailed model close by
    const w = this.w, k = this.k, o = new THREE.Object3D(), c = new THREE.Color();
    const one = {}; for (const [n, l] of this.l) { // houses share a picture per kind of road, street furniture another: joined into one mesh each; small things that may vanish at a distance apart
      const pose = ([x, y, z, ry, s, , sy]) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); return o.matrix; };
      if (/^t\d/.test(n)) { const im = new THREE.InstancedMesh(GEO[n], k.xsky, l.length); l.forEach((q, i) => { im.setMatrixAt(i, pose(q)); im.setColorAt(i, c.set(q[5])); }); im.frustumCulled = false; this.g.add(im); continue; }
      const G = GEO[n], nv = G.attributes.position.count, bag = (one[PLOT[n] ? PLOT[n][0] : PARKED.includes(n) ? 'veh' : SMALL.test(n) ? 'small' : 'props'] ??= []); for (const q of l) { const g = G.clone().applyMatrix4(pose(q)), a = new Float32Array(nv * 3); c.set(q[5]); for (let i = 0; i < nv; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); bag.push(g); } }
    for (const n in one) this.mesh(merge(one[n], true), n === 'small' ? k.xprops : k['x' + n], n !== 'small', n === 'small' || n === 'veh');
    const green = [[], []], M4 = o.matrix; for (const [n, l] of this.pl) { // simple plants of a tile are joined; those that are swapped for a detailed one close by carry where they stand
      const t = PLANT[n], shade = (x, z) => 0.84 + 0.3 * ((Math.sin(x * 12.9 + z * 7.3) + 1) / 2);
      if (t.detail) { const im = new THREE.InstancedMesh(t.far, k.leafSmall, l.length); l.forEach(([x, y, z, ry, s, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); im.setMatrixAt(i, M4); im.setColorAt(i, c.setScalar(shade(x, z))); }); im.frustumCulled = false; im.receiveShadow = true; im.userData.detail = true; this.g.add(im); continue; }
      for (const [x, y, z, ry, s, sy] of l) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); const g = t.far.clone().applyMatrix4(M4), a = g.attributes.color, f = shade(x, z); for (let i = 0; i < a.count * 3; i++) a.array[i] *= f; const q = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { q[i * 2] = z; q[i * 2 + 1] = t.swap || 0; } g.setAttribute('org', new THREE.BufferAttribute(q, 2)); green[t.swap ? 0 : 1].push(g); }
      if (t.swap) ((t.lists ??= {})[env] ??= []).push(...l.map((q) => { const r = [...q]; r[2] -= off; return r; }));
    }
    green.forEach((q, i) => q.length && this.mesh(merge(q, true, true), k.leafFar, !!i)); // only bushes throw a shadow; tall plants do once they are close and detailed
    for (const n in this.sg) if (this.sg[n].length) this.mesh(merge(this.sg[n]), k[n], true); const W = this.wr; if (W.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W.p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(W.a, 4)); g.setIndex(W.i); const m = new THREE.Mesh(g, k.wire); m.frustumCulled = false; m.renderOrder = 3; m.userData.detail = true; m.userData.reach = 420; this.g.add(m); }
    this.g.userData.detail = this.g.children.filter((q) => q.userData.detail); return this.g;
  }
}
const R90 = Math.PI / 2, dashes = (x, len, gap, w, z0, z1) => { const l = []; for (let z = z0; z < z1 - 0.1; z += len + gap) l.push(strip(x - w / 2, x + w / 2, len, 0.012, 1, len).translate(0, 0, z + len / 2 + gap / 2)); return l; };
const kerbBox = (x, z0, z1, h = 0.17, w = 0.18) => { const L = z1 - z0, g = new THREE.BoxGeometry(w, h, L, 1, 1, Math.max(1, Math.round(L / 10))).translate(x, h / 2 - 0.01, (z0 + z1) / 2), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) u.setXY(i, p.getZ(i) / 2, Math.abs(n.getX(i)) > 0.5 ? p.getY(i) : p.getX(i) - x); return g; };
// a flat block of ground with sides: rice plots, dikes
function slab(x0, x1, z0, z1, y, c, h = 0) {
  const L = z1 - z0, n = Math.max(1, Math.round(L / 10)), S = new Strips(); for (let j = 0; j <= n; j++) { const z = z1 - (L * j) / n; for (const x of [x0, x1]) S.vert(V(x, y, z), V(0, 1, 0), x / 4, -z / 4, c); if (j) { const a = j * 2; S.quad(a - 2, a - 1, a + 1, a); } }
  if (h) { const d = c.map((q) => q * 0.42), side = (p, q, nn, m) => { let last; for (let j = 0; j <= m; j++) { const t = j / m, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, u = (x + z) / 4, a = [S.vert(V(x, y - h, z), nn, u, 0, d), S.vert(V(x, y, z), nn, u, h / 4, c)]; if (last) S.quad(last[0], a[0], a[1], last[1]); last = a; } }; side([x0, z1], [x1, z1], V(0, 0.3, 1), 1); side([x1, z0], [x0, z0], V(0, 0.3, -1), 1); side([x1, z1], [x1, z0], V(1, 0.3, 0), n); side([x0, z0], [x0, z1], V(-1, 0.3, 0), n); } return S.geo();
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- pieces shared by the three roads
class Bag { constructor(l) { this.l = l; this.q = []; } next() { if (!this.q.length) this.q = [...this.l].sort(() => T.rand() - 0.5); return this.q.pop(); } } // everything once before anything twice
const names = (n, k) => Array.from({ length: k }, (_, i) => n + i), TALL = { poleA: 11.5, poleB: 11, poleC: 10.5, poleT: 10.8 }, ARMS = { poleA: 2, poleB: 2, poleC: 1, poleT: 1 };
function street(w, P) { // a tile plus helpers for houses, poles and their cables
  const t = new Tile(w, P), bag = { big: new Bag(names('big', 12)), small: new Bag(names('small', 16)), blade: new Bag(names('blade', 4)), none: new Bag(names('tarp', 6)), mural: new Bag(names('mural', 2)), sari: new Bag(['small0', 'small1']) }, tone = new Bag(PASTEL); t.lampL = []; t.poolL = [];
  t.tufts = (n, l, gy) => {
    const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.5, 0.75).translate(0, 0.34, 0).rotateY(i * R90 + 0.4)), geo = merge(q); q.forEach((g) => g.dispose()); geo.attributes.normal.array.forEach((_, i, a) => (a[i] = i % 3 === 1 ? 1 : 0)); const im = new THREE.InstancedMesh(geo, t.k.tuft, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (const [x0, x1, s] of l) for (let k = 0; k < Math.floor(n * s) && i < n; k++) { const x = rr(x0, x1), z = rr(-P / 2, P / 2), v = Math.sin(x * 0.9 + z * 0.21) + Math.sin(z * 0.53 + x * 0.3 + 2) + rr(-0.8, 0.8), dry = sm(0.3, 1.6, v); if (v < -1.5) continue; o.position.set(x, gy(x, z) - 0.03, z); o.rotation.y = rr(0, 6); o.scale.set(rr(0.7, 1.4), rr(0.35, 0.8) + 0.3 * sm(-0.5, 1, v), rr(0.7, 1.4)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i++, c.setRGB(rr(0.75, 1) + 0.45 * dry, rr(0.85, 1.05) + 0.05 * dry, rr(0.6, 0.85) + 0.15 * dry)); }
    im.count = i; im.frustumCulled = false; im.receiveShadow = true; t.g.add(w.small(im));
  };
  // fiesta bunting: little flags on a string
  t.bunting = (a, b, sag, set = 0) => {
    const F = (t.flags ??= new Strips()), C = [[0xc8202a, 0x1f4fa8, 0xf0c62c, 0xf2f2ec], [0xe04a86, 0x35a067, 0xf2a42a, 0x3f8fd0, 0xf4f1e8]][set], d = b.clone().sub(a), L = d.length(), n = Math.floor(L / 0.34), e = V(d.x, 0, d.z).normalize(), nn = V(-e.z, 0.4, e.x).normalize(), c = new THREE.Color(); t.cable(a, b, sag, 0.005, 10);
    for (let i = 1; i < n; i++) { if (T.rand() < 0.06) continue; const k = i / n, p = V(a.x + d.x * k, a.y + d.y * k - 4 * sag * k * (1 - k), a.z + d.z * k), h = rr(0.24, 0.3), sw = rr(-0.09, 0.09), col = c.set(C[i % C.length]).toArray().map((q) => q * rr(0.8, 1)); F.i.push(F.vert(p.clone().addScaledVector(e, -0.12), nn, 0, 0, col), F.vert(p.clone().add(V(-e.z * sw, -h, e.x * sw)), nn, 0, 0, col), F.vert(p.clone().addScaledVector(e, 0.12), nn, 0, 0, col)); }
  };
  t.at = (X, Z, ry, lx, lz) => [X + lx * Math.cos(ry) + lz * Math.sin(ry), Z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  t.house = (n, x, z, ry, o = {}) => {
    t.put(n, x, z, ry, { tint: o.tint ?? tone.next(), y: o.y, s: o.s }); if (o.signs === false) return t;
    for (const [x0, x1, y0, y1, d, kind] of SLOT[n] || []) { const nm = o[kind] || (n === 'c6' ? pick(['big1', 'big6', 'big5']) : bag[kind].next()), asp = SIGN[nm][5], h = y1 - y0, y = (y0 + y1) / 2 + (o.y || 0);
      if (kind === 'blade') { const wd = h * asp, [bx, bz] = t.at(x, z, ry, (x0 + x1) / 2, -d); t.sign(nm, bx, y, bz, ry + R90, wd, h, { back: false }); t.sign(nm, bx, y, bz, ry - R90, wd, h, { back: false }); }
      else { const wd = Math.min(x1 - x0, h * asp * 1.12), [px, pz] = t.at(x, z, ry, (x0 + x1) / 2, -d + 0.05); t.sign(nm, px, y, pz, ry, wd, Math.min(h, (wd / asp) * 1.12), { t: 0.05 }); } } return t;
  };
  t.pole = (n, x, z, side, y = 0) => { t.put(n, x, z, side > 0 ? -R90 : R90, { y }); if (n === 'poleA' || n === 'poleC') t.light(x - side * 2.3, y + TALL[n] * 0.62 + 1.225, z); };
  t.light = (x, y, z) => { t.lampL.push(box(0.62, 0.035, 0.24, x, y, z)); t.poolL.push(new THREE.PlaneGeometry(15, 21).rotateX(-R90).translate(x - Math.sign(x + 5) * 0.8, 0.03, z)); };
  // cables from pole to pole along the road: power on the arms, a tangle of telephone and internet lines below
  t.span = (a, b, x, side, n, o = {}) => {
    const ha = TALL[a[0]], hb = TALL[b[0]], y0 = o.y || 0, c = (qa, h0, h1, sag, r, m = 9, qb = qa) => t.cable(V(x + qa, y0 + h0, a[1]), V(x + qb, y0 + h1, b[1]), sag, r, m); for (const q of [1.07, 0.52, -0.52, -1.07]) c(q, ha - 0.03, hb - 0.03, 0.5 + rr(0, 0.12), 0.008);
    if (ARMS[a[0]] > 1 && ARMS[b[0]] > 1) for (const q of [0.82, -0.82]) c(q, ha - 1.08, hb - 1.08, 0.55 + rr(0, 0.15), 0.008); for (let i = 0; i < 3; i++) c(-side * 0.16, ha - 2.9 - i * 0.22, hb - 2.9 - i * 0.22, 0.6 + rr(0, 0.2), 0.011, 8);
    const lo = o.low ?? 0.56; for (let i = 0; i < n; i++) { const q = rr(-0.22, 0.22), h = rr(-0.45, 0.55); c(q, ha * lo + h, hb * lo + h + rr(-0.1, 0.1), o.tight ? rr(0.1, 0.3) : rr(0.35, 0.75) + (T.rand() < 0.2 ? rr(0.3, 0.7) : 0), T.rand() < 0.35 ? 0.022 : 0.009, 9, q + rr(-0.05, 0.05)); }
    if (n > 8) for (const [q, h, r] of [[0.1, 0.1, 0.042], [-0.12, -0.25, 0.03]]) c(q, ha * lo + h, hb * lo + h, rr(0.45, 0.65), r, 9);
  };
  t.mess = (n, x, z, y0 = 0) => { const h = TALL[n] * 0.6; for (let i = 0; i < 5; i++) { const a = rr(-1.4, 1.4), y = y0 + h + rr(-0.6, 0.7); t.cable(V(x + rr(-0.12, 0.12), y, z + a), V(x + rr(-0.12, 0.12), y + rr(-0.5, 0.5), z + a + rr(0.8, 2.6)), rr(0.25, 0.9), T.rand() < 0.3 ? 0.018 : 0.008, 7); } for (let i = 0; i < 2; i++) t.cable(V(x + 0.17, y0 + h, z + 0.1 * i), V(x + 0.2, y0 + rr(1.2, 3), z + rr(-0.15, 0.15)), 0, 0.012, 3); };
  t.drop = (x, y, z, x1, y1, z1, n = 2) => { for (let i = 0; i < n; i++) t.cable(V(x, y + rr(-0.3, 0.3), z), V(x1, y1 + rr(-0.15, 0.15), z1 + rr(-0.4, 0.4)), rr(0.15, 0.5), 0.008, 6); };
  const done = t.done.bind(t); t.done = (env, off) => { if (t.flags) t.mesh(t.flags.geo(), t.k.flag, false, true); if (t.lampL.length) { t.mesh(merge(t.lampL), w.m.lamp, false, true); w.mesh(t.g, merge(t.poolL), w.m.pool, false, false).renderOrder = 2; } return done(env, off); };
  return t;
}
const post = (t, n, sign, x, y, z, ry, wd, o = {}) => { for (const d of o.two ? [-wd * 0.32, wd * 0.32] : [0]) t.put(n, x + d * Math.cos(ry), z - d * Math.sin(ry) - 0.08 * Math.cos(ry), ry, { sy: o.sy || (y + 0.3) / 3 }); return t.sign(sign, x, y, z + 0.02 * Math.cos(ry), ry, wd, 0, o); };
const markers = (w, P, l) => l.map(([every, off, f]) => { const t = new Tile(w, P); f(t); const g = t.done('', 0), all = new THREE.Group(); all.add(g); return { g: all, every, off }; });

// ---- provincial road: rice fields between villages
const FIELD = -0.95, VIL = { A: { 1: [[-92, 92]], '-1': [[-62, 88]] }, B: { 1: [[-34, 14]], '-1': [[44, 84]] } }; // where the land beside the road is built on (z from, to), right 1, left -1
const RICE = [[0.60, 1.18, 0.24], [0.44, 0.98, 0.22], [0.80, 1.28, 0.30], [1.18, 0.98, 0.34], [1.15, 1.0, 0.6], [0.40, 0.90, 0.24]];
function ruralTile(w, id) {
  const P = 240, H = P / 2, t = street(w, P), k = t.k, inV = (side, z, e = 9) => Math.max(0, ...VIL[id][side].map(([a, b]) => sm(a - e, a, z) * sm(b + e, b, z))), gy = (x, z) => { const s = x > -1.75 ? 1 : -1, d = s > 0 ? x : -3.5 - x; return -0.07 + (FIELD + 0.07) * sm(8.7, 11.2, d) * (1 - inV(s, z) * (1 - sm(46, 58, d))); }, X = (s, d) => (s > 0 ? d : -3.5 - d);
  t.mesh(strip(-8.3, 4.8, P, 0, 4, 6), k.rural); t.mesh(merge([strip(1.62, 1.75, P, 0.012, 1), strip(-5.25, -5.12, P, 0.012, 1)]), k.white); t.mesh(merge(id === 'A' ? [strip(-1.95, -1.83, P, 0.012, 1), strip(-1.67, -1.55, P, 0.012, 1)] : dashes(-1.75, 3, 6, 0.13, -H, H)), id === 'A' ? k.yellow : k.white); // no overtaking through the village
  for (const s of [1, -1]) { const xs = [4.65, 5.6, 6.7, 7.7, 8.7, 9.3, 10, 10.6, 11.3, 14, 20, 30, 46, 50, 54, 58, 80, 140, 330], nz = 48, S = new Strips(), q = xs.length; for (let j = 0; j <= nz; j++) for (const d of xs) { const x = X(s, d), z = H - (P * j) / nz, e = 0.4, n = V(gy(x - e, z) - gy(x + e, z), 2 * e, gy(x, z - e) - gy(x, z + e)).normalize(); S.vert(V(x, gy(x, z) - (d < 5 ? 0.0 : 0), z), n, x / 4, -z / 4); } for (let j = 0; j < nz; j++) for (let i = 0; i < q - 1; i++) { const a = j * q + i; s > 0 ? S.quad(a, a + 1, a + q + 1, a + q) : S.quad(a + 1, a, a + q, a + q + 1); } t.mesh(S.geo(), k.vergeR); }
  // rice at every stage: young green, tall, ripe, cut, flooded
  const crop = [], water = [], dyke = []; let q = id === 'A' ? 0 : 3;
  for (const s of [1, -1]) { let d = 11.6; for (const wd of [27, 34, 46, 60, 74]) { let z = -H; const xa = s > 0 ? d : -3.5 - d - wd, xb = xa + wd; while (z < H - 1) { let z1 = z + [40, 60, 80, 50][(q * 7 + Math.round(d)) & 3]; if (H - z1 < 25) z1 = H;
    if (d > 48 || VIL[id][s].every(([a, b]) => z1 < a - 6 || z > b + 6)) { const c = RICE[q % 6], kind = q % 7, cut = q % 6 === 4; if (kind === 5) water.push(slab(xa + 0.5, xb - 0.5, z + 0.4, z1 - 0.4, FIELD - 0.005, [1, 1, 1])); else { crop.push(slab(xa + 0.4, xb - 0.4, z + 0.35, z1 - 0.35, FIELD + (cut ? 0.08 : c[0] > 1 ? 0.75 : 0.42 + 0.06 * ((q * 3) % 5)), c.map((v) => v * rr(0.88, 1.06)), cut ? 0.08 : 0.6)); if (d < 40 && !cut) for (let i = 0; i < (z1 - z) * 1.4; i++) { const e = T.rand() < 0.7; t.grow('rice', e ? (s > 0 ? xa + 0.45 : xb - 0.45) + rr(-0.15, 0.3) * s : rr(xa + 1, xb - 1), e ? rr(z + 0.5, z1 - 0.5) : pick([z + 0.5, z1 - 0.5]), { y: FIELD - 0.02, s: rr(0.7, 1), sy: rr(0.85, 1.15) }); } }
      dyke.push(slab(xa - 0.3, xb + 0.3, z - 0.35, z + 0.35, FIELD + 0.14, [0.95, 0.9, 0.6], 0.2)); } q++; z = z1; } dyke.push(slab(X(s, d + wd) - 0.35, X(s, d + wd) + 0.35, -H, H, FIELD + 0.14, [0.9, 0.86, 0.6], 0.2)); d += wd; } }
  t.mesh(merge([...crop, ...dyke], true), k.crop); if (water.length) t.mesh(merge(water), k.water); t.tufts(2400, [[5.6, 6.6, 0.03], [6.3, 7.6, 0.12], [7.0, 9.6, 0.36], [9.2, 11.4, 0.10], [-10.1, -9.2, 0.03], [-11.1, -9.9, 0.11], [-13, -10.4, 0.3]], gy);
  // poles every 40 m on the right; both tiles begin with the same kind so the cables meet
  const px = 7.7, ps = (id === 'A' ? ['poleC', 'poleT', 'poleC', 'poleC', 'poleT', 'poleC'] : ['poleC', 'poleC', 'poleT', 'poleC', 'poleC', 'poleT']).map((n, i) => [n, 100 - i * 40]); for (const [n, z] of ps) t.pole(n, px, z, 1); [...ps, ['poleC', -140]].forEach((p, i, l) => i && t.span(l[i - 1], p, px, 1, 5));
  const R = (n, z, x, o = {}) => t.house(n, x, z, -R90 + (o.turn || 0), { y: gy(x, z), ...o }), L = (n, z, x, o = {}) => t.house(n, x, z, R90 + (o.turn || 0), { y: gy(x, z), ...o }), fence = (n, x, z0, z1) => { for (let z = z0 + 2; z < z1; z += 4) t.put(n, x, z, x > 0 ? -R90 : R90, { y: -0.06, tint: n === 'wallp' ? 0xe8dcc0 : 0xffffff }); }, yard = [], back = { signs: false };
  if (id === 'A') {
    t.mesh(new THREE.PlaneGeometry(76, 5, 8, 1).rotateX(-R90).translate(41, 0, 0), k.side); t.put('arch', 10.6, 0, -R90, { y: -0.05 }); for (const s of [1, -1]) t.sign('name1', 10.6 - s * 0.24, 5.62, 0, -s * R90, 5.4, 0.77, { back: false }); t.sign('name0', 10.44, 6.5, 0, -R90, 2.7, 0, { back: false }); // the village street under its arch
    R('r3', 11, 10.4, { sari: 'small0', tint: 0xa9d2c0 }); R('r5', 27, 14.5, { tint: 0xf0dcae }); R('r1', 43, 13); R('r2', 61, 14, { tint: 0xe6b9a4 }); R('r4', 80, 15); R('r1', -14, 12.2, { turn: 0.06 }); R('r2', -31, 14.5, { tint: 0xbfd8c4 }); R('r3', -47, 10.6, { sari: 'small9', tint: 0xf1d28c }); R('r5', -62, 15, { tint: 0xd9c4b0 }); R('r4', -83, 14, { turn: -0.1 }); for (const [x, z] of [[8.6, 10.4], [8.4, -47], [-11.6, 52], [11, 27], [-14, 17]]) t.poolL.push(new THREE.PlaneGeometry(7, 9).rotateX(-R90).translate(x, 0.05, z));
    for (const [z, x, n] of [[14, 34, 'r1'], [32, 36, 'r2'], [-18, 33, 'r5'], [-40, 38, 'r1'], [58, 38, 'r4'], [-66, 36, 'r2']]) R(n, z, x, { ...back, turn: rr(-0.3, 0.3) });
    L('r2', 72, -17.5, { tint: 0xe9c98f }); L('r3', 52, -13.6, { sari: 'small3', tint: 0xe6a9b6 }); L('r1', 36, -16); L('r5', 17, -18, { tint: 0xd3dbd6 }); L('r4', -4, -17); L('r2', -22, -17.6, { tint: 0xf3e6c4 }); L('r1', -44, -15.5); for (const [z, x, n] of [[62, -36, 'r1'], [26, -38, 'r2'], [-12, -36, 'r1'], [-34, -39, 'r5']]) L(n, z, x, { ...back, turn: rr(-0.3, 0.3) });
    fence('wallp', 9.7, 20.6, 33); fence('wall', 9.6, 37, 49); fence('bamboo', 9.8, 50, 55); fence('wall', 9.7, -38, -26); fence('wallp', 9.7, -69, -55); fence('bamboo', 9.9, -90, -76); fence('wallp', -13.2, 8, 24); fence('wall', -13.1, 30, 42); fence('bamboo', -13.2, -12, 4); fence('wallp', -13.2, -30, -18); fence('wall', -13.1, 64, 80); for (const [x, z] of [[9.7, 35], [9.7, -53.2], [-13.2, 5.9]]) t.put('gate', x, z, x > 0 ? -R90 : R90, { y: -0.05 });
    yard.push([5.2, 10.6, 5, 17], [5.2, 10.8, -51, -43], [4.8, 13, -3, 3], [-13.8, -8.6, 47, 57]); t.put('shed', 7.4, -22.5, -R90, { y: -0.04 }).sign('name2', 7.18, 2.68, -22.5, -R90, 2.4, 0, { back: false }).sign('tarp0', 9.6, 1.15, 45, -R90, 1.7, 0, { back: false }).sign('tarp4', -13.0, 0.95, 72, R90, 1.8, 0, { back: false }).sign('tarp1', 7.7, 2.7, 60.25, 0, 0.9);
    for (const [x, z] of [[9.0, 6.4], [9.9, -44], [9.9, -49.6], [-12.8, 48]]) t.put('junk', x, z, -R90, { y: -0.05 }); for (const [x, z] of [[9.1, 24], [9.2, 30], [9.2, -30], [-12.7, 14], [-12.7, 19], [9.2, -59]]) t.put('pots', x, z, x > 0 ? -R90 : R90, { y: -0.05 }); t.put('cart', 6.9, 16.5, -R90, { y: -0.03 }).put('cart', -10.6, 57.5, R90, { y: -0.03 });
    for (const [z, hz, hx, hy] of [[20, 11, 10.8, 3], [20, 27, 14.4, 6], [60, 61, 14, 3.6], [-20, -14, 12.2, 3.2], [-20, -31, 14.4, 3.6], [-60, -62, 14.8, 6], [-60, -47, 10.8, 3], [20, 17, -17.8, 6.4], [60, 52, -13.6, 3.3], [-20, -22, -17.5, 3.5], [60, 72, -17.4, 3.5]]) t.drop(px, hx < 0 ? 6.6 : 6, z, hx, hy, hz, 2);
    for (const [x, z, s] of [[8.9, -39, 1.2], [9.3, 57, 1.3], [-12.7, 44, 1.2], [9.4, 71, 1.3]]) t.grow('bloom', x, z, { y: -0.1, s: s * 1.5, sy: s });
    for (const [x, z, i] of [[12, 20.5, 0], [17, 36, 1], [21, 52, 2], [13, 69, 1], [18, -7.5, 2], [21, -22, 0], [13.5, -40, 1], [22, -52, 2], [12, -73, 0], [17, -76, 1], [-15.5, 61, 1], [-20, 44, 2], [-22, 26, 0], [-16, 6, 2], [-20, -13, 1], [-16, -34, 0], [-22, -52, 2], [28, 6, 1], [30, 70, 2], [-30, 74, 1], [-31, 6, 2], [31, -34, 0], [44, 24, 2], [43, -12, 1]]) t.grow('palm' + i, x, z, { y: gy(x, z) - 0.05, s: rr(0.9, 1.1) });
    for (const [x, z] of [[11, 87], [12.4, 72.5], [16, 19.6], [11.5, -23], [19, -40], [11.4, -92], [-14.6, 29], [-14.4, 63], [-15, -36], [-19, 62], [24, 44], [-24, 14], [23, -73], [-16, -55]]) t.grow('banana', x, z, { y: gy(x, z) - 0.05, s: rr(0.85, 1.25) });
    for (const [n, x, z, h] of [['oak', 20, 45, 9], ['ash', 22, 14, 8.5], ['oak', 24, -14, 10], ['ash', 21, -66, 8], ['oak', -23, 38, 10], ['ash', -24, -6, 9], ['oak', -21, -30, 8], ['oak', 9.4, -19, 6.5], ['ash', -13.6, 26.4, 6.5], ['oak', 42, 40, 11], ['ash', 44, -50, 10], ['oak', -42, 12, 11], ['ash', -44, 48, 10]]) t.tree(n, x, z, h, gy(x, z) - 0.05);
  } else {
    R('r4', 6, 14.5, { turn: -0.2 }); R('r1', -20, 13.5); L('r2', 66, -17, { tint: 0xc9dcd6 }); L('r4', 52, -20, { turn: 0.2 }); fence('bamboo', 9.8, -30, -14); fence('wall', -13.1, 58, 74); t.put('gate', -13.1, 76, R90, { y: -0.05 }).put('junk', 10.6, 12, -R90, { y: -0.05 }); t.drop(px, 6, -20, 13.4, 3.2, -20, 2); t.drop(px, 6.5, 60, -17, 3.6, 66, 2);
    for (let i = 0; i < 9; i++) t.put('block', 5.6, -60 - i * 2.6, R90, { y: -0.03 }).put('block', -9.1, -60 - i * 2.6, R90, { y: -0.03 }); // white blocks where the edge drops off
    for (const [x, z, i] of [[13, 13, 1], [18, -6, 2], [12.4, -31, 0], [20, -26, 1], [-15, 46, 2], [-22, 60, 1], [-14.5, 80, 0], [-25, 74, 2], [38.5, 70, 2], [39, 48, 1], [38.4, -70, 0], [39, -92, 2], [-41.6, -20, 1], [-42, -48, 2], [-42, 10, 1], [73, 20, 2], [-76, -80, 2], [-76, 40, 1], [73, -50, 1], [39, 100, 1]]) t.grow('palm' + i, x, z, { y: gy(x, z) - 0.05, s: rr(0.9, 1.15) });
    for (const [x, z] of [[12, 0.5], [17, -13], [11.6, -35], [-14, 40], [-19, 82], [-14.6, 56], [38.6, 60], [-42, -34]]) t.grow('banana', x, z, { y: gy(x, z) - 0.05, s: rr(0.9, 1.25) }); for (const [x, z] of [[22, 6], [-27, 64], [38.6, -30], [-42, 60]]) t.grow('bamboo', x, z, { y: gy(x, z) - 0.05, s: rr(0.85, 1.1) });
    for (const [n, x, z, h] of [['oak', 10.4, 22, 8], ['ash', 21, -18, 9], ['oak', -21, 47, 9], ['oak', -12.6, -88, 8.5], ['ash', 11, -98, 7.5]]) t.tree(n, x, z, h, gy(x, z) - 0.05);
  }
  const side = (n, x, z, dir, tint, o = {}) => t.put(n, x, z, dir * R90 + (o.turn ?? rr(-0.06, 0.06)), { y: gy(x, z) + 0.01, tint, ...o }), PAINT = [0xc93a2e, 0x2f6fb4, 0x2f8f5b, 0xe2b32e, 0xe9e7df]; // dir 1: nose forwards
  if (id === 'A') {
    for (const [z, c] of [[-6.4, 1], [-9.3, 2], [-12.2, 0]]) side('trike', 7.3, z, 1, PAINT[c], { turn: 0.5 }); side('trike', 6.9, 3.2, 1, PAINT[3], { turn: 0.35 }); side('jeepney', -11.0, 49.5, -1, 0xd9dde0); side('trike', -10.6, 31, -1, PAINT[4]); side('trike', 7.6, -45.5, 1, PAINT[2]);
    for (const [x, z, d, c] of [[8.9, 13.2, 0.2, 0], [8.9, 14.1, 0.1, 1], [7.0, -51.3, 1, 4], [-11.8, 55.2, -1, 0], [8.7, 35.6, 0.6, 1]]) side('moto', x, z, d, PAINT[c]); side('stall', 8.7, 77, -1, 0x2f6cb0); t.sign('small14', 7.41, 1.98, 77, -R90, 1.5, 0, { back: false });
    for (const [z0, z1, y0, y1, k] of [[-2, -2.5, 6.2, 6.6, 0], [-6, -7, 6.3, 6.4, 0], [4, 4.5, 6.2, 6.5, 0], [10, 9, 6.4, 6.2, 1], [-13, -14, 6.4, 6.3, 1], [-20, -21, 6.5, 6.2, 0]]) t.bunting(V(px, y0, z0), V(-12.6, y1, z1), rr(0.5, 0.8), k); yard.push([5.4, 9.2, -15, -4]);
  } else { side('trike', 7.2, 9.4, 1, PAINT[1]); side('moto', 7.6, -17, 1, PAINT[0]); side('stall', 8.6, 31, -1, 0xd9722c); t.sign('small14', 7.31, 1.98, 31, -R90, 1.5, 0, { back: false }); side('trike', -11, 73, -1, PAINT[3]); yard.push([4.8, 9.4, 27.5, 34.5]); }
  if (yard.length) t.mesh(merge(yard.map(([x0, x1, z0, z1]) => strip(x0, x1, z1 - z0, -0.012, 4, 5).translate(0, 0, (z0 + z1) / 2))), k.walk);
  // wild growth along the ditches, and the tree line behind the fields
  for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1, x = X(s, rr(9.2, 12)), z = rr(-H, H); if (inV(s, z) > 0.3 && T.rand() < 0.75) continue; if (T.rand() < 0.5) t.grow('bush', x, z, { y: gy(x, z) - 0.15, s: rr(0.9, 2.2), sy: rr(0.7, 1.5) }); else t.grow('rice', x, z, { y: gy(x, z) - 0.1, s: rr(1.1, 1.7), sy: rr(1.2, 2.2) }); }
  for (let i = 0; i < 84; i++) { const x = X(i % 2 ? 1 : -1, rr(135, 215)), z = rr(-H, H), r = T.rand(); if (r < 0.6) t.tree(r < 0.25 ? 'oak' : 'ash', x, z, rr(8, 14), FIELD); else if (r < 0.85) t.grow('palm' + (i % 3), x, z, { y: FIELD, s: rr(0.95, 1.25) }); else t.grow('bamboo', x, z, { y: FIELD, s: rr(1, 1.3) }); }
  for (let i = 0; i < 90; i++) t.grow('bush', X(i % 2 ? 1 : -1, rr(150, 200)), rr(-H, H), { y: FIELD - 0.3, s: rr(5, 10), sy: rr(3, 6) });
  return t;
}
const ruralMarks = (w) => markers(w, 240, [
  [2400, 340, (t) => post(t, 'posty', 'dist', 6.4, 2.75, 0, 0, 2.6, { two: 1 })], [1200, 150, (t) => post(t, 'posty', 'v60', 5.9, 2.5, 0, 0, 0.75, { shape: 'disc' })], [1200, 760, (t) => post(t, 'posty', 'w_kids', 5.9, 2.4, 0, 0, 0.95, { shape: 'tri' })], [2400, 1500, (t) => post(t, 'posty', 'w_cow', 5.9, 2.4, 0, 0, 0.95, { shape: 'tri' })],
  [800, 420, (t) => post(t, 'posty', 'w_curve', -9.4, 2.4, 0, Math.PI, 0.95, { shape: 'tri' })], [800, 610, (t) => t.put('block', 5.5, 0, 0, { s: 0.5, sy: 1.7 }).sign('km', 5.5, 0.62, 0.1, 0, 0.34, 0.42, { back: false })],
]);

// ---- city street
const WIDE = { c1: 9.75, c2: 8.5, c3: 9.9, c4: 12.1, c5: 11.2, c6: 12.7, c7: 10.1 };
const ROWS = { // which front stands where, from the corner outwards. Key: side of the street, half of the block
  A: { '1,-1': 'c4 c1 c7 c2 c5 c3 c1 c4 c6 c2', '1,1': 'c5 c2 c1 c6 c4 c3 c1 c7 c2 c4', '-1,-1': 'c1 c5 c3 c4 c2 c1 c7 c5 c4 c3', '-1,1': 'c4 c7 c2 c1 c3 c5 c4 c2 c6 c1' },
  B: { '1,-1': 'c1 c3 c5 c4 c2 c7 c1 c6 c4 c3', '1,1': 'c4 c6 c2 c3 c1 c5 c7 c4 c2 c1', '-1,-1': 'c5 c4 c1 c6 c2 c3 c4 c1 c5 c2', '-1,1': 'c2 c1 c4 c7 c5 c1 c3 c4 c2 c6' } };
function cityTile(w, id) {
  const P = 240, H = P / 2, A = id === 'A', t = street(w, P), k = t.k, m = w.m, flat = (x, z, a, b) => new THREE.PlaneGeometry(a, b).rotateX(-R90).translate(x, 0.012, z); t.mesh(strip(-14, 4.1, P, 0, 4, 6), k.city); { const cs = new THREE.PlaneGeometry(260, 16, 26, 2).rotateX(-R90).translate(-5, -0.004, 0), u = cs.attributes.uv, p = cs.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); t.mesh(cs, k.side); }
  const seg = (x0, x1, y, uv) => [1, -1].map((s) => strip(x0, x1, H - 14, y, uv).translate(0, 0, s * (14 + (H - 14) / 2))), wh = [], ye = [...seg(-5.12, -5.0, 0.012, 1), ...seg(-4.9, -4.78, 0.012, 1)]; for (const x of [-1.65, -8.25]) for (const s of [1, -1]) for (let z = 15; z < H; z += 6) wh.push(strip(x - 0.06, x + 0.06, z < 33 ? 6 : 2.6, 0.012, 1, 3).translate(0, 0, s * (z + 1.5)));
  for (const s of [1, -1]) { for (let x = -13.4; x < 4; x += 0.95) wh.push(strip(x, x + 0.45, 4, 0.012, 1, 4).translate(0, 0, s * 11)); for (let z = -6.8; z < 7; z += 0.95) wh.push(flat(-5 + s * 12.2, z, 4, 0.45)); } wh.push(strip(-4.8, 1.6, 0.35, 0.012, 1, 1).translate(0, 0, 14.6), strip(-11.5, -5.1, 0.35, 0.012, 1, 1).translate(0, 0, -14.6));
  // yellow box: keep the junction clear
  const X0 = -13.6, X1 = 3.7, Z = 7.4, line = (x0, z0, x1, z1, b) => ye.push(new THREE.PlaneGeometry(b, Math.hypot(x1 - x0, z1 - z0), 1, 2).rotateX(-R90).rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, 0.011, (z0 + z1) / 2)); for (const s of [1, -1]) line(X0, s * Z, X1, s * Z, 0.18); for (const x of [X0, X1]) line(x, -Z, x, Z, 0.18); for (let c = X0 - 12.4; c < X1; c += 2.9) { const a = Math.max(X0, c), b = Math.min(X1, c + 14.8); if (b > a + 0.3) for (const s of [1, -1]) line(a, s * (a - c - Z), b, s * (b - c - Z), 0.13); }
  t.mesh(merge(wh), k.white); t.mesh(merge(ye), k.yellow); const hc = []; for (let i = 0; i < 8; i++) hc.push(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 24).translate([0.9, -2.6, -7, 0.6][i % 4], 0.006, rr(-H, H))); w.small(t.mesh(merge(hc), m.dark, false, true));
  // kerbs and pavements
  const kb = [], kr = [], pv = [strip(-140, 130, P, -0.06, 4)], pt = []; for (const s of [1, -1]) { const len = H - 12, z = s * (12 + len / 2); for (const x of [4.16, -14.06]) { kb.push(kerbBox(x, ...(s > 0 ? [12, 42] : [-42, -12]))); ((x > 0) === A ? kr : kb).push(kerbBox(x, ...(s > 0 ? [42, H] : [-H, -42]))); } (s > 0 ? pv : pt).push(strip(4.2, 9, len, 0.15, 4).translate(0, 0, z)); (s > 0 ? pt : pv).push(strip(-19, -14.1, len, 0.15, 4).translate(0, 0, z)); pv.push(strip(4.1, 9, 4, 0.12, 4, 4).translate(0, 0, s * 10), strip(-19, -14, 4, 0.12, 4, 4).translate(0, 0, s * 10)); for (const [a, b] of [[9, 125], [-135, -19]]) pv.push(strip(a, b, 6, 0.12, 4, 3).translate(0, 0, s * 11)); }
  t.mesh(merge(kb), k.kerb); t.mesh(merge(kr), k.kerbRed); t.mesh(merge(pt), k.tiles); t.mesh(merge(pv), k.walk);
  // fronts
  const FX = 8.5, FL = -18.4; for (const key in ROWS[id]) { const [sx, s] = key.split(',').map(Number), l = ROWS[id][key].split(' '), x = sx > 0 ? FX : FL, ry = -sx * R90; let sum = 0, n = 0, z = 13; while (n < l.length && sum + WIDE[l[n]] <= H - 13.2) sum += WIDE[l[n++]]; const gap = (H - 13 - sum) / n; for (let i = 0; i < n; i++) { const wd = WIDE[l[i]], c = s * (z + wd / 2); t.house(l[i], x, c, ry, { y: 0.14 }); if (gap > 0.4) t.put('wall', x + sx * 1.2, s * (z + wd + gap / 2), ry, { y: 0.1, sy: 1.5 }); const near = [15, 45, 75, 105].reduce((a, b) => (Math.abs(b - Math.abs(c)) < Math.abs(a - Math.abs(c)) ? b : a)); t.drop(sx > 0 ? 4.7 : -14.6, 6.6, s * near, x, rr(5.2, 7), c + rr(-2, 2), 3); z += wd + gap; } }
  // the cross street and the blocks behind
  for (const s of [1, -1]) for (const sx of [1, -1]) { let x = 20.5; while (x < 118) { const n = pick(['c1', 'c2', 'c3', 'c4', 'c6', 'c1', 'c7']), wd = WIDE[n]; t.house(n, sx > 0 ? x + wd / 2 : -10 - x - wd / 2, -s * 12.6, s > 0 ? 0 : Math.PI, { y: 0.1, signs: x < 60 }); x += wd + (T.rand() < 0.2 ? 4 : 0.1); } }
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z0 = -H + 34 + (i >> 1) * 26; t.house(pick(['c1', 'c4', 'c2']), s > 0 ? rr(20, 26) : rr(-36, -30), z0 + rr(-5, 5) + (Math.abs(z0) < 24 ? 34 : 0), -s * R90, { signs: false, s: rr(1, 1.25) }); }
  for (const [n, x, z, r, c] of A ? [['t1', 62, -58, -1.2, 0xffffff], ['t3', 44, 56, -1.57, 0xf2e4d4], ['t2', -78, -70, 1.4, 0xffffff], ['t3', -58, 40, 1.57, 0xe6e9ea], ['t1', -96, 84, 1.2, 0xe9dcc8]] : [['t3', 50, -80, -1.57, 0xe3e6e2], ['t2', 84, 40, -1.3, 0xffffff], ['t1', -64, -44, 1.57, 0xf1e3cf], ['t3', -52, 88, 1.57, 0xffffff]]) t.put(n, x, z, r, { tint: c });
  for (const [x, z, s] of A ? [[15, 92, 'board0'], [-26, -52, 'board1']] : [[15.5, -96, 'board2'], [-26, 60, 'board3']]) { const r = x > 0 ? -0.35 : 0.35; t.put('billboard', x, z, r).sign(s, x + 0.32 * Math.sin(r), 13.1, z + 0.32 * Math.cos(r), r, 11.8, 7.6, { t: 0.1 }); }
  // poles 30 m apart on both sides; where the footbridge stands the low cables are lifted over it
  const bridge = A ? 60 : 999; for (const sx of [1, -1]) { const x = sx > 0 ? 4.7 : -14.62, ps = ((sx > 0) === A ? 'BABABAAB' : 'BBABABAA').split('').map((n, i) => ['pole' + n, 105 - i * 30]); for (const [n, z] of ps) { t.pole(n, x, z, sx, 0.12); if (Math.abs(z - bridge) > 20) t.mess(n, x, z, 0.12); } [...ps, ['poleB', -135]].forEach((p, i, l) => { if (!i) return; const br = Math.abs((l[i - 1][1] + p[1]) / 2 - bridge) < 16; t.span(l[i - 1], p, x, sx, br ? 5 : sx > 0 ? 11 : 9, { y: 0.12, low: br ? 0.86 : 0.6, tight: br }); }); }
  for (const [z, d] of A ? [[15, 0], [-75, 30], [105, 0], [-45, -30]] : [[-15, 0], [45, 30], [75, 0], [-105, 0]]) for (let i = 0; i < 3; i++) t.cable(V(4.7, 7 + rr(-0.4, 0.4), z), V(-14.6, 7.2 + rr(-0.4, 0.4), z + d), rr(0.4, 0.9), i ? 0.009 : 0.018, 10);
  // signals and street names
  const gl = []; for (const s of [-1, 1]) { const x = s < 0 ? 4.85 : -14.75, z = s * 13.4, ry = s < 0 ? 0 : Math.PI, cx = s < 0 ? 4.75 : -14.65, cz = -s * 13; t.put('signal', x, z, ry, { y: 0.1 }).put('corner', cx, cz, 0, { y: 0.1 }); for (const c of [-3.4, -6.1]) { const [a, b] = t.at(x, z, ry, c + 0.16, 0.17); gl.push(new THREE.CylinderGeometry(0.125, 0.125, 0.03, 18).rotateX(R90).translate(a, 6.05, b)); } for (const [q, d] of [[0, 0.03], [Math.PI, -0.03]]) t.sign(A ? 'street0' : 'street2', cx + 0.6, 3.55, cz + d, q, 1.25, 0, { back: false }).sign(A ? 'street1' : 'street3', cx + d, 3.2, cz + 0.6, q + R90, 1.25, 0, { back: false }); } t.mesh(merge(gl), m.green);
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; t.poolL.push(new THREE.PlaneGeometry(6, 9).rotateX(-R90).translate(s > 0 ? 6.6 : -16.6, 0.17, -100 + i * 18 + rr(-4, 4))); }
  if (A) t.put('foot', -3.6, bridge, 0, { y: 0.12 }).sign('board3', -9.4, 7.9, bridge + 1.33, 0, 5.2, 1.9, { t: 0.08 }).sign('name3', 0.4, 7.55, bridge + 1.33, 0, 5.4, 0, { t: 0.05 }).sign('board1', -1, 7.9, bridge - 1.33, Math.PI, 5.2, 1.9, { t: 0.08 });
  // railings, signs, vendors, plants
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) { t.put('iron', 4.42, s * (17 + i * 2.44), -R90, { y: 0.14 }); if (i < 5) t.put('iron', -14.32, s * (17 + i * 2.44), R90, { y: 0.14 }); }
  post(t, 'posty', 'jeep', 4.55, 2.45, A ? 52 : -38, 0, 0.62); post(t, 'post', 'nopark', 4.5, 2.5, A ? -30 : 34, 0, 0.6, { shape: 'disc' }); post(t, 'post', 'loading', 4.6, 2.5, A ? -84 : 70, 0, 0.9); post(t, 'post', 'v60', 4.5, 2.5, 20, 0, 0.62, { shape: 'disc' }); post(t, 'post', 'nopark', -14.4, 2.5, A ? 60 : -62, Math.PI, 0.6, { shape: 'disc' });
  for (const [x, z] of A ? [[4.95, 37], [4.95, -58], [-14.9, -40], [-14.9, 84]] : [[4.95, -22], [4.95, 61], [-14.9, 36]]) t.put('cart', x, z, x > 0 ? R90 : -R90, { y: 0.14 }); for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; t.put(i % 4 ? 'pots' : 'junk', s > 0 ? 8.1 : -18, rr(18, 112) * (i % 3 ? 1 : -1), -s * R90, { y: 0.14 }); }
  const PAINT = [0x9c2620, 0x25518c, 0x1c1d20, 0xd8d6cf, 0x2c6b48, 0xd9a92a], row = (sx, z, n) => { for (let i = 0; i < n; i++) sx > 0 ? t.put('moto', 4.98, z + i * 1.25, R90 - 0.42 + rr(-0.08, 0.08), { y: 0.14, tint: pick(PAINT) }) : t.put('moto', -16.3, z + i * 0.72, Math.PI + 0.35 + rr(-0.12, 0.12), { y: 0.14, tint: pick(PAINT) }); }; // on the right people walk between 5.4 and 7.6 m: that strip stays free
  for (const [sx, z, n] of A ? [[1, -26, 5], [1, -70, 4], [1, 24, 3], [1, 97, 4], [-1, -30, 4], [-1, 46, 5], [-1, -98, 4]] : [[1, -52, 5], [1, 40, 4], [1, 84, 5], [-1, 18, 4], [-1, -48, 5], [-1, 70, 4]]) row(sx, z, n);
  for (const [sx, z, c] of A ? [[-1, -20, 0x2f8f5b], [-1, 30, 0xd9722c], [-1, 68, 0x2f6cb0]] : [[-1, 52, 0xd9722c], [-1, 24, 0x2f6cb0], [-1, -78, 0x2f6cb0]]) t.put('stall', sx > 0 ? 6.9 : -16.8, z, -sx * R90, { y: 0.14, tint: c });
  for (let i = 0; i < 4; i++) t.put('guard', 4.75, (A ? 44 : -66) + i * 1.65, R90 + rr(-0.05, 0.05), { y: 0.14 });
  for (const [x, z, r, n, c] of A ? [[17, -5.9, 0, 'jeepney', 0xd9dde0], [26, -5.9, 0, 'jeepney', 0x2f6fb4], [14.5, 5.9, Math.PI, 'trike', 0xc93a2e], [18, 5.9, Math.PI, 'trike', 0x2f8f5b], [-25, 5.9, Math.PI, 'jeepney', 0xc93a2e], [-22, -5.9, 0, 'trike', 0x2f6fb4]] : [[15, 5.8, Math.PI, 'jeepney', 0xe2b32e], [15, -6, 0, 'trike', 0x2f6fb4], [18.4, -6, 0, 'trike', 0xe2b32e], [-24, -5.9, 0, 'jeepney', 0xd9dde0], [-27, 5.9, Math.PI, 'trike', 0xc93a2e]]) t.put(n, x, z, r, { tint: c });
  if (!A) for (const [z, d] of [[33, 3], [38, -2], [43, 2], [49, -3], [55, 2]]) t.bunting(V(4.7, 6.3, z), V(-14.6, 6.4, z + d), rr(0.5, 0.9), z % 2 ? 0 : 1);
  t.sign('tarp4', 5.35, 4.4, A ? 75.2 : 15.2, 0, 1.1).sign('tarp5', 5.35, 4.3, A ? -14.8 : -44.8, 0, 1.1).sign('tarp2', -15.3, 4.3, A ? 44.8 : -45.2, Math.PI, 1.1); for (const [n, x, z, h] of A ? [['ash', 5.3, -34, 6.5], ['oak', 5.3, 90, 6], ['ash', -15.4, 28, 7], ['oak', -15.4, -86, 6.5]] : [['oak', 5.3, 28, 6.5], ['ash', 5.3, -88, 6], ['ash', -15.4, -28, 6.5]]) t.tree(n, x, z, h, 0.1);
  return t;
}

// ---- expressway
function hwyTile(w, id) {
  const P = 420, H = P / 2, A = id === 'A', t = street(w, P), k = t.k, gy = (x, z) => { const d = x > 0 ? x - 10 : -27.6 - x; return -0.12 - 0.9 * sm(1, 7, d) + 1.2 * sm(14, 60, d) * (0.6 + 0.4 * Math.sin((z / P) * TAU + x * 0.02)); };
  t.mesh(merge([strip(-7.3, 9.1, P, 0, 4, 6), strip(-26.7, -10.0, P, 0, 4)]), k.hwy); t.mesh(strip(-10.2, -7.1, P, 0.1), k.earth); const wh = [-5.71, 5.71, -11.82, -23.22].map((x) => strip(x - 0.08, x + 0.08, P, 0.012, 1)); for (const x of [-1.875, 1.875, -15.6, -19.35]) wh.push(...dashes(x, 5, 9, 0.15, -H, H)); t.mesh(merge(wh), k.white);
  for (let z = -H + 2; z < H; z += 4) t.put('barrier', -7.28, z, R90).put('barrier', -10.08, z, R90).put('barrier', -26.95, z, R90).put('wall', 21, z, -R90, { y: gy(21, z) }); for (let z = H - 17.5; z > -H; z -= 35) { t.put('lamp2', -8.68, z, 0); t.light(-6.5, 10.9, z); t.light(-10.9, 10.9, z); } for (let z = -H + 4; z < H; z += 5.2) { const r = T.rand(); if (r < 0.75) t.grow(r < 0.3 ? 'bloom' : 'bush', -8.68, z + rr(-1, 1), { y: 0.05, s: rr(1.1, 1.7), sy: rr(0.8, 1.35) }); } w.rail(t.g, P, 9.2, 1);
  for (const s of [1, -1]) { const ds = [0, 1.2, 3, 5, 7.2, 14, 24, 40, 60, 110, 320], nz = 42, S = new Strips(), q = ds.length; for (let j = 0; j <= nz; j++) for (const d of ds) { const x = s > 0 ? 8.9 + d : -26.5 - d, z = H - (P * j) / nz; S.vert(V(x, gy(x, z), z), V(gy(x - 0.5, z) - gy(x + 0.5, z), 1, 0).normalize(), x / 4, -z / 4); } for (let j = 0; j < nz; j++) for (let i = 0; i < q - 1; i++) { const a = j * q + i; s > 0 ? S.quad(a, a + 1, a + q + 1, a + q) : S.quad(a + 1, a, a + q, a + q + 1); } t.mesh(S.geo(), k.verge); } t.tufts(2600, [[9.8, 15, 0.8], [-9.6, -7.8, 0.2]], (x, z) => (x > 0 ? gy(x, z) : 0.1));
  const px = 18.6, zs = [180, 120, 60, 0, -60, -120, -180, -240], gp = (z) => gy(px, z < -H ? z + P : z); for (const z of zs.slice(0, 7)) t.put('poleS', px, z, -R90, { y: gp(z) }); for (let i = 1; i < zs.length; i++) for (const [h, q] of [[19.1, 1.42], [16.9, 1.72], [14.7, 1.72]]) for (const e of [1, -1]) t.cable(V(px + e * q, gp(zs[i - 1]) + h, zs[i - 1]), V(px + e * q, gp(zs[i]) + h, zs[i]), 1.1, 0.012, 9);
  const bb = A ? [[27, 150, 'board0'], [26, 10, 'board1'], [28, -130, 'board2'], [-46, 80, 'board3'], [-44, -90, 'board0']] : [[26, 90, 'board3'], [29, -60, 'board0'], [-44, 160, 'board2'], [-46, -30, 'board1']]; for (const [x, z, n] of bb) { const ry = x > 0 ? -0.3 : 0.32, y = gy(x, z); t.put('billboard', x, z, ry, { y, s: 1.25 }).sign(n, x + 0.42 * Math.sin(ry), y + 16.5, z + 0.42 * Math.cos(ry), ry, 15, 9.4, { t: 0.15 }).sign(pick(['board0', 'board1', 'board3']), x - 2.1 * Math.sin(ry), y + 16.5, z - 2.1 * Math.cos(ry), ry + Math.PI, 15, 9.4, { t: 0.15 }); }
  for (let i = 0; i < 150; i++) { const s = i % 3 ? 1 : -1, d = (s > 0 ? 14 : 5) + 80 * T.rand() ** 1.7, x = s > 0 ? 9 + d : -27 - d, z = rr(-H, H), r = T.rand(), y = gy(x, z) - 0.1; if (bb.some(([a, b]) => Math.abs(a - x) < 8 && z - b > -4 && z - b < 40)) continue; if (r < 0.62) t.tree(r < 0.34 ? 'oak' : 'ash', x, z, rr(6, 11.5), y); else if (r < 0.76) t.grow('palm' + (i % 3), x, z, { y, s: rr(0.8, 1.05) }); else if (r < 0.86) t.grow('bamboo', x, z, { y, s: rr(0.8, 1.1) }); else t.grow('banana', x, z, { y, s: rr(1, 1.4) }); }
  for (let i = 0; i < 90; i++) { const x = i % 3 ? rr(13, 24) : rr(-40, -30), z = rr(-H, H); t.grow('bush', x, z, { y: gy(x, z) - 0.2, s: rr(1.4, 4), sy: rr(1, 2.6) }); } for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s > 0 ? rr(40, 75) : rr(-85, -48), z = -H + 20 + i * 33; t.house(pick(['c6', 'r2', 'c3', 'r5', 'c6', 'c2']), x, z, -s * R90, { y: gy(x, z) - 0.2, signs: false, s: 1.2 }); }
  for (const [n, x, z, r] of A ? [['t1', 150, -120, -1.2], ['t2', 190, -90, -1.4], ['t3', 130, 60, -1.5], ['t1', 230, 20, -1], ['t2', -170, 60, 1.3]] : [['t3', 170, 100, -1.5], ['t2', 240, -60, -1.2], ['t1', -150, -130, 1.3], ['t3', -120, 110, 1.5]]) t.put(n, x, z, r); return t;
}
function overpass(t) { // a concrete flyover crossing above
  const k = t.k, L = 78, X = -8.7, g = [box(L, 0.28, 9.4, X, 6.86, 0), box(L, 0.9, 0.22, X, 7.4, 4.6), box(L, 0.9, 0.22, X, 7.4, -4.6)]; for (const z of [-3.6, -1.2, 1.2, 3.6]) g.push(box(L, 1.25, 0.55, X, 6.1, z)); for (const x of [-8.7, 15.5, -32.5]) { g.push(box(1.3, 0.9, 8.6, x, 5.02, 0)); for (const z of [-2.5, 2.5]) g.push(new THREE.CylinderGeometry(0.55, 0.55, 5.6, 20).translate(x, 1.8, z)); }
  for (const q of g) { const u = q.attributes.uv, p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < u.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 4, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 4); } t.mesh(merge(g), k.conc, true); t.mesh(merge([-2.5, 2.5].flatMap((z) => [-8.7, 15.5].map((x) => new THREE.CylinderGeometry(0.57, 0.57, 1.1, 20, 1, true).translate(x, 0.65, z)))), k.kerb); t.sign('v80', -1.9, 6.1, 4.0, 0, 0.9, 0, { shape: 'disc' });
}
const hwyMarks = (w) => markers(w, 420, [
  [2800, 420, (t) => t.put('gantry', 0.6, 0).sign('ahead', -2.9, 6.95, 0.56, 0, 5.4).sign('exit', 4.9, 6.95, 0.56, 0, 5.0)], [2800, 1700, overpass], [1400, 150, (t) => post(t, 'post', 'v100', 10.3, 2.9, 0, 0, 1.1, { shape: 'disc', sy: 1.15 })], [1400, 860, (t) => post(t, 'post', 'keep', 10.6, 2.9, 0, 0, 2.2, { two: 1 })], [2800, 2300, (t) => post(t, 'post', 'caution', 10.9, 3, 0, 0, 2.8, { two: 1 })], [700, 560, (t) => post(t, 'post', 'km', 9.9, 1.5, 0, 0, 0.45)],
]);

// ---- putting it together
export function build(env, w) {
  const make = { hwy: hwyTile, city: cityTile, rural: ruralTile }[env], root = new THREE.Group(), hwy = env === 'hwy', P = hwy ? 420 : 240, N = hwy ? 4 : 6, back = hwy ? 1 : 2; for (const n in PLANT) delete PLANT[n].lists?.[env];
  const pair = ['A', 'B'].map((id, i) => make(w, id).done(env, i * P)), u = (root.userData = { P, N, back, side: 1, tiles: [], text: [], shops: new Set(), marks: [], sync: plantsNear, draw: details });
  for (let i = 0; i < N; i++) { const c = i < 2 ? pair[i] : pair[i % 2].clone(); c.userData = { cast: c.children.filter((q) => q.castShadow), detail: c.children.filter((q) => q.userData.detail) }; root.add(c); u.tiles.push(c); }
  if (env !== 'city') { const pos = [], idx = [], nn = 200; for (let i = 0; i <= nn; i++) { const a = (i / nn) * TAU, R = 2300, one = 330 * Math.exp(-(((a - 3.62) / 0.17) ** 2)), h = hwy ? 30 + 18 * Math.sin(a * 7) + 8 * Math.sin(a * 23) : 34 + 26 * Math.sin(a * 5 + 1) + 20 * Math.sin(a * 11) + 9 * Math.sin(a * 23 + 2) + 5 * Math.sin(a * 47) + one; pos.push(Math.sin(a) * R, -30, Math.cos(a) * R, Math.sin(a) * R * 1.12, Math.max(14, h), Math.cos(a) * R * 1.12); } for (let i = 0; i < nn; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); w.hillM ??= new THREE.MeshBasicMaterial({ color: 0x88a0ac, side: THREE.DoubleSide, fog: false }); const h = new THREE.Mesh(g, w.hillM); h.frustumCulled = false; h.renderOrder = -5; root.add(h); u.hills = h; } // far hills, and one lone volcano over the plain
  u.marks = env === 'rural' ? ruralMarks(w) : hwy ? hwyMarks(w) : []; for (const q of u.marks) root.add(q.g);
  u.twin = 2; u.hall = { hwy: [20, 34, 7], rural: [12, 15, 3.5], city: [8.5, 18.4, 9] }[env]; u.env = env; u.place = (s) => { const b = Math.round(s / P) - back, odd = ((b % 2) + 2) % 2; u.tiles.forEach((t, i) => (t.position.z = -(b + ((i + odd) % N)) * P)); }; // tile A goes to even places, B to odd ones
  return root;
}
// every frame: lamps and shop windows follow the time of day; detailed palms, bananas and bamboo stand around the car
function plantsNear(w, S, z) {
  const env = w.root.userData.env, per = env === 'hwy' ? 840 : 480, k = w.phM, p = w.P, dim = Math.max(0, p.lamps - p.night), e = p.night * 1.5 + dim * 0.55, o = (w.phO ??= new THREE.Object3D()), c = (w.phC ??= new THREE.Color()); for (const n of GLOW) k['x' + n].emissiveIntensity = e * { sky: 0.7, city: 1.5, rural: 1.2 }[n]; k.dark.value = p.night; k.shop.emissiveIntensity = p.night * (env === 'rural' ? 0.13 : 0.5) + dim * 0.12; k.road.emissiveIntensity = p.night * 0.16 + dim * 0.05; k.white.roughness = k.yellow.roughness = 0.6 - p.wet * 0.3;
  for (const n in PLANT) { const t = PLANT[n], l = t.lists?.[env]; if (!t.swap) continue; let i = 0; if (!t.inst) { if (!l) continue; t.inst = [new THREE.InstancedMesh(t.near, k.leaf, t.cap)]; for (const q of t.inst) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; w.scene.add(q); } }
    if (l) for (const [x, y, tz, ry, s, sy] of l) { if (i >= t.cap) break; const zz = tz + Math.round((z - tz - (t.swap - 14) / 2) / per) * per, d = z - zz; if (d > t.swap || d < -14) continue; o.position.set(x, y, zz); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); for (const q of t.inst) { q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.setScalar(0.84 + 0.3 * ((Math.sin(x * 12.9 + tz * 7.3) + 1) / 2))); } i++; } for (const q of t.inst) { q.count = i; q.visible = i > 0; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; } }
}
function details(w, cam, kind) { w.phM.near.value = kind === 0 ? 1 : 0; // before every picture: small things only for the driver's eye and only close by
  const Z = cam.matrixWorld.elements[14], u = w.root.userData; for (const t of u.tiles) { const a = Z - t.position.z - u.P / 2, d = Math.max(a, -a - u.P, 0); for (const q of t.userData.detail) q.visible = kind === 0 ? d < (q.userData.reach || DETAIL) : kind === 2 && !!q.userData.reach && d < 150; } for (const m of u.marks) m.g.children[0].visible = Math.abs(m.g.position.z - Z) < (kind ? 120 : 420); for (const n in PLANT) for (const q of PLANT[n].inst || []) q.visible = kind === 0 && q.count > 0;
}
// give everything back. build() may be called again after another load().
export function free(w) {
  for (const n in PLANT) { const t = PLANT[n]; for (const q of t.inst || []) { w.scene.remove(q); q.dispose(); } t.near?.dispose(); t.far.dispose(); delete PLANT[n]; } if (w.phM) for (const n in w.phM) { const m = w.phM[n]; if (!m.isMaterial) continue; w.ground.delete(m); for (const f of ['map', 'normalMap']) if (!(m[f] && Object.values(TX).includes(m[f]))) m[f]?.dispose(); m.dispose(); } delete w.phM; for (const n in TX) { TX[n].dispose(); delete TX[n]; } for (const n in GEO) { GEO[n].dispose(); delete GEO[n]; } ready = null;
}
export { loadPH as load };
