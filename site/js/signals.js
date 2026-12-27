// Shared by the road, the driver model, the display and replay. All times are
// simulation seconds. Neighbouring lights are offset, even across the road wrap.
import { WRAP } from './road.js';
export { WRAP };
export const CROSS = 240;
const blocks = WRAP / CROSS;
export const stopLine = S => S.country === 'ph' ? 8.5 : 14.6;
export const isCity = S => S.env === 'city' && S.level === 'natural';
export const nearest = s => Math.round(s / CROSS) * CROSS;
export const upcoming = s => Math.ceil((s - 0.01) / CROSS) * CROSS;

export function phase(S, centre) {
  const block = ((centre / CROSS) % blocks + blocks) % blocks;
  const t = (S.t + S.lightOffset + block * 29) % 46;
  return { t, main: t < 24 ? 'green' : t < 27 ? 'amber' : 'red',
    side: t < 30 || t >= 43 ? 'red' : t < 40 ? 'green' : 'amber' };
}

export function atJunction(S) {
  const s = S.ego.s;
  return Math.abs(nearest(s) - s) < 22 || upcoming(s) - s < Math.max(105 + stopLine(S) + 2.5, S.ego.v * 6.5);
}

// Act on the front bumper, not the vehicle centre. Once committed at amber,
// finish crossing even if red arrives before the rear wheels clear the line.
export function obeySignal(S, a, dir, front, dt) {
  const c = nearest(a.s), dist = (c - a.s) * dir - stopLine(S) - a.l / 2;
  if (dist < -0.01 || dist > 100) { a.amberGo = undefined; a.stopping = false; return; }
  const { main } = phase(S, c);
  const d = Math.max(0.05, dist - 0.85);
  if (main === 'amber' && a.amberGo === undefined) {
    const comfort = (a.driver?.amber ?? 3) * Math.min(1, S.mu / 0.85);
    a.amberGo = a.u > 1 && d < a.u * 0.48 + a.u ** 2 / (2 * comfort);
  }
  // A stationary queue beyond the box has to leave room for our entire car.
  const exit = front && front.v < 1 && front.g > dist + stopLine(S) &&
    front.g < dist + 2 * stopLine(S) + a.l * 1.5 + 2;
  if (main === 'green') a.amberGo = undefined;
  if (!exit && (main === 'green' || a.amberGo)) { a.stopping = false; return; }
  const comfortable = a.big ? 1.8 : a.quick ? 3.1 : 2.35;
  if (!a.stopping && d > 2 + a.u * 0.55 + a.u ** 2 / (2 * comfortable)) return;
  a.stopping = true;
  if (a.u < 0.5 && d > 3) { a.stopping = false; return; }
  const need = a.u ** 2 / (2 * d);
  a.a = Math.min(a.a, -Math.min(S.mu * 9, need));
  // Settle at the line without creeping each time the brake is released.
  if (d < 0.16 && a.u < 1 || a.u * dt > dist) { a.a = 0; a.u = 0; }
  a.brake = true;
}
