// Trailer with a lit arrow.
import * as THREE from '../../../lib/three.module.js';
import { keep, std, blob, painted, sprite } from '../kit/materials.js';
import { mesh, join, box } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { wheel } from '../riders/parts.js';
import { hot } from './parts.js';

const ledArrow = (dir) => keep('led' + dir, () => T.canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#060606'; g.fillRect(0, 0, w, h); const p = []; const arrow = (s) => { for (let i = 0; i < 9; i++) p.push([256 + s * (190 - i * 36), 128]); for (let i = 1; i < 4; i++) p.push([256 + s * (190 - i * 30), 128 - i * 28], [256 + s * (190 - i * 30), 128 + i * 28]); }; if (dir === 2) { arrow(-1); arrow(1); } else arrow(dir); for (const [x, y] of p) { const r = g.createRadialGradient(x, y, 2, x, y, 15); r.addColorStop(0, '#ffe2a0'); r.addColorStop(0.5, '#ffa51e'); r.addColorStop(1, 'rgba(70,30,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); } }));
export default function board(a) { // arrow board on a towed trailer, a.dir: -1 left, 1 right, 2 both ways
  const dir = a.dir || 1;
  const g = new THREE.Group(), Y = 0xd9a21a, D = 0x24272a; g.userData.flip = 1;
  g.add(mesh(join([[box(1.5, 0.1, 2.3, 0, 0.5, 0), Y], [box(0.08, 0.08, 1.5, 0, 0.48, -1.7), Y], [box(0.9, 0.42, 0.7, 0, 0.78, -0.4), Y], [box(0.1, 1.75, 0.1, -0.72, 1.35, 0.75), D], [box(0.1, 1.75, 0.1, 0.72, 1.35, 0.75), D], [box(2.36, 1.24, 0.08, 0, 2.2, 0.8), D], [box(0.07, 0.9, 0.07, 0, 0.45, -2.35), D], [box(1.7, 0.07, 0.07, 0, 0.72, 1.12), D], ...[-1, 1].map((s) => [box(0.24, 0.05, 0.8, s * 0.9, 0.72, 0), Y])]), keep('mboard', () => painted({ roughness: 0.55 })))); for (const s of [-1, 1]) wheel(g, s * 0.9, 0, 0.32, 0.2);
  const m = std({ map: ledArrow(dir), emissiveMap: ledArrow(dir), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.4 }); g.add(mesh(new THREE.PlaneGeometry(2.2, 1.1), m, 0, 2.2, 0.85, false));
  g.add(mesh(new THREE.PlaneGeometry(2.0, 0.34), keep('chev', () => std({ map: T.canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#f1efe8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8161a'; for (let x = -h; x < w; x += 96) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 48, h); c.lineTo(x + 48 + h, 0); c.lineTo(x + h, 0); c.fill(); } }), roughness: 0.45 })), 0, 0.98, 1.16, false));
  const S = [-1, 1].map((s) => sprite(g, 0xffa020, s * 1.05, 2.98, 0.8, 0.7)), H = (dir === 2 ? [-0.8, -0.4, 0, 0.4, 0.8] : [-0.8, -0.4, 0, 0.4, 0.72].map((x) => x * dir)).map((x) => hot(sprite(g, 0xff9a1c, x, 2.2, 0.92, 0.8))); // glow of the lamps: carries through fog and dark, where the arrow would melt into the grey for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.13, 14), keep('amb', () => std({ color: 0xff8a10, roughness: 0.3, emissive: 0xff7a00, emissiveIntensity: 0.6 })), s * 1.05, 2.9, 0.8, false));
  g.userData.lights = (o) => { const k = (o.time || 0) % 1.2; m.emissiveIntensity = k < 0.8 ? 2.6 : 0.03; m.color.setScalar(k < 0.8 ? 1 : 0.22); for (const h of H) { h.visible = k < 0.8; h.scale.setScalar(0.55 + 0.3 * (o.night || 0)); h.material.opacity = 0.16 + 0.3 * (o.night || 0) + 0.5 * (1 - (o.dim ?? 1)) * (o.dim ?? 1); } S.forEach((s, i) => { s.visible = ((o.time * 2.2 + i / 2) % 1) < 0.35; s.material.opacity = 0.9 * (o.dim ?? 1); }); }; return blob(g, 3, 2);
}
