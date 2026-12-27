// The street itself with its junction, lane lines, zebra crossings and parking bays.
import * as THREE from '../../../../lib/three.module.js';
import { mergeG } from '../../../models/kit/shape.js';
import { strip, piece, GROUND } from '../../kit/ground.js';
import { surface } from '../../kit/surfaces.js';

export function street(view, tile, P) {
  const m = view.m, H = P / 2;
  piece(view, tile, strip(-14, 4.1, P, 0, 4, 6), m.city); const cs = new THREE.PlaneGeometry(260, 16, 26, 2).rotateX(-Math.PI / 2).translate(-5, -0.004, 0); { const u = cs.attributes.uv, p = cs.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } piece(view, tile, cs, surface(view, { color: 0x9d9ea0 }, 'asphalt', 1.35)); tile.children.at(-1).layers.set(GROUND);
  const seg = (x0, x1, y, uv) => [1, -1].map((s) => strip(x0, x1, H - 14, y, uv).translate(0, 0, s * (14 + (H - 14) / 2))), w = [], y = []; for (const x of [-1.65, -8.25]) for (const s of [1, -1]) for (let z = 15; z < H; z += 6) w.push(strip(x - 0.06, x + 0.06, z > 15 && z < 36 ? 6 : 2.4, 0.012, 1, 3).translate(0, 0, s * (z + 1.5))); w.push(...seg(1.6, 1.72, 0.012, 1), ...seg(-11.62, -11.5, 0.012, 1)); y.push(...seg(-5.12, -5.0, 0.012, 1), ...seg(-4.9, -4.78, 0.012, 1));
  for (const s of [1, -1]) for (let x = -13.4; x < 4; x += 0.95) w.push(strip(x, x + 0.45, 4, 0.012, 1, 4).translate(0, 0, s * 11)); for (const s of [1, -1]) for (let z = -6.8; z < 7; z += 0.95) w.push(new THREE.PlaneGeometry(4, 0.45).rotateX(-Math.PI / 2).translate(-5 + s * 12.2, 0.012, z)); w.push(strip(-4.8, 1.6, 0.35, 0.012, 1, 1).translate(0, 0, 14.6), strip(-11.5, -5.1, 0.35, 0.012, 1, 1).translate(0, 0, -14.6)); for (let z = 17; z < H - 4; z += 6.4) for (const s of [1, -1]) w.push(new THREE.PlaneGeometry(2.35, 0.1).rotateX(-Math.PI / 2).translate(2.9, 0.012, s * z), new THREE.PlaneGeometry(2.35, 0.1).rotateX(-Math.PI / 2).translate(-12.8, 0.012, s * z)); piece(view, tile, mergeG(w), m.white); piece(view, tile, mergeG(y), m.yellow);
}
