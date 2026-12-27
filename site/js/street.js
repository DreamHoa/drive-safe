// Everyday street activity during quiet stretches. All timers and choices live in
// the simulation snapshot, so a retry doesn't invent a different passer-by.
import { ENVS, CROSS, byID, clamp, laneFree, pick, range, rnd, shift } from './traffic.js';

function glance(S, a, age, duration) {
  // Slow to a stop, look towards the traffic, then carry on along the pavement.
  const q = clamp(Math.min(age, duration - age) / 0.75, 0, 1);
  const turn = q * q * (3 - 2 * q);
  a.u = S.street.speed * (1 - clamp(q * 2.5, 0, 1));
  const h = S.street.heading;
  a.h = h + (h === 0 ? -1 : 1) * turn * 1.36;
}

function canLeave(S, a) {
  // Let the approaching player pass first. Check both the road and the strip
  // between it and the kerb, including a rider coming alongside from behind.
  const lane = ENVS.city.lanes.at(-1);
  if (S.ego.s - a.s < 12 || !laneFree(S, a, lane, 10, 10)) return false;
  return !S.actors.some((b) => {
    if (a === b || !b.solid || b.hidden || b.x < lane - 1.5) return false;
    const d = b.s - a.s, len = (a.l + b.l) / 2;
    return d > -len - (b.role === 'parked' ? 0.5 : 5 + b.u * 4) && d < len + 11;
  });
}

function finish(S, a, q) {
  S.street = null;
  if (q.walk) { a.u = q.speed; a.h = q.heading; }
  else { a.ind = 0; a.brake = false; }
}

export function streetLife(S) {
  const time = S.t, left = S.next - time;
  const q = S.street;
  if (q) {
    const a = byID(S, q.id);
    if (!a) { S.street = null; return; }
    const age = time - q.start;
    if (age >= q.duration || S.ev || left <= 6) return finish(S, a, q);
    if (q.walk) return glance(S, a, age, q.duration);
    if (!q.signal) { a.brake = age < 1.6; return; }
    // Sometimes the driver changes their mind, or the gap never opens.
    if (q.depart && age > 2.4 && left > 10 && time >= q.check) {
      q.check = time + 0.25;
      if (canLeave(S, a)) {
        const road = ENVS.city;
        S.street = null;
        Object.assign(a, { role: 'traffic', u: 0.7, v0: road.limit / 4.5, T: 1.6, think: 3, brake: false });
        shift(a, road.lanes.at(-1), 2.85);
      }
    }
    return;
  }

  if (S.ev || left < 14 || time < (S.streetAfter ?? 1.5) || S.ego.v < 2) return;
  S.streetAfter = time + 1;
  const near = S.actors.filter((a) => {
    if (a.streetSeen || a.hidden || a.script || a.ind || a.brake || a.hazard) return false;
    const d = a.s - S.ego.s;
    if (d < Math.max(15, S.ego.v * 2) || d > Math.min(82, 27 + S.ego.v * 4)) return false;
    if (a.role === 'walker') return a.u > 0 && Math.abs(a.s - Math.round(a.s / CROSS) * CROSS) > 9;
    return a.role === 'parked' && a.kind !== 'bus' && a.kind !== 'tricycle';
  });
  if (!near.length) return;
  const walkers = near.filter((a) => a.role === 'walker');
  const a = pick(S, walkers.length && rnd(S) < 0.55 ? walkers : near);
  a.streetSeen = true;
  const walk = a.role === 'walker', signal = !walk && rnd(S) < 0.7;
  const duration = signal ? range(S, 5, 7.5) : range(S, 2.6, 4.4);
  S.street = { id: a.id, start: time, duration, walk, speed: a.u, heading: a.h,
    signal, depart: signal && rnd(S) < 0.65, check: time };
  if (signal) { a.ind = -1; a.brake = true; }
  S.streetAfter = time + duration + range(S, 4, 10);
}
