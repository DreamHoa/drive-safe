// Manhole covers, kerbs and pavements.
import * as THREE from '../../../../lib/three.module.js';
import * as T from '../../../models/kit/tex.js';
import { mergeG } from '../../../models/kit/shape.js';
import { strip, piece, small } from '../../kit/ground.js';

export function kerbs(view, tile, P) {
  const m = view.m, rr = T.rr, H = P / 2;
  const hc = []; for (let i = 0; i < 8; i++) hc.push(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 28).translate([0.9, -2.6, -7, 0.6][i % 4], 0.006, rr(-H, H))); small(piece(view, tile, mergeG(hc), m.dark));
  const cb = [], pv = []; for (const s of [1, -1]) { const len = H - 12, z = s * (12 + len / 2); cb.push(new THREE.BoxGeometry(0.16, 0.16, len, 1, 1, 48).translate(4.16, 0.08, z), new THREE.BoxGeometry(0.16, 0.16, len, 1, 1, 48).translate(-14.06, 0.08, z)); pv.push(strip(4.2, 11.5, len, 0.15, 2).translate(0, 0, z), strip(-21.4, -14.1, len, 0.15, 2).translate(0, 0, z), strip(4.1, 11.5, 4, 0.12, 2, 4).translate(0, 0, s * 10), strip(-21.4, -14, 4, 0.12, 2, 4).translate(0, 0, s * 10)); for (const [a, b] of [[11.5, 125], [-135, -21.4]]) pv.push(strip(a, b, 6, 0.12, 2, 3).translate(0, 0, s * 11)); } for (const g of cb) { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i) / 1.6, (p.getX(i) + p.getY(i)) / 1.6); } piece(view, tile, mergeG(cb), m.curb); piece(view, tile, mergeG(pv), m.pave); piece(view, tile, strip(-140, 130, P, -0.06, 4), m.pave);
}
