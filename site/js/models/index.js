// Everything that stands, lies or moves on the road. Which kinds there are, how big they are and which file draws them
// is written in models/fleet.json (vehicles) and models/things.json (all the rest); every kind has a file of its own here.
//
// What such a file hands over: export default function (a) -> THREE.Group
//   a            the thing in the simulation (sim, dangers): kind, id (whole number, the same thing always looks the same),
//                l, w (metres), color, and whatever its danger has set (dark, dir, size ...). Read only.
//   the group    metres; origin on the ground in the middle; front towards -z, right +x, up +y. Not bigger than its "size",
//                which is what the crash check uses. The road bends in the vertex shader: long flat things need cuts along z.
//   group.userData, all of them optional, are called by view/actors.js for every picture:
//     pose(dt, speed, scared)   moves limbs, wheels, water        lights(o)              lamps, see cars/vehicle.js
//     lod(far, shadow, metres)  picks a level of detail           roll, hinge            parts that roll (roll.tumble = 1: turns over instead) or swing open
//     flip = 1                  is reflected with left-hand traffic
// A file may use kit/, its own folder and people/body.js, nothing else. One that fails to load is replaced by a plain
// block and a warning, so work on one model never stops the others.
import * as THREE from '../../lib/three.module.js';
import { KINDS } from '../core/fleet.js';
import { THINGS } from '../core/things.js';
import { fromFile } from './kit/from-file.js';
import { plainPictures } from './kit/files.js';
import { materials, std, keep } from './kit/materials.js';
import { drivable } from './cars/index.js';
import { CAR, CARFILES, loadCar } from './cars/files.js';
import { LOCAL } from './cars/local.js';
import { PEOPLE, loadBodies, loadClips } from './people/body.js';

const ALL = { ...THINGS, ...KINDS }, OWN = Object.keys(ALL).filter((k) => ALL[k].file || ALL[k].make), MAKE = {};
export const FILES = CARFILES.length + PEOPLE.length;

async function loadMakers() {
  await Promise.all(OWN.map(async (k) => { const { file, make, size } = ALL[k]; try { MAKE[k] = file ? await fromFile(file, size) : (await import(`./${make}.js`)).default; } catch (e) { console.warn(`model ${file || make}: ${e?.message || e}; a plain block takes its place`); } }));
}
export async function loadModels(tick) {
  const clips = await loadClips(); materials();
  await plainPictures(() => Promise.all([...CARFILES.map((n) => loadCar(n).then(tick)), ...loadBodies(tick), loadMakers()])); if (!Object.keys(CAR).length) throw new Error('no vehicles'); clips();
}
const block = ([l, w]) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, l).translate(0, 0.3, 0), keep('block', () => std({ color: 0x8a8d90, roughness: 0.9 }))); m.castShadow = true; m.frustumCulled = false; g.add(m); return g; };
export function build(a) {
  const k = a.kind, make = LOCAL[k] || MAKE[k]; if (make) return make(a);
  if (KINDS[k]?.models) return drivable(k, a); return ALL[k]?.make ? block(ALL[k].size || [1, 1]) : new THREE.Group();
}
