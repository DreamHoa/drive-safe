// Mud from farm machines.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat, std } from '../kit/materials.js';
import { lay } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px, sm } from '../kit/tex.js';
import { stoneGeo } from './stones.js';

const mudTex = () => keep('mud', () => { const n = 512, a = T.tileNoise(n, 9), b = T.tileNoise(n, 48), c = T.tileNoise(n, 170); return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => {
  const t = Math.min(Math.abs(x - 0.27), Math.abs(x - 0.71)), lug = 0.5 + 0.5 * Math.sin((y * 44 + Math.abs(((x * 7) % 1) - 0.5) * 3) * 6.283), k = sm(0.13, 0.03, t + (a[i] - 0.5) * 0.12) * (0.55 + 0.45 * lug) + sm(0.7, 0.86, b[i] * 0.6 + a[i] * 0.4) * 0.8, s = 0.7 + 0.6 * c[i]; return [104 * s, 78 * s, 52 * s, 240 * Math.min(1, k) * (0.45 + 0.75 * a[i])]; }), { repeat: true }); });
const fadeEnds = (m) => { const p = m.geometry.attributes.position, c = []; let z = 0; for (let i = 0; i < p.count; i++) z = Math.max(z, Math.abs(p.getZ(i))); for (let i = 0; i < p.count; i++) c.push(1, 1, 1, sm(1, 0.55, Math.abs(p.getZ(i)) / z)); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); return m; };
export default function mud(a) { const g = new THREE.Group(), m = lay(2.7, a.l, keep('mmud', () => { const t = mudTex(); t.repeat.set(1, 12); return flat({ map: t, vertexColors: true, roughness: 1 }); })); g.add(fadeEnds(m)); const r = new THREE.InstancedMesh(stoneGeo(3), keep('clod', () => std({ color: 0x6a4e34, roughness: 1 })), 46), o = new THREE.Object3D(); for (let i = 0; i < 46; i++) { o.position.set((i % 2 ? 0.62 : -0.6) + T.rr(-0.35, 0.35), 0.015, T.rr(-0.42, 0.42) * a.l); o.scale.set(T.rr(0.05, 0.14), T.rr(0.03, 0.07), T.rr(0.05, 0.14)); o.rotation.y = T.rr(0, 6); o.updateMatrix(); r.setMatrixAt(i, o.matrix); } r.frustumCulled = false; r.castShadow = false; g.add(r); return g; }
