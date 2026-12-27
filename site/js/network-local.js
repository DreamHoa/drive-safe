// Local passenger traffic on the continuous street grid. Stop coordinates
// refer to the centre of the vehicle, with the boarding point at its rear.
import { add, byID, range, clamp } from './traffic.js';

export const bays = [
  { route: 0, x: 1.8, s: -65, kind: 'jeepney' },
  { route: 0, x: 1.8, s: 113, kind: 'jeepney' },
  { route: 1, x: 130, s: -1.8, kind: 'tricycle' },
  { route: 2, x: -105, s: 1.8, kind: 'tricycle' },
];
export function atKerb(p, right, forward = 0) {
  const f = Math.sin(p.h), n = Math.cos(p.h);
  return { x: p.x + right*n + forward*f, s: p.s - right*f + forward*n };
}

function nearestPoint(route, stop) {
  const distance = q => Math.hypot(q.x - stop.x, q.s - stop.s);
  return route.list.reduce((a, b) => distance(a) < distance(b) ? a : b);
}

function waiting(S, stop) {
  const p = stop.place;
  const a = add(S, { kind: 'person', role: 'walker', solid: false,
    ...atKerb(p, 3.35, -3.9), h: p.h - Math.PI/2, y: 0.15, pavement: 0 });
  stop.passenger = a.id;
}

export function services(S, circuits, sample) {
  if (S.country !== 'ph') return;
  for (const [i, bay] of bays.entries()) {
    if (i === 1) continue; // served by the first jeepney
    const line = circuits[bay.route], place = nearestPoint(line, bay);
    const stop = { place, length: line.length };
    waiting(S, stop);
    const jeep = bay.kind === 'jeepney';
    const progress = place.d - (i === 0 ? 51 : jeep ? 130 : 0);
    const p = sample(bay.route, progress);
    const bus = add(S, { ...p, route: bay.route, kind: bay.kind, service: stop,
      big: jeep, progress, role: 'traffic', u: jeep ? 7 : 0, T: 1.35, v0: jeep ? 0.87 : 0.68 });
    if (!jeep) {
      bus.kerb = 1.68; bus.until = S.t + range(S, 3, 9);
      Object.assign(bus, atKerb(p, bus.kerb));
    }
    if (jeep) {
      const next = { place: nearestPoint(line, bays[1]), length: line.length };
      waiting(S, next);
      bus.stops = [stop, next]; bus.stopIndex = 0;
    }
  }
}

function safeGap(a, others, filtering) {
  const f = Math.sin(a.h), n = Math.cos(a.h);
  for (const b of others) {
    if (a === b || !b.solid || b.hidden) continue;
    const dx = b.x-a.x, ds = b.s-a.s, d = dx*f + ds*n, side = dx*n - ds*f;
    if (filtering) {
      if (d > -3 && d < 16 && (b.ind > 0 || side > 0.24 && side < 3)) return false;
    } else if (side > -3.2 && side < 1 && d > -(a.l+b.l)/2 - Math.max(0, b.u-a.u)*2.4 && d < 4) return false;
  }
  return true;
}

export function localSpeed(S, a, others, speed) {
  if (a.kind === 'scooter') {
    const canPass = a.road === 'centre' && a.s < -16 && a.s > -145 && a.u < 6 &&
      safeGap(a, others, true);
    if (canPass) a.filter = true;
    if (!safeGap(a, others, true) || a.s > -8 || a.road !== 'centre') a.filter = false;
    if (a.filter && a.kerb > 1.4) return 3.2;
    return Math.min(speed, 7);
  }
  const q = a.service;
  if (!q) return speed;
  const d = (q.place.d - a.progress % q.length + q.length) % q.length;
  if (!q.passenger && d > 50 && d < 90) waiting(S, q);
  if (a.until) {
    a.ind = S.t >= a.until - 1.5 ? -1 : 1;
    if (S.t < a.until || !safeGap(a, others, false)) return 0;
    a.until = 0; a.skipUntil = a.progress + 10; a.pullIn = false; a.departing = true;
    if (a.stops) {
      a.stopIndex = 1 - a.stopIndex; a.service = a.stops[a.stopIndex];
    }
    return 0;
  }
  if (a.departing) {
    a.ind = -1;
    if (a.kerb < 0.03) a.departing = false;
    return Math.min(4, speed);
  }
  if (d > 32 || a.progress < (a.skipUntil ?? 0)) return speed;
  a.ind = 1;
  if (d < 15) a.pullIn = true;
  if (d < 0.45) {
    a.until = S.t + range(S, 4, 7);
    const passenger = byID(S, q.passenger);
    if (passenger) {
      const rear = atKerb(a, 0.6, -a.l/2-0.45);
      passenger.h = Math.atan2(rear.x-passenger.x, rear.s-passenger.s);
      passenger.walk = Math.hypot(rear.x-passenger.x, rear.s-passenger.s);
      passenger.u = 1.2;
      q.passenger = null;
    }
    return 0;
  }
  return Math.min(speed, Math.sqrt(2.8*d), d*1.5);
}

export function kerbMotion(a, dt) {
  if (a.walk != null && !a.hidden) {
    const ds = Math.min(a.walk, a.u * dt);
    a.s += ds*Math.cos(a.h); a.x += ds*Math.sin(a.h); a.walk -= ds;
    if (a.walk <= 0) a.hidden = true;
    return;
  }
  if (!a.service && a.kind !== 'scooter') return;
  const goal = a.filter ? 1.62 : a.pullIn || a.until ? 1.65 : 0;
  const old = a.kerb || 0, rate = Math.min(0.88, a.u * 0.28);
  a.kerb = old + clamp(goal-old, -rate*dt, rate*dt);
  Object.assign(a, atKerb(a, a.kerb));
  a.sway = Math.atan2(a.kerb-old, Math.max(0.001, a.u*dt));
}
