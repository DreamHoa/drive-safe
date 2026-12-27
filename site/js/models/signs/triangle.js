// Warning triangle behind a broken-down car.
import * as THREE from '../../../lib/three.module.js';
import { keep, std, painted } from '../kit/materials.js';
import { mesh, join, box } from '../kit/shape.js';
import * as T from '../kit/tex.js';

// A folding warning triangle, 45 cm a side: reflecting rim of small prisms, a duller strip of fluorescent orange inside it, a wire
// stand. In the headlights the rim shines back at the driver, so at night it shows further off than anything unlit.
const triGeo = (r0, r1) => { const T3 = (r) => [0, 1, 2].map((i) => new THREE.Vector2(Math.sin(i * 2.0944) * r, Math.cos(i * 2.0944) * r + 0.145)), s = new THREE.Shape(T3(r0)); s.holes.push(new THREE.Path(T3(r1))); return new THREE.ShapeGeometry(s); };
export default function triangle() {
  const g = new THREE.Group(), t = new THREE.Group(); t.position.y = 0.05; t.rotation.x = -0.13; g.add(t);
  const prism = keep('prism', () => { const n = 64, m = T.canvasTex(n, n, (c) => { c.fillStyle = '#b30f16'; c.fillRect(0, 0, n, n); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#e0262b' : '#8f0a10'; c.beginPath(); c.arc(x * 8 + 4, y * 8 + 4, 3.2, 0, 7); c.fill(); } }, { repeat: true }); m.repeat.set(9, 9); return std({ map: m, emissiveMap: m, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.25, side: THREE.DoubleSide }); });
  t.add(mesh(triGeo(0.275, 0.205), prism), mesh(triGeo(0.202, 0.13), keep('fluo', () => std({ color: 0xe8481c, emissive: 0xe8481c, emissiveIntensity: 0.1, roughness: 0.7, side: THREE.DoubleSide })), 0, 0, 0.001), mesh(triGeo(0.284, 0.274), keep('blk', () => std({ color: 0x151515, roughness: 0.8, side: THREE.DoubleSide }))));
  g.add(mesh(join([[box(0.46, 0.014, 0.014, 0, 0.012, 0.13), 0x4a4d50], [box(0.46, 0.014, 0.014, 0, 0.012, -0.13), 0x4a4d50], [box(0.014, 0.014, 0.28, -0.16, 0.022, 0), 0x4a4d50], [box(0.014, 0.014, 0.28, 0.16, 0.022, 0), 0x4a4d50]]), keep('wire', () => painted({ roughness: 0.4, metalness: 0.5 }))));
  g.userData.lights = (o) => { prism.emissiveIntensity = 0.12 + 1.9 * (o.night || 0); }; return g;
}
