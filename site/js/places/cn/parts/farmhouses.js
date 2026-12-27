// Farmhouses beside the country road: place and front of each in the list.
import * as THREE from '../../../../lib/three.module.js';
import { piece, pinAt, tintAll } from '../../kit/ground.js';

export function farmhouses(view, tile) {
  const m = view.m;
  for (const [x, z, f] of [[33, -60, 2], [44, -38, 1], [-38, 50, 2], [-33, 76, 0]]) { const w0 = 10.8, h = 6, d = 9, b = new THREE.BoxGeometry(w0, h, d).translate(x, h / 2 - 0.1, z), n = b.attributes.normal, u = b.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? 0.5 : 0.75), u.getY(i) * 0.5); const pin = (q) => pinAt(q, x - (Math.sign(x) * w0) / 2, z, d / 2); piece(view, tile, pin(tintAll(b, [1, 1, 1], 0.6)), view.fac[f], true); const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.6, 0); s.lineTo(d / 2 + 0.6, 0); s.lineTo(0, 2.3); piece(view, tile, pin(new THREE.ExtrudeGeometry(s, { depth: w0 + 1, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - w0 / 2 - 0.5, h - 0.1, z)), m.roof, true); }
}
