// The Philippines: expressway near Metro Manila, a Manila street, a provincial road. What is handed over: ../index.js
// Metres; forward is -z (z = -s), x to the right, 0 = middle of the default lane; lanes, kerbs, barriers and the junctions every 240 m
// are exactly where the simulation expects them. One tile is 420 m (hwy) or 240 m (city, rural). There are two different tiles, A and
// B, laid alternately, so the view repeats after 840 or 480 m; both divide the distances after which the simulation wraps around.
// Models are drawn as instances. Their pictures carry baked corner shading and dirt; the alpha channel marks paint that may be
// recoloured, so the same building can be cream here and mint there.
import * as THREE from '../../../lib/three.module.js';
import { bendMarks } from './bends.js';
import { cityTile } from './city.js';
import { hwyTile, hwyMarks } from './hwy.js';
import { TAU, lane } from './kit.js';
import { plantsNear, PLANT } from './plants/index.js';
import { ruralTile, ruralMarks } from './rural.js';
import { DETAIL } from './tile.js';

export { FILES, loadPH as load, free } from './load.js';

// tropical light: a higher sun and a deeper blue sky
export const LOOK = {}; // the photographed skies suit these roads as they are
export const ONE_SIDE = 'R'; // its writing is not prepared for the mirrored left-hand mode

// ---- putting it together
export function build(env, w) {
  const make = { hwy: hwyTile, city: cityTile, rural: ruralTile }[env], root = new THREE.Group(), hwy = env === 'hwy', P = hwy ? 420 : 240, N = hwy ? 4 : 6, back = hwy ? 1 : 2; for (const n in PLANT) delete PLANT[n].lists?.[env];
  const pair = ['A', 'B'].map((id, i) => make(w, id).done(env, i * P)), u = (root.userData = { P, N, back, side: 1, tiles: [], text: [], shops: new Set(), marks: [], sync: plantsNear, draw: details });
  for (let i = 0; i < N; i++) { const c = i < 2 ? pair[i] : pair[i % 2].clone(); c.userData = { cast: c.children.filter((q) => q.castShadow), detail: c.children.filter((q) => q.userData.detail) }; root.add(c); u.tiles.push(c); }
  if (env !== 'city') { const pos = [], idx = [], nn = 200; for (let i = 0; i <= nn; i++) { const a = (i / nn) * TAU, R = 2300, one = 330 * Math.exp(-(((a - 3.62) / 0.17) ** 2)), h = hwy ? 30 + 18 * Math.sin(a * 7) + 8 * Math.sin(a * 23) : 34 + 26 * Math.sin(a * 5 + 1) + 20 * Math.sin(a * 11) + 9 * Math.sin(a * 23 + 2) + 5 * Math.sin(a * 47) + one; pos.push(Math.sin(a) * R, -30, Math.cos(a) * R, Math.sin(a) * R * 1.12, Math.max(14, h), Math.cos(a) * R * 1.12); } for (let i = 0; i < nn; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const h = new THREE.Mesh(g, w.phM.hill); h.frustumCulled = false; h.renderOrder = -5; root.add(h); u.hills = h; } // far hills, and one lone volcano over the plain
  u.marks = env === 'rural' ? ruralMarks(w) : hwy ? hwyMarks(w) : (() => { const E = lane('city'); return bendMarks(w, 'city', E.minX - 0.3, E.maxX + 0.3, 95, 0); })(); for (const q of u.marks) root.add(q.g);
  u.twin = 2; u.hall = { hwy: [20, 34, 7], rural: [5, 8, 4], city: [5.1, 6.4, 8] }[env]; u.env = env; u.place = (s) => { const b = Math.round(s / P) - back, odd = ((b % 2) + 2) % 2; u.tiles.forEach((t, i) => (t.position.z = -(b + ((i + odd) % N)) * P)); }; // tile A goes to even places, B to odd ones
  return root;
}
function details(w, cam, kind) { w.phM.near.value = kind === 0 ? 1 : 0; // before every picture: small things only for the driver's eye and only close by
  const Z = cam.matrixWorld.elements[14], u = w.root.userData; for (const t of u.tiles) { for (const q of t.userData.night || []) q.visible = w.P.lamps > 0; const a = Z - t.position.z - u.P / 2, d = Math.max(a, -a - u.P, 0); if (d > [1e4, 180, 320, 1e4][kind]) t.visible = false; /* world.js has already hidden what is out of view */ for (const q of t.userData.detail) q.visible = kind === 0 ? d < (q.userData.reach || DETAIL) : kind === 2 && !!q.userData.reach && d < 150; } for (const m of u.marks) m.g.children[0].visible = Math.abs(m.g.position.z - Z) < (kind ? 120 : 420); for (const n in PLANT) for (const q of PLANT[n].inst || []) q.visible = kind === 0 && q.count > 0;
}
