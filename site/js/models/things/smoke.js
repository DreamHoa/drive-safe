// Smoke and dust.
import * as THREE from '../../../lib/three.module.js';
import { M } from '../kit/materials.js';
import * as T from '../kit/tex.js';

// ---- smoke and rubber of a burst tyre
export default function smoke(a) {
  const g = new THREE.Group(), n = 9, P = Array.from({ length: n }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.mist, color: 0x9a9c9e, transparent: true, depthWrite: false, opacity: 0 })); g.add(o); return { o, t: i / n, r: T.rr(0, 6), x: T.rr(-1, 1) }; }); let z = 1;
  g.userData.pose = (dt, u) => { const s = a.size || 1, life = a.burst ? 1.1 : 0.8; z += ((a.burst ? 1 : 0.42) - z) * Math.min(1, dt * 5); for (const p of P) { p.t += dt / life; if (p.t > 1) { p.t -= 1; p.x = T.rr(-1, 1); p.r = T.rr(0, 6); } const k = p.t; p.o.position.set(p.x * 0.35 * s * (0.4 + k), 0.18 + k * 1.1 * s, 0.2 + k * Math.min(9, 0.5 + u * 0.24) * s); p.o.scale.setScalar((0.35 + k * 1.9) * s); p.o.material.rotation = p.r + k; p.o.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.62 * z; p.o.material.color.setScalar(a.burst ? 0.5 + k * 0.3 : 0.66); } }; return g;
}
