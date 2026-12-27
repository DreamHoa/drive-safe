// More kinds of danger, same rules as events.js. Appended to EVENTS there.
// Positions are never kept in E (the road wraps round); things on the road are actors.
import { G, KMH, EGO } from './ego.js';
import { ENVS, LOOKS, CROSS, CARS, SIZE, add, byID, gapTo, gapBehind, shift, laneOf, dirOf, ahead, leader, chaser, laneFree, freeSide, me, seen, past, rnd, range, pick, clamp } from './traffic.js';
import { bends, bendSpeed, curve, sight } from './road.js';
import { EVENTS, live, cancel } from './events.js'; // circular: only use these inside functions

// Length and width in metres. What they look like is in props.js.
Object.assign(SIZE, {
  pothole: [1.6, 1.1], patch: [14, 2.9], water: [18, 3.3], mud: [46, 3], rock: [0.95, 0.9], rubble: [7, 4], cones: [120, 4], board: [3.4, 2.05], sign: [0.3, 0.9], smoke: [1, 1], rubber: [0.5, 0.35],
  tractor: [6.7, 2.0], bicycle: [1.75, 0.6], moto: [2.0, 0.72], ambulance: [5.5, 2.0], signal: [9, 12], slip: [290, 3.4], block: [1, 2.4], waver: [0.45, 0.5], bag: [0.12, 0.28], triangle: [0.15, 0.5],
});

// ---- small helpers, the first few as in events.js -----------------------
const room = (S, E, k = 1) => { const v = ENVS[S.env].limit * KMH; E.vary ??= range(S, 0.96, 1.35); return (v * 1.4 + (v * v) / (2 * 0.95 * G) + 3) * k * E.vary; };
const slack = (S, a, dec = 1) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b * dec) - (v * v) / (2 * b)) / v; };
const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; a.pace = 0; return a; };
const follow = (S, max, min = 0.9) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 || f.a.u < 6 || f.head > max) return null; return slack(S, f.a) > min || (f.rel < 2 && f.gap > 3) ? f : null; };
const drop = (S, x, from, to = 1e9) => { S.actors = S.actors.filter((a) => !(a.role === 'traffic' && !a.script && Math.abs(a.x - x) < 2 && a.s > S.ego.s + from && a.s < S.ego.s + to)); };
const mine = (S, a, k = 1.9) => Math.abs(S.ego.x - a.x) < k;
const plain = (a) => a.role === 'traffic' && !a.script && !a.lat && dirOf(a) > 0;
const way = (S) => ENVS[S.env], last = (S) => way(S).lanes.at(-1); // positions across this country's road; last: the lane furthest right
const near = { day: 1, overcast: 1, dusk: 0.9, rain: 0.8, night: 0.6, fog: 0.52 }; // how far off something flat on the road is noticed
// On a motorway in the dark or in rain a hole or a rock shows only when it is too late to stop from the speed limit. As in life,
// somebody has hit it already: they stand on the hard shoulder with the hazard lights on, their triangle by the line further back.
export const victim = (S, E, x, s) => { if (S.env !== 'hwy' || ['day', 'overcast'].includes(S.look)) return; put(S, pick(S, CARS), way(S).shoulder - 0.1, s + range(S, 14, 30), { solid: true, hazard: true, brake: false }); put(S, 'triangle', x + 1.62, s - 95); if (S.look !== 'fog') E.lit = S.look === 'rain' ? 125 : 165; };
// Not over before the player is past it or down to walking pace.
const until = (S, E, a) => { if (E.onset !== null && gapTo(S, a) > -2 && S.ego.v > 6) E.calm = 0; };
// Gap a driver needs when a slower vehicle moves in ahead: time to react to the closing speed, slowing to its speed, a bit over.
const berth = (S, a, t = 2.3) => { const cl = Math.max(0, S.ego.v - a.u); return 3 + cl * t + (cl * cl) / (2 * S.mu * G * 0.75); };
const free = { script: 0, force: undefined, ind: 0, wob: 0 }; // hands a vehicle back to ordinary traffic
const put = (S, kind, x, s, o) => add(S, { kind, x, s, lane: 99, role: 'works', solid: false, ...o }); // scenery and road damage: stays until the road is recycled
const stopper = (S, x, s, o) => put(S, 'block', x, s, { solid: true, y: 2, ...o }); // other drivers stop here; the player cannot hit it
// Things a vehicle does later on, danger over or not: [seconds from now, values to set, [x, seconds] to move sideways]
const later = (S, a, ...l) => { a.todo = l.map(([t, set, to]) => ({ t: S.t + t, set, to })); };
// Setting the scene between dangers (stage in sim.js): a car drives a little faster or slower for a moment.
const coax = (S, a, v, T) => { if (a.ease || (a.todo && a.vk === undefined)) return; a.vk ??= a.v0; a.Tk ??= a.T; a.v0 = Math.max(6, v); if (T) a.T = Math.min(a.Tk, T); later(S, a, [1.5, { v0: a.vk, vk: undefined, T: a.Tk, Tk: undefined }]); };
const press = (S) => { const c = chaser(S); if (c && c.gap < 150 && plain(c.a) && !c.a.big) coax(S, c.a, S.ego.v + (c.gap > 14 ? 7 : 1.5), 0.75); }; // the car behind comes up close
const wantLeader = (S) => { EVENTS.find((d) => d.id === 'lead_brake').stage?.(S); const f = leader(S); if (f && f.head > 2.4 && plain(f.a) && S.ego.v > 8) coax(S, f.a, Math.max(S.ego.v * 0.72, 8)); };
// While a scene is being set the car in front keeps the player's pace, two seconds ahead at most; whoever tailgates stays that close.
const steady = (S) => { const f = leader(S); if (f && plain(f.a) && f.gap < 170) coax(S, f.a, S.ego.v + clamp((S.ego.v * 1.9 + 4 - f.gap) * 0.12, -4, 0)); };
// Narrow roads with one lane each way are full of slow traffic, so the player is nearly always behind somebody. Before a danger that
// needs a free view the cars in front move on a little faster (Philippines only; in China the road is empty often enough).
const moveOn = (S) => { if (S.country !== 'ph') return; const e = S.ego, top = ENVS[S.env].limit * KMH * 1.2; for (const a of S.actors) if (plain(a) && Math.abs(a.x - e.x) < 1.6 && a.s > e.s && a.s < e.s + 170) coax(S, a, Math.max(a.vk ?? a.v0, Math.min(e.v + 4.5, top))); };
// Cars ahead in the player's lane from `from` metres on: those out of view go; true if none is left that can be seen.
const emptied = (S, from) => { const l = S.actors.filter((a) => a.role === 'traffic' && !a.script && Math.abs(a.x) < 2 && a.s > S.ego.s + from), out = new Set(l.filter((a) => gapTo(S, a) > seen(S) || !inSight(S, a))); S.actors = S.actors.filter((a) => !out.has(a)); return out.size === l.length; };
// Whoever is ahead of the player drives round the thing standing in the lane, as people do, when nobody is coming.
const roundIt = (S, b) => { for (const a of S.actors) { const d = b.s - a.s; if (!plain(a) || a.s < S.ego.s || d < 0 || Math.abs(a.x - b.x) > 1.6 || d > 14 + a.u * 2.4 || (a.s - S.ego.s < 30 && Math.abs(S.ego.x - a.x) > 1) || S.actors.some((c) => c.role === 'traffic' && dirOf(c) < 0 && c.s > a.s && c.s < b.s + 35 + (c.u * (d + 14)) / Math.max(a.u, 3))) continue; if (a.vk !== undefined) Object.assign(a, { v0: a.vk, T: a.Tk, vk: undefined, Tk: undefined }); a.script = 1; a.ind = -1; a.blind = b.id; shift(a, b.x - (b.w + a.w) / 2 - 0.5, Math.max(1.6, 8 / Math.max(a.u, 3))); later(S, a, [(d + (a.l + b.l) / 2 + 1) / Math.max(a.u, 3), { ...free, blind: undefined }, [0, 1.6]]); } };
// Nobody ahead in this lane for `clear` metres: the car in front pulls over if it can, else the danger waits.
function openLane(S, x, clear) {
  const f = leader(S); if (f && f.gap < clear) { if (!plain(f.a) || f.gap < 12) return false; const y = freeSide(S, f.a, 10, 6); if (y === undefined) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && n.a && n.a.s - S.ego.s < clear) return false; f.a.plan = undefined; f.a.ind = Math.sign(y - f.a.x); shift(f.a, y, 2.5); }
  drop(S, x, clear); return true;
}
// ---- bends: what can be seen from where -------------------------------------
// From how far back along the road the point s, x stays in view all the way (houses, trees and banks in the way, not weather).
const known = {};
export function reveal(S, s, x = 0, far = 200) {
  const m = Math.round((((s % 16800) + 16800) % 16800) / 4) * 4, k = `${S.env}${S.country}${m}/${Math.round(x)}/${far}`; if (known[k]) return known[k];
  const P = { env: S.env, country: S.country, ego: { s: 0, x: 0 } }; let d = 8; while (d < far) { P.ego.s = m - d - 6; if (!sight(P, m, x)) break; d += 6; } return (known[k] = d);
}
// Metres ahead, `d` or a little more, where something lying or waiting there shows from at least `need` metres (default: enough to stop from the speed limit).
export function inView(S, d, need = 0, x = 0) { const v = ENVS[S.env].limit * KMH, n = need || ((v * 1.4 + (v * v) / (1.9 * G) + 3) * 1.35 + 4); for (let k = 0; k < 14; k++) if (reveal(S, S.ego.s + d + k * 10, x) >= n) return d + k * 10; return d; }
export const inSight = (S, a) => sight(S, a.s - (a.l / 2) * Math.sign(a.s - S.ego.s), a.x);
// The speed for the bend in front of someone at s, and the metres that driver needs to come to a stop from it.
const right = (S, s) => Math.min(bendSpeed(S.env, S.country, s), ENVS[S.env].limit * KMH) * (S.mu < 0.7 ? 0.9 : 1), halt = (S, v) => v * 1.45 + (v * v) / (2 * Math.min(0.7 * S.mu * G, 6)) + 5;
// A place in or just after a sharp bend that comes into view late: in time for the proper speed, too late for a much higher one.
function blind(S, x, from, to, most, win = 26) {
  const best = []; for (const b of bends(S.env, S.country)) { if (b.r > 380) continue; const d0 = ((b.s - S.ego.s) % 16800 + 16800) % 16800, d1 = d0 + b.end - b.s + 45; if (d0 > to || d1 < from) continue;
    for (let d = Math.max(from, d0 + 15); d < Math.min(to, d1); d += 8) { const D = Math.min(reveal(S, S.ego.s + d, x), most), need = halt(S, right(S, S.ego.s + d - D)); if (D >= need + 2 && D < need + win) best.push([D - need, d]); } }
  if (!best.length) return; best.sort((a, b) => a[0] - b[0]); if (win < 30 && best[0][0] > (S.country === 'ph' ? 12 : 22) && rnd(S) < 0.96) return; // wait a few seconds for a place where the bend really hides something
  return pick(S, best.filter((q, i) => i < 2 && q[0] < best[0][0] + 8))[1];
}
// Something slow that is meant to be met behind a bend stays put, out of sight, until the player is about to see it.
const wake = (S, E, a) => { if (!E.nap || (gapTo(S, a) > E.nap + 12 && !inSight(S, a))) return; E.nap = 0; Object.assign(a, { role: 'traffic', u: a.v0 }); };
const shows = (S, lit) => ({ night: lit ? 110 : 50, fog: lit ? 75 : 58, rain: 115 }[S.look] ?? 170); // how far off a vehicle, or a person, can be made out at all

// ---- things that work at any time ---------------------------------------
export function always(S, dt) {
  const e = S.ego;
  for (const a of S.actors) {
    if (a.todo) { while (a.todo.length && S.t >= a.todo[0].t) { const q = a.todo.shift(); if (q.set) Object.assign(a, q.set); if (q.to) shift(a, ...q.to); } if (!a.todo.length) a.todo = undefined; }
    if (a.fx) FX[a.fx](S, a, dt, e);
  }
}
function jolt(S, k) { S.bump = { t: S.t, k }; S.ego.a -= 5 * k; S.ego.ay += 6 * k; } // S.bump: thud and shake for sound and picture
const FX = {
  hole(S, a, dt, e) {
    for (const b of S.actors) { // others know it or see it late: they swerve round it or bounce through it
      if (b.role !== 'traffic' || b.hole === a.id || b.script || b.lat || Math.abs(b.x - a.x) > 1.7) continue; const d = (a.s - b.s) * dirOf(b) - b.l / 2;
      if (a.w > 0.7 && d > 0 && d < 4 + b.u * 0.55 && !b.big && (b.id * 7) % 10 < 7) { b.hole = a.id; const x = b.x, sd = Math.sign(b.x - a.x) || 1; b.script = 1; b.force = -2.2; shift(b, a.x + sd * 1.75 * (S.env === 'rural' ? 1 : 0.95), 0.75); later(S, b, [0.55, { force: undefined }], [1.1, null, [x, 1.3]], [2.5, free]); }
      else if (d < -1 && d > -4) { b.hole = a.id; b.hop = S.t; b.fx ??= 'hop'; }
    }
    const f = a.s - e.s; if (f > 1.6 || f < -1.8 || a.done) return; // front or rear axle over it, either wheel
    if (![1.2, -1.5].some((z) => Math.abs(f - z) < a.l / 2) || ![-0.78, 0.78].some((w) => Math.abs(e.x + w - a.x) < a.w / 2 + 0.06)) return;
    a.done = 1; const max = a.max || 17; if (e.v > max && a.w > 0.7 && S.ev && S.ev.haz.includes(a.id)) { S.bump = { t: S.t, k: 1.5 }; S.hit = { t: S.t, kind: 'pothole', id: a.id, v: e.v, speed: e.v * 0.5, side: false, rear: false, push: -5 }; return; }
    jolt(S, clamp(e.v / max, 0.15, 1) * Math.min(1, a.w)); e.v *= 0.97; e.r += (a.x > e.x ? 0.05 : -0.05) * Math.min(1, e.v / 12);
  },
  hop(S, a) { const k = S.t - a.hop; a.y = k < 0.7 ? Math.abs(Math.sin(k * 12)) * 0.09 * (1 - k / 0.7) : 0; if (k > 0.7) a.fx = undefined; },
  water(S, a, dt, e) { // too fast and the tyres float: hardly any steering or braking until the far side
    const on = Math.abs(a.s - e.s) < a.l / 2 && Math.abs(a.x - e.x) < a.w / 2 + 0.6;
    if (on) { a.in = 1; const k = clamp((e.v - 13) / 12, 0, 1); S.mu = LOOKS[S.look].mu * (1 - 0.8 * k); e.v = Math.max(0, e.v - (1.2 + 3.5 * k) * dt * Math.min(1, e.v / 10)); e.r += clamp(a.x - e.x, -0.5, 0.5) * 0.5 * k * dt; S.spray = S.t; }
    else if (a.in) { a.in = 0; S.mu = LOOKS[S.look].mu; }
    a.sp = undefined; for (const b of S.actors) if (b.role === 'traffic' && b.u > 6 && Math.abs(b.s - a.s) < a.l / 2 && Math.abs(b.x - a.x) < (a.w + b.w) / 2 - 0.3) { a.sp = { x: b.x - a.x, ds: b.s - a.s, w: b.w, v: b.u }; break; } // whoever goes through throws it up: seen from far off
  },
  cones(S, a, dt, e) {
    const l = ENVS[S.env].lanes, stop = a.s + 26; // the closed lane comes to an end about here
    if (!a.one && !(S.t < a.nx)) { a.nx = S.t + 0.5; for (const b of S.actors) { if (!plain(b) || b.plan !== undefined || Math.abs(b.x - a.x) > 1.5 || b.s > stop || stop - b.s > 210 || b.u < 4) continue; const i = l.indexOf(a.x), to = [l[i - 1], l[i + 1]].filter((q) => q !== undefined).find((q) => laneFree(S, b, q, 8, 5)); if (to !== undefined && rnd(S) < 0.35) { b.plan = to; b.planT = S.t + range(S, 0.8, 1.8); b.ind = Math.sign(to - b.x); } } } // everyone ahead merges
    a.list.forEach((c, i) => { if (!a.down[i] && Math.abs(a.s + c[1] - e.s) < EGO.l / 2 + 0.2 && Math.abs(a.x + c[0] - e.x) < EGO.w / 2 + 0.2) { a.down[i] = [Math.sign(c[0] + a.x - e.x) || 1, e.v]; jolt(S, 0.25); S.scrape = 1; } });
  },
  signal(S, a) { // amber, then red: whoever can still stop does
    const k = S.t - a.t0; a.st = k < 0 ? 0 : k < 3 ? 1 : k < a.dur ? 2 : 0; if (a.st) for (const L of a.lines) {
      if (L.on) continue; const [x, d] = L.at, s = a.s - d * 14.1, c = S.actors.filter((b) => b.role === 'traffic' && Math.abs(b.x - x) < 1.6 && dirOf(b) === d && (s - b.s) * d > -b.l / 2 && (s - b.s) * d < 90).map((b) => ({ d: (s - b.s) * d - b.l / 2, u: b.u }));
      if (c.some((q) => q.d < 1.5 || (q.u * q.u) / (2 * q.d) > 4.4)) continue; L.on = 1; stopper(S, x, s + d * 0.5, { leave: a.t0 + a.dur + (x === 0 ? 0.6 : 1) });
    }
  },
  on(S, a) { const b = byID(S, a.on); if (!b) { a.hidden = true; return; } a.hidden = b.hidden; a.s = b.s + a.ds; a.x = b.x + a.dx; a.u = b.u; }, // rides along with another vehicle
  uturn(S, a) { // turns round in the street until it points the other way
    if (a.u > 2.3) a.a = 0; a.yaw = -a.u / a.r; if (Math.cos(a.h) > -0.985) return; Object.assign(a, { fx: undefined, yaw: 0, a: 0, h: Math.PI, role: 'traffic', v0: 6.5, T: 1.3, lane: way(S).opp[0], think: 5 }); shift(a, way(S).opp[0], 1.5);
  },
  kerb(S, a) { // stopped at the kerb with half the car in the lane; moves off again when there is room
    if (S.t < a.goT) return; a.ind = -1; if (S.t < a.goT + 1.4 || !laneFree(S, a, 0, 5, 14)) return; a.fx = undefined; a.force = 1.3; shift(a, 0, 3); later(S, a, [3.4, free]);
  },
  lorry(S, a, dt, e) { // parked half in the lane: it gets going again once told to (a.leave), but never while the player is beside it
    if (!a.leave || S.t < a.leave) return; const d = a.s - e.s; if (d < 16 && d > -45 && (dirOf(a) < 0 || d < 7.5 || Math.abs(e.x) > 0.9)) { a.leave = S.t + 0.5; return; } const v0 = Math.min(17, ENVS[S.env].limit * KMH);
    Object.assign(a, { leave: 0, fx: undefined, role: 'traffic', v0, T: 1.5, think: 2, hazard: false, big: true }); shift(a, dirOf(a) > 0 ? laneOf(S, a.x) : way(S).opp[0], 3.5);
  },
  dodge(S, a) { // out over the middle line round a parked vehicle: back to its own side once past it, danger over or not
    const b = byID(S, a.by); if (b && a.s - b.s > -(b.l + a.l) / 2 - 1) return; a.fx = undefined; shift(a, way(S).opp[0], 1.4); later(S, a, [1.4, { ...free, blind: undefined }]);
  },
  aside(S, a, dt, e) { // someone slow notices the car behind and lets it by
    const g = gapTo(S, a); if (g > 0 && g < 32 && Math.abs(e.x - a.x) < 3 && e.v < a.u + 4.5) a.held = (a.held || 0) + dt; if (a.held > 1.6 && !a.lat) { a.fx = 'verge'; a.v0 ||= a.u; a.role = 'shoulder'; a.a = 0; shift(a, a.ax, a.kind === 'tractor' ? 4.5 : 2); }
  },
  stroll(S, a, dt, e) { // on foot at the edge of the road, facing the traffic: steps off it when a car comes, and never walks into one that has stopped
    const g = gapTo(S, a); if (g > 30 || g < -EGO.l) return; if (!a.off1 && (a.held = (a.held || 0) + dt) > 0.7) { a.off1 = 1; shift(a, a.ax, 2); }
    const in_ = Math.abs((a.lat ? a.lat.x1 : a.x) - e.x) < EGO.w / 2 + 0.55; a.u = in_ && g < 5 && e.v < 6 ? 0 : a.v0; if (in_ && g < 5 && e.v < 0.5 && !a.lat && (a.wait = (a.wait || 0) + dt) > 1) { a.wait = 0; shift(a, e.x + (EGO.w / 2 + 0.75) * (a.ax > e.x - 0.6 || e.x < 1 ? 1 : -1), 1.4); }
  },
  verge(S, a, dt, e) { // carries on along the edge of the road, and waits if the player has stopped there
    const d = e.s - a.s - (a.l + EGO.l) / 2; a.a = d > -a.l && d < 3 + a.u * 2 && Math.abs(e.x - (a.lat ? a.lat.x1 : a.x)) < (a.w + EGO.w) / 2 + 0.3 ? -2.5 : a.u < a.v0 ? 0.6 : 0; a.brake = a.a < 0;
  },
  ride(S, a, dt) { // two-wheelers threading between the lanes; they give way late, and only to what is right in front of them
    const seen = past(S, 0.5), v0 = a.v0; let g = 1e9, v = 99; for (const b of [...S.actors, { s: S.ego.s, x: seen.x, l: EGO.l, w: EGO.w, u: S.ego.v, h: 0, solid: true }]) { if (b === a || !b.solid || b.hidden || b.y > 1.3 && b.kind !== 'block' || b.kind === 'block') continue; const d = b.s - a.s - (b.l + a.l) / 2; if (d < -a.l || d > g || b.s < a.s || Math.abs(b.x - a.x) > (b.w + a.w) / 2 + 0.02) continue; g = d; v = b.u * Math.cos(b.h); }
    const cl = a.u - v; a.a = g < 60 && cl > 0 && (cl * cl) / (2 * Math.max(g - 1, 0.3)) > 2 ? -Math.min(6.5, (cl * cl) / (2 * Math.max(g - 1, 0.3)) * 1.2) : g < 2 ? -3 : clamp((v0 - a.u) * 0.8, -2, 1.6); a.brake = a.a < -1;
    if (a.keep && Math.abs(a.s - S.ego.s) < 14) { const want = clamp(seen.x + a.keep * 1.52, a.lo, a.hi); a.x += clamp(want - a.x, -0.8 * dt, 0.8 * dt); }
  },
};

// Some dangers need a second lane our way; others belong to an ordinary street with one lane each way and cars parked along it.
const wide = (R) => R.lanes.length > 1, street = (R) => R.lanes.length === 1 && !!R.park, midblock = (s) => Math.abs(s - Math.round(s / CROSS) * CROSS);
// The gap between parked cars, dogs, tricycles: the first parked vehicle `from`..`to` metres ahead that suits.
const parkedAt = (S, from, to, ok) => S.actors.filter((a) => a.role === 'parked' && gapTo(S, a) > from && gapTo(S, a) < to && (!ok || ok(a))).sort((p, q) => p.s - q.s)[0];
// Someone who ran or walked into the road stands still, staring, until the car has stopped or gone by.
const freeze = (S, E, a, x, u) => { if (!E.froze && a.x < x) { E.froze = S.t; a.u = 0; a.scared = true; } const k = S.t - E.froze; if (E.froze && a.scared && k > 1.3 && (S.ego.v < 3 || gapTo(S, a) < -EGO.l - 3)) { a.u = u; a.scared = false; } };

export const MORE = [
  // ---- open road
  {
    id: 'close_follow', sit: 1, env: ['hwy', 'rural'], follow: 1, stage(S) { wantLeader(S); press(S); }, name: '后车紧贴时，前车刹车',
    tip: '后面有车贴得很近，就松一点油门，把前面的车距拉大一倍。前车一减速就早刹、轻刹，给后车留出反应时间；有机会就变道让它先走。',
    arm(S, E) {
      const f = follow(S, S.env === 'rural' ? 6 : 4.5, 1.2), e = S.ego; if (!f || e.v < 11) return false; let c = chaser(S); if (c && (c.a.script || c.a.lat || c.gap < 3)) return false; c = c && c.gap < 95 ? c.a : null;
      if (!c) { const x = laneOf(S, e.x); drop(S, x, -260, -80); c = add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 100, u: e.v + 10, role: 'traffic', think: 9 }); }
      scripted(c); Object.assign(c, { close: true, T: 0.6, v0: Math.max(c.v0 || 0, e.v + 10), rt: range(S, 0.55, 0.8) }); E.b = c.id; E.fake = rnd(S) < 0.2 && !S.tries.close_follow; E.wait = E.fake ? 1.5 : range(S, 1.5, 4); E.hard = range(S, 0.42, 0.64); E.to = range(S, 0.2, 0.5);
    },
    tick(S, E, tt) {
      const c = byID(S, E.b); if (!c) return cancel(S);
      if (E.onset === null) {
        const g = gapBehind(S, c), x = laneOf(S, S.ego.x); if (Math.abs(x - c.x) > 1.5 && !c.lat && (E.after || 0) < 3 && g > 5 && Math.abs(x - S.ego.x) < 1.2 && laneFree(S, c, x, 4, 5)) { E.after = (E.after || 0) + 1; c.ind = Math.sign(x - c.x); shift(c, x, 2.2); } else if (Math.abs(x - c.x) < 1) E.off = undefined; // stays on the bumper
        if (g < -3 || (Math.abs(x - c.x) > 1.5 && !c.lat && (E.after > 2 || g < 5 || S.t - (E.off ??= S.t) > 6))) { c.v0 = Math.max(12, c.u); return cancel(S); }
        steady(S); if (g < 8 + c.u * 0.6) E.t1 ??= tt; if (E.t1 === undefined || tt - E.t1 < E.wait) return; if (E.fake) return cancel(S);
        const f = follow(S, 2.9, 1.2); if (!f) wantLeader(S); if (!f || Math.abs(c.x - S.ego.x) > 1.5) { if (tt - E.t1 > 16) cancel(S); return; } E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; live(S, E, f.a);
      } else { const a = byID(S, E.a); if (a && a.script && a.u < E.v0 * E.to) { a.force = undefined; a.script = 0; } }
    },
  },
  {
    id: 'blind_spot', fits: wide, sit: 1, env: ['hwy', 'city'], follow: 1, stage(S) { // whoever is beside or a little ahead in the next lane moves on, so that there is room for somebody to come up
      wantLeader(S); const e = S.ego; if (e.v > 8) for (const a of S.actors) if (plain(a) && !a.big && Math.abs(a.x - e.x) > 2.4 && Math.abs(a.x - e.x) < 4.6 && a.s > e.s - 4 && a.s < e.s + 75) coax(S, a, e.v + 7, 0.8);
    }, name: '前车变慢，旁边盲区里正好有车',
    tip: '刚才还在后视镜里的车突然不见了，它多半就在你旁边。前车变慢时先松油门，变道前一定要转头看一眼侧后方。',
    arm(S, E) {
      const e = S.ego, f = follow(S, 4.2, 1.1); if (!f || e.v < 8) return false; const ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)), far = S.env === 'hwy' ? 170 : 110; if (Math.abs(e.x - ls[i]) > 0.7) return false;
      for (const x of rnd(S) < 0.5 ? [ls[i - 1], ls[i + 1]] : [ls[i + 1], ls[i - 1]]) {
        if (x === undefined || S.actors.some((a) => a.solid && a.role !== 'parked' && a.role !== 'walker' && Math.abs(a.x - x) < 1.9 && a.s > e.s - 1 && a.s < e.s + 45)) continue;
        const back = S.actors.filter((a) => plain(a) && Math.abs(a.x - x) < 1 && a.s <= e.s - 1).sort((p, q) => q.s - p.s)[0]; if (back && back.big && e.s - back.s < 90) continue;
        const own = back && !back.big && e.s - back.s < 90; if (!own) drop(S, x, -far - 60, -90); const c = own ? back : add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 105, u: e.v + 7, role: 'traffic', T: 1, think: 9 }); scripted(c); c.v1 = c.v0 || e.v + 3; c.v0 = e.v + 9; c.pace = 99; E.b = c.id; E.fake = rnd(S) < 0.22 && !S.tries.blind_spot; E.wait = range(S, 0.8, 2.2); E.hard = range(S, 0.28, 0.4); return;
      }
      return false;
    },
    tick(S, E, tt) {
      const c = byID(S, E.b), e = S.ego; if (!c) return cancel(S); const back = e.s - c.s, end = () => { c.pace = 0; c.v0 = c.v1; }; if (c.pace) c.v0 = Math.max(5, e.v + (back > 10 ? clamp(back * 0.2, 2.5, 9) : clamp((back - 3.5) * 0.4, -1.5, 2.5)) + 0.7); // comes up quickly, then stays there
      if (E.onset === null) {
        if (Math.abs(c.x - e.x) > 4.9 || Math.abs(c.x - e.x) < 2.2) { end(); return cancel(S); } steady(S); if (back > 1.2 && back < 7.5 && Math.abs(c.u - e.v) < 2) E.t1 ??= tt; if (E.t1 === undefined && tt > 20) { end(); c.script = 0; return cancel(S); } if (E.t1 === undefined || tt - E.t1 < E.wait) return;
        if (E.fake || tt - E.t1 > 14) { end(); return cancel(S); } const f = follow(S, 2.9, 1.1); if (!f) { wantLeader(S); return; } E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; E.t2 = tt; live(S, E, f.a, c);
      } else {
        const a = byID(S, E.a), k = tt - E.t2; if (a && a.script && a.force < 0 && a.u < E.v0 * 0.55) a.force = 0; if (a && a.script && k > 5) { a.force = undefined; a.script = 0; }
        if (e.v < c.u - 1.5 || k > 6) end(); const dx = Math.abs(c.x - e.x); if (dx < 2.9 && back > -2 && !E.t3) E.t3 = tt; if (E.t3 && tt - E.t3 > 0.7) { c.horn = true; c.force = -5; if (tt - E.t3 > 2.2) { c.horn = false; c.force = undefined; c.script = 0; } } // hoots and brakes, a little late
      }
    },
  },
  {
    id: 'merge_both', fits: wide, sit: 1, env: ['hwy', 'city'], stage(S) { // someone level with the player two lanes over, or close behind
      const e = S.ego, ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)); if (e.v < 8) return; for (const x of [ls[i - 2], ls[i + 2]]) if (x !== undefined) { const c = S.actors.filter((a) => plain(a) && !a.big && Math.abs(a.x - x) < 1 && Math.abs(a.s - e.s) < 90).sort((p, q) => Math.abs(p.s - e.s) - Math.abs(q.s - e.s))[0]; if (c) coax(S, c, e.v + clamp((e.s + 7 - c.s) * 0.25, -6, 7)); }
      press(S); wantLeader(S);
    }, name: '两辆车同时抢进一条车道',
    tip: '空出来的车道，别人也可能正在往里进。变道前看清隔一条车道的车和身后的车，打灯两三秒再动；对方也在靠过来，就先退回原车道。',
    arm(S, E) { // the player has just begun to move over
      const e = S.ego; if (e.v < 8) return false; const ls = ENVS[S.env].lanes, from = laneOf(S, e.x), vl = e.v * Math.sin(e.psi) + e.vy, d = Math.sign(vl), off = (e.x - from) * d; if (Math.abs(vl) < 0.3 || off < 0.08 || off > 0.95) return false;
      const i = ls.indexOf(from), to = ls[i + d], far = ls[i + 2 * d]; if (to === undefined) return false; const g = S.actors.filter((a) => plain(a) && (!a.big || S.env === 'hwy'));
      const A = far !== undefined && g.find((a) => { const ds = a.s - e.s; return Math.abs(a.x - far) < 0.6 && ds > (a.big ? -1 : -3) && ds < (a.big ? 24 : 20) && Math.abs(a.u - e.v) < 9; }); // from the lane beyond, about level
      const c = A ? null : chaser(S, from), B = c && !c.a.big && !c.a.script && !c.a.lat && c.gap > 3 && c.gap < 32 && c.rel > -4 ? c.a : null, o = A || B; if (!o || !laneFree(S, o, to, 4, 4) && !B) return false;
      scripted(o); o.ind = Math.sign(to - o.x); E.a = o.id; E.x = o.x; E.to = to; E.cue = range(S, 0.3, 0.6); E.fake = rnd(S) < 0.2 && !S.tries.merge_both; E.yield = range(S, 1.1, 2); if (B) { E.rear = 1; E.B = 1; }
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S);
      if (E.fake) { if (tt > 1.2) cancel(S); return; } if (E.onset === null) { if (tt > 0.1) live(S, E, a); return; }
      if (!E.t1) { if (tt < E.cue) return; E.t1 = tt; shift(a, E.to, range(S, 2.1, 2.8) * (a.big ? 1.35 : 1)); a.force = E.B ? 2 : 0; return; }
      const k = tt - E.t1; if (E.B && a.u > E.v0 + 6 && a.force > 0) a.force = 0;
      if (k > E.yield && !E.back && Math.abs(e.x - E.to) < 1.5 && Math.abs(a.s - e.s) < (E.B ? 14 : 6)) { E.back = tt; if (Math.abs(a.x - E.x) < 2.4) shift(a, E.x, 1.3); a.force = E.B ? -6 : -2; } // the other one notices at last
      if (k > (E.back ? E.back - E.t1 + 1.6 : 3) && a.script) { a.force = undefined; a.script = 0; a.ind = 0; }
    },
  },
  {
    id: 'pothole_hwy', clear: 1, env: ['hwy'], name: '高速路面大坑',
    tip: '前车突然扭一下、颠一下，路上多半有坑。看到深色缺口先减速，旁边没车再小幅绕开；绕不开就把速度降下来，松开刹车直着压过去。',
    arm(S, E) {
      const s = S.ego.s + 255, x = laneOf(S, S.ego.x); if (holes(S, E, s, [[pick(S, [-0.62, 0.62]), 0, range(S, 1.0, 1.25), range(S, 1.5, 2.3)], [range(S, -1.2, 1.2), range(S, 5, 8), 0.45, 0.6]], 20) === false) return false;
      put(S, 'patch', x, s + 3, { l: 20 }); victim(S, E, x, s); if (E.lit || rnd(S) < 0.6) put(S, 'sign', way(S).maxX + 0.6, s - 110, { sign: 'bump' }); // the broken surface round it shows from further away than the hole
    },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E), 95 * near[S.look]))) { if (mine(S, a, 2.3)) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'blowout', sit: 1, env: ['hwy'], name: '前面或旁边的车爆胎',
    tip: '车身开始晃、轮子冒烟，就离它远一点，不要和它并排。爆胎的车会突然偏向一侧，先松油门拉开距离，再看旁边。',
    arm(S, E) {
      const e = S.ego; if (e.v < 14) return false; const l = S.actors.filter((a) => { if (!plain(a) || a.x < -1 || a.u < 14 || Math.abs(a.x - e.x) > 4.4) return false; const g = gapTo(S, a), cl = Math.max(0, e.v - a.u); return g > berth(S, a) + cl * 1.5 + 4 && g < 45 + cl * 4 && (Math.abs(a.x - e.x) > 2 || slack(S, a) > 1.2); }).sort((p, q) => (q.big ? 1 : 0) - (p.big ? 1 : 0)); if (!l[0]) return false;
      const c = scripted(l[0]); c.force = 0; c.wob = 0.16; E.c = c.id; E.x = c.x; E.w = c.x > 1 ? -1 : 1; E.cue = range(S, 1.5, 2.8); E.fake = rnd(S) < 0.2; E.f = put(S, 'smoke', c.x, c.s, { fx: 'on', on: c.id, ds: -c.l / 2 + 1.1, dx: E.w * (c.w / 2 - 0.15), size: 0.45 }).id; later(S, c, [40, free]);
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), f = byID(S, E.f), e = S.ego; if (!c) return cancel(S); if (E.onset !== null || tt < E.cue) return; c.wob = 0;
      const same = Math.abs(c.x - e.x) < 2; if (E.fake || gapTo(S, c) < berth(S, c, 1.5) || (!same && Math.abs(c.x - e.x) > 4.8)) { if (f) f.leave = S.t + 1; Object.assign(c, { v0: 19, hazard: false }); later(S, c, [0, free]); return cancel(S); } // it was only a hot brake
      c.force = -(same ? 4.4 : 3) * Math.min(1, S.mu + 0.1); if (f) { f.size = 1.5; f.burst = 1; f.leave = S.t + 2.2; } const side = same ? E.w : Math.sign(e.x - c.x); shift(c, E.x + side * (same ? 0.75 : 1.25), 0.95);
      for (let i = 0; i < 6; i++) put(S, 'rubber', c.x + E.w * (c.w / 2), c.s - c.l / 2 + 1, { y: 0.5, u: c.u * range(S, 0.55, 0.9), slide: 7, spin: 0, vx: range(S, -3, 3), vy: range(S, 0.5, 3.2), size: range(S, 0.6, 1.4), role: 'debris', leave: S.t + 25 });
      if (E.x > 1) later(S, c, [1.5, { hazard: true, force: -2 }, [E.x + 0.1, 1.2]], [2.9, { force: c.u < 16 ? -0.3 : -1 }, [way(S).shoulder - 0.15, 3.2]], [6.3, { role: 'shoulder', force: undefined, a: -3, brake: true }]); else later(S, c, [1.5, { hazard: true }, [E.x, 1.3]], [3.4, { ...free, v0: 13, big: true }]);
      live(S, E, c);
    },
  },
  {
    id: 'closure', env: ['hwy'], name: '前方封道，车辆都在并线',
    tip: '看到施工牌、锥桶或者前车成排往一边并，就尽早打灯并过去，不要开到最后一刻。并之前看清旁边和后面，进不去就先减速等空档。',
    arm(S, E) {
      const e = S.ego; if (e.v < 12) return false; const x = laneOf(S, e.x); if (Math.abs(e.x - x) > 0.8) return false; E.vary = range(S, 1, 1.3); const T0 = 345, c = [], d = x > 1 ? -1 : 1; E.x = x;
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && Math.abs(a.x - x) < 2 && a.s > e.s + T0 - 40)); S.hold = { x };
      if (x) { for (let i = 0; i < 9; i++) c.push([d * (-1.75 + (i / 8) * 3.45), i * 7]); for (let i = 1; i < 9; i++) c.push([d * 1.7, 56 + i * 9]); } // slanting across, then along the line
      else { for (let i = 0; i < 6; i++) for (const k of i ? [-1, 1] : [0]) c.push([k * i * 0.34, i * 7]); for (let i = 1; i < 6; i++) c.push([-1.7, 35 + i * 9], [1.7, 35 + i * 9]); }
      const s = e.s + T0, k = x ? 64 : 48; E.a = put(S, 'board', x, s + k, { solid: true, dir: x ? d : 2 }).id; E.k = put(S, 'cones', x, s, { list: c, down: {}, l: 140, fx: 'cones' }).id; E.b = stopper(S, x, s + (x ? 26 : 10)).id; if (x) put(S, 'truck', x, s + k + 24, { solid: true, hazard: true });
      put(S, 'sign', way(S).shoulder + 0.6, s - 150, { sign: 'works' }); put(S, 'sign', way(S).shoulder + 0.6, s - 60, { sign: 'lane', dir: x ? d : 2 });
    },
    tick(S, E, tt) {
      const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const g = gapTo(S, b);
      if (E.onset === null && g < Math.min(room(S, E, 1.5), S.look === 'fog' ? 80 : 230)) { if (mine(S, b)) live(S, E, b, byID(S, E.a)); else cancel(S); }
    },
  },
  {
    id: 'ramp_merge', sit: 1, env: ['hwy'], name: '匝道车辆强行汇入',
    tip: '看到右侧有加速车道，就提前看有没有车要进来。它打灯加速，就松一点油门让它进，或者确认左边没车后提前让出右侧车道。',
    arm(S, E) {
      const e = S.ego, x = laneOf(S, e.x); if (e.v < 17 || x < -1 || Math.abs(e.x - x) > 0.8) return false; const f = leader(S); if (x > 1 && f && f.gap < 45) return false;
      if (S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false; E.x = x; E.fake = rnd(S) < 0.17 && !S.tries.ramp_merge;
      if (!x) { const r = S.actors.filter((a) => plain(a) && a.x > 3 && a.s > e.s + 30 + Math.max(0, e.v - a.u) * 7 && a.s < e.s + 215 && a.u < e.v + 2).sort((p, q) => q.s - p.s)[0]; if (!r) return false; scripted(r); E.b = r.id; r.force = 0; } // squeezed out into the player's lane
      S.actors = S.actors.filter((a) => !(plain(a) && a.x > 3 && a.id !== E.b && a.s > e.s + (x ? 45 : 175))); S.hold = { x: last(S) }; const big = rnd(S) < 0.6;
      E.p = put(S, 'slip', way(S).shoulder - 0.25, e.s + 215 + SIZE.slip[0] / 2, {}).id; put(S, 'sign', way(S).maxX + 0.6, e.s + 190, { sign: 'merge' }); E.c = add(S, { kind: big ? 'truck' : pick(S, CARS), x: way(S).shoulder - 0.25, lane: 99, s: e.s + 240, u: 11, v0: big ? 23 : 27, big, T: 1.2, role: 'traffic', script: 1, force: 0.6, think: 9 }).id;
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), p = byID(S, E.p), r = E.b ? byID(S, E.b) : null, e = S.ego; if (!c || !p || (E.b && !r)) { if (c) { c.role = 'shoulder'; c.a = -2; } return cancel(S); } if (!E.t2 && !E.x) steady(S); if (E.t2) { if (tt - E.t2 > 4 && c.script) Object.assign(c, free, { think: 6 }); return; }
      const T = r || { s: e.s, l: EGO.l, u: e.v }, cl = Math.max(0, T.u - c.u), want = r ? 9 + cl * 1.5 : berth(S, c) + 5, end = p.s + 105, tp = Math.max(0.5, (end - 45 - want - T.s) / Math.max(T.u, 5)), need = clamp((end - 45 - c.s) / tp, 11, 24); // speeds up towards the end of the slip road
      if (!E.t1) c.force = clamp((need - c.u) * 0.7, -1.2, c.big ? 1 : 1.8); if (r) r.force = clamp((clamp(e.v - 4, 17, 27) - r.u) * 0.5 + (gapTo(S, r) < berth(S, r) + 8 ? 0.8 : -0.4), -1.5, 1);
      const g = c.s - c.l / 2 - (T.s + T.l / 2), y = laneOf(S, e.x); if (Math.abs(y - E.x) > 1) { leave(); return cancel(S); }
      if (!E.t1) { if (g < want + 6 + cl && c.s > p.s - 105) { if (g < want - 9 || g < 2) { c.force = -4; if (g < -c.l - 3 || c.u < 6) { leave(); cancel(S); } return; } E.t1 = tt; c.ind = -1; } else if (c.s > end - 30) { E.t1 = tt; c.ind = -1; } return; }
      if (tt - E.t1 < 1.5) { c.force = 0.2; return; } if (E.fake) { c.ind = 0; leave(); return cancel(S); }
      if (r) { if (!E.t3) { E.t3 = tt; shift(c, last(S), 3); } if (tt - E.t3 < 0.6) { r.ind = -1; return; } if (gapTo(S, r) < berth(S, r, 1.5) || !laneFree(S, r, 0, 5, 0) && gapTo(S, r) < 4) { r.force = -4; Object.assign(c, free); later(S, r, [1.5, free]); return cancel(S); } shift(r, 0, 1.9); r.force = -0.5; later(S, r, [2.2, free]); E.b = undefined; E.t2 = tt; live(S, E, r); return; }
      E.t2 = tt; shift(c, last(S), 3); c.force = 0.4; later(S, c, [3.4, { ...free, think: 5 }]); live(S, E, c);
      function leave() { c.force = undefined; c.v0 = 9; c.role = 'shoulder'; c.a = -1.5; c.ind = -1; later(S, c, [8, { hidden: true, solid: false }]); if (r) later(S, r, [0, free]); }
    },
  },
  {
    id: 'missed_exit', sit: 1, env: ['hwy'], stage: wantLeader, name: '前车错过出口，急刹横切',
    tip: '出口附近，忽快忽慢、反复点刹车的车可能在找路。不要跟太近，也不要停在它右边，给它留出一条车道的余地。',
    arm(S, E) {
      const e = S.ego, y = laneOf(S, e.x); if (e.v < 16) return false; const c = S.actors.filter((a) => plain(a) && !a.big && a.u > 17 && (a.x - y < 1 && a.x - y > -4.5) && gapTo(S, a) > berth(S, a) + 6 && gapTo(S, a) < 100 + Math.max(0, e.v - a.u) * 6 && (Math.abs(a.x - y) > 1 || slack(S, a) > 1.2)).sort((p, q) => p.s - q.s)[0]; if (!c || S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false;
      const s = Math.max(c.s + c.u * (6.5 + clamp((gapTo(S, c) - e.v * 1.9) / 4, 0, 6)), e.s + 215), P = s + 60 - c.u * 1.3, tq = (P - c.s) / c.u; if (S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && Math.abs(a.s + a.u * tq - P) < 18)) return false; // someone would be in its way when it gets there
      drop(S, last(S), 200); if (y < 3) S.hold = { x: last(S) }; scripted(c); E.c = c.id; E.fake = rnd(S) < 0.2 && !S.tries.missed_exit; c.force = 0; E.p = put(S, 'slip', way(S).shoulder - 0.25, s + SIZE.slip[0] / 2, { out: 1 }).id; put(S, 'sign', way(S).maxX + 0.7, s + 55, { sign: 'exit' }); put(S, 'sign', way(S).maxX + 0.7, s - 45, { sign: 'exit1' }); later(S, c, [45, free]);
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), p = byID(S, E.p), e = S.ego; if (!c || !p) return cancel(S); if (E.onset !== null) return; const d = p.s - SIZE.slip[0] / 2 + 60 - c.s; // to the last point where it can still turn off
      for (const a of S.actors) if (plain(a) && a !== c && a.x > c.x + 1 && a.x < 6 && Math.abs(a.s - c.s) < 45) coax(S, a, a.s < c.s + 7 ? c.u - 6 : c.u + 4); // a gap opens on its right
      if (d > c.u * 3.6) { const keep = clamp((e.v - c.u) * 0.5 + (e.v * 1.7 + berth(S, c) - gapTo(S, c)) * 0.05, c.u < e.v - 5 ? 0 : -1.8, 1.2); c.force = keep + (d < c.u * 6 ? (tt % 1.7 < 0.6 ? -1.5 : 0.8) : 0); c.ind = d < c.u * 5 && tt % 3 > 1.4 ? 1 : 0; return; } // dawdles, so the player comes up behind
      if (d > c.u * 1.7) { c.ind = 0; c.force = 0.2; return; } // seems to have made up its mind to go on
      const y = laneOf(S, e.x), g = gapTo(S, c); if (g > e.v * 3.2) E.fake = true; const cross = Math.abs(c.x - y) < 1.5 || c.x < y; if ((E.fake || !cross || !clearRight() || g < berth(S, c, 1.7) + 3) && d > c.u * 0.9 && !E.fake) return; if (E.fake || !cross || g < berth(S, c, 1.7) + 3 || !clearRight()) { later(S, c, [0, free]); return cancel(S); }
      c.ind = 1; c.force = -5.2 * Math.min(1, S.mu + 0.15); shift(c, way(S).shoulder - 0.25, 1.1 + (way(S).shoulder - 0.25 - c.x) * 0.24); later(S, c, [1.5, { force: -2 }], [2.6, { role: 'shoulder', force: undefined, a: 0, ind: 1 }], [5, { ind: 0 }], [16, { hidden: true, solid: false }]); live(S, E, c);
      function clearRight() { return !S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && a.s > c.s - 9 - Math.max(0, a.u - c.u + 4) * 1.6 && a.s < c.s + 18); }
    },
  },
  // ---- city
  {
    id: 'filter_moto', env: ['city'], rear: 1, name: '摩托车从两侧车缝穿过',
    tip: '后视镜里出现单个车灯，就当它马上要从旁边挤过来。稳住方向，走在车道中间；要变道或靠边，动之前再看一次镜子。',
    arm(S, E) {
      const e = S.ego; if (e.v < 5 || Math.abs(e.x - laneOf(S, e.x)) > 0.7 || S.actors.some((a) => a.kind === 'moto' && a.s < e.s + 40)) return false; const x = laneOf(S, e.x), slim = street(way(S)), bus = !x && S.actors.some((a) => a.role === 'parked' && (slim || a.kind === 'bus') && a.s > e.s - (slim ? 95 : 60) && a.s < e.s + 170); E.rear = 1; E.m = []; let s = e.s - 95; const v = Math.max(e.v, 7);
      for (let i = 0, n = 3 + Math.floor(rnd(S) * 3); i < n; i++) { const k = bus || (i ? rnd(S) < 0.55 : rnd(S) < 0.5) ? -1 : 1, u = Math.min(v + range(S, 3.2, 6), 18); E.m.push(put(S, 'moto', x + k * (slim ? 1.45 : 1.6), s, { role: 'rider', solid: true, script: 1, fx: 'ride', keep: k, lo: x + (k < 0 ? (slim ? -1.55 : -1.78) : 1.42), hi: x + (k < 0 ? (slim ? -1.4 : -1.46) : x ? 1.78 : 1.58), u, v0: u, lamp: 1 }).id); s -= range(S, 7, 15); }
    },
    tick(S, E, tt) {
      const l = E.m.map((i) => byID(S, i)).filter(Boolean); if (!l.length) return cancel(S); if (E.onset === null) { if (S.country === 'ph') for (const a of l) a.v0 = Math.max(a.v0, Math.min(S.ego.v + 4, 15)); /* the player has speeded up since */ if (gapBehind(S, l[0]) < 24) { live(S, E, ...l); E.t1 = tt; } else if (tt > 20) cancel(S); return; }
      if (l.some((a) => a.s < S.ego.s + 4) && tt - E.t1 < 12) E.calm = 0; // the last of them may still be coming
      if (!E.a && tt - E.t1 > 0.6) { const f = follow(S, 4, 1.2); E.a = 0; if (f && rnd(S) < 0.5) { E.a = scripted(f.a).id; f.a.force = -2.4; later(S, f.a, [2.4, free]); } } // slowing traffic makes moving over tempting
    },
  },
  {
    id: 'amber_stop', sit: 1, env: ['city'], stage: wantLeader, follow: 1, name: '绿灯变黄，前车突然停下',
    tip: '绿灯已经亮了很久或者开始闪，就松开油门，把脚放在刹车上。别指望前车会冲过去，它一停你也得停得下来。',
    arm(S, E) {
      const f = follow(S, 3.6, 1); if (!f || f.a.x < way(S).mid) return false; const hs = Math.ceil((f.a.s + 60) / CROSS) * CROSS, D = hs - 14.1 - f.a.s - f.a.l / 2; if (D > 135 || D < f.a.u * 4.4 || S.actors.some((a) => a.kind === 'signal' && a.s >= hs)) return false;
      E.a = scripted(f.a).id; E.fake = rnd(S) < 0.2; E.k = range(S, 3.9, 5.6) * Math.min(1, S.mu + 0.12); E.lag = range(S, 0.3, 0.6); E.g = put(S, 'signal', 0, hs, { fx: 'signal', st: 0, blink: 0, t0: Infinity, dur: 10, lines: [...way(S).lanes.map((q) => [q, 1]).reverse(), ...way(S).opp.map((q) => [q, -1])].map((at) => ({ at })) }).id;
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), g = byID(S, E.g); if (!a || !g) return cancel(S); const D = g.s - 14.1 - a.s - a.l / 2 - 1.1, need = (a.u * a.u) / (2 * Math.max(D, 0.3)), off = () => { g.t0 = -1e9; g.fx = undefined; g.st = g.blink = 0; };
      if (E.onset === null) {
        if (Math.abs(a.x - S.ego.x) > 1.9) { off(); return cancel(S); } if (E.fake && need > E.k * 0.6) { off(); return cancel(S); } g.blink = need > E.k * 0.52 && !E.fake ? 1 : 0; if (a.u < 6) { off(); return cancel(S); }
        if (need < E.k) return; g.t0 = S.t; E.t1 = tt; live(S, E, a); return;
      }
      if (tt - E.t1 < E.lag) return; if (a.script) { a.force = -need * 1.02; if (a.u < 0.4) { a.force = undefined; a.script = 0; } } if (g.st === 1) E.calm = Math.min(E.calm, 0.5);
    },
  },
  {
    id: 'bus_pull', sit: 1, env: ['city'], stage: wantLeader, name: '公交或载客车突然靠边、离站',
    tip: '路边有人招手，前面的出租车、小巴随时会一脚刹停靠边。公交车打左灯就是要出站，先减速让它，别从旁边抢。',
    arm(S, E) {
      const e = S.ego; if (e.v < 6 || Math.abs(e.x) > 0.8) return false; E.fake = rnd(S) < 0.22; const R = room(S, E), f = follow(S, 4, 1.2);
      if (f && (rnd(S) < 0.6 || ['taxi', 'mpv', 'bus'].includes(f.a.kind))) { // someone waving at the kerb
        const c = scripted(f.a), s = Math.max(c.s + c.u * 5.5, e.s + 85); if (Math.abs(s - Math.round(s / CROSS) * CROSS) < 32) { c.script = 0; return false; }
        E.c = c.id; c.force = 0; E.p = put(S, 'waver', way(S).verge - 0.15, s + 1.5, { h: -Math.PI / 2 }).id; E.k = range(S, 3.4, 5) * Math.min(1, S.mu + 0.15); E.dive = 1; later(S, c, [25, free]); return;
      }
      const b = S.actors.find((a) => a.role === 'parked' && a.kind === 'bus' && gapTo(S, a) > R + e.v * 2 && gapTo(S, a) < R + e.v * 2 + 70); if (!b) return false; if (f && f.gap > gapTo(S, b) - 5) return false;
      S.actors = S.actors.filter((a) => !(a.role === 'parked' && a.s > b.s && a.s < b.s + 24)); E.c = b.id; b.ind = 0;
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), e = S.ego; if (!c) return cancel(S); if (E.onset !== null) return;
      if (E.dive) {
        const p = byID(S, E.p); if (!p || Math.abs(c.x - e.x) > 2) { later(S, c, [0, free]); return cancel(S); } const D = p.s - 1 - c.s, need = (c.u * c.u) / (2 * Math.max(D, 0.5)); if (need < E.k) return; if (E.fake || slack(S, c) < 0.9) { later(S, c, [0, free]); return cancel(S); }
        const tight = S.actors.some((a) => a.role === 'parked' && Math.abs(a.s - p.s) < 11), to = way(S).park.x - (tight ? 1.95 : c.kind === 'bus' ? 0.25 : 0); c.force = -need; c.ind = rnd(S) < 0.5 ? 1 : 0; shift(c, to, 2.3); c.fx = 'kerb'; c.goT = S.t + c.u / need + range(S, 3.5, 5); c.todo = undefined; live(S, E, c); return;
      }
      const g = gapTo(S, c), R = room(S, E, 0.9); if (g < R + e.v * 1.7) c.ind = -1; if (g > R) return; if (E.fake || Math.abs(e.x) > 1.5) { return cancel(S); }
      Object.assign(c, { role: 'traffic', v0: 11, T: 1.3, u: 1.6, big: true, force: 1.15, script: 1, think: 5 }); shift(c, 0, 4.6); later(S, c, [5.5, free]); live(S, E, c);
    },
  },
  {
    id: 'bike_side', fits: (R) => R.width > 3.1, sit: 1, env: ['city'], stage: wantLeader, name: '刚超过的自行车又从右侧上来',
    tip: '刚超过的自行车并没有消失。前面一慢下来，它就会从右边追上来；减速、靠右之前先看右后视镜，再转头确认一眼。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 7 || Math.abs(e.x) > 0.8 || !f || f.a.role !== 'traffic' || f.head > 6 || f.a.lat) return false; const old = S.actors.find((a) => ['scooter', 'bicycle'].includes(a.kind) && !a.script && a.x > 1.2 && a.s > e.s - 12 && a.s < e.s + 60);
      if (old) E.b = old.id; else { if (S.actors.some((a) => a.x > 1 && a.x < 2.2 && a.s > e.s && a.s < e.s + 170 && a.role === 'rider')) return false; E.b = put(S, 'bicycle', way(S).rider + 0.05, e.s + 85, { role: 'rider', solid: true, u: 5 }).id; } const b = byID(S, E.b); b.script = 1; b.fx = 'ride'; b.v0 = range(S, 5.2, 6.4); b.keep = 1; b.lo = way(S).rider - 0.04; b.hi = way(S).rider + 0.16; E.fake = rnd(S) < 0.2; E.at = range(S, 3, 9);
    },
    tick(S, E, tt) {
      const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const back = e.s - b.s;
      if (E.onset === null) {
        if (Math.abs(e.x) > 1.6 || back > 26 || tt > 34) return cancel(S); if (back < E.at) { steady(S); return; } if (E.fake) return cancel(S); const f = follow(S, 6, 1.1); if (!f) return; const c = scripted(f.a); E.c = c.id; c.ind = -1; c.force = -S.mu * G * range(S, 0.3, 0.42);
        const k = c.u / -c.force; later(S, c, [k * 0.8, { force: -1.5 }, [-0.45, 1.6]], [k + 5, { force: 1.2, ind: 0 }, [0, 2]], [k + 7.5, free]); E.t1 = tt; live(S, E, c, b); return;
      }
      if (back > -4 && back < 25 && tt - E.t1 < 10) E.calm = Math.min(E.calm, 0.3); // not over until the bicycle has gone by
    },
  },
  {
    id: 'ambulance', fits: wide, env: ['city', 'hwy'], rear: 1, name: '救护车从后方赶来',
    tip: '听到警笛先看镜子，弄清它在哪条车道，再打灯让开。让之前看清旁边，不要急刹；别的车也会同时乱让，留意它们挤过来。',
    arm(S, E) {
      const e = S.ego, hw = S.env === 'hwy', ls = ENVS[S.env].lanes, y = laneOf(S, e.x); if (e.v < (hw ? 15 : 7) || Math.abs(e.x - y) > 0.8 || S.actors.some((a) => a.kind === 'ambulance' && a.s < e.s + 200)) return false; const i = ls.indexOf(y), o = [ls[i - 1], ls[i + 1]].filter((q) => q !== undefined); E.rear = 1; E.mode = rnd(S) < 0.6 ? 1 : 2; const x = E.mode === 1 ? y : pick(S, o), u = Math.max(hw ? 33 : 17, Math.min(e.v + (hw ? 12 : 8.5), hw ? 42 : 23)) * (S.mu < 0.7 ? 0.92 : 1), back = hw ? 175 : 140;
      drop(S, x, -back - 30, -6); E.a = add(S, { kind: 'ambulance', x, lane: x, s: e.s - back, u, v0: u, T: 0.75, role: 'traffic', script: 1, think: 9, siren: true, rt: 0.6 }).id; E.fake = E.mode === 2 && rnd(S) < 0.35;
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S); const g = gapBehind(S, a);
      if (!(tt < (E.nx || 0))) { E.nx = tt + 0.4; for (const b of S.actors) { if (!plain(b) || b.id === E.a || b.id === E.b || Math.abs(b.x - a.x) > 1.5 || b.s < a.s || b.s - a.s > 150 || b.plan !== undefined) continue; const q = freeSide(S, b, 5, 4); if (q !== undefined) { b.plan = q; b.planT = S.t + range(S, 0.3, 1.1); b.ind = Math.sign(q - b.x); } } } // the others make way
      if (E.onset === null) { if (g < Math.max(45, (a.u - e.v) * 6)) { live(S, E, a); E.t1 = tt; } else if (tt > 38) cancel(S); return; } const k = tt - E.t1;
      if (E.mode === 2 && !E.fake && !E.b && k > 0.8 && k < 7 && Math.abs(laneOf(S, e.x) - a.x) > 2) { const x = laneOf(S, e.x), b = S.actors.find((q) => plain(q) && !q.big && q.id !== E.a && Math.abs(q.x - a.x) < 1 && gapTo(S, q) > berth(S, q) && gapTo(S, q) < berth(S, q) + 26); if (b && laneFree(S, b, x, 6, 0) || b && gapTo(S, b) > berth(S, b)) { E.b = scripted(b).id; b.ind = Math.sign(x - b.x); b.force = -1; later(S, b, [0.8, { force: -1.5 }, [x, 1.7]], [2.8, free]); E.haz.push(b.id); } } // someone dodges into the player's lane
      const mineNow = Math.abs(e.x - a.x) < 1.95 && g > 0; a.horn = mineNow && g < 12 && k % 3 < 1; if (mineNow && g < 16) E.w = (E.w || 0) + 1; if (E.w > 260 && !a.lat && mineNow) { const q = freeSide(S, a, 4, 3); if (q !== undefined) { shift(a, q, 1.8); E.w = 0; } } // no way through: it goes round
      if (g > 0 && k < 14) E.calm = Math.min(E.calm, 0.5);
    },
  },
  // ---- streets with one lane each way (fits: street)
  {
    id: 'swing', fits: street, clear: 1, env: ['city'], stage: moveOn, name: '对向车绕开路边停车，压到你这边',
    tip: '对面路边停着车，来车多半会借你的道绕过去。提前松油门、往右让出半米，等它回到自己那边再走，不要抢着同时过。',
    arm(S, E) {
      const e = S.ego, R = way(S), f = leader(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 70) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; // whoever is close ahead would be in the other one's way
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + D - 25)); S.hold = { all: 1 }; const u = range(S, 8, 10.5), kind = rnd(S) < 0.35 ? 'truck' : pick(S, [SIZE.jeepney ? 'jeepney' : 'mpv', 'mpv', 'suv']), w = SIZE[kind][1];
      const b = add(S, { kind, x: R.minX + w / 2 + 0.05, lane: 99, s, h: Math.PI, hazard: rnd(S) < 0.6, role: 'static', fx: 'lorry' }); E.b = b.id; E.to = Math.max(R.mid, b.x + w / 2 + 1.25);
      E.a = add(S, { kind: pick(S, CARS), x: R.opp[0], lane: R.opp[0], s: s + 16 + u * ((D - 60) / e.v), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9, blind: b.id }).id;
    },
    tick(S, E, tt) {
      const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s - (c.l + b.l) / 2, go = (t = 1.4) => later(S, c, [t, { ...free, blind: undefined }]), off = () => { b.leave = S.t + 2; go(0); cancel(S); }; // off: the parked one drives on, the other just follows it
      if (E.onset === null) {
        if (g < 6) return off(); c.v0 = clamp((d - 6) / Math.max((g - 70) / Math.max(e.v, 3), 0.6), 3, 11); if (d > 7) return; const f = leader(S), T = (c.s - e.s - 5) / (e.v + 9);
        if (T < 2.8 || !inSight(S, c) || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) { c.force = c.u > 0 ? -5 : 0; if (T < 2.8 || g < 20) off(); return; }
        if (T > 6.5) { c.force = c.u > 2 ? -3 : 0; return; } c.force = c.u < 8 ? 1.6 : 0; shift(c, E.to, 1.5); c.fx = 'dodge'; c.by = b.id; live(S, E, c, b); return;
      }
      if (c.force !== undefined && (c.u > 9 || S.t - E.onset > 1.3)) c.force = undefined; if (c.fx && gapTo(S, c) > 0) E.calm = 0; // not over while it is still on this side
    },
  },
  {
    id: 'meet', fits: street, clear: 1, env: ['city'], stage: moveOn, name: '前面被停车占住，对面正好来车',
    tip: '障碍在你这边，就该你等。离它一个半车身停下，留出绕行的角度，等对面的车全过完、看清后面没有第二辆，再慢慢绕。',
    arm(S, E) {
      const e = S.ego, R = way(S), f = leader(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 60) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; emptied(S, 60); S.hold = { all: 1 };
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > s) && !(a.role === 'parked' && Math.abs(a.s - s) < 13)); const kind = pick(S, ['truck', SIZE.jeepney ? 'jeepney' : 'mpv', 'mpv']);
      E.b = add(S, { kind, x: R.edges[1] - 0.25, lane: 99, s, hazard: true, role: 'static', fx: 'lorry' }).id; const u = range(S, 7, 10); E.ids = [];
      for (let i = 0; i < 2; i++) E.ids.push(add(S, { kind: i ? pick(S, ['tricycle', 'scooter', ...CARS]) : pick(S, CARS), x: R.opp[0], lane: R.opp[0], s: s + 5 + u * (D / e.v) + i * range(S, 15, 24), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9 }).id); E.a = E.ids[0];
    },
    tick(S, E, tt) {
      const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s; if (d > 10 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 3) + 0.3, 1), 5, 11); roundIt(S, b);
      if (E.onset === null) { if (g < room(S, E, 1.2) && inSight(S, b)) { if (mine(S, b, 2.6)) live(S, E, b, c); else cancel(S); } return; } if (d > -8 && S.t - E.onset < 10.5) E.calm = Math.min(E.calm, 0.4);
    },
  },
  {
    id: 'trike_turn', fits: street, env: ['city'], name: '路边三轮车突然横着掉头',
    tip: '三轮车、摩托车很少打灯，车头往外一偏就是要出来。经过停着的三轮车先松油门、稍微离远一点，手放在喇叭上。',
    stage(S) { if (!parkedAt(S, 30, 300, (a) => a.kind === 'tricycle')) { const s = S.ego.s + seen(S) + 25; if (midblock(s) > 30 && !S.actors.some((a) => a.role === 'parked' && Math.abs(a.s - s) < 5.5)) add(S, { kind: 'tricycle', x: way(S).park.x, s, role: 'parked' }); } },
    arm(S, E) {
      if (S.ego.v < 5.5) return false; const R = room(S, E), c = parkedAt(S, R + S.ego.v, R + S.ego.v + 60, (a) => a.kind === 'tricycle' && midblock(a.s) > 22 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s < a.s + 5.2)); if (!c) return false; E.a = c.id; E.fake = rnd(S) < 0.2 && !S.tries.trike_turn; E.r = range(S, 2.5, 2.9); c.fx = undefined;
    },
    tick(S, E, tt) {
      const c = byID(S, E.a); if (!c) return cancel(S); const g = gapTo(S, c);
      if (E.onset === null) {
        if (g > room(S, E)) return; if (E.fake || !inSight(S, c) || S.actors.some((a) => a !== c && a.role === 'traffic' && Math.abs(a.s - c.s) < 9 + (dirOf(a) < 0 && a.s > c.s ? 12 : 0))) { if (E.fake || g < room(S, E) - 8 || !inSight(S, c)) cancel(S); return; }
        Object.assign(c, { role: 'crosser', u: 0.8, a: 1.3, r: E.r, fx: 'uturn' }); live(S, E, c); return;
      }
    },
  },
  {
    id: 'gap_ped', fits: street, env: ['city'], name: '停着的车之间走出行人',
    tip: '两辆停着的车之间随时会有人走出来。看车底下的脚、车顶上的头，靠近时先把速度降到 30 以下，离停车一侧留出一个车门的宽度。',
    arm(S, E) {
      if (S.ego.v < 5.5) return false; const R = way(S), u = range(S, 1.5, 2.6), wait = (R.verge - R.park.x + 0.9) / u, fast = R.limit * KMH, far = room(S, E) + Math.max(S.ego.v, fast * 0.9) * wait, c = parkedAt(S, far + 4, far + 60, (a) => a.l > 3.8 && midblock(a.s) > 22 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s - b.l / 2 < a.s + a.l / 2 + 1.4)); if (!c) return false;
      E.a = add(S, { kind: 'person', x: R.verge, lane: 99, s: c.s + c.l / 2 + 0.75, h: -Math.PI / 2, role: 'crosser' }).id; E.u = u; E.wait = wait; E.fake = rnd(S) < 0.25 && !S.tries.gap_ped;
    },
    tick(S, E) {
      const p = byID(S, E.a), edge = way(S).park.x - 0.9; if (!p) return cancel(S); if (!E.go) { if (gapTo(S, p) < room(S, E) + S.ego.v * E.wait + 1) { E.go = 1; p.u = E.u; E.x = S.ego.x; } return; }
      if (E.onset === null && p.x < edge) { if (E.fake || !inSight(S, p)) { p.u = 0; p.scared = true; later(S, p, [1.2, { scared: false, h: Math.PI / 2, u: 1.2 }], [1.2 + (way(S).verge - p.x) / 1.2, { u: 0 }]); return cancel(S); } /* has seen the car: waits, then goes back to the pavement */ live(S, E, p); } if (E.onset !== null) freeze(S, E, p, E.x + 0.25, 2);
    },
  },
  {
    id: 'street_dog', fits: street, env: ['city'], name: '路边的狗突然跑过街',
    tip: '街上的狗往往不止一只，也不怕车。看到狗在路边走动就先收油，直线刹车，不要为了躲它猛打方向撞上人或停着的车。',
    arm(S, E) {
      if (S.ego.v < 5.5) return false; const R = way(S), s = S.ego.s + range(S, 62, 85), near = S.actors.filter((a) => a.role === 'parked' && a.s > s - 8 && a.s - a.l / 2 < s + 1); if (midblock(s) < 16 || near.length && near.some((a) => a.s > s - 5)) return false;
      E.a = add(S, { kind: 'dog', x: R.verge, lane: 99, s, h: -0.3, u: 0.4, role: 'crosser' }).id; E.fake = rnd(S) < 0.25 && !S.tries.street_dog; E.u = range(S, 3, 5.5);
    },
    tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.onset === null) { if (d.x < way(S).verge - 0.5) d.u = 0; if (gapTo(S, d) > room(S, E)) return; if (E.fake || !inSight(S, d)) { d.h = 1.9; d.u = 1.5; return cancel(S); } d.h = -Math.PI / 2; d.u = E.u; E.x = S.ego.x; live(S, E, d); } else freeze(S, E, d, E.x + 0.2, 4); },
  },
  // ---- country
  {
    id: 'curve_line', env: ['rural'], name: '弯道上对向车压线过来',
    tip: '进弯之前就把速度降下来，靠自己这边走，不要贴着中线。对方压过来时先减速，再往右让半个车身，方向要稳。',
    arm(S, E) {
      const e = S.ego; if (e.v < 8) return false; const fog = S.look === 'fog', D = 330, sm = e.s + D * 0.47, k = Math.max(...[-30, 0, 30].map((q) => Math.abs(curve(S.env, S.country, sm + q)))), u = Math.min(range(S, 17, 21), right(S, sm - 20) * range(S, 1.05, 1.25)) * (fog ? 0.75 : 1); if (k < 1 / 380 || S.actors.some((a) => a.x < -2 && a.role !== 'works' && a.s > e.s + D - 40 && a.s < e.s + D + 60)) return false;
      S.hold = { x: way(S).opp[0] }; E.a = add(S, { kind: pick(S, ['sedan', 'suv', 'hatch', 'mpv']), x: way(S).opp[0], lane: way(S).opp[0], s: e.s + D, u, h: Math.PI, role: 'crosser' }).id; E.fake = rnd(S) < 0.22; E.to = way(S).mid + range(S, 0.2, 0.7) - (3.5 - way(S).width) * 0.9; E.back = rnd(S) < 0.4; E.T = range(S, 4.4, 5.5) * (fog ? 0.85 : 1); // in fog all of it happens nearer, where its lamps show
      E.wake = range(S, 4.4, 5.4); // when the other driver notices: too late for someone who just drives on, in time for someone who brakes; a car that has stopped right ahead is noticed anyway
    },
    tick(S, E) {
      const c = byID(S, E.a), e = S.ego; if (!c) return cancel(S); const g = gapTo(S, c), T = g / (e.v + c.u); if (E.onset === null && T < E.T + 2 && !E.w) { E.w = 1; c.wob = 0.28; } if (E.onset === null) { if (T > E.T || !inSight(S, c)) { if (T < 2.7) { c.wob = 0; Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); cancel(S); } return; } c.wob = 0; if (E.fake) { Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); return cancel(S); } shift(c, E.to, 1.8); live(S, E, c); return; }
      if (!E.done && !c.lat && (g < -c.l || (E.back && T < 1.1) || S.t - E.onset > E.wake || (e.v < 4 && T < 2.3))) { E.done = 1; shift(c, way(S).opp[0] + 0.1, 1.1); later(S, c, [1.2, { role: 'traffic', v0: c.u, T: 1.4 }]); }
    },
  },
  {
    id: 'slow_farm', clear: 1, env: ['rural'], stage: moveOn, name: '前面有慢吞吞的农用车',
    tip: '路上有泥、有慢行标志，前面多半有拖拉机。它只有二十来公里的时速，看起来不远，其实接近得很快。先降到它的速度，等视线好、对向没车再超。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 55) || S.actors.some((a) => a.kind === 'tractor')) return false; const m = blind(S, 0.15, 235, 370, shows(S, 1), 50); if (!m && rnd(S) < 0.985) return false; drop(S, 0, 140); S.hold = { x: 0 }; const u = range(S, 4.2, 6), D = m || 245; if (m) E.nap = reveal(S, e.s + m, 0); // behind the next bend; on a long straight stretch without one
      E.a = add(S, { kind: 'tractor', x: 0.15, lane: 0, s: e.s + D, u: m ? 0 : u, v0: u, T: 1.6, big: true, role: m ? 'static' : 'traffic', script: 1, think: 9, fx: 'aside', ax: way(S).maxX - 0.25 }).id; put(S, 'mud', 0.2, e.s + D - 40, {}); put(S, 'sign', way(S).maxX - 0.3, e.s + D - 75, { sign: 'farm' });
    },
    tick(S, E, tt) { const t = byID(S, E.a); if (!t) return cancel(S); wake(S, E, t); if (E.onset === null) { const f = leader(S), a = f && f.a.s < t.s ? f.a : t, cl = Math.max(0, S.ego.v - a.u); if (gapTo(S, a) < Math.max(cl * 3.4 + (cl * cl) / 14 + 8, 30) * (E.vary ??= range(S, 0.95, 1.3)) && inSight(S, a)) { if (cl > 2.5) live(S, E, ...(a === t ? [t] : [a, t])); else if (gapTo(S, t) < 25) cancel(S); } else if (tt > 45) cancel(S); } },
  },
  {
    id: 'bend_stop', fits: (R) => R.lanes.length === 1, clear: 1, env: ['rural', 'city'], stage: moveOn, name: '弯道后面停着车或慢车',
    tip: '弯后看不见的地方，就当那里停着一辆车。进弯前先减到看得见的距离内刹得住的速度，弯里只收油、不加速。',
    arm(S, E) {
      const e = S.ego, f = leader(S), slow = rnd(S) < 0.4, lit = rnd(S) < 0.5; if (e.v < 6 || (f && f.gap < 75)) return false; const d = blind(S, 0.4, 95, 290, shows(S, 1)); if (!d || (!emptied(S, 75) && slow)) return false; S.hold = { x: 0 };
      const cn = S.country === 'cn', kind = slow ? (cn && S.env === 'rural' && rnd(S) < 0.5 ? 'tractor' : 'tricycle') : pick(S, ['truck', 'tricycle', ...CARS.slice(0, 4)]), u = slow ? range(S, 2.2, 4) : 0;
      E.a = add(S, { kind, x: slow ? 0.15 : range(S, 0.2, 0.7), lane: slow ? 0 : 99, s: e.s + d, v0: u, T: 1.6, big: true, hazard: !slow && lit, role: 'static', script: slow ? 1 : 0, think: 9, fx: slow ? 'aside' : 'lorry', ax: way(S).shoulder ?? way(S).park.x }).id; E.slow = slow; E.D = reveal(S, e.s + d, 0); if (slow) E.nap = E.D;
    },
    tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); wake(S, E, a); if (!E.slow) roundIt(S, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < Math.min(shows(S, S.look !== 'fog' || a.hazard), E.D + 12) && inSight(S, a)) /* a glimpse from far across the bend does not count */ { if (mine(S, a, 2.4)) live(S, E, a); else cancel(S); } else if (tt > 45 || g < 0) cancel(S); },
  },
  {
    id: 'bend_walk', fits: (R) => R.lanes.length === 1 && !R.walk, clear: 1, env: ['rural'], stage: moveOn, name: '弯道后面有人在路上走',
    tip: '乡村路没有人行道，人就走在车道边上。弯前减速、靠自己车道中间走，看到人先减速再绕，对面有车就跟在后面等。',
    arm(S, E) {
      const e = S.ego, f = leader(S), R = way(S), x = R.edges[1] - range(S, 0.55, 0.95); if (e.v < 6 || (f && f.gap < 75)) return false; const d = blind(S, x, 95, 290, shows(S, 0)); if (!d || !emptied(S, 75)) return false; S.hold = { x: 0 }; E.D = reveal(S, e.s + d, x); const back = rnd(S) < 0.5, n = rnd(S) < 0.4 ? 2 : 1;
      for (let i = 0; i < n; i++) { const p = put(S, 'person', x + i * 0.62, e.s + d + (back ? -1 : 1) * 10 + i * 0.3, { role: 'crosser', solid: true, u: 1.25, v0: 1.25, h: back ? 0 : Math.PI, dark: S.look === 'night' && rnd(S) < 0.5, fx: back ? 'aside' : 'stroll', ax: R.shoulder + 0.2 + i * 0.6, rt: 0.8 }); if (!i) E.a = p.id; else E.p = p.id; }
    },
    tick(S, E, tt) { const a = byID(S, E.a), p = E.p && byID(S, E.p); if (!a) return cancel(S); until(S, E, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < Math.min(shows(S, 0), E.D + 25) && inSight(S, a)) { if (mine(S, a, 2.4)) live(S, E, a, ...(p ? [p] : [])); else cancel(S); } else if (tt > 45 || g < 0) cancel(S); },
  },
  {
    id: 'pothole_rural', clear: 1, env: ['rural'], stage: moveOn, name: '乡村路上的坑洼和塌陷',
    tip: '路面颜色突然变深、变花，或者别人都在绕着走，就先减速。看清对面没车再借道绕过去，对面有车就慢慢从坑边压过去。',
    arm(S, E) { const s = S.ego.s + inView(S, 215), k = pick(S, [1, -1]); if (holes(S, E, s, [[0.5 * k, 0, 1.25, 1.9], [-0.55 * k, 5.5, 0.95, 1.3], [0.75 * k, 10.5, 1.15, 1.6], [-0.9 * k, 14, 0.6, 0.8]], 12.5, 60) === false) return false; put(S, 'patch', 0.1, s + 7, { l: 22 }); const dim = !['day', 'overcast'].includes(S.look); if (dim || rnd(S) < 0.5) put(S, 'sign', way(S).maxX - 0.3, s - 55, { sign: 'bump' });
      if (dim) put(S, 'cones', 0.5 * k, s - 1.5, { list: [[0, 0], [-0.5 * k, 3.6]], down: {}, l: 6, fx: 'cones', one: 1 }); }, // somebody has stood a cone or two by it: in the dark or in fog nobody could make out the hole itself in time
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < Math.min(room(S, E, 1.05), 72 * near[S.look]) && inSight(S, a)) { if (mine(S, a, 2.3)) live(S, E, a, ...S.actors.filter((b) => b.kind === 'pothole' && b.s > a.s && b.s < a.s + 16 && b.w > 0.7)); else cancel(S); } },
  },
  {
    id: 'narrow', clear: 1, env: ['rural'], stage: moveOn, name: '路变窄，对面正好来车',
    tip: '前面被大车占住半边、对面又有车来，就在宽的地方停下让它先过。别抢着同时挤过去，也不要停得太近，留出绕行的角度。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 120)) return false; drop(S, 0, 115); S.hold = { all: 1 }; E.far = rnd(S) < 0.35; const D = inView(S, 235, 100), s = e.s + D, tp = D / e.v; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > s));
      const kind = pick(S, ['truck', 'flatbed']); E.b = add(S, { kind, x: E.far ? way(S).opp[0] - 0.85 : 0.95, lane: 99, s, h: E.far ? Math.PI : 0, hazard: true, role: 'static', fx: 'lorry' }).id; put(S, 'sign', E.far ? way(S).maxX - 0.3 : way(S).edges[1] + 0.85, s - (E.far ? 60 : 34), { sign: 'narrow' }); if (!E.far) put(S, 'triangle', 0.7, s - 45);
      const u = range(S, 14, 18); E.a = add(S, { kind: pick(S, CARS), x: way(S).opp[0], lane: way(S).opp[0], s: s + (E.far ? 30 : 5) + u * tp * (E.far ? 0.62 : 1), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9 }).id;
      if (E.far) byID(S, E.a).blind = E.b;
    },
    tick(S, E, tt) {
      const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s;
      if (!E.far) { // the player's side is blocked: the other car has the right of way
        if (d > 12 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 4) + 0.3, 1), 12, 19); if (E.onset === null) { if (g < Math.min(room(S, E, 1.15), S.look === 'fog' ? 65 : 999) && inSight(S, b)) { if (mine(S, b, 2.6)) live(S, E, b, c); else cancel(S); } return; }
        if (d > -8 && S.t - E.onset < 10.5) E.calm = Math.min(E.calm, 0.4); return;
      }
      if (E.onset === null) { c.v0 = d > 34 ? clamp((d - 26) / Math.max((g - 88) / Math.max(e.v, 4), 0.8), 10, 19) : 13; if (d > 30) return; if (c.s - e.s < 62 + e.v * 2.4 || g < 25 || !inSight(S, c)) { c.force = -5; later(S, c, [9, { ...free, blind: undefined }]); return cancel(S); } shift(c, way(S).mid + 0.6, 1.6); c.force = 1.2; live(S, E, c, b); return; } // it comes round the lorry on the player's side
      if (c.u > 17) c.force = 0; if (d < -8 && !E.back) { E.back = 1; shift(c, way(S).opp[0], 1.3); c.force = 0; later(S, c, [1.5, { ...free, blind: undefined }]); }
    },
  },
  {
    id: 'unlit', clear: 1, env: ['rural'], looks: ['night'], stage: moveOn, name: '夜里没开灯的摩托车或行人',
    tip: '夜里会车时灯光刺眼，对方灯前闪过的黑影可能是人或没开灯的车。会车前就减速，近光只照得到几十米，车速要和它配得上。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 8 || (f && f.gap < 130)) return false; drop(S, 0, 125); S.hold = { x: 0 }; const p = rnd(S) < 0.5, u = p ? 1.3 : range(S, 6, 8);
      E.a = put(S, p ? 'person' : 'moto', way(S).edges[1] - (p ? 0.7 : 1), e.s + (p ? 225 : 175), { role: 'crosser', solid: true, u, dark: true, lamp: 0, fx: 'aside', ax: way(S).shoulder + (p ? 0.3 : -0.8), rt: 0.8 }).id; if (p) put(S, 'bag', way(S).edges[1] - 0.7, e.s + 225, { fx: 'on', on: E.a, ds: 0, dx: pick(S, [-0.27, 0.27]) }); // dark clothes, but the shopping in one hand is pale and hangs where the dipped beam reaches
      if (!S.actors.some((a) => a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + 330 && a.s < e.s + 430)) add(S, { kind: pick(S, CARS), x: way(S).opp[0], lane: way(S).opp[0], s: e.s + 400, u: 16, v0: 16, T: 1.4, h: Math.PI, role: 'traffic', think: 9 }); // its headlights show the silhouette
    },
    tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null) { if (gapTo(S, a) < 55 * (E.vary ??= range(S, 0.9, 1.05)) && inSight(S, a)) { if (mine(S, a, 2.4)) live(S, E, a); else cancel(S); } else if (tt > 45) cancel(S); } },
  },
  {
    id: 'water_rock', clear: 1, env: ['rural', 'hwy'], stage(S) { if (S.env === 'rural') for (const a of S.actors) if (plain(a) && Math.abs(a.x - S.ego.x) < 2 && a.s > S.ego.s + 15 && a.s < S.ego.s + 260) coax(S, a, S.ego.v + 7); }, name: '积水或落石挡在路上',
    tip: '路面发亮、映出天空，就是积水。提前松油门，握直方向慢慢过，水里不要刹车打方向。看到落石标志就降速，石头后面可能还有。',
    arm(S, E) {
      const e = S.ego, f = leader(S), x = laneOf(S, e.x), hw = S.env === 'hwy', wet = S.look === 'rain' ? rnd(S) < 0.75 : S.look === 'overcast' ? rnd(S) < 0.4 : false; if (e.v < 9 || (f && f.gap < 60 && wet)) return false; const s = e.s + inView(S, 250), sx = way(S).maxX + (hw ? 0.7 : -0.3); if (S.actors.some((a) => ['water', 'rock'].includes(a.kind) && a.s > e.s)) return false; if (!wet && !openLane(S, x, 125)) return false; E.wet = wet;
      if (wet) { const l = range(S, 14, 22); E.a = put(S, 'water', x + 0.2, s, { l, fx: 'water' }).id; put(S, 'sign', sx, s - 75, { sign: 'water' }); if (hw) victim(S, E, x, s); else if (S.look === 'rain') put(S, 'cones', way(S).edges[1] - 0.25, s - l / 2 - 2, { list: [[0, 0], [-0.1, 4]], down: {}, l: 6, fx: 'cones', one: 1 }); return; } // in the rain the whole road shines: a car that slid off it, or cones at its edge, show where the deep water is
      S.hold = { x }; const k = hw ? range(S, -0.5, 0.6) : range(S, -0.7, 0.1); // on a narrow road there is room to pass on the right
      E.a = put(S, 'rock', x + k, s, { solid: true, role: 'debris', size: 1 }).id; put(S, 'rock', x + k + 1.35, s + 2.2, { solid: true, role: 'debris', size: 0.6, l: 0.55, w: 0.55 }); put(S, 'rubble', x + 1.5, s + 1, {}); put(S, 'sign', sx, s - 80, { sign: 'rocks' }); victim(S, E, x, s);
    },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E, 1.1), (E.wet ? (S.look === 'rain' ? 50 : 75) : 115 * near[S.look]))) && inSight(S, a)) { if (mine(S, a, 2.5)) live(S, E, a); else cancel(S); } },
  },
];

// Holes in the lane the player is in. list: [metres right of the lane centre, metres further on, width, length]
function holes(S, E, s, list, max, clear = 26) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 7 || Math.abs(e.x - x) > 0.8 || (f && f.gap < clear) || S.actors.some((a) => a.kind === 'pothole' && a.s > e.s)) return false;
  list.forEach(([dx, ds, w, l], i) => { const a = put(S, 'pothole', x + dx, s + ds, { w, l, max, fx: 'hole', wet: S.look === 'rain' }); if (!i) E.a = a.id; });
}
