// What makes a street more than flat fronts: balconies, outdoor units and signs that stand out, and the small things on the pavement.
// Pure geometry, merged by world.js into a few meshes per stretch of road.
import * as THREE from '../lib/three.module.js';
import * as T from './tex.js';
import { mergeG } from './cabin.js';

// ---- relief: parts of the painted fronts that really stand out. Per picture of a front (4 rooms x 4 floors):
// [from, to] across the picture in rooms (0-4), [bottom, top] in metres above the floor, how far out, chance
const TOWER = [[0.06, 0.93, 0, 2.28, 0.95], [2.08, 2.93, 0, 2.28, 0.95]], OLD = [[0.1, 0.92, 0, 2.7, 0.6], [2.1, 2.92, 0, 2.7, 0.6]], NEW = [[0.045, 1.18, 0, 2.7, 1.25], [2.045, 3.18, 0, 2.7, 1.25]];
export const RELIEF = { f_tower: TOWER, f_old: OLD, f_new: NEW, f_farm: [[0.07, 1.0, 0, 0.98, 0.9], [2.07, 3.0, 0, 0.98, 0.9]] };
// One face of a house: x, z its middle, len its length, ry which way it looks (0 = +z), out how far the wall is from there; du, dv the
// shift of the picture (whole quarters), floors, s0 height of the first floor. Returns boxes that wear the same piece of the picture.
export function relief(kind, { x, z, len, ry, out, du, dv, floors, s0, from = 0 }) {
  const spec = RELIEF[kind]; if (!spec) return []; const bays = Math.max(1, Math.round(len / 3.6)), b = len / bays, pos = [], uv = [], nor = [], idx = [], c = Math.cos(ry), s = Math.sin(ry);
  const put = (t, y, o) => { pos.push(x + t * c + (out + o) * s, y, z - t * s + (out + o) * c); }, quad = (p, n, q) => { const i = pos.length / 3; for (let k = 0; k < 4; k++) { put(...p[k]); uv.push(...q[k]); nor.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let f = from; f < floors; f++) for (let r = -4; r < bays; r += 4) for (const [r0, r1, h0, h1, d] of spec) {
    const a0 = r + r0 + (4 - du * 4) % 4, a1 = r + r1 + (4 - du * 4) % 4; if (a0 < 0 || a1 > bays) continue;
    const t0 = a0 * b - len / 2, t1 = a1 * b - len / 2, y0 = s0 + f * 3 + h0, y1 = s0 + f * 3 + h1, u0 = a0 / 4 + du, u1 = a1 / 4 + du, v0 = (f + h0 / 3) / 4 + dv, v1 = (f + h1 / 3) / 4 + dv, e = 0.35 / 14.4, w = 0.1 / 12;
    quad([[t0, y0, d], [t1, y0, d], [t1, y1, d], [t0, y1, d]], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    quad([[t0, y0, 0], [t0, y0, d], [t0, y1, d], [t0, y1, 0]], [-1, 0, 0], [[u0, v0], [u0 + e, v0], [u0 + e, v1], [u0, v1]]); quad([[t1, y0, d], [t1, y0, 0], [t1, y1, 0], [t1, y1, d]], [1, 0, 0], [[u1 - e, v0], [u1, v0], [u1, v1], [u1 - e, v1]]);
    quad([[t0, y0, 0], [t1, y0, 0], [t1, y0, d], [t0, y0, d]], [0, -1, 0], [[u0, v0], [u1, v0], [u1, v0 + w], [u0, v0 + w]]); quad([[t0, y1, d], [t1, y1, d], [t1, y1, 0], [t0, y1, 0]], [0, 1, 0], [[u0, v0], [u1, v0], [u1, v0 + w], [u0, v0 + w]]);
  }
  if (!pos.length) return []; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return [g];
}
// A shop sign as a box in front of the wall, wearing the top of the shop's picture. cell: which of the 16 shops
export function signBox({ x, z, at, w, ry, out, cell, y = 3.02, h = 0.98, d = 0.32 }) {
  const g = new THREE.BoxGeometry(w, h, d).translate(at, y + h / 2, out + d / 2), u = g.attributes.uv, n = g.attributes.normal, c = cell % 4, r = 3 - (cell >> 2);
  for (let i = 0; i < u.count; i++) { const front = n.getZ(i) > 0.5; u.setXY(i, (c + (front ? 0.01 + 0.98 * u.getX(i) : 0.02)) / 4, (r + (front ? 0.765 + 0.225 * u.getY(i) : 0.97)) / 4); } return g.rotateY(ry).translate(x, 0, z);
}

// A texture laid over a box by its real size (k metres to one picture) instead of stretched over each side.
export function real(g, k = 2) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); if (ay > 0.6) u.setXY(i, p.getX(i) / k, p.getZ(i) / k); else if (ax > 0.6) u.setXY(i, p.getZ(i) / k, p.getY(i) / k); else u.setXY(i, p.getX(i) / k, p.getY(i) / k); } return g; }

// ---- pavement things: one mesh with a colour per point
const C = new THREE.Color(), tint = (g, hex) => { C.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const B = (w, h, d, x, y, z, c, ry = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c), CY = (r0, r1, h, x, y, z, c, n = 8) => tint(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), c);
const tube = (a, b, r, c, n = 5) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return tint(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c); };
const wheel = (z, r, w) => tint(new THREE.TorusGeometry(r, w, 4, 14).rotateY(Math.PI / 2).translate(0, r + w, z), 0x17181a), spokes = (z, r) => tint(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.006, 12).rotateZ(Math.PI / 2).translate(0, r + 0.02, z), 0x55595c);
const bike = (c) => mergeG([wheel(-0.52, 0.29, 0.022), wheel(0.52, 0.29, 0.022), tube([0, 0.32, 0.52], [0, 0.62, 0.2], 0.018, c), tube([0, 0.32, 0.52], [0, 0.32, 0.12], 0.018, c), tube([0, 0.62, 0.2], [0, 0.3, 0.1], 0.02, c), tube([0, 0.34, 0.1], [0, 0.72, -0.36], 0.026, c), tube([0, 0.32, -0.52], [0, 0.98, -0.36], 0.02, c), tube([-0.26, 1.0, -0.32], [0.26, 1.0, -0.32], 0.014, 0x202224), tube([0, 0.6, 0.2], [0, 0.86, 0.25], 0.014, 0x9a9ea2), B(0.15, 0.06, 0.25, 0, 0.88, 0.27, 0x1a1b1d), B(0.28, 0.2, 0.22, 0, 0.8, -0.56, 0x2a2d30), B(0.16, 0.02, 0.3, 0, 0.66, 0.52, c)]);
const scooter = (c) => mergeG([wheel(-0.58, 0.19, 0.05), wheel(0.56, 0.19, 0.05), spokes(-0.58, 0.18), spokes(0.56, 0.18), B(0.24, 0.09, 0.62, 0, 0.3, -0.05, 0x2a2c2f), tint(new THREE.BoxGeometry(0.28, 0.36, 0.62, 2, 2, 2).translate(0, 0.52, 0.42), c), B(0.3, 0.08, 0.66, 0, 0.75, 0.36, 0x141517), tint(new THREE.BoxGeometry(0.34, 0.62, 0.09).rotateX(-0.2).translate(0, 0.66, -0.42), c), tube([0, 0.2, -0.58], [0, 1.02, -0.38], 0.03, 0x33363a), tube([-0.32, 1.03, -0.36], [0.32, 1.03, -0.36], 0.016, 0x1a1b1d), B(0.2, 0.14, 0.14, 0, 0.98, -0.44, c), B(0.3, 0.28, 0.3, 0, 0.98, 0.72, 0x23262a), tube([-0.3, 1.03, -0.36], [-0.36, 1.24, -0.32], 0.007, 0x1a1b1d, 4), tube([0.3, 1.03, -0.36], [0.36, 1.24, -0.32], 0.007, 0x1a1b1d, 4)]);
const put = (g, x, y, z, ry = 0, rz = 0) => g.clone().rotateZ(rz).rotateY(ry).translate(x, y, z);
// side 1: the pavement on the right (kerb at x 4.2), -1: across the road. z0, z1: free stretch along the road
export function pavement(P) {
  const l = [], H = P / 2, kerb = (s, d) => (s > 0 ? 4.2 + d : -14.1 - d), y = 0.15, BC = [0x1d6fd0, 0x1d6fd0, 0xe7b416, 0x28a7a0], SC = [0xb9bdc0, 0x1f2226, 0x7a1f22, 0x24508c, 0xd9d4c6, 0x3f6f52], bikes = BC.map(bike), scoots = SC.map(scooter);
  for (const s of [1, -1]) for (const e of [1, -1]) {
    let z = 19 + T.rr(0, 4); while (z < H - 8) { // rows between the trees (every 9 m from 24 m on)
      const what = T.rand(), n = Math.floor(T.rr(4, 11)), x = kerb(s, T.rr(0.75, 0.95));
      if (what < 0.34) { const k = Math.floor(T.rand() * 4); for (let i = 0; i < n; i++) if (Math.abs(((z + i * 0.55 - 24 + 4.5 + 900) % 9) - 4.5) > 0.9) l.push(put(bikes[T.rand() < 0.75 ? k : Math.floor(T.rand() * 4)], x, y, e * (z + i * 0.55 + T.rr(-0.08, 0.08)), Math.PI / 2 * s + T.rr(-0.22, 0.22), T.rr(-0.12, 0.02))); z += n * 0.55 + T.rr(4, 14); }
      else if (what < 0.66) { for (let i = 0; i < n * 0.7; i++) if (Math.abs(((z + i * 0.8 - 24 + 4.5 + 900) % 9) - 4.5) > 1) l.push(put(scoots[Math.floor(T.rand() * SC.length)], x + s * 0.1, y, e * (z + i * 0.8 + T.rr(-0.1, 0.1)), Math.PI / 2 * s + T.rr(-0.3, 0.3), T.rr(-0.1, 0.02))); z += n * 0.6 + T.rr(5, 14); }
      else if (what < 0.82) { const X = kerb(s, 1.1); l.push(B(0.6, 1.35, 1.1, X, y + 0.72, e * z, 0x8a9a92), B(0.66, 0.06, 1.16, X, y + 1.42, e * z, 0x76857e), B(0.7, 0.1, 1.2, X, y + 0.05, e * z, 0x8c8a85), B(0.02, 1.15, 0.02, X - s * 0.31, y + 0.75, e * z, 0x4c5752)); z += T.rr(8, 18); }
      else { l.push(CY(0.03, 0.03, 2.5, kerb(s, 0.45), y + 1.25, e * z, 0x9a9ea1, 10)); l.push(B(0.6, 0.6, 0.02, kerb(s, 0.45), y + 2.3, e * z, 0x1b57ad)); z += T.rr(6, 16); }
    }
    for (let q = 14.5; q < 19; q += 1.4) l.push(CY(0.055, 0.06, 0.85, kerb(s, 0.4), y + 0.42, e * q, 0x3c4043, 10), CY(0.062, 0.062, 0.09, kerb(s, 0.4), y + 0.68, e * q, 0xe3c33a, 10)); // bollards at the corners
    for (let q = 24; q < H - 4; q += T.rr(14, 30)) { const X = kerb(s, 6.6); if (T.rand() < 0.5) { const c = T.choose([0xb23a30, 0x2c6fb0, 0xd8d3c8]); l.push(B(0.42, 0.04, 0.42, X, y + 0.44, e * q, c), B(0.42, 0.42, 0.04, X + s * 0.19, y + 0.66, e * q, c, Math.PI / 2)); for (const a of [-1, 1]) for (const b of [-1, 1]) l.push(CY(0.018, 0.02, 0.43, X + a * 0.18, y + 0.215, e * q + b * 0.18, c, 6)); } else l.push(B(0.45, 0.3, 0.6, X, y + 0.16, e * q, 0xa98a5c), B(0.4, 0.28, 0.45, X, y + 0.45, e * q + 0.05, 0xb49767)); }
  }
  return mergeG(l);
}
// Guidance strip for the blind: yellow slabs with ribs.
export const tactile = () => T.canvasTex(128, 128, (g) => { g.fillStyle = '#b79a4a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,240,190,.35)'; g.fillRect(12 + i * 28, 6, 12, 116); g.fillStyle = 'rgba(60,45,15,.4)'; g.fillRect(24 + i * 28, 6, 4, 116); } g.fillStyle = 'rgba(60,50,30,.55)'; g.fillRect(0, 0, 128, 3); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,60,45,${T.rr(0.03, 0.16)})`; g.fillRect(T.rand() * 128, T.rand() * 128, T.rr(1, 7), T.rr(1, 7)); } }, { repeat: true });
// Arrows on the lanes: straight on; straight on or right. Worn like the lines.
export const laneArrow = (right) => T.canvasTex(128, 512, (g) => {
  g.clearRect(0, 0, 128, 512); g.fillStyle = '#e3e4df'; g.beginPath(); for (const [x, y] of [[54, 500], [54, 190], [28, 190], [64, 14], [100, 190], [74, 190], [74, 500]]) g.lineTo(x, y); g.fill(); if (right) { g.beginPath(); for (const [x, y] of [[74, 400], [98, 330], [98, 372], [124, 270], [98, 190], [98, 268], [74, 330]]) g.lineTo(x, y); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${T.rr(0.1, 0.7)})`; g.fillRect(T.rand() * 128, T.rand() * 512, T.rr(1, 4), T.rr(1, 9)); }
});
