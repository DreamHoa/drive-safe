// Stones, for rocks, rubble and clods.
import * as THREE from '../../../lib/three.module.js';
import { keep, std } from '../kit/materials.js';
import { V3 } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px } from '../kit/tex.js';

// ---- rocks
export const stoneGeo = (v) => keep('stone' + v, () => { const g = new THREE.IcosahedronGeometry(0.5, 3), p = g.attributes.position, d = [0, 1, 2, 3, 4, 5, 6].map((i) => V3(Math.sin(i * 2.4 + v), Math.cos(i * 1.7 + v * 2), Math.sin(i * 3.9 + v * 3)).normalize().multiplyScalar(0.3 + 0.12 * ((i * 7 + v * 3) % 5) / 4)); for (let i = 0; i < p.count; i++) { const q = V3().fromBufferAttribute(p, i), n = q.clone().normalize(); for (const c of d) { const l = c.length(), o = q.dot(c) / l; if (o > l) q.addScaledVector(c, -(o - l) / l * 0.93); } q.addScaledVector(n, 0.012 * Math.sin(n.x * 23 + v) * Math.sin(n.y * 19) + 0.01 * Math.sin(n.z * 41 + n.x * 13)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }); // a ball with a few faces broken off
export const rockMat = () => keep('mrock', () => { const n = 256, a = T.tileNoise(n, 6), b = T.tileNoise(n, 70); return std({ map: T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const s = 0.62 + 0.5 * a[i] * 0.7 + 0.42 * b[i] * 0.8; return [138 * s, 127 * s, 112 * s, 255]; }), { repeat: true }), roughness: 0.96 }); });
