// The car around the driver: bonnet, cabin, mirrors, and the instruments that move.
import * as THREE from '../../lib/three.module.js';
import { egoHood } from '../models/cabin/hood.js';
import { buildCabin } from '../models/cabin/index.js';
import { build } from '../models/index.js';
import { loose } from './course.js';
import { buildMirrors } from './mirrors.js';

// ---- Driver and mirrors, in metres from the middle of the car on the ground (x right, z back), left-hand drive.
// x flips for left-hand traffic. The passenger mirror really sits 60 degrees off to the side, outside the picture;
// it is moved forward on the wing until it is just inside a 16:9 view. The driver's one is where a saloon has it.
// ---- the car around the driver
export function buildCar(view) {
  const c = (view.carG = new THREE.Group()); view.scene.add(c); view.hood = egoHood(0x20262b); view.hood.position.y = -0.085; c.add(view.hood); view.hood.material.envMap = view.scene.environment; // its own strength: seen through a tinted windscreen
  const k = (view.cabin = buildCabin(c)); view.wheel = k.wheel; view.posts = k.posts; for (const q of k.lit) q.emissive.set(0x2a3038);
  buildMirrors(view, c, k.soft);
  view.body = loose(build({ id: 0, kind: 'sedan', color: 0x20262b })); view.body.visible = false; view.scene.add(view.body); // the player's own car as the door mirrors see it
}
// instruments: needles follow with a little inertia, the figures change five times a second as in a real car
export function dash(view, S, dt) {
  const e = S.ego, u = view.cabin.U, k = view.fresh ? 1 : Math.min(1, dt * 14), n = Math.abs(e.v); u.v.value += (n - u.v.value) * k; u.rpm.value += ((e.rpm ?? 800 + n * 55) - u.rpm.value) * k; u.s.value = (e.s * 0.6) % 9200;
  if (view.fresh || view.time - (view.dashT ?? -1) > 0.2 || view.time < view.dashT) { view.dashT = view.time; const v = Math.round(n * 3.6); u.dg.value.set(v > 99 ? Math.floor(v / 100) : -1, v > 9 ? Math.floor(v / 10) % 10 : -1, v % 10); }
  const on = (view.time * 1.45) % 1 < 0.52, i = (e.ind || 0) * view.sd; u.ind.value.set(on && (i < 0 || e.hazard) ? 1 : 0, on && (i > 0 || e.hazard) ? 1 : 0); u.abs.value = e.abs && (view.time * 3) % 1 < 0.6 ? 1 : 0; // the arrows and the lamp blink like the real ones
  u.sun.value.copy(view.sunNow).transformDirection(view.carInv.copy(view.carG.matrixWorld).invert()); view.cabin.veil.visible = !view.lite;
}
