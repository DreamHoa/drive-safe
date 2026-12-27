// Tools for this country: strips, joined shapes, kerbs, blocks of ground, a bag that hands out everything once before anything twice.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../../models/kit/tex.js';
import { setCountry, ENVS } from '../../sim/index.js';
import { GEO } from './stock.js';

// ---- small geometry helpers
export const V = (x, y, z) => new THREE.Vector3(x, y, z), rr = T.rr, pick = T.choose, TAU = Math.PI * 2;
export const strip = (x0, x1, len, y = 0, uv = 4, seg = 10) => { const n = Math.max(1, Math.ceil(len / Math.min(seg, 4.5))), g = new THREE.PlaneGeometry(x1 - x0, len, 1, n).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); return g; };
export function merge(list, colour = false, org = false) { // indexed merge of position, normal, uv (and colour)
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const at = { position: 3, normal: 3, uv: 2, ...(colour ? { color: 3 } : {}), ...(org ? { org: 2 } : {}), ...(list.some((g) => g.attributes.pin) ? { pin: 3 } : {}) }, out = new THREE.BufferGeometry(), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const k in at) { const f = new Float32Array(nv * at[k]); let o = 0; for (const g of list) { const a = g.attributes[k]; if (a) f.set(a.array, o); else if (k !== 'pin') f.fill(1, o, o + g.attributes.position.count * at[k]); o += g.attributes.position.count * at[k]; } out.setAttribute(k, new THREE.BufferAttribute(f, at[k])); }
  let v = 0, i = 0; for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const q of g.index.array) I[i++] = q + v; else for (let q = 0; q < n; q++) I[i++] = q + v; v += n; } out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
// On a bend the ground is bent point by point; what carries a pin (x, z, half its length along the road) turns as one stiff piece.
export function pin(g, x, z, r) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = x; a[i * 3 + 1] = z; a[i * 3 + 2] = r; } g.setAttribute('pin', new THREE.BufferAttribute(a, 3)); return g; }
const SOFT = /^(wall|wallp|bamboo|barrier|block|iron|guard|foot|gantry)$/, LONG = /^[cr]\d/; // follow the bend; as long as a house front
export function half(n, ry, s = 1) { if (!LONG.test(n)) return 0.3; const G = GEO[n]; if (!G.boundingBox) G.computeBoundingBox(); const b = G.boundingBox; return (Math.abs(Math.sin(ry)) * (b.max.x - b.min.x) + Math.abs(Math.cos(ry)) * (b.max.z - b.min.z)) * 0.5 * s; }
export function trim(g, x) { const p = g.attributes.position, I = g.index.array, k = []; for (let i = 0; i < I.length; i += 3) if (p.getX(I[i]) > x) k.push(I[i], I[i + 1], I[i + 2]); g.setIndex(k); } // drops a spare piece left over from painting
export class Strips { // growing list of quads with position, normal, uv, colour
  constructor(area) { this.area = area; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(p, n, u, v, c = [1, 1, 1]) { if (this.area) { u = this.area[0] + u * 0.5; v = 0.2 + v * 0.8; } this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(...c); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
export const R90 = Math.PI / 2, dashes = (x, len, gap, w, z0, z1) => { const l = []; for (let z = z0; z < z1 - 0.1; z += len + gap) l.push(strip(x - w / 2, x + w / 2, len, 0.012, 1, len).translate(0, 0, z + len / 2 + gap / 2)); return l; };
export const kerbBox = (x, z0, z1, h = 0.17, w = 0.18) => { const L = z1 - z0, g = new THREE.BoxGeometry(w, h, L, 1, 1, Math.max(1, Math.ceil(L / 4.5))).translate(x, h / 2 - 0.01, (z0 + z1) / 2), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) u.setXY(i, p.getZ(i) / 2, Math.abs(n.getX(i)) > 0.5 ? p.getY(i) : p.getX(i) - x); return g; };
// a flat block of ground with sides: rice plots, dikes
export function slab(x0, x1, z0, z1, y, c, h = 0) {
  const L = z1 - z0, n = Math.max(1, Math.round(L / 10)), S = new Strips(); for (let j = 0; j <= n; j++) { const z = z1 - (L * j) / n; for (const x of [x0, x1]) S.vert(V(x, y, z), V(0, 1, 0), x / 4, -z / 4, c); if (j) { const a = j * 2; S.quad(a - 2, a - 1, a + 1, a); } }
  if (h) { const d = c.map((q) => q * 0.42), side = (p, q, nn, m) => { let last; for (let j = 0; j <= m; j++) { const t = j / m, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, u = (x + z) / 4, a = [S.vert(V(x, y - h, z), nn, u, 0, d), S.vert(V(x, y, z), nn, u, h / 4, c)]; if (last) S.quad(last[0], a[0], a[1], last[1]); last = a; } }; side([x0, z1], [x1, z1], V(0, 0.3, 1), 1); side([x1, z0], [x0, z0], V(0, 0.3, -1), 1); side([x1, z1], [x1, z0], V(1, 0.3, 0), n); side([x0, z0], [x0, z1], V(-1, 0.3, 0), n); } return S.geo();
}
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- pieces shared by the three roads
export class Bag { constructor(l) { this.l = l; this.q = []; } next() { if (!this.q.length) this.q = [...this.l].sort(() => T.rand() - 0.5); return this.q.pop(); } } // everything once before anything twice
export const names = (n, k) => Array.from({ length: k }, (_, i) => n + i);
export { SOFT };
export const lane = (env) => { setCountry('ph'); return { ...ENVS[env] }; }; // widths of this country, from the simulation
