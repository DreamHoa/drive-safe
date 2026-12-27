import * as THREE from '../lib/three.module.js';
import { mergeG } from './cabin.js';
import { CROSS, isCity, nearest, phase, stopLine } from './signals.js';

const colours = ['red', 'amber', 'green'];
function build(world, S) {
  const g = new THREE.Group(), ph = S.country === 'ph', m = world.m;
  const poles = [], cases = [], heads = [], height = ph ? 5 : 6.2;
  const mesh = (geo, mat) => { const obj = new THREE.Mesh(geo, mat); g.add(obj); return obj; };
  // Each local +z face looks back towards its approaching lane.
  for (const side of [false, true]) {
    const discs = [[], [], []];
    const width = side ? (ph ? 4.1 : 9.3) : (ph ? 5.35 : 9.85);
    const reach = side ? (ph ? 6 : 12) : (ph ? 8.3 : 13.4);
    for (const turn of [0, Math.PI]) {
      const yaw = turn - (side ? Math.PI / 2 : 0);
      const piece = (geo, x, y, z = 0) => geo.translate(x, y, z - reach).rotateY(yaw);
      poles.push(piece(new THREE.CylinderGeometry(0.075, 0.13, height, 10), width, height / 2));
      const arm = width - (ph ? 1 : 2.5);
      poles.push(piece(new THREE.BoxGeometry(arm, 0.105, 0.105), width - arm / 2, height));
      for (const x of ph ? [1.5] : [3.3, 6.55]) {
        cases.push(piece(new THREE.BoxGeometry(1.47, 0.54, 0.24), x, height, 0.12));
        discs.forEach((list, i) => list.push(piece(
          new THREE.CylinderGeometry(0.174, 0.174, 0.055, 20).rotateX(Math.PI / 2),
          x + (i - 1) * 0.46, height, 0.258)));
      }
    }
    heads.push(discs.map(list => mesh(mergeG(list), m.off)));
  }
  mesh(mergeG(poles), m.dark); mesh(mergeG(cases), m.off);
  if (ph) {
    for (const dir of [1, -1]) {
      const line = mesh(new THREE.BoxGeometry(3, 0.01, 0.3), m.white);
      line.position.set(dir * 1.5, 0.016, dir * stopLine(S));
    }
  }
  world.scene.add(world.loose(g));
  return { g, heads };
}

// Reuse the nearest three junctions. Replay gives us the original clock.
export function displayLights(world, S) {
  const active = isCity(S), ph = S.country === 'ph';
  const sets = world.signals ??= {};
  for (const set of Object.values(sets)) for (const { g } of set) g.visible = false;
  if (S.env !== 'city' || (ph && !active)) return;
  const lamps = world.lamps ??= { green: world.m.green,
    amber: new THREE.MeshStandardMaterial({ color: 0x854000, emissive: 0xff9807, emissiveIntensity: 4 }),
    red: new THREE.MeshStandardMaterial({ color: 0x830811, emissive: 0xff1911, emissiveIntensity: 5 }) };
  const set = sets[S.country] ??= Array.from({ length: 3 }, () => build(world, S));
  set.forEach(({ g, heads }, i) => {
    const c = nearest(S.ego.s) + (i - 1) * CROSS;
    const state = active ? phase(S, c) : { main: 'green', side: 'red' };
    g.visible = true; g.scale.x = world.sd;
    world.put(g, c, ph ? -1.5 : -4.95, 0, 0);
    heads.forEach((row, axis) => row.forEach((obj, j) => {
      const colour = state[axis ? 'side' : 'main'];
      obj.material = colours[j] === colour ? lamps[colour] : world.m.off;
    }));
  });
}
