// The Chinese countryside beside the road: village houses with yards, maize, power lines, hoardings.
import * as THREE from '../lib/three.module.js';
import * as T from './tex.js';
import { mergeG } from './cabin.js';
import { relief, real } from './street.js';
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export const tiles = () => T.canvasTex(256, 256, (g) => { // clay tiles: ribs down the slope, courses across; tinted by the point colours
  g.fillStyle = '#cfcac4'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = T.rr(0.82, 1.1), k = (c) => Math.min(255, Math.round(c * v)); g.fillStyle = `rgb(${k(205)},${k(198)},${k(190)})`; g.fillRect(x * 16, y * 32, 16, 32); const q = g.createLinearGradient(x * 16, 0, x * 16 + 16, 0); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(0.35, 'rgba(0,0,0,0)'); q.addColorStop(0.7, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = q; g.fillRect(x * 16, y * 32, 16, 32); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x * 16, y * 32 + 28, 16, 4); }
}, { repeat: true });
const TILE = [[0.62, 0.25, 0.17], [0.55, 0.22, 0.16], [0.30, 0.33, 0.36], [0.24, 0.27, 0.30], [0.36, 0.42, 0.52]], WALLC = [[1, 1, 1], [1, 0.96, 0.88], [0.94, 0.97, 1], [1, 0.9, 0.8], [0.86, 0.85, 0.82]];
// Slopes of a roof over a house len long (along the road, z) and wide deep: returns [tiled slopes, gable ends]
function roof(x, y, z, len, deep, rise, over = 0.55) {
  const pos = [], uv = [], idx = [], L = len / 2 + over, D = deep / 2 + over, s = Math.hypot(D, rise), drop = (rise * over) / (deep / 2);
  for (const k of [1, -1]) { const i = pos.length / 3; pos.push(x + k * D, y - drop, z + k * L, x + k * D, y - drop, z - k * L, x, y + rise, z - k * L, x, y + rise, z + k * L); uv.push(0, 0, (2 * L) / 3, 0, (2 * L) / 3, s / 2.4, 0, s / 2.4); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const p2 = [], u2 = [], i2 = []; for (const k of [1, -1]) { const i = p2.length / 3; p2.push(x - k * deep / 2, y, z + k * len / 2, x + k * deep / 2, y, z + k * len / 2, x, y + rise, z + k * len / 2); u2.push(0.468, 0.8, 0.492, 0.8, 0.48, 0.97); i2.push(i, i + 1, i + 2); }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); e.setIndex(i2); e.computeVertexNormals(); return [g, e];
}
// A house whose front looks at the road. x: middle; z; y: ground. o.w across the road, o.len along it
export function house(out, w, { x, z, y, len = 14.4, deep = 9, flat }) { // w: the World (paint, pin); out: { front, tiled, plain, yard, metal }
  const s = -Math.sign(x + 1.75), H = 6, hue = T.choose(WALLC), on = Math.round(T.rr(0.3, 0.9) * 64) / 64, pin = (g) => w.pin(g, x + (s * deep) / 2, z, len / 2 + 2), g = new THREE.BoxGeometry(deep, H, len).translate(x, y + H / 2, z), u = g.attributes.uv, n = g.attributes.normal, du = T.rand() < 0.5 ? 0 : 0.5, dv = T.rand() < 0.5 ? 0 : 0.5;
  for (let i = 0; i < u.count; i++) { const front = n.getX(i) * s > 0.5; if (front) u.setXY(i, (u.getX(i) * Math.round(len / 3.6)) / 4 + du, u.getY(i) * 0.5 + dv); else u.setXY(i, 0.468 + 0.024 * u.getX(i) + du, u.getY(i) * 0.5 + dv); }
  out.front.push(pin(w.paint(g, hue, on))); for (const q of relief('f_farm', { x, z, len, ry: (s * Math.PI) / 2, out: deep / 2, du, dv, floors: 2, s0: y, from: 1 })) out.front.push(pin(w.paint(q, hue, on)));
  if (flat) { const t = y + H; for (const q of [box(deep + 0.5, 0.16, len + 0.5, x, t + 0.08, z), box(0.18, 0.75, len + 0.4, x + deep / 2, t + 0.5, z), box(0.18, 0.75, len + 0.4, x - deep / 2, t + 0.5, z), box(deep, 0.75, 0.18, x, t + 0.5, z + len / 2), box(deep, 0.75, 0.18, x, t + 0.5, z - len / 2), box(3.4, 2.5, 3.2, x - s * 2, t + 1.3, z + T.rr(-3, 3))]) out.plain.push(pin(real(q))); out.metal.push(pin(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 14).rotateX(Math.PI / 2).translate(x + s * 1.5, t + 1.0, z + 2.5))); }
  else { const [a, b] = roof(x, y + H, z, len, deep, 1.9); out.tiled.push(pin(w.paint(a, T.choose(TILE)))); out.front.push(pin(w.paint(b, hue, 0))); }
  // yard: slab, wall with a gate, a heap of something
  const Y = 6.5, f = x + (s * deep) / 2, L = len + 3; out.yard.push(pin(real(box(deep + Y + 1, 0.8, L + 0.6, x + (s * Y) / 2, y - 0.34, z)))); for (const [a, b] of [[-L / 2, -1.9], [1.9, L / 2]]) out.plain.push(pin(real(box(0.22, 1.9, b - a, f + s * Y, y + 0.95, z + (a + b) / 2))), pin(real(box(0.32, 0.1, b - a, f + s * Y, y + 1.93, z + (a + b) / 2))));
  for (const k of [-1, 1]) out.plain.push(pin(real(box(Y, 1.9, 0.22, f + (s * Y) / 2, y + 0.95, z + (k * L) / 2))), pin(real(box(0.5, 2.5, 0.5, f + s * Y, y + 1.25, z + k * 2.1))));
}
export const houses = () => ({ front: [], tiled: [], plain: [], yard: [], metal: [] });
export function raise(w, tile, out) { // turn the lists into meshes
  const m = w.m; m.tiled ??= new THREE.MeshStandardMaterial({ map: tiles(), vertexColors: true, roughness: 0.85 }); m.slab ??= w.pale(0.8, 1.5);
  if (out.front.length) w.mesh(tile, mergeG(out.front), w.fac[6], true); if (out.tiled.length) w.mesh(tile, mergeG(out.tiled), m.tiled, true); if (out.plain.length) w.mesh(tile, mergeG(out.plain), (m.plaster ??= w.pale(0.8, 2.1)), true); if (out.yard.length) w.mesh(tile, mergeG(out.yard), m.slab); if (out.metal.length) w.small(w.mesh(tile, mergeG(out.metal), m.rail));
}
// ---- maize: crossed cards, a little apart in every row
export const maizeTex = () => T.canvasTex(256, 384, (g, W, H) => {
  g.clearRect(0, 0, W, H); const leaf = (x, y, l, up, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.45, y - up, x + l, y + up * 0.45); g.quadraticCurveTo(x + l * 0.45, y - up + 15, x, y + 13); g.fill(); };
  for (let k = 0; k < 4; k++) { const x = 34 + k * 62 + T.rr(-8, 8), top = T.rr(26, 60); g.strokeStyle = '#6f8a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, H); g.lineTo(x + T.rr(-5, 5), top); g.stroke(); for (let i = 0; i < 11; i++) { const y = top + 24 + i * (H - top - 40) / 11, v = T.rr(0.75, 1.2) * (1 - i * 0.045); leaf(x, y, (i % 2 ? 1 : -1) * T.rr(52, 84), T.rr(20, 44), `rgb(${Math.round(92 * v)},${Math.round(124 * v)},${Math.round(44 * v)})`); } g.strokeStyle = '#b9a25c'; g.lineWidth = 2; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(x, top + 8); g.lineTo(x + i * 5, top - 20 + Math.abs(i) * 5); g.stroke(); } }
});
export function maize(w, tile, patches, ground) { // patches: [x0, dir away from the road, z0, z1]
  const m = (w.m.maize ??= (() => { const q = w.leafy(new THREE.MeshStandardMaterial({ map: maizeTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), 0.4); q.defines = { HIDE_FAR: '170.0' }; return q; })()), at = [];
  for (const [x0, dir, z0, z1] of patches) for (let r = 0; r < 7; r++) for (let z = z0; z < z1; z += 0.95 + r * 0.12) at.push([x0 + dir * (r * 0.95 + T.rr(-0.1, 0.1)), z + T.rr(-0.25, 0.25), r]);
  const geo = mergeG([0, 1].map((i) => new THREE.PlaneGeometry(1.5, 2.15).translate(0, 1.0, 0).rotateY((i * Math.PI) / 2 + 0.5))), nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 0.8, 0.6);
  const im = new THREE.InstancedMesh(geo, m, at.length), o = new THREE.Object3D(), c = new THREE.Color(); at.forEach(([x, z, r], i) => { o.position.set(x, ground(x, z), z); o.rotation.y = T.rr(0, 6); o.scale.setScalar(T.rr(0.85, 1.12)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const v = T.rr(0.8, 1.1); im.setColorAt(i, c.setRGB(v * 1.02, v, v * 0.9)); }); im.frustumCulled = false; im.receiveShadow = true; w.small(im); tile.add(im);
}
// ---- a line of lattice towers, one to a tile, with wires that hang from one to the next
export function pylon(w, tile, x, P, h = 34) {
  const l = [], bar = (a, b, r) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 4, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); l.push(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)); };
  const W = (y) => (y < 20 ? 3.4 - (y / 20) * 2.5 : 0.9 - ((y - 20) / (h - 20)) * 0.6), lv = [0, 6, 11, 15, 18.5, 21.5, 24.5, 27.5, 30.5, h]; for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) for (let i = 0; i + 1 < lv.length; i++) { const y0 = lv[i], y1 = lv[i + 1], w0 = W(y0), w1 = W(y1), c = a * b > 0 ? [a, -b] : [-a, b]; bar([a * w0, y0, b * w0], [a * w1, y1, b * w1], 0.09); bar([a * w0, y0, b * w0], [c[0] * w1, y1, c[1] * w1], 0.05); bar([c[0] * w0, y0, c[1] * w0], [a * w1, y1, b * w1], 0.05); }
  const arms = [[21.5, 5.6], [25.5, 4.8], [29.5, 4]]; for (const [y, a] of arms) for (const k of [-1, 1]) { bar([0, y, 0.5], [k * a, y + 0.3, 0], 0.07); bar([0, y, -0.5], [k * a, y + 0.3, 0], 0.07); bar([0, y + 1.7, 0], [k * a, y + 0.3, 0], 0.06); bar([k * a, y + 0.3, 0], [k * a, y - 1.5, 0], 0.09); }
  const g = mergeG(l).translate(x, -1, 0); w.mesh(tile, g, w.m.post); const wr = []; for (const [y, a, s] of [...arms.flatMap(([y, a]) => [[y - 1.5, a, 1], [y - 1.5, -a, 1]]), [h, 0, 0.7]]) for (let i = 0; i < 14; i++) { const z = (t) => -P / 2 + (t * P) / 14, f = (t) => { const q = ((t / 14 + 0.5) % 1) * 2 - 1; return y - 1 - 9 * s * (1 - q * q); }, z0 = z(i), z1 = z(i + 1), y0 = f(i), y1 = i === 6 ? y - 1 : f(i + 1), L = Math.hypot(z1 - z0, y1 - y0); wr.push(new THREE.BoxGeometry(0.045, 0.045, L).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate(x + a, (y0 + y1) / 2, (z0 + z1) / 2)); } w.mesh(tile, mergeG(wr), w.m.dark, false, false);
}
export const hoarding = (lines, bg, ink) => T.canvasTex(1024, 384, (g, W, H) => { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(T.rr(500, 1000), T.rr(0, H), T.rr(40, 200), 0, 7); g.fill(); } g.fillStyle = ink; g.textBaseline = 'middle'; g.textAlign = 'center'; const zh = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; g.font = `800 150px ${zh}`; g.fillText(lines[0], W / 2, H * 0.4, W - 90); g.font = `500 62px ${zh}`; g.fillText(lines[1], W / 2, H * 0.78, W - 160); });
