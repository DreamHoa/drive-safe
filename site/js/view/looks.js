// Light and weather, as numbers: one line per look.
import * as THREE from '../../lib/three.module.js';
import { col } from '../models/kit/colour.js';
import { V3 } from '../models/kit/shape.js';

// hor: haze and far hills, the colour the photograph has just above the horizon. pic: photograph of the sky (image, brightness of red, green, blue).
export const LOOK = {
  day: { zen: 0x2b68b4, hor: 0xa3b1bd, sun: [-0.45, 0.76, -0.55], sunC: 0xfff0d8, sunI: 4.6, amb: 1.2, fog: 0.0009, exp: 1.02, cc: 0xffffff, disc: 1, pic: ['sky_day', 0.31, 0.335, 0.32] },
  overcast: { zen: 0x8b979f, hor: 0xacb1ba, sun: [0.3, 0.8, -0.3], sunC: 0xeef2f5, sunI: 0.6, amb: 1.35, fog: 0.0019, exp: 1.02, cc: 0xaeb7bd, pic: ['sky_overcast', 0.78, 0.77, 0.74] },
  rain: { zen: 0x59646c, hor: 0x7d878d, sun: [0.3, 0.85, -0.2], sunC: 0xdfe6ea, sunI: 0.2, amb: 1.1, fog: 0.0078, exp: 1.08, cc: 0x788289, wet: 1, lamps: 0.7, rain: 1, pic: ['sky_rain', 0.172, 0.205, 0.226] },
  dusk: { zen: 0x4a4f78, hor: 0xad7d66, sun: [0.3, 0.15, -0.94], sunC: 0xffbd8a, sunI: 2.4, amb: 1.1, fog: 0.0024, exp: 1.02, cc: 0xdc9f88, lamps: 0.8, disc: 0.7, pic: ['sky_dusk', 0.27, 0.216, 0.16] },
  night: { zen: 0x070a12, hor: 0x1b2331, sun: [-0.3, 0.7, 0.4], sunC: 0x8fa6cc, sunI: 0.07, amb: 0.9, fog: 0.002, exp: 1.2, cc: 0x10151e, lamps: 1, night: 1 },
  fog: { zen: 0xb0b6b9, hor: 0xb3b9bc, sun: [0.2, 0.9, -0.2], sunC: 0xffffff, sunI: 0.25, amb: 1.15, fog: 0.024, exp: 0.98, cc: 0xb4babd, wet: 0.35, lamps: 0.55 },
};
export const NUM = ['sunI', 'amb', 'fog', 'exp', 'wet', 'lamps', 'night', 'rain', 'disc'], COL = ['zen', 'hor', 'sunC', 'cc'];
export const params = (l) => { const o = { sun: V3(...l.sun).normalize() }; for (const k of NUM) o[k] = l[k] || 0; for (const k of COL) o[k] = col(l[k]); o.pa = o.pb = { t: l.pic?.[0], v: l.pic ? new THREE.Vector4(l.pic[1], l.pic[2], l.pic[3], 1) : new THREE.Vector4(0, 0, 0, 0), yaw: Math.atan2(l.sun[0], -l.sun[2]) }; o.mix = 0; return o; }; // pa, pb, mix: from one sky photograph to the next
