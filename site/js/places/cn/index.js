// China: the three roads. Its pictures and materials are loaded at the start and shared with the other countries (kit/materials.js).
import * as THREE from '../../../lib/three.module.js';
import { bendSigns } from '../kit/bends.js';
import { city } from './city.js';
import { hwy } from './hwy.js';
import { rural } from './rural.js';

const ROADS = { hwy, city, rural };
export const LOOK = {}; // light of its own: replaces single values of view/looks.js
export const STREET_LAMPS = true; // the lamps along its streets are worked out by the materials (view/shaders.js), every 30 m on both kerbs

export function build(env, view) {
  const { P, N, back, hall, tile: fill, far, marks } = ROADS[env], root = new THREE.Group(), tile = new THREE.Group(); fill(view, tile, P);
  const u = (root.userData = { P, N, back, side: 1, hall, tiles: [], text: [], shops: new Set() }); for (let i = 0; i < N; i++) { const c = i ? tile.clone() : tile; root.add(c); u.tiles.push(c); }
  far(view, root); u.bends = bendSigns(view, root, env); u.marks = marks.map(([every, off, draw]) => { const g = new THREE.Group(); draw(view, g); root.add(g); return { g, every, off }; });
  root.traverse((q) => { if (q.userData.text) u.text.push(q); if (view.shop.includes(q.material)) u.shops.add(q.geometry); }); for (const t of u.tiles) t.userData.cast = t.children.filter((q) => q.castShadow); return root;
}
