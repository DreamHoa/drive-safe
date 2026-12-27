// The surroundings that shiny things reflect: when they are photographed, and how far off the walls are.
import * as THREE from '../../lib/three.module.js';
import { growNear } from '../places/kit/plants.js';
import { layCourse } from './course.js';
import { drawPicture } from './draw.js';
import { skyParams, lightAt } from './sky.js';
import { look1 } from './weather.js';

// A plain sky over grey ground, as light for the photographs that become the real surroundings (reflect.js).
export function skyFor(view, look) {
  const key = view.country + look; if (view.envMaps[key]) return view.envMaps[key]; const p = look1(view, look), u = view.skyU, keep = {}; for (const k in u) keep[k] = u[k].value?.isTexture || !u[k].value?.clone ? u[k].value : u[k].value.clone(); skyParams(view, p); u.disc.value = 0;
  const s = new THREE.Scene(); s.add(view.sky.clone()); s.children[0].position.set(0, 0, 0); const gr = new THREE.Mesh(new THREE.CircleGeometry(90, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.night ? 0x060607 : look === 'dusk' ? 0x4a4038 : 0x5f615b })); gr.position.y = -2; s.add(gr); view.envMaps[key] = view.around.pm.fromScene(s, 0.012, 0.1, 200).texture; for (const k in u) if (u[k].value?.copy && !u[k].value.isTexture) u[k].value.copy(keep[k]); else u[k].value = keep[k]; return view.envMaps[key];
}
// the photographs: nothing that moves, and no sun disc, because the sun is a light of its own
export function shoot(view, all) {
  const S = view.around, x = 0, f = view.root.userData, d0 = view.skyU.disc.value, at = view.sky.position.clone(), sc = view.scene; view.skyU.disc.value = 0.08 * d0;
  const draw = (cam, rt, i) => { const z = S.eye.position.z; layCourse(view, -z); if (!i) { growNear(view, view.grove, f.P * (f.twin || 1), z); f.sync?.(view, view.S, z); view.sky.position.copy(S.eye.position); lightAt(view, z); view.r.shadowMap.needsUpdate = true; } drawPicture(view, cam, rt, 3, i); };
  if (all) S.all(view.here, x, draw); else S.refresh(view.here, x, draw); view.skyU.disc.value = d0; view.sky.position.copy(at); growNear(view, view.grove, f.P * (f.twin || 1), -view.here); f.sync?.(view, view.S, -view.here); layCourse(view, view.here); lightAt(view, -view.here);
}
export function hall(view) { const [r, l, h] = view.root.userData.hall || { hwy: [14, 30, 8], rural: [9, 13, 8], city: [8.5, 18.4, 11] }[view.env]; return view.sd > 0 ? [r, l, h] : [l, r, h]; } // how far off the fronts stand that slide by in reflections
