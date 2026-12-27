// Materials and small helpers that all models share. M is filled once by materials(), before the first model is made.
// Change a colour here only if it is meant for everything that uses it; otherwise make a material in the model's own file.
// keep(name, f): makes something once and hands out the same one from then on. Start the name with the model's own.
import * as THREE from '../../../lib/three.module.js';
import { truckMarks, ledSign } from './marks.js';
import { carGlass } from './paint.js';
import { mesh } from './shape.js';
import * as T from './tex.js';

export const std = (o) => new THREE.MeshStandardMaterial(o);
export const M = {};

export function materials() {
  M.glass = carGlass(0.8); M.darkglass = carGlass(0.93); M.glassF = carGlass(0.5); M.glassR = carGlass(0.8); M.cover = carGlass(0.06, { color: 0x222426 }); M.coverR = carGlass(0.42, { color: 0x3a0406 }); const lens = (e) => carGlass(0.5, { color: 0x980a0c, side: THREE.DoubleSide, emissive: 0xff0a18, emissiveIntensity: e }); M.coverL = lens(0); M.coverLit = [M.coverL, lens(0.12), lens(0.9)];
  const red = (i, c = 0x260305) => std({ color: c, roughness: 0.22, emissive: 0xff0a18, emissiveIntensity: i }), wh = (i, e = 0xf3f6ff) => std({ color: 0xb9bdc2, roughness: 0.25, emissive: e, emissiveIntensity: i });
  M.lamp = { tail: [red(0.0), red(2.6), red(7)], brake: [red(0.0, 0x4a0608), red(8)], ind: [std({ color: 0x5a3c22, roughness: 0.3 }), std({ color: 0xff9010, emissive: 0xff7a08, emissiveIntensity: 8 })], head: [wh(0), wh(9, 0xfff3e2)], drl: [wh(0), wh(3), wh(1.4)] };
  M.trim = std({ color: 0x101113, roughness: 0.65 }); M.tyre = std({ color: 0x131313, roughness: 0.93 }); M.chrome = std({ color: 0xc8ccd0, metalness: 0.95, roughness: 0.24 }); M.steel = std({ color: 0x3b3e41, roughness: 0.6, metalness: 0.55 });
  M.wood = std({ color: 0x8a6a44, roughness: 0.92 }); M.card = std({ map: T.cardboard(), roughness: 0.95 }); M.skin = std({ color: 0xb98a6a, roughness: 0.7 });
  M.tail = [std({ color: 0x5a0606, roughness: 0.12, emissive: 0xff1408, emissiveIntensity: 0.02 }), std({ color: 0x7a0808, roughness: 0.12, emissive: 0xff1408, emissiveIntensity: 0.9 }), std({ color: 0xff2010, roughness: 0.12, emissive: 0xff1a0a, emissiveIntensity: 7 })].map((m) => Object.assign(m, { transparent: true, opacity: 0.55, depthWrite: false }));
  M.tail[1].opacity = 0.75; M.tail[2].opacity = 0.95;
  M.head = [std({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }), std({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 9, transparent: true, opacity: 0.85, depthWrite: false })];
  M.amber = std({ color: 0xff9010, emissive: 0xff8a08, emissiveIntensity: 8 });
  M.blob = new THREE.MeshBasicMaterial({ map: T.blob(), color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); M.glow = T.glow(); M.mist = T.mist();
  M.truckBack = std({ map: truckMarks(), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }); M.led = std({ map: ledSign(), emissiveMap: ledSign(), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4 });
}
export const sprite = (g, c, x, y, z, s) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.glow, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); o.visible = false; g.add(o); return o; };
export function blob(g, l, w) { const b = mesh(new THREE.PlaneGeometry(w * 1.42, l * 1.13).rotateX(-Math.PI / 2), M.blob, 0, 0.02, 0, false); b.renderOrder = 1; g.add(b); return g; }

const once = {}, keep = (k, f) => (once[k] ??= f());
export const flat = (o) => std({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: 0.95, ...o });
export const painted = (o = {}) => std({ vertexColors: true, roughness: 0.6, ...o });
export { keep };
export const aim = (o, f) => { o.material.defines = { FACING: f }; return o; }; // a lamp that shines one way only: '1.0' backwards, '-1.0' forwards
