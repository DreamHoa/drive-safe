// Materials that several places use (view.m), house fronts (view.fac) and shops (view.shop). Change one here only if it is meant for all.
import * as THREE from '../../../lib/three.module.js';
import { col } from '../../models/kit/colour.js';
import * as T from '../../models/kit/tex.js';
import { leafy } from '../../models/trees/leaves.js';
import { roadFx, surface, dull, facade, crops } from './surfaces.js';

export function buildMaterials(view) {
  const S = (o) => new THREE.MeshStandardMaterial(o), A = (o) => S({ ...o, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  view.m = { hwy: roadFx(view, surface(view, { color: 0xdcdde0 }, 'asphalt', 1.35, 0.9), 0, 3.75), city: roadFx(view, surface(view, { color: 0xd2d4d8 }, 'asphalt', 1.35, 0.9), 0, 3.3, 0.93), rural: roadFx(view, surface(view, { color: 0xffffff }, 'asphalt', 1.35, 1), 0, 3.5),
    white: A({ map: T.paint([225, 226, 222], 0.3), roughness: 0.55 }), yellow: A({ map: T.paint([214, 158, 38], 0.3), roughness: 0.55 }), grass: dull(surface(view, { color: 0xc4cba8, vertexColors: true }, 'grass', 1.6, 0.8)), field: crops(dull(surface(view, { color: 0xd2d2a8, vertexColors: true }, 'grass', 1.4, 0.8))), dirt: dull(surface(view, {}, 'dirt', 1.2)), pave: surface(view, { color: 0xc8c6c2 }, 'pave', 0.75), curb: surface(view, { color: 0xbab8b2 }, 'concrete', 1), concrete: surface(view, { color: 0xc4c2bc }, 'concrete', 0.6),
    rail: S({ color: 0xb2b8bb, metalness: 0.75, roughness: 0.38, side: THREE.DoubleSide }), post: S({ color: 0x84898c, metalness: 0.5, roughness: 0.55 }), dark: S({ color: 0x33373a, roughness: 0.6, metalness: 0.3 }), lamp: S({ color: 0xf2f2ee, emissive: 0xffd9a0, emissiveIntensity: 0 }), green: S({ color: 0x0c5a36, emissive: 0x23ff90, emissiveIntensity: 5 }), off: S({ color: 0x14100f, roughness: 0.5 }), wall: surface(view, { color: 0xe6e0d2 }, 'concrete', 0.3), roof: S({ color: 0x7d4a3a, roughness: 0.9 }), window: S({ color: 0x11161a, roughness: 0.08 }),
    pool: new THREE.MeshBasicMaterial({ map: T.glow(), color: 0xffd3a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    halo: new THREE.PointsMaterial({ color: col(0xffd7a8).multiplyScalar(1.6), size: 2.6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }) };
  view.m.halo.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', '{ float d = min(length(gl_PointCoord - .5) * 2., 1.), k = 1. - d * d; diffuseColor.a *= k * k * k * (.12 + .88 * exp(-d * d * 14.)); }').replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * .5);\n#endif'); }; // dies away to nothing before its rim; haze dims it instead of tinting the whole disc
  view.m.tuft = leafy(S({ map: T.tuft(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 }), 0.4); view.m.tuft.defines = { HIDE_FAR: '95.0' };
  for (const k of ['white', 'yellow']) (view.m[k].defines ??= {}).RETRO = ''; const X = view.tx, front = (k, n) => facade(view, S({ map: X[k], emissiveMap: X[k + '_n'], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.88, vertexColors: true }), n); view.fac = ['f_tower', 'f_brick', 'f_old', 'f_office'].map((k) => front(k, k === 'f_office' ? 12 : 4)); view.shop = [front('shop')];
  view.ground = new Set([view.m.hwy, view.m.city, view.m.rural, view.m.white, view.m.yellow, view.m.grass, view.m.field, view.m.dirt, view.m.pave, view.m.curb]);
}
