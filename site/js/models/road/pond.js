// A puddle that lies still: its outline (also used for spilt dust), its ripples.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat } from '../kit/materials.js';
import * as T from '../kit/tex.js';
import { px, sm } from '../kit/tex.js';

export const pondAlpha = () => keep('pondA', () => { const n = 256, a = T.tileNoise(n, 5), b = T.tileNoise(n, 17); return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const X = (x - 0.5) * 2, Y = (y - 0.5) * 2, e = 1 - (Math.abs(X) ** 3 + Math.abs(Y) ** 2.6) + (a[i] - 0.5) * 1.5 + (b[i] - 0.5) * 0.55, k = 255 * sm(0.1, 0.42, e) * Math.min(1, 14 * Math.min(x, 1 - x, y, 1 - y)); return [k, k, k, 255]; }), { srgb: false }); });
const ripple = () => keep('ripple', () => { const n = 256, a = T.tileNoise(n, 16), b = T.tileNoise(n, 41), h = (i) => a[i] * 0.7 + b[i] * 0.3; return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const X = i % n, r = i - X + ((X + 1) % n), d = (i + n) % (n * n); return [128 + (h(i) - h(r)) * 260, 128 + (h(i) - h(d)) * 260, 255, 255]; }), { srgb: false, repeat: true }); });
export const pond = () => keep('pond', () => flat({ color: 0x15191b, roughness: 0.03, metalness: 0.35, envMapIntensity: 0.58, alphaMap: pondAlpha(), normalMap: ripple(), normalScale: new THREE.Vector2(0.22, 0.22), opacity: 0.9, polygonOffsetFactor: -4 }));
