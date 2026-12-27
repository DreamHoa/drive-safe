// Day-to-day Philippine transport. Pick-up points are the same ones used
// to build the street. Decisions and deadlines survive a simulation snapshot.
import { add, laneFree, range, rnd, shift } from './traffic.js';
import { CROSS, nearest, phase, upcoming } from './signals.js';
import { stopAt } from './street-sites.js';

function canJoin(S, a) {
  if (!laneFree(S, a, 0, 9, 5)) return false;
  // Check the strip between the kerb and the lane, including a filtering bike.
  return !S.actors.some(b => b !== a && b.solid && !b.hidden && b.x > 0.8 &&
    b.s - a.s > -(a.l + b.l) / 2 - b.u * 3 && b.s - a.s < (a.l + b.l) / 2 + 6);
}

function depart(S, a) {
  a.ind = -1;
  if (S.t < a.departAt || !canJoin(S, a)) return;
  a.role = 'traffic'; a.service = null; a.atStop = false; a.departAt = undefined;
  a.big = a.kind === 'jeepney'; a.think = 4; a.T ??= 1.4; a.brake = false;
  a.v0 ??= a.big ? 8.8 : S.env === 'city' ? 6.2 : 8.5;
  a.u = 0.8;
  shift(a, 0, a.big ? 2.35 : 2);
}

function load(S, a) {
  const rear = a.s - a.l / 2 - 0.35;
  const passenger = S.actors.find(b => b.local && !b.hidden && !b.board && b.x > 3.6 && Math.abs(b.s - rear) < 6);
  if (passenger) {
    // Walk to the rear entrance. The pavement crowd is decorative.
    const x = 3.06 - passenger.x, s = rear - passenger.s;
    passenger.h = Math.atan2(x, s);
    passenger.u = 1.25; passenger.board = S.t + Math.hypot(x, s) / passenger.u;
  }
  Object.assign(a, { role: 'parked', service: null, atStop: true, lane: 99, ind: 1,
    a: 0, u: 0, sway: 0, brake: true, lat: null, departAt: Math.max(S.t + range(S, 4, 7), (passenger?.board ?? 0) + 1.5) });
}

function pickup(S, a) {
  const c = nearest(a.s), target = c + stopAt('ph', c / CROSS) + 2.5;
  const d = target - a.s;
  if (d < 24 || d > 40 || a.lat || a.u < 2 || a.served === target) return;
  if (S.actors.some(b => b !== a && !b.hidden && (b.service === target ||
    b.solid && b.x > 0.8 && b.s > a.s - 8 && b.s < target + 7))) return;
  a.ind = 1; a.service = target; a.served = target;
}

// The speed envelope is applied after the ordinary car-following model.
function approachStop(S, a) {
  const d = a.service - a.s;
  if (d <= 0.15) return load(S, a);
  if (d > 12 || a.lat) return;
  if (S.actors.some(b => b !== a && b.solid && !b.hidden && b.x > 0.9 &&
      b.s > a.s - 5 - b.u * 2 && b.s < a.service + 6)) {
    a.service = null; a.ind = 0; return;
  }
  shift(a, 2.32, d);
  a.lat.metres = true;
}

function motorcycles(S) {
  const e = S.ego, c = upcoming(e.s);
  if (S.turn || e.v > 3 || c - e.s > 52 || c - e.s < 10 || S.t < (S.bikeAt ?? 0) ||
      phase(S, c).main !== 'red' || S.actors.some(a => a.filtering)) return;
  // Only pass along the kerb if there is a continuous gap. Otherwise stay
  // in the queue. A bike that reaches the front still obeys the signal.
  const x = 1.53, s = e.s - 10;
  if (e.x > 0.14 || S.actors.some(a => a.solid && !a.hidden && a.s + a.l / 2 > s - 3 &&
      a.s - a.l / 2 < c && (a.ind > 0 || a.lat || Math.abs(a.x - x) < a.w / 2 + 0.48))) return;
  add(S, { kind: 'scooter', x, lane: 99, s, u: 3.4, role: 'rider', filtering: true });
  S.bikeAt = S.t + range(S, 9, 16);
}

function crossing(S) {
  const c = upcoming(S.ego.s), { t } = phase(S, c);
  if (S.turn || c - S.ego.s > 80 || c - S.ego.s < 10 || t < 30 || t > 36 ||
      S.t < (S.walkAt ?? 0) || S.actors.some(a => a.solid && a.role !== 'cross' &&
      Math.abs(a.s - c) < 7 + a.l / 2)) return;
  S.walkAt = S.t + 22;
  const dir = rnd(S) < 0.5 ? 1 : -1;
  add(S, { kind: 'person', role: 'crosswalk', pavement: 0, s: c - 6.4,
    x: dir > 0 ? -5.05 : 3.84, h: dir * Math.PI / 2, u: range(S, 1.35, 1.7) });
}

export function localTransport(S) {
  if (S.t < (S.localTick ?? 0)) return;
  S.localTick = S.t + 0.2;
  const city = S.env === 'city';
  for (const a of S.actors) {
    if (a.hidden || a.script) continue;
    if (a.board) {
      if (a.x < 3.45) a.pavement = 0;
      if (S.t >= a.board) a.hidden = true;
      continue;
    }
    if (a.role === 'crosswalk' && (a.x < -5.15 || a.x > 3.95)) {
      a.role = 'walker'; a.solid = false; a.pavement = 0.14; a.h = a.x > 0 ? 0 : Math.PI; continue;
    }
    if (a.service != null) { approachStop(S, a); continue; }
    if (a.departAt && a.role === 'parked') {
      if (!S.ev && S.t >= a.departAt - 1.6) depart(S, a);
      continue;
    }
    const d = a.s - S.ego.s;
    if (S.ev || d < 10 || d > 96 || S.turn) continue;
    if (a.kind === 'jeepney' && city) {
      if (a.atStop) load(S, a);
      else if (a.role === 'traffic' && a.h === 0 && S.next > S.t + 7) pickup(S, a);
    }
    if (a.kind === 'tricycle' && a.role === 'parked' && !a.streetSeen && d < 62) {
      a.streetSeen = true;
      if (!city || rnd(S) < 0.65) a.departAt = S.t + range(S, 1.8, 4.1);
    }
  }
  if (city && !S.ev) { motorcycles(S); crossing(S); }
}
