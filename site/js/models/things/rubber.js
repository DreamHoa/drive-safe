// A piece of a lorry's tyre lying on the road.
import * as THREE from '../../../lib/three.module.js';
import { keep, painted } from '../kit/materials.js';
import { mesh, join, box } from '../kit/shape.js';

export default function rubber(a) { const g = new THREE.Group(), s = a.size || 1, r = new THREE.Group(), n = 7, G = []; r.position.y = 0.06; for (let i = 0; i < n; i++) { const q = (i / n - 0.5) * 1.5; G.push([box(0.17 * s, 0.018, 0.085 * s).rotateX(-q).translate((i % 2) * 0.015, (1 - Math.cos(q)) * 0.3 * s, Math.sin(q) * 0.34 * s), i % 2 ? 0x0e0e0e : 0x191919]); } r.add(mesh(join(G), keep('mrub', () => painted({ roughness: 0.95, side: THREE.DoubleSide })))); r.rotation.y = a.id; g.add(r); g.userData.pose = (dt, u) => { if (u > 0.4) { r.rotation.x += u * dt * 1.4; r.rotation.y += dt * 3; } else r.rotation.x *= 1 - Math.min(1, dt * 8); }; return g; }
