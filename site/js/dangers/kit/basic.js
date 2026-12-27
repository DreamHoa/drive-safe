// Tools for dangers in ordinary traffic: room to stop, whom to follow, clearing a lane, setting the scene beforehand.
// Many dangers use these: change a number here only if it is meant for all of them, otherwise in the danger's own file.
import { gapTo, leader, dirOf, freeSide, shift, byID, laneOf, laneFree, add, me, gapBehind } from '../../sim/around.js';
import { KMH, G, EGO } from '../../sim/ego.js';
import { range, rnd, pick } from '../../sim/random.js';
import { ENVS, seen } from '../../sim/rules.js';
import { clash } from './cross.js';
import { live } from './live.js';
import { inView } from './sight.js';

// Room a careful driver at the usual speed for this road needs: 1.4 s to react plus a full stop on a dry road.
// It does not depend on how fast the player is going.
export const room = (S, E, k = 1) => { const v = ENVS[S.env].limit * KMH; E.vary ??= range(S, 0.96, 1.35); return (v * 1.4 + (v * v) / (2 * 0.95 * G) + 3) * k * E.vary; };
// Seconds the player has left before a full brake is no longer enough, if this vehicle brakes flat out now.
export const slack = (S, a, dec = 1) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b * dec) - (v * v) / (2 * b)) / v; };
// How far ahead a roadside danger is set up; country roads are slower, so nearer.
export const out = (S, x = 0) => inView(S, S.env === 'rural' ? 160 : 205, 0, x); // where it shows in time, not just behind a bend
export const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; return a; };
export const fake = (S, E, p) => rnd(S) < p && !S.tries[E.id]; // only the warning sign, nothing follows; never twice running for the same kind
export const onRoad = (S) => S.ego.v > 6;
export const way = (S) => ENVS[S.env]; // positions across this country's road
const town = (S) => Math.min(1, ENVS[S.env].limit / 60); // narrow streets where everybody does 30 count as moving at lower speeds
// Someone the player is following. Never sprung on a driver who is still closing in and could not stop in time.
export const follow = (S, max, min = 0.9) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 * town(S) || f.a.u < 6 * town(S) || f.head > max) return null; return slack(S, f.a) > min || (f.rel < 2 && f.gap > 3) ? f : null; };
// Nobody stays in this lane between the player and `to` metres ahead: drivers further on saw the thing first and
// have moved over; whatever is still only a dot may simply go. False if someone cannot get out of the way.
export function clearLane(S, x, to, keep) {
  const e = S.ego, inIt = S.actors.filter((a) => a !== keep && a.role === 'traffic' && dirOf(a) > 0 && a.s > e.s && a.s < e.s + to && (Math.abs(a.x - x) < 2 || (a.lat && Math.abs(a.lat.x1 - x) < 2))), gone = new Set();
  for (const a of inIt.sort((p, q) => q.s - p.s)) {
    if (a.script) return false; if (a.s - e.s > seen(S)) { gone.add(a); continue; }
    if (a.lat && Math.abs(a.lat.x1 - x) > 2) continue; if (a.lat || (!keep && gapTo(S, a) < 12)) return false;
    const y = freeSide(S, a, 8, 5); if (y === undefined) return false; a.plan = undefined; a.ind = Math.sign(y - a.x); shift(a, y, range(S, 2.1, 2.9));
  }
  S.actors = S.actors.filter((a) => !gone.has(a)); return true;
}
// The car in front has seen the thing on the road and swerves round it at the last moment, over the shoulder.
export function swerver(S, E, h) { const f = leader(S); if (!f || (f.gap > 105 && f.a.s > h.s - 5) || f.a.role !== 'traffic' || f.a.script) return; /* further on, but still on this side of it: would stop in front of it and hide it */ E.d = scripted(f.a).id; f.a.blind = h.id; }
export function swerve(S, E, h) {
  const a = E.d && byID(S, E.d); if (!a) return; const g = h.s - a.s - a.l / 2;
  if (!E.out && g < Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.5 + 4)) { E.out = 1; shift(a, way(S).shoulder - 0.35, 1.2); if (E.onset === null) live(S, E, h); }
  if (E.out && !E.in && g < -a.l - 5) { E.in = 1; shift(a, 0, 1.8); a.script = 0; a.blind = undefined; }
}
// ---- setting the scene beforehand (stage): ordinary traffic, moved so that a danger will fit in
export const own = (a) => (a.ease ? a.v1 : a.vk ?? a.v0); // the speed this driver likes when nobody is holding them up
export const ease = (S, a, v, t = 15) => { if (a.vk !== undefined) return; if (!a.ease) a.v1 = a.v0; a.v0 = Math.max(v, 6); a.ease = S.t + t; };
export const free = (a) => a.role === 'traffic' && !a.script && !a.lat && a.plan === undefined && dirOf(a) > 0;
const merge = (S, a, x) => { a.plan = x; a.planT = S.t + 1.1; a.ind = Math.sign(x - a.x); };
export const nearest = (S, ok) => { let b = null; for (const a of S.actors) if (a.s > S.ego.s && (!b || a.s < b.s) && ok(a)) b = a; return b; };
// Someone to follow: a car alongside merges in front, or one further on dawdles until the player has caught up.
export function findLeader(S) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 8 * town(S) || Math.abs(e.x - x) > 1) return f;
  if (f && f.a.role === 'traffic' && f.head < 2.8) { if (free(f.a) && !f.a.big && f.a.v0 < S.cruise) ease(S, f.a, S.cruise + 0.3); return f; }
  const c = nearest(S, (a) => free(a) && !a.big && Math.abs(a.x - x) > 2.6 && Math.abs(a.x - x) < 4.4 && gapTo(S, a) > 6 + e.v * 0.5);
  if (c && gapTo(S, c) < e.v * 2.6) { ease(S, c, S.cruise + 0.3, 25); if (c.u > e.v - 2.5 && laneFree(S, c, x, 10, 6 + e.v * 0.4)) merge(S, c, x); }
  else for (const a of [c, f && f.a]) if (a && free(a) && gapTo(S, a) < 230) ease(S, a, Math.max(S.cruise - 6, own(a) * 0.72), 3);
  return null;
}
// Whoever is right beside this car drops back a little, so that it could change lanes.
export const roomBeside = (S, a) => { if (freeSide(S, a) === undefined) for (const b of S.actors) if (free(b) && Math.abs(b.x - a.x) > 2 && Math.abs(b.x - a.x) < 4.4 && b.s < a.s + 14 && b.s > a.s - 24) ease(S, b, Math.max(S.cruise - 5, own(b) * 0.7), 2); };
// A lorry to come up to, in the next lane or in this one.
export function wantTruck(S, flat, beside) {
  const e = S.ego, x = laneOf(S, e.x), ok = (a) => a.big && a.kind !== 'bus' && free(a) && (!flat || a.kind === 'flatbed'); let t = nearest(S, (a) => ok(a) && gapTo(S, a) > 15 && gapTo(S, a) < seen(S) + 90);
  if (!t) { // one of the dots in the distance turns out to be a lorry
    const far = seen(S) + 5, c = nearest(S, (a) => free(a) && a.s > e.s + far && a.s < e.s + far + 90 && Math.abs(a.x - x) < 4.4 && !(beside && Math.abs(a.x - x) < 2));
    if (c) { t = c; Object.assign(c, { kind: flat ? 'flatbed' : pick(S, ['truck', 'flatbed']), big: true, l: 9.6, w: 2.6, close: false, v0: c.ease ? c.v0 : range(S, 74, 86) * KMH * (S.env === 'hwy' ? 1 : 0.72) }); }
    else if (!S.actors.some((a) => Math.abs(a.x - x) < 2 && a.s > e.s + far && a.s < e.s + far + 75)) t = add(S, { kind: flat ? 'flatbed' : 'truck', x, lane: x, s: e.s + far + 40, u: 17, v0: range(S, 74, 84) * KMH * (S.env === 'hwy' ? 1 : 0.72), T: 1.3, big: true, role: 'traffic', think: 2 });
    else return;
  }
  if (Math.abs(t.x - x) > 4.4) { const y = laneOf(S, (t.x + x) / 2); if (laneFree(S, t, y, 12, 8)) merge(S, t, y); }
  if (S.env === 'rural') { const f = leader(S); if (f && f.a !== t && f.a.s < t.s && free(f.a) && !f.a.big && f.gap > 30 && f.gap < 130 && t.s - f.a.s < 170) Object.assign(f.a, { role: 'shoulder', lane: 99, a: -1.7, brake: true, ind: 1, lat: { x0: f.a.x, x1: Math.min(way(S).shoulder + 0.9, way(S).maxX - 1), t: 0, d: 3.5 } }); } // the car in between pulls over
  if (beside && Math.abs(t.x - x) < 2 && gapTo(S, t) > 40) { const l = ENVS[S.env].lanes, i = l.indexOf(x), y = [l[i + 1], l[i - 1]].find((q) => q !== undefined && laneFree(S, t, q, 10, 7)); if (y !== undefined) merge(S, t, y); }
  // on a country road a loaded lorry crawls: nobody can pass it there, so the player has to catch up with it. The last stretch is slower.
  if (gapTo(S, t) > e.v * 3) ease(S, t, S.env === 'rural' ? S.cruise * (gapTo(S, t) > e.v * 6 ? 0.45 : 0.68) : Math.max(S.cruise - 12, own(t) * 0.72), 3);
}
// Someone running across stops dead in front of the car and stays there, staring, until it is no longer about to hit them.
export function startle(S, E, a, x, speed) {
  const past = a.h < 0 ? a.x < x : a.x > x;
  if (!E.froze && past) { E.froze = S.t; a.u = 0; a.scared = true; }
  const k = S.t - E.froze; if (E.froze && a.scared && k > 1.3 && (k > 9 || !clash(S, a.s, a.x, speed)) && (S.ego.v < 3 || gapTo(S, a) < -EGO.l - 3 || gapTo(S, a) / S.ego.v > 4.5)) { a.u = speed; a.scared = false; }
}
// Distance at which slowing to someone's speed is still possible for a driver who takes 1.4 s to react.
export const near = (S, cl) => { const c = Math.max(cl, 0); return 2 + c * 1.5 + (c * c) / (2 * S.mu * G * 0.7); };
// Is there a lane next to the player that is empty now and that nobody will reach within five seconds?
export const escape = (S) => ENVS[S.env].lanes.some((x) => Math.abs(x - S.ego.x) > 2 && Math.abs(x - S.ego.x) < 5.5 && laneFree(S, me(S), x, 8, 8) && !S.actors.some((a) => a.role === 'traffic' && Math.abs(a.x - x) < 1.9 && a.s < S.ego.s && gapBehind(S, a) < (a.u - S.ego.v) * 5));
export const inLane = (S, a) => Math.abs(S.ego.x - a.x) < 1.9;
