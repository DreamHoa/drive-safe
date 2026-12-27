// Parts that road works share: cones, warning lamps.
import * as THREE from '../../../lib/three.module.js';
import { keep } from '../kit/materials.js';
import { join, box } from '../kit/shape.js';

// ---- roadworks ----------------------------------------------------------
export const coneGeo = () => keep('cone', () => join([[box(0.38, 0.035, 0.38, 0, 0.018), 0x1a1a1a], ...[[0.035, 0.24, 0.135, 0.095, 0xd8420c], [0.24, 0.36, 0.095, 0.074, 0xf2f2ee], [0.36, 0.45, 0.074, 0.059, 0xd8420c], [0.45, 0.55, 0.059, 0.042, 0xf2f2ee], [0.55, 0.7, 0.042, 0.022, 0xd8420c]].map(([y0, y1, r0, r1, c]) => [new THREE.CylinderGeometry(r1, r0, y1 - y0, 18, 1, y1 < 0.7).translate(0, (y0 + y1) / 2, 0), c])]));
export const hot = (s) => { s.material.color.setRGB(2.4, 1.15, 0.16); return s; }; // brighter than white: a lamp seen through fog
