// Everyday street activity during quiet stretches. All timers and choices live in
// the simulation snapshot, so a retry doesn't invent a different passer-by.
import { STALLS, stopAt, tileOf } from './street-sites.js';
import { LAID } from './phplots.js';
import { ENVS, CROSS, add, byID, carKind, clamp, laneFree, pick, range, rnd, shift } from './traffic.js';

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

// The light on the main road is green. A car coming from the side usually
// stops before the crossing. The outer lane leaves the inner one to red_runner.
function sideStreet(S, left) {
  const e = S.ego, junction = Math.ceil(e.s / CROSS) * CROSS;
  const d = junction - e.s;
  if (d > 108) { S.cornerSeen = false; return; }
  if (S.cornerSeen || S.ev || left < 14 || d < 32 || e.v < 4 || d > e.v * 6) return;
  S.cornerSeen = true;
  if (rnd(S) > 0.63) return;
  const speed = range(S, 5.3, 7.6);
  const car = add(S, { kind: carKind(S), role: 'sideStreet', lane: 99,
    s: junction + 5.6, x: 36, h: -Math.PI / 2, u: speed, solid: false });
  // The crossing is four metres wide and centred 12.2 m from the junction centre.
  const stop = ENVS.city.mid + 12.2 + 2 + car.l / 2 + range(S, 0.65, 1.5);
  car.a = -speed * speed / (2 * (car.x - stop));
  car.brake = true;
}

export function streetLife(S) {
  const time = S.t, left = S.next - time;
  if (S.country === 'cn') sideStreet(S, left);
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
    return a.role === 'parked' && !a.atStop && a.kind !== 'bus' && a.kind !== 'tricycle';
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

// Place small groups once per block. They use the existing walking/idle meshes
// and stay beyond the kerb. Each comes into range before walkers are drawn.
export function neighbours(S) {
  if (S.level !== 'natural' || S.env === 'hwy' || (S.country === 'cn' && S.env !== 'city')) return;
  const block = Math.floor((S.ego.s + CROSS / 2 + 125) / CROSS);
  if (S.lastBlock === block) return;
  const first = S.lastBlock === undefined ? Math.round(S.ego.s / CROSS) : S.lastBlock + 1;
  S.lastBlock = block;
  const city = S.env === 'city', ph = S.country === 'ph', road = ENVS[S.env];
  const chance = S.look === 'night' ? 0.38 : S.look === 'rain' ? 0.56 : 0.86;
  const person = (s, x, h) => add(S, { kind: 'person', s, x, h, role: 'walker', local: true,
    solid: false, pavement: city ? (ph ? 0.14 : 0.15) : -0.04 });
  for (let i = first; i <= block; i++) {
    const center = i * CROSS, tile = tileOf(i);
    if (city) {
      const s = center + stopAt(S.country, i);
      const x = ph ? road.walk[0] + 0.22 : 7.95;
      if (rnd(S) < chance) {
        person(s + 0.7, x, -2.25);
        if (rnd(S) < 0.65) person(s - 0.65, x + 0.21, -1.4);
        if (!ph && rnd(S) < 0.35) person(s + 1.65, x - 0.04, -2.6);
      }
      if (ph && rnd(S) < chance) {
        const [at] = pick(S, STALLS[tile]);
        const stand = road.minX - 0.88;
        person(center + at - 1.4, stand, 0.15);
        if (rnd(S) < 0.46) person(center + at + 1.45, stand + 0.2, Math.PI);
      }
    } else {
      for (const side of [1, -1]) {
        const shops = LAID[tile][side].filter((p) => p.kind === 'sari' || p.kind === 'term');
        if (!shops.length || rnd(S) > chance) continue;
        const shop = pick(S, shops), s = center + (shop.a + shop.b - CROSS) / 2;
        const x = side > 0 ? road.maxX + 0.52 : road.minX - 0.52;
        if (shop.kind === 'term') {
          person(s - 1.7, x, -side * 1.95);
          if (rnd(S) < 0.6) person(s - 2.55, x + side * 0.15, -side * 1.35);
        } else person(s, x, side * 1.55);
      }
    }
  }
}
