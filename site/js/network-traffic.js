import { along, roads, lights, surface, TAU } from './network.js';
import { add, clamp, pick, range, rnd } from './traffic.js';
import { phase, CROSS } from './signals.js';
import { services, localSpeed, kerbMotion } from './network-local.js';
import { EGO } from './ego.js';

const angle = h => Math.atan2(Math.sin(h), Math.cos(h));
const mix = (a, b, t) => a + (b - a) * t;
const end = id => roads[id].length, west = end('outer') - 430 - 35 * Math.PI - 230;
const circle = end('circle') / 4;
const M = end('main'), O = end('outer');
// Closed itineraries. A positive lane offset is measured to the driver's
// right. Extra lanes appear only on the divided part of the highway.
const plans = [
  [['centre', 0, 540], ['north', 240, 482], ['circle', 2*circle, 3*circle], ['east', 522, 0], ['outer', O, O-260]],
  [['market', 0, 500], ['east', 300, 0], ['outer', O, west]],
  [['outer', west, O], ['east', 0, 300], ['market', 500, 0]],
  [['outer', 0, O], ['east', 0, 522], ['circle', 3*circle, 5*circle]],
  [['main', 0, M], ['east', 0, 522], ['circle', 3*circle, 4*circle]],
  [['main', M, 0], ['circle', 0, 2*circle], ['north', 482, 0], ['outer', west-240, O]],
  [['service', 0, end('service')], ['coast', 535, 550], ['entry', 0, end('entry')], ['main', 792, M-160, 1]],
  [['market', 0, 500], ['coast', 0, 550], ['entry', 0, end('entry')], ['main', 792, 892, 1],
    ['exit', 0, end('exit')], ['coast', 550, 0], ['east', 300, 0], ['outer', O, west]],
  [['centre', 540, 0], ['outer', O-260, west-240], ['north', 0, 240]],
];

function itinerary(plan) {
  const parts = plan.map(([id, start, finish, outer]) => {
    const dir = Math.sign(finish - start), len = Math.abs(finish - start), trim = id === 'circle' ? 0 : Math.min(7, len / 4);
    const points = [], steps = Math.ceil((len - 2 * trim) / 2);
    for (let i = 0; i <= steps; i++) {
      const d = (start + dir * mix(trim, len - trim, i / steps)) % end(id);
      const lane = roads[id].oneWay ? 0 : dir * (1.8 + (outer ? 3.6 * clamp((M - d - 920) / 105, 0, 1) : 0));
      const p = along(id, d, lane);
      points.push({ ...p, id, h: p.h + (dir < 0 ? Math.PI : 0), pitch: dir * p.pitch });
    }
    return points;
  });
  const list = [];
  for (let n = 0; n < parts.length; n++) {
    list.push(...parts[n]);
    const a = parts[n].at(-1), b = parts[(n + 1) % parts.length][0];
    const k = Math.hypot(b.x - a.x, b.s - a.s) * 0.43;
    for (let j = 1; j < 9; j++) {
      const t = j / 9, f = t*t*(3-2*t);
      list.push({ ...a, x: mix(a.x, b.x, f) + 3*k*t*(1-t)*((1-t)*Math.sin(a.h)-t*Math.sin(b.h)),
        s: mix(a.s, b.s, f) + 3*k*t*(1-t)*((1-t)*Math.cos(a.h)-t*Math.cos(b.h)) });
    }
  }
  let length = 0;
  list.forEach((a, i) => {
    const b = list[(i+1) % list.length];
    a.d = length; length += Math.hypot(b.x-a.x, b.s-a.s);
    a.h = Math.atan2(b.x-a.x, b.s-a.s);
    a.limit = surface(a.id, a.x, a.s).limit / 3.6;
  });
  return { list, length };
}
const circuits = plans.map(itinerary);
export function sample(route, distance) {
  const { list, length } = circuits[route], d = (distance % length + length) % length;
  let lo = 0, hi = list.length;
  while (hi - lo > 1) { const i = (lo + hi) >> 1; if (list[i].d < d) lo = i; else hi = i; }
  const a = list[lo], b = list[hi % list.length], t = (d - a.d) / ((b.d || length) - a.d);
  return { x: mix(a.x, b.x, t), s: mix(a.s, b.s, t), y: mix(a.y, b.y, t),
    h: a.h + angle(b.h - a.h) * t, pitch: a.pitch, limit: a.limit, road: a.id };
}

// Signal plane for each of the four possible headings. The visible stop
// bars are 11 m from the centre. Use the bumper for both players and NPCs.
export function signalAhead(S, a = S.ego) {
  const h = a.psi ?? a.h, axis = Math.abs(Math.sin(h)) > 0.88 ? 'side' : Math.abs(Math.cos(h)) > 0.88 ? 'main' : null;
  if (!axis) return null;
  for (const [x, s, index] of lights) {
    const dx = x - a.x, ds = s - a.s, north = axis === 'main';
    if (Math.abs(north ? dx : ds) > 5) continue;
    const dist = (north ? ds * Math.sign(Math.cos(h)) : dx * Math.sign(Math.sin(h))) - 11 - (a.l ?? EGO.l) / 2;
    if (dist >= -0.5 && dist < 110) return { index, dist, colour: phase(S, index * CROSS)[axis] };
  }
  return null;
}

export function seedNetwork(S) {
  services(S, circuits, sample);
  if (S.country === 'ph') {
    for (const progress of [112, 238, 413, 945]) {
      const p = sample(0, progress);
      add(S, { ...p, route: 0, progress, kind: 'scooter', role: 'traffic', T: 1, u: 5, v0: 0.76 });
    }
  }
  circuits.forEach(({ length }, route) => {
    const count = Math.floor(length / [155, 195, 186, 193, 180, 185, 212, 229, 166][route]);
    for (let i = 0; i < count; i++) {
      const progress = (i + range(S, 0.16, 0.83)) * length / count;
      const p = sample(route, progress);
      if (Math.hypot(p.x-S.ego.x, p.s-S.ego.s) < 48 ||
          S.actors.some(b => Math.hypot(p.x-b.x, p.s-b.s) < 17)) continue;
      const big = route >= 4 && route <= 6 && rnd(S) < 0.21;
      const kind = big ? 'flatbed' : pick(S, ['sedan', 'suv', 'mpv', 'taxi', 'hatch']);
      const a = add(S, { ...p, kind, big, route, progress, role: 'traffic', v0: range(S, 0.89, 1.08),
        T: range(S, 1.05, 1.45), u: Math.min(p.limit * 0.8, 14) });
      const light = signalAhead(S, a);
      if (light && light.colour !== 'green') a.u = Math.min(a.u, Math.sqrt(4 * Math.max(0, light.dist-1)));
    }
  });
}

function decide(S, a, others) {
  const front = sample(a.route, a.progress + Math.max(7, a.u * 2.2));
  const bend = angle(front.h - a.h);
  let speed = Math.min(a.limit, front.limit + 2) * a.v0;
  speed = Math.min(speed, a.big ? 15 : 28, Math.abs(bend) > 0.58 ? 5.4 : 40);
  if (a.driver.name === 'learner') speed *= 0.94 + 0.06 * Math.sin(S.t + a.id);
  let stop = Infinity;
  a.ind = Math.abs(bend) > 0.55 ? Math.sign(bend) : 0;
  const light = signalAhead(S, a);
  if (light?.colour === 'amber' && a.pass === undefined) {
    a.pass = a.u > 1 && light.dist < a.u * a.rt + a.u ** 2 / (2 * a.driver.amber);
  }
  if (!light || light.colour === 'green') a.pass = undefined;
  else if (!a.pass) stop = Math.max(0, light.dist - 0.9);
  const f = Math.sin(a.h), n = Math.cos(a.h);
  const radial = Math.hypot(a.x - 260, a.s - 240);
  for (const b of others) {
    if (a === b || !b.solid || b.hidden) continue;
    const dx = b.x - a.x, ds = b.s - a.s;
    if (Math.abs(dx) > 85 || Math.abs(ds) > 85) continue;
    const along = dx*f + ds*n, side = dx*n - ds*f, course = Math.cos(b.h - a.h);
    if (along > 0 && Math.abs(side) < (a.w+b.w)/2 + 0.28 && course > -0.45) {
      const gap = along - (b.l+a.l)/2 - 1.9;
      const pace = Math.max(0, b.u * course);
      speed = Math.min(speed, Math.max(0, pace + (gap - a.T*a.u) * 0.65));
      if (pace < 0.5) stop = Math.min(stop, Math.max(0, gap));
    }
    if (a.road !== 'circle' && radial > 26 && radial < 49 && front.road === 'circle' &&
        Math.abs(Math.hypot(b.x-260,b.s-240) - 21) < 4 && Math.hypot(dx, ds) < 21)
      stop = Math.min(stop, Math.max(0, radial - 27 - a.l/2));
    // Look across the conflict point for a car already entering, and for
    // vehicles on the priority road when joining from the ramp.
    if (along > 1 && along < 28 && Math.abs(side) < 23 && Math.abs(course) < 0.7 &&
        side * Math.sin(b.h-a.h) < 0 && b.u > 1 && (!light || light.colour !== 'green')) {
      const eta = Math.abs(side / Math.sin(b.h-a.h)) / b.u;
      if (Math.abs(eta - along / Math.max(2, a.u)) < 1.4 && (side < 0 || eta < 0.95))
        stop = Math.min(stop, Math.max(0, along - a.l/2 - 3));
    }
    if ((a.road === 'service' || a.road === 'entry') && b.road !== a.road &&
        Math.abs(side) < 6 && course > 0.72 && along > -7 && along < 9 && b.u > 2)
      speed = Math.min(speed, Math.max(2, b.u - 3));
  }
  if (S.country === 'ph') speed = localSpeed(S, a, others, speed);
  if (stop < Infinity) speed = Math.min(speed, Math.sqrt(4.5 * stop), stop * 1.5);
  if (a.u < 0.15 && speed < 0.25) a.readyAt = S.t + a.driver.delay;
  if (S.t < a.readyAt) speed = 0;
  const launch = a.driver.launch * (a.big ? 1.45 : 2.5);
  let acc = clamp((speed - a.u) * 1.8, -S.mu * 8.8, launch);
  if (a.u > 0.12 && a.u ** 2 > stop * 4.5) acc = Math.min(acc, -Math.min(S.mu * 9, a.u ** 2 / (2 * Math.max(stop, 0.1))));
  a.a = acc; a.brake = acc < -0.65 || a.u < 0.3;
}

export function flow(S, dt) {
  if (S.t >= (S.planAt ?? 0)) {
    const e = S.ego, others = [...S.actors, { x:e.x, s:e.s, h:e.psi, u:e.v, l:EGO.l, w:EGO.w, solid:true }];
    for (const a of S.actors) if (a.route != null) decide(S, a, others);
    S.planAt = S.t + 0.105;
  }
  for (const a of S.actors) {
    if (a.route == null) { if (a.walk != null) kerbMotion(a, dt); continue; }
    if (S.hit?.id === a.id) continue;
    a.u = Math.max(0, a.u + a.a * dt); a.progress += a.u * dt;
    Object.assign(a, sample(a.route, a.progress));
    if (S.country === 'ph') kerbMotion(a, dt);
  }
}
