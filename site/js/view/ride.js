// How the car moves under the driver, and where the driver looks: weight transfer, bumps, the steering wheel, the turn of the head.
import { dash } from './car.js';
import { EYE } from './seat.js';

// body on its springs: hz how stiff, z how well damped. Small fixed steps so a slow frame cannot make it ring.
const spring = (o, to, hz, z, dt) => { const w = hz * 6.283; for (let t = Math.min(dt, 0.6); t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; };
export function ride(view, S, dt, time) {
  const sd = view.sd, e = S.ego, z = -e.s, ex = e.x * sd, yaw = (e.psi + (e.beta || 0)) * sd, C = view.cam, b = (f, p) => Math.sin(time * f + p);
  // Weight transfer of a well-damped saloon: the nose dips when braking (and rocks back once as the car stops), squats
  // when pulling away, leans out of a lane change. Only a faint slow float otherwise, no buzz.
  const soft = view.calm ? 0.35 : 1, rough = view.env === 'rural' ? 1.5 : 1, hy = view.calm ? 0 : (b(7.3, 0) + b(11.9, 1) * 0.5) * Math.min(1, e.v / 30) * 0.0009 * rough, pitch = (view.pitch = spring(view.sway.pitch, e.a * (e.a < 0 ? 0.0046 : 0.0044) * soft, 1.5, 0.62, dt)), roll = (view.roll = spring(view.sway.roll, e.ay * 0.0062 * soft, 1.7, 0.7, dt));
  const buzz = view.calm ? 0 : Math.min(1, e.abs || 0) * Math.min(1, e.v / 3) * Math.sin(time * 94); // ABS: 15 pulses a second through floor and wheel, only while it works
  let sx = 0, sy = 0; if (S.hit && !view.calm) { const k = Math.exp(-(S.t - S.hit.t) * 5) * Math.min(1, S.hit.speed / 14); sx = (Math.random() - 0.5) * 0.06 * k; sy = (Math.random() - 0.5) * 0.06 * k; }
  const age = S.bump ? S.t - S.bump.t : 9, bump = !view.calm && age < 0.6 ? S.bump.k * 0.038 * Math.sin(age * 35) * Math.exp(-age * 7) : 0; // a pothole or a hard edge
  view.carG.position.set(ex, bump + hy * 0.7 + buzz * 0.0012, z); view.carG.rotation.set(pitch + buzz * 0.0007, -yaw, roll * sd, 'YXZ'); view.carG.updateMatrixWorld(); view.headG.position.copy(view.carG.position); view.headG.rotation.copy(view.carG.rotation); view.wheel.rotation.z = view.cabin.U.spin.value = e.dl === undefined ? -e.st * (0.35 + 1.1 / (1 + e.v * 0.16)) : Math.max(-8, Math.min(8, -e.dl * 15)); /* dl: angle of the front wheels, 15: steering ratio */ dash(view, S, dt);
  // Head: a critically damped glance, about 0.2 s each way. The eyes sit in front of the neck, so they travel a little too, and the view widens as peripheral vision takes over.
  { const H = view.head, to = Math.max(-1.9, Math.min(1.9, view.headTarget || 0)), w = Math.abs(to) < Math.abs(H.x) ? 31 : 27, d = H.x - to, q = (H.v + w * d) * dt, k = Math.exp(-w * dt); H.x = to + (d + q) * k; H.v = (H.v - w * q) * k; }
  const hd = view.head.x, turn = Math.min(1, Math.abs(hd) / 1.1), ts = turn * turn * (3 - 2 * turn), c = Math.cos(hd), n = Math.sin(hd), fov = view.fov + (C.aspect > 1 ? 8 * ts : 0); view.postU.turn.value = turn; if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
  C.position.set(EYE[0] + n * 0.1 - (roll / 0.0062) * 0.003, EYE[1], EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0025); view.cabin.U.eye.value.copy(C.position); C.position.applyMatrix4(view.carG.matrixWorld);
  // the neck levels out part of the car's movement; what is left is split over the way the head is facing
  const p = pitch * 0.6 + buzz * 0.0011, r = roll * 0.5; C.rotation.set(0.036 - 0.075 * ts + p * c + r * n + sy, -yaw - (hd + e.st * 0.014) * sd + sx, (r * c - p * n) * sd);
}
export function calmDown(view) { for (const k in view.sway) view.sway[k].x = view.sway[k].v = 0; view.head.x = view.head.v = 0; } // a new scene starts at rest
