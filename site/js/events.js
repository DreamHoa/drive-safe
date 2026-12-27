// Every kind of sudden danger. Each one happens the way it does in real life:
//  - it is fixed to the road, so slowing down really does buy time;
//  - something can be seen beforehand by a driver who is looking;
//  - sometimes the warning sign appears and nothing follows (E.fake).
// arm(S, E): set it up from the traffic that is there now, return false if it does not fit.
// tick(S, E, tt): tt counts from arming. live(S, E, actor) marks the moment the danger is visible.
import { G, KMH, EGO } from './ego.js';
import { sight } from './road.js';
import { ENVS, rushing, CROSS, carKind, fastKind, add, byID, gapTo, gapBehind, shift, laneOf, dirOf, ahead, leader, chaser, laneFree, freeSide, me, seen, rnd, range, pick, clamp } from './traffic.js';
import { MORE, victim, inView, inSight } from './events-more.js'; // circular: use victim only inside functions

export function live(S, E, ...as) {
  if (E.onset !== null) return; E.onset = S.t; E.haz.push(...as.filter(Boolean).map((a) => a.id)); S.used[E.id] = (S.used[E.id] || 0) + 1; S.waitT = null;
  const f = as[0], back = f && E.rear, g = f ? (back ? gapBehind(S, f) : gapTo(S, f)) : null;
  Object.assign(E, { v0: S.ego.v, gap0: g, rel0: f ? (back ? f.u - S.ego.v : S.ego.v - f.u * Math.cos(f.h)) : null, preBrk: S.inp.brk > 0.1, preSt: Math.sign(S.inp.steer), dist0: S.dist });
}
export function cancel(S) {
  const E = S.ev; if (E) for (const a of S.actors) {
    if (![E.a, E.b].includes(a.id)) continue;
    if (a.role === 'traffic' && E.onset === null) { a.script = 0; a.force = undefined; a.wob = 0; a.blind = undefined; if (!a.lat) a.ind = 0; }
    if (a.role === 'static' || a.role === 'debris') a.leave = S.t + 0.5;
  }
  S.ev = null; S.hold = null; S.next = Math.max(S.next, S.t + 1.5);
}

// Room a careful driver at the usual speed for this road needs: 1.4 s to react plus a full stop on a dry road.
// It does not depend on how fast the player is going.
const room = (S, E, k = 1) => { const v = ENVS[S.env].limit * KMH; E.vary ??= range(S, 0.96, 1.35); return (v * 1.4 + (v * v) / (2 * 0.95 * G) + 3) * k * E.vary; };
// Seconds the player has left before a full brake is no longer enough, if this vehicle brakes flat out now.
const slack = (S, a, dec = 1) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b * dec) - (v * v) / (2 * b)) / v; };
// How far ahead a roadside danger is set up; country roads are slower, so nearer.
const out = (S) => inView(S, S.env === 'rural' ? 160 : 205); // where it shows in time, not just behind a bend
const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; return a; };
const fake = (S, E, p) => rnd(S) < p && !S.tries[E.id]; // only the warning sign, nothing follows; never twice running for the same kind
const onRoad = (S) => S.ego.v > 6;
const way = (S) => ENVS[S.env]; // positions across this country's road
const midblock = (s) => Math.abs(s - Math.round(s / CROSS) * CROSS) > 30;
const town = (S) => Math.min(1, ENVS[S.env].limit / 60); // narrow streets where everybody does 30 count as moving at lower speeds
// Someone the player is following. Never sprung on a driver who is still closing in and could not stop in time.
const follow = (S, max, min = 0.9) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 * town(S) || f.a.u < 6 * town(S) || f.head > max) return null; return slack(S, f.a) > min || (f.rel < 2 && f.gap > 3) ? f : null; };
// Nobody stays in this lane between the player and `to` metres ahead: drivers further on saw the thing first and
// have moved over; whatever is still only a dot may simply go. False if someone cannot get out of the way.
function clearLane(S, x, to, keep) {
  const e = S.ego, inIt = S.actors.filter((a) => a !== keep && a.role === 'traffic' && dirOf(a) > 0 && a.s > e.s && a.s < e.s + to && (Math.abs(a.x - x) < 2 || (a.lat && Math.abs(a.lat.x1 - x) < 2))), gone = new Set();
  for (const a of inIt.sort((p, q) => q.s - p.s)) {
    if (a.script) return false; if (a.s - e.s > seen(S)) { gone.add(a); continue; }
    if (a.lat && Math.abs(a.lat.x1 - x) > 2) continue; if (a.lat || (!keep && gapTo(S, a) < 12)) return false;
    const y = freeSide(S, a, 8, 5); if (y === undefined) return false; a.plan = undefined; a.ind = Math.sign(y - a.x); shift(a, y, range(S, 2.1, 2.9));
  }
  S.actors = S.actors.filter((a) => !gone.has(a)); return true;
}
// The car in front has seen the thing on the road and swerves round it at the last moment, over the shoulder.
function swerver(S, E, h) { const f = leader(S); if (!f || f.gap > 105) return; E.d = scripted(f.a).id; f.a.blind = h.id; }
function swerve(S, E, h) {
  const a = E.d && byID(S, E.d); if (!a) return; const g = h.s - a.s - a.l / 2;
  if (!E.out && g < Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.5 + 4)) { E.out = 1; shift(a, way(S).shoulder - 0.35, 1.2); if (E.onset === null) live(S, E, h); }
  if (E.out && !E.in && g < -a.l - 5) { E.in = 1; shift(a, 0, 1.8); a.script = 0; a.blind = undefined; }
}
// ---- setting the scene beforehand (stage): ordinary traffic, moved so that a danger will fit in
const own = (a) => (a.ease ? a.v1 : a.vk ?? a.v0); // the speed this driver likes when nobody is holding them up
const ease = (S, a, v, t = 15) => { if (a.vk !== undefined) return; if (!a.ease) a.v1 = a.v0; a.v0 = Math.max(v, 6); a.ease = S.t + t; };
const free = (a) => a.role === 'traffic' && !a.script && !a.lat && a.plan === undefined && dirOf(a) > 0;
const merge = (S, a, x) => { a.plan = x; a.planT = S.t + 1.1; a.ind = Math.sign(x - a.x); };
const nearest = (S, ok) => { let b = null; for (const a of S.actors) if (a.s > S.ego.s && (!b || a.s < b.s) && ok(a)) b = a; return b; };
// Someone to follow: a car alongside merges in front, or one further on dawdles until the player has caught up.
function wantLeader(S) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 8 * town(S) || Math.abs(e.x - x) > 1) return f;
  if (f && f.a.role === 'traffic' && f.head < 2.8) { if (free(f.a) && !f.a.big && f.a.v0 < S.cruise) ease(S, f.a, S.cruise + 0.3); return f; }
  const c = nearest(S, (a) => free(a) && !a.big && Math.abs(a.x - x) > 2.6 && Math.abs(a.x - x) < 4.4 && gapTo(S, a) > 6 + e.v * 0.5);
  if (c && gapTo(S, c) < e.v * 2.6) { ease(S, c, S.cruise + 0.3, 25); if (c.u > e.v - 2.5 && laneFree(S, c, x, 10, 6 + e.v * 0.4)) merge(S, c, x); }
  else for (const a of [c, f && f.a]) if (a && free(a) && gapTo(S, a) < 230) ease(S, a, Math.max(S.cruise - 6, own(a) * 0.72), 3);
  return null;
}
// Whoever is right beside this car drops back a little, so that it could change lanes.
const roomBeside = (S, a) => { if (freeSide(S, a) === undefined) for (const b of S.actors) if (free(b) && Math.abs(b.x - a.x) > 2 && Math.abs(b.x - a.x) < 4.4 && b.s < a.s + 14 && b.s > a.s - 24) ease(S, b, Math.max(S.cruise - 5, own(b) * 0.7), 2); };
// A lorry to come up to, in the next lane or in this one.
function wantTruck(S, flat, beside) {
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
function startle(S, E, a, x, speed) {
  const past = a.h < 0 ? a.x < x : a.x > x;
  if (!E.froze && past) { E.froze = S.t; a.u = 0; a.scared = true; }
  const k = S.t - E.froze; if (E.froze && a.scared && k > 1.3 && (S.ego.v < 3 || gapTo(S, a) < -EGO.l - 3 || gapTo(S, a) / S.ego.v > 4.5)) { a.u = speed; a.scared = false; }
}
// Distance at which slowing to someone's speed is still possible for a driver who takes 1.4 s to react.
const near = (S, cl) => { const c = Math.max(cl, 0); return 2 + c * 1.5 + (c * c) / (2 * S.mu * G * 0.7); };
// Is there a lane next to the player that is empty now and that nobody will reach within five seconds?
const escape = (S) => ENVS[S.env].lanes.some((x) => Math.abs(x - S.ego.x) > 2 && Math.abs(x - S.ego.x) < 5.5 && laneFree(S, me(S), x, 8, 8) && !S.actors.some((a) => a.role === 'traffic' && Math.abs(a.x - x) < 1.9 && a.s < S.ego.s && gapBehind(S, a) < (a.u - S.ego.v) * 5));
const inLane = (S, a) => Math.abs(S.ego.x - a.x) < 1.9;

export const EVENTS = [
  {
    id: 'lead_brake', sit: 1, env: ['hwy', 'city', 'rural'], follow: 1, name: '跟车时前车突然急刹',
    tip: '刹车灯一亮就松油门、踩刹车，同时看一眼后视镜：后面的车跟得近，就别刹得比需要的更狠。平时隔开 3 秒的车程，雨天再加长。',
    stage: wantLeader,
    arm(S, E) { const f = follow(S, 3); if (!f) return false; const a = scripted(f.a); E.a = a.id; E.fake = fake(S, E, 0.18); E.cue = rnd(S) < 0.6 ? range(S, 0.7, 1.8) : 0; E.hard = range(S, 0.68, 1); E.full = rnd(S) < 0.25; },
    tick(S, E, tt) {
      const a = byID(S, E.a); if (!a) return cancel(S);
      if (E.onset === null) { // first a touch of the brakes, then the real thing
        if (tt < E.cue || (E.fake && tt < 1.2)) { a.force = tt < 0.35 ? -1.6 : 0; return; } if (E.fake) return cancel(S);
        a.force = -Math.min(9.2, S.mu * G * 0.96) * E.hard; E.t1 = tt; live(S, E, a);
      } else if (E.full ? tt - E.t1 > 4.2 : a.u < E.v0 * 0.42) { a.force = undefined; a.script = 0; }
    },
  },
  {
    id: 'cutout_brake', fits: (R) => R.lanes.length > 1, sit: 1, env: ['hwy', 'city'], follow: 1, name: '前车突然变道，前前车正在急刹',
    tip: '前车突然变道，往往是它看到了你看不到的危险。看见它猛打方向，先刹车，不要等看清了再动。',
    stage(S) { const f = wantLeader(S), n = f && ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && free(n.a) && n.g > 75) ease(S, n.a, Math.max(S.cruise - 6, own(n.a) * 0.65), 3);
      if (f) roomBeside(S, f.a); },
    arm(S, E) {
      const f = follow(S, 3); if (!f) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (!n || n.a.role !== 'traffic' || n.a.script || n.g > 135 || slack(S, n.a) < 1.4) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
      E.a = scripted(f.a).id; E.b = scripted(n.a).id; E.x = x; E.lo = rnd(S) < 0.6 ? n.a.u * range(S, 0.2, 0.4) : -1; f.a.blind = n.a.id; n.a.force = -Math.min(9, S.mu * G * 0.96);
    },
    tick(S, E) {
      const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S);
      if (E.onset === null) { const g = b.s - a.s - (a.l + b.l) / 2, c = a.u - b.u, m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s) return cancel(S); a.force = 0; // someone moved in between: nothing hidden any more
        if (slack(S, b) < 1.25 || g / Math.max(c, 0.1) < 0.95 || g < 8) { a.force = undefined; shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.1); a.sharp = 1; if (inLane(S, a) && gapTo(S, a) < S.ego.v * 3.2) live(S, E, b); else cancel(S); } }
      if (b.force < 0 && b.u < E.lo) b.force = 0; if (E.onset !== null && b.force === 0 && S.t - E.onset > 2.5) { b.force = undefined; b.script = 0; }
    },
  },
  {
    id: 'cutout_static', sit: 1, env: ['hwy'], follow: 1, name: '前车突然变道，露出停着的故障车',
    tip: '跟车时前方是盲区。跟得近，露出故障车时已经来不及刹停，只能靠事先留出的车距。旁边确认没车，才能打方向绕开。',
    stage(S) { const f = wantLeader(S); if (f && f.a.role === 'traffic') roomBeside(S, f.a); },
    arm(S, E) {
      const f = follow(S, 3); if (!f || f.a.u < 16) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
      const D = Math.max(seen(S) + 10, gapTo(S, f.a) + 140); if (!clearLane(S, laneOf(S, f.a.x), D + 20, f.a)) return false; scripted(f.a);
      const o = add(S, { kind: carKind(S), x: f.a.x, lane: f.a.x, s: S.ego.s + D, hazard: true, role: 'static' }); f.a.blind = o.id; E.a = f.a.id; E.b = o.id; E.x = x; S.hold = { x: f.a.lane };
    },
    tick(S, E) {
      const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S); if (E.onset !== null) return;
      const m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s && m.v < a.u - 3 && !(m.a.lat && Math.abs(m.a.lat.x1 - a.x) > 2)) return cancel(S);
      const g = b.s - a.s - (a.l + b.l) / 2, need = Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.05); if (g < Math.min(need, a.u * 2.6)) { shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.1); a.blind = b.id; if (inLane(S, b) && gapTo(S, a) < S.ego.v * 3.4) live(S, E, b); else cancel(S); }
    },
  },
  {
    id: 'cut_in', fits: (R) => R.lanes.length > 1, sit: 1, env: ['hwy', 'city'], name: '旁车突然加塞',
    tip: '你比旁边车道快很多时，它随时可能被前面的慢车逼过来。超车前先收油，看它的转向灯和车头有没有往你这边偏。',
    stage(S) { const c = nearest(S, (a) => free(a) && Math.abs(a.x - S.ego.x) > 2.6 && Math.abs(a.x - S.ego.x) < 4.4 && gapTo(S, a) > 12); if (c && gapTo(S, c) < 160) ease(S, c, Math.max(S.cruise - 4, own(c) * 0.7), 3); },
    arm(S, E) {
      if (!onRoad(S)) return false; const v = S.ego.v, b = S.mu * G * 0.75;
      // room to answer it: a second of closing, plus slowing to its speed, plus a little
      const c = S.actors.find((a) => { if (a.role !== 'traffic' || a.script || a.lat || dirOf(a) < 0 || a.u < 5) return false; const dx = Math.abs(a.x - S.ego.x); if (dx < 2.6 || dx > 4.4) return false; const g = gapTo(S, a), cl = Math.max(0, v - a.u); return g > 3 + cl * 2.5 + (cl * cl) / (2 * b) && g < 20 + cl * 4.5 + (cl * cl) / (2 * b); });
      if (!c) return false; const f = leader(S); if (f && f.gap < gapTo(S, c) + c.l + 4) return false; scripted(c); E.a = c.id; E.cue = range(S, 0.7, 1.4); E.lamp = rnd(S) < 0.6; E.fake = fake(S, E, 0.18); E.soft = rnd(S) < 0.4; c.ind = E.lamp ? Math.sign(S.ego.x - c.x) : 0; c.force = 0;
    },
    tick(S, E, tt) {
      const c = byID(S, E.a); if (!c) return cancel(S);
      if (E.onset === null) { // it edges towards the line first
        c.wob = 0.3; if (S.inp.horn) E.fake = true; if (tt < E.cue) return; c.wob = 0; const g = gapTo(S, c), cl = Math.max(0, S.ego.v - c.u); if (E.fake || g < 2 + cl * 1.3 + (cl * cl) / (2 * S.mu * G * 0.75)) return cancel(S);
        shift(c, laneOf(S, S.ego.x), range(S, 1.4, 2.1)); E.t1 = tt; live(S, E, c);
      } else { const k = tt - E.t1; if (k < 2.2) c.force = k > 0.8 && !E.soft ? -3 : 0; else if (c.script) { c.force = undefined; c.script = 0; c.ind = 0; } }
    },
  },
  {
    // it starts to lean over while there is still room to fall back behind it
    id: 'truck_drift', sit: 1, env: ['hwy'], name: '超车时大货车压过来',
    tip: '货车侧面盲区很大，司机很可能看不到你。不要和货车并排行驶；它一晃就先减速退出，或者快速超过去。',
    stage: (S) => wantTruck(S, false, true),
    arm(S, E) {
      if (!onRoad(S)) return false; const c = S.actors.find((a) => { if (!a.big || a.script || a.lat || a.role !== 'traffic') return false; const dx = Math.abs(a.x - S.ego.x), cl = S.ego.v - a.u, g = gapTo(S, a); return dx > 2.6 && dx < 4.4 && cl > 1 && g > near(S, cl) + cl && g < near(S, cl) + 12 + cl * 3.5; });
      if (!c) return false; scripted(c); E.a = c.id; E.x = c.x; c.force = 0; c.wob = 0.32; E.fake = fake(S, E, 0.18); E.cue = range(S, 0.8, 1.4);
    },
    tick(S, E, tt) {
      const c = byID(S, E.a); if (!c) return cancel(S);
      if (E.onset === null) { const cl = S.ego.v - c.u, g = gapTo(S, c); if (tt < E.cue || g > near(S, cl) + cl * 0.6 + 4) { if (tt > 9) cancel(S); return; } c.wob = 0; if (E.fake || g < near(S, cl)) return cancel(S); const w = E.x; shift(c, S.ego.x + Math.sign(c.x - S.ego.x) * 0.95, range(S, 2.4, 3)); c.lane = w; E.t1 = tt; live(S, E, c); return; }
      const k = tt - E.t1; if ((k > 3.4 || (S.inp.horn && k > 0.4)) && !E.back) { E.back = 1; shift(c, E.x, 2.2); } if (k > 5.7 && c.script) { c.force = undefined; c.script = 0; }
    },
  },
  {
    id: 'cargo', sit: 1, env: ['hwy', 'rural'], name: '前方货车掉落货物',
    tip: '跟在装货的车后面，至少保持平时两倍的车距，能不跟就尽快超过去。遇到掉落物以直线重刹为主。',
    stage: (S) => wantTruck(S, true),
    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const g = gapTo(S, a); return a.kind === 'flatbed' && dirOf(a) > 0 && a.role === 'traffic' && !a.script && Math.abs(a.x - S.ego.x) < 4.2 && g > 14 + S.ego.v * 0.6 + Math.max(0, S.ego.v - a.u) * 1.2 + (S.ego.v ** 2 / (2 * G)) * (1 / S.mu - 1.05) && g < Math.min(S.ego.v * 3.2, 95); }); if (!c) return false; E.a = scripted(c).id; E.to = laneOf(S, S.ego.x); c.wob = 0.28; E.cue = range(S, 0.8, 1.6); },
    tick(S, E, tt) {
      const t = byID(S, E.a); if (!t) return E.onset === null ? cancel(S) : undefined;
      if (E.onset === null) { if (tt < E.cue) return; t.wob = 0; E.t1 = tt; live(S, E); }
      const k = tt - E.t1; for (let i = 0; i < 4; i++) if (k > i * 0.2 && !E['b' + i]) { E['b' + i] = 1; const b = add(S, { kind: 'box', x: t.x + [0.1, -0.5, 0.5, -0.1][i] * (S.env === 'rural' ? 0.7 : 1), lane: 99, s: t.s - t.l / 2 - 0.5, y: 1.7, u: t.u - 1, slide: 5.5, spin: 1, role: 'debris', vx: (E.to - t.x) / 0.9 + (S.env === 'rural' ? [0, -0.5, 0.15, -0.1] : [0.1, -0.5, 0.5, 0.2])[i] }); E.haz.push(b.id); if (E.gap0 === null) E.gap0 = gapTo(S, b); }
      if (k > 3) t.script = 0;
    },
  },
  {
    id: 'debris', clear: 1, env: ['hwy', 'rural'], name: '路面突然出现遗撒物',
    tip: '夜里近光灯只能照亮几十米，车速要降到“灯光照到的距离内刹得住”。发现异物先重刹，确认旁边没车再绕。',
    arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: 'tyre', x: x + 0.3, lane: x, s: S.ego.s + out(S), role: 'debris' }); add(S, { kind: 'plank', x: x - 0.4, lane: x, s: a.s + 1.6, role: 'debris', pal: a.id }); E.a = a.id; S.hold = { x }; victim(S, E, x, a.s); if (S.env === 'rural') swerver(S, E, a); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E), { night: 60, fog: 52, rain: 90, dusk: 110 }[S.look] ?? 150)) && inSight(S, a)) { if (inLane(S, a)) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'stopped', clear: 1, env: ['hwy', 'rural'], looks: ['fog', 'night', 'rain'], name: '看不清的前方停着一辆车',
    tip: '能见度低于 100 米时，法规要求车速不超过 40 km/h、车距至少 50 米。看得见多远，就只能开多快。',
    arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: carKind(S), x, lane: x, s: S.ego.s + out(S), h: range(S, -0.25, 0.25) * (S.env === 'rural' ? 0.3 : 1), role: 'static', hazard: rnd(S) < 0.5 }); E.a = a.id; S.hold = { x }; if (S.env === 'rural') swerver(S, E, a); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a); if (E.onset === null && gapTo(S, a) < { fog: a.hazard ? 80 : 60, night: 110, rain: 120 }[S.look] && inSight(S, a)) { if (Math.abs(S.ego.x - a.x) < 2) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'jam', clear: 1, env: ['hwy'], name: '前方突然堵死',
    tip: '高速上最危险的就是车流尾部。看到前面成片的刹车灯，马上减速并打开双闪，同时盯住后视镜，提醒后车。',
    arm(S, E) {
      if (S.ego.v < 15) return false; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && a.s > S.ego.s + 270)); S.hold = { all: 1 }; E.ids = [];
      for (const x of ENVS.hwy.lanes) { let s = S.ego.s + 368 + range(S, 0, 14); const u = range(S, 2, 5); for (let i = 0; i < 2; i++) { const a = add(S, { kind: x > 0 && rnd(S) < 0.5 ? 'truck' : carKind(S), x, lane: x, s, u, v0: 31, T: 1.2, role: 'traffic', force: 0, brake: true, script: 1, hazard: i === 0 && rnd(S) < 0.5, think: 1 }); E.ids.push(a.id); a.s += a.l / 2; s = a.s + a.l / 2 + range(S, 2.8, 6); } }
    },
    tick(S, E, tt) {
      const as = E.ids.map((i) => byID(S, i)).filter(Boolean), f = leader(S), mine = f && (as.includes(f.a) || f.a.a < -2.2) ? f.a : null; for (const a of as) if (a.force === 0) a.brake = true;
      if (E.onset === null) { if (mine && (gapTo(S, mine) < room(S, E, 1.2) || (!as.includes(mine) && mine.u < S.ego.v - 3))) live(S, E, mine); else if (tt > 40) { go(); cancel(S); } } else if (S.t - E.onset > 3.2 || S.ego.v < 12) go();
      function go() { for (const a of as) { a.force = undefined; a.script = 0; a.hazard = false; } }
    },
  },
  {
    id: 'dog', clear: 1, env: ['hwy', 'rural'], name: '动物窜上公路',
    tip: '看到路边有动物就先收油。它冲出来时握稳方向、直线减速，不要猛打方向。车速高时，躲避失控往往更危险。',
    arm(S, E) { if (!onRoad(S)) return false; E.a = add(S, { kind: 'dog', x: way(S).verge + (S.env === 'hwy' ? 0 : 0.3), lane: 99, s: S.ego.s + out(S), h: -0.4, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
    tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.onset === null) { if (gapTo(S, d) < room(S, E, 0.95)) { if (E.fake) { d.h = 1.9; d.u = 3; return cancel(S); } d.h = -Math.PI / 2; d.u = range(S, 6.5, 9); E.x = S.ego.x; live(S, E, d); } } else startle(S, E, d, E.x + 0.2, 6); },
  },
  {
    id: 'runner', clear: 1, env: ['hwy', 'rural'], name: '行人突然横穿公路',
    tip: '看到路边有人、有停着的车，就先收油，尽量让出靠边的车道。夜里穿深色衣服的人，往往几十米内才看得见。',
    arm(S, E) {
      if (!onRoad(S)) return false; const s = S.ego.s + out(S), hw = S.env === 'hwy'; E.fake = fake(S, E, 0.3);
      if (hw) E.c = add(S, { kind: carKind(S), x: way(S).shoulder - 0.1, lane: 99, s: s - 5, hazard: true, role: 'shoulder' }).id; // a breakdown on the hard shoulder with someone standing by it
      E.a = add(S, { kind: 'person', x: hw ? way(S).shoulder - 0.7 : way(S).verge - 0.2, lane: 99, s, h: -Math.PI / 2, dark: S.look === 'night' || rnd(S) < 0.4, role: 'crosser' }).id; E.u = range(S, 2.8, 4.4);
    },
    tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.onset === null) { if (gapTo(S, d) < room(S, E, 1.05)) { if (E.fake) return cancel(S); d.u = E.u; E.x = S.ego.x; live(S, E, d); } } else startle(S, E, d, E.x + 0.3, 4); },
  },
  {
    id: 'wrong_way', clear: 1, env: ['hwy'], name: '有车逆行迎面冲来',
    tip: '远处的车灯不动、越来越大，就是冲你来的。边减速边让到旁边没车的车道。双方速度相加，120 对 80 就等于每秒接近 55 米。',
    arm(S, E) { const x = laneOf(S, S.ego.x); if (S.ego.v < 15 || !clearLane(S, x, 480)) return false; const a = add(S, { kind: fastKind(S), x, lane: x, s: S.ego.s + 430, u: 21, h: Math.PI, role: 'crosser' }); E.a = a.id; S.hold = { x }; },
    tick(S, E) {
      const a = byID(S, E.a); if (!a) return cancel(S); const g = gapTo(S, a), T = g / (S.ego.v + a.u); a.flash = T < 5;
      if (E.onset === null && T < 3.6) { if (inLane(S, a)) live(S, E, a); else { a.ghost = 1; return cancel(S); } }
      if (E.onset !== null) { a.ghost = 1; const l = ENVS.hwy.lanes, i = l.indexOf(laneOf(S, S.ego.x)); if (T < 2 && !a.lat && inLane(S, a) && ![i - 1, i + 1].some((q) => l[q] !== undefined && laneFree(S, me(S), l[q], 4, 2))) shift(a, way(S).shoulder, 1.6); } // nowhere to go: the other driver takes the shoulder
    },
  },
  {
    id: 'rush', sit: 1, env: ['hwy'], rear: 1, name: '后方快车高速冲上来',
    tip: '每隔几秒扫一眼后视镜。后面的车灯迅速变大，就先看右侧，有空位马上让开；没有空位就稳住车速和方向，不要急刹。',
    arm(S, E) {
      const e = S.ego; if (e.v < 14 || e.v > 160 * KMH) return false; const x = laneOf(S, e.x), wet = S.look === 'fog' ? 0.72 : S.look === 'rain' ? 0.88 : 1;
      if (Math.abs(e.x - x) > 0.8) return false; const u = Math.max(e.v + 9, Math.min(range(S, ...rushing()) * KMH * wet, e.v + 21));
      // someone quick is already on the way up? then it is that car; otherwise a new one comes into view, and those in between let it by
      const o = { u, v0: u, T: 0.8, close: true, script: 1, force: 0, rush: 1, think: 9, pace: 0 }, far = Math.max(165, (u - e.v) * 9), c = S.actors.find((q) => free(q) && q.u > e.v + 9 && Math.abs(q.x - x) < 1.9 && gapBehind(S, q) > 90 && gapBehind(S, q) < 260), back = c ? gapBehind(S, c) : far + 30;
      const mid = S.actors.filter((q) => q !== c && q.role === 'traffic' && dirOf(q) > 0 && Math.abs(q.x - x) < 2 && gapBehind(S, q) > -3 && gapBehind(S, q) < back); if (mid.some((q) => q.script || q.lat)) return false;
      for (const q of mid) { const y = freeSide(S, q, 8, 5); if (y === undefined) return false; q.plan = undefined; q.ind = Math.sign(y - q.x); shift(q, y, range(S, 2.2, 3)); }
      const a = c ? Object.assign(c, o, { u: c.u, plan: undefined, ind: 0 }) : add(S, { kind: fastKind(S), x, lane: x, s: e.s - far, role: 'traffic', ...o }); S.actors = S.actors.filter((q) => q === a || !(q.role === 'traffic' && !q.lat && Math.abs(q.x - x) < 2 && q.s < a.s + 30 && q.s > a.s - 60)); E.a = a.id; E.rear = 1; E.do = pick(S, ['dodge', 'dodge', 'brake', 'blind', 'blind']);
    },
    tick(S, E) {
      const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S); const g = gapBehind(S, a), cl = a.u - e.v, T = cl > 0.5 ? g / cl : 99, mine = Math.abs(e.x - a.x) < 1.95;
      if (E.onset === null) { if (T < 6.5) live(S, E, a); else if (cl < 2 && S.t - E.t0 > 12) return cancel(S); }
      a.flash = mine && T < 5.5; a.horn = mine && T < 2.8;
      if (mine && !E.act && !a.lat) { const must = 6 + cl * 0.3 + (cl * cl) / (2 * S.mu * G * 0.8); // last chance to stop behind the player: longer on a wet road
        // the driver who is not looking only stays that way if the player has had a lane to move into for a while
        if (E.do === 'blind' && E.onset !== null) { if (escape(S)) E.room = (E.room || 0) + 1 / 60; if (T < 2.8 && !((E.room || 0) > 2)) E.do = 'brake'; }
        if (E.do === 'dodge' && (T < 1.7 || g < must)) { const x = freeSide(S, a, 1, 2); if (x !== undefined) { shift(a, x, 1.4); E.act = 1; } else E.do = 'brake'; }
        if (E.do === 'brake' && (T < 2.9 || g < must)) { E.act = 1; E.slow = 1; } if (E.do === 'blind' && T < 0.8) { E.act = 1; E.slow = 1; }
      }
      if (E.slow) { const need = (cl * cl) / (2 * Math.max(g - 4, 0.5)); a.force = cl > 0.3 ? -clamp(need * 1.25, 3, S.mu * G * 0.95) : undefined; if (cl <= 0.3) { E.slow = 0; a.script = 0; } }
      if (g < -EGO.l - a.l - 6) { a.script = 0; a.force = undefined; a.flash = a.horn = false; a.rush = 0; }
    },
  },
  // ---- city
  {
    id: 'ped_bus', fits: (R) => R.park && !R.park.zone, sit: 1, env: ['city'], name: '公交车前突然有人冲出（鬼探头）',
    tip: '经过停着的公交车或大车时，先降到 30 km/h 左右，脚放在刹车上，并尽量离它远一点。',
    arm(S, E) { if (!onRoad(S)) return false; const b = nearest(S, (a) => a.role === 'parked' && a.kind === 'bus' && a.s > S.ego.s + 60 && a.s < S.ego.s + 160); if (!b) return false; E.a = add(S, { kind: 'person', x: way(S).park.x + 0.8, lane: 99, s: b.s + b.l / 2 + 0.85, h: -Math.PI / 2, role: 'crosser' }).id; E.fake = fake(S, E, 0.3); E.u = range(S, 2, 3.2); for (let i = 0; i < 2; i++) add(S, { kind: 'person', x: way(S).walk[0] - 0.2 + i * 0.7, s: b.s - 2 + i * 1.7, u: 0, h: -1.6, role: 'walker', solid: false }); },
    tick(S, E) {
      const p = byID(S, E.a); if (!p) return cancel(S);
      if (!E.go) { if (gapTo(S, p) < room(S, E) + (S.ego.v * 1.75) / E.u) { E.go = 1; p.u = E.u; E.x = S.ego.x; } return; }
      if (E.onset === null && p.x < way(S).park.x - 0.97) { if (E.fake) { p.u = 0; p.scared = true; return cancel(S); } live(S, E, p); } // peeks out: some look first and wait
      if (E.onset !== null) startle(S, E, p, E.x + 0.25, 3);
    },
  },
  {
    id: 'child', env: ['city'], name: '皮球滚出，孩子从车缝里追出来',
    tip: '看到球滚到路上，就当后面一定有孩子。球出现的那一刻就该刹车，而不是看到孩子才刹。',
    arm(S, E) { if (!onRoad(S)) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && a.s > S.ego.s + 70 && a.s < S.ego.s + 170 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s - b.l / 2 < a.s + a.l / 2 + 1.3)); if (!c) return false; const s = c.s + c.l / 2 + 0.7; E.b = add(S, { kind: 'ball', x: way(S).verge, lane: 99, s, h: -Math.PI / 2, role: 'crosser', solid: false }).id; E.a = add(S, { kind: 'child', x: way(S).verge + 0.4, lane: 99, s: s + 0.15, h: -Math.PI / 2, role: 'crosser' }).id; },
    tick(S, E) { const b = byID(S, E.b), k = byID(S, E.a); if (!b || !k) return cancel(S); if (!E.go) { if (gapTo(S, k) < room(S, E) + S.ego.v * 0.65) { E.go = S.t; b.u = 3.8; E.x = S.ego.x; } return; } const t = S.t - E.go; b.y = Math.abs(Math.sin(t * 7)) * 0.25 * Math.exp(-t * 0.7); if (b.x < way(S).park.x - 0.85) live(S, E, k); if (t > 0.9 && !E.froze) k.u = 3.4; startle(S, E, k, E.x + 0.2, 3); },
  },
  {
    id: 'scooter', sit: 1, env: ['city'], name: '电动车突然横穿',
    tip: '超越电动车前先减速，左右至少留 1 米以上。骑车人回头、减速或车身一歪，都是要拐弯的信号。',
    stage(S) { if (!S.actors.some((a) => a.rider && gapTo(S, a) > 40 && gapTo(S, a) < 200)) add(S, { kind: 'scooter', x: way(S).rider, lane: 99, s: S.ego.s + seen(S) + 10, u: range(S, 4.6, 6), role: 'rider', rider: 1 }); },
    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const cl = S.ego.v - a.u, g = gapTo(S, a); return a.rider && !a.script && cl > 1.5 && g > room(S, E) - 6 + cl * 1.2 && g < room(S, E) + cl * 2 + 25 && a.x > S.ego.x; }); if (!c) return false; c.script = 1; c.wob = 0.35; c.a = -0.8; E.a = c.id; E.fake = fake(S, E, 0.2); },
    tick(S, E) {
      const c = byID(S, E.a); if (!c) return cancel(S);
      if (E.onset === null) { if (c.u < 4) c.a = 0; if (gapTo(S, c) > room(S, E)) return; c.wob = 0; c.a = 0; if (E.fake) { c.script = 0; return cancel(S); } c.yaw = -2.4; E.x = S.ego.x; live(S, E, c); return; }
      if (c.h < -1.15) c.yaw = 0; startle(S, E, c, E.x + 0.4, 4);
    },
  },
  {
    id: 'door', env: ['city'], name: '路边车突然开门',
    tip: '路过停着的车，留出一个车门的宽度（约 1 米）。刹车灯刚灭、车里有人，都说明随时可能开门。',
    arm(S, E) { if (!onRoad(S) || S.ego.x < -1.2) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && a.l < 5.2 && gapTo(S, a) > room(S, E) + S.ego.v * 1.6 && gapTo(S, a) < room(S, E) + S.ego.v * 1.6 + 60); if (!c) return false; E.c = c.id; c.brake = true; E.fake = fake(S, E, 0.25); },
    tick(S, E, tt) {
      if (E.onset === null) { const c = byID(S, E.c); if (!c) return cancel(S); const g = gapTo(S, c), R = room(S, E); if (g < R + S.ego.v * 1.2) c.brake = false; if (g > R) return; if (E.fake || S.ego.x < -1.2) return cancel(S); // just parked: the brake lights go out, then the door opens
        E.a = add(S, { kind: 'door', x: c.x - 0.9, lane: 99, s: c.s + 0.95, w: 0.05, role: 'crosser', open: 0, hx: c.x - 0.9 }).id; E.p = add(S, { kind: 'person', x: c.x - 0.1, lane: 99, s: c.s + 0.2, h: -Math.PI / 2, role: 'crosser', solid: false, hidden: true }).id; E.t1 = tt; live(S, E, byID(S, E.a), byID(S, E.p)); }
      const d = byID(S, E.a), p = byID(S, E.p), k0 = tt - E.t1; if (!d || !p) return; const k = clamp(k0 / 0.6, 0, 1); d.open = k; d.w = 0.05 + 1.05 * k; d.x = d.hx - d.w / 2; if (k0 > 0.8) { p.hidden = false; p.solid = true; p.x = Math.max(way(S).park.x - 2, d.hx - 0.2 - (k0 - 0.8) * 1.1); }
    },
  },
  {
    id: 'pull_out', env: ['city'], name: '路边车突然起步并线',
    tip: '留意路边车的转向灯、尾灯和转动的前轮。它没看到你的概率很高，先减速，必要时鸣笛。',
    arm(S, E) { if (!onRoad(S) || S.ego.x < -1.6) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && gapTo(S, a) > room(S, E) + S.ego.v && gapTo(S, a) < room(S, E) + S.ego.v + 60 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s < a.s + 11)); if (!c) return false; E.a = c.id; c.ind = -1; E.lamp = rnd(S) < 0.7; E.fake = fake(S, E, 0.25); if (!E.lamp) { c.ind = 0; c.brake = true; } },
    tick(S, E, tt) {
      const c = byID(S, E.a); if (!c) return cancel(S);
      if (E.onset === null) { if (gapTo(S, c) > room(S, E, 0.8)) return; if (E.fake || S.ego.x < -1.6) { c.brake = false; return cancel(S); } Object.assign(c, { role: 'traffic', v0: 12, T: 1.2, u: 1, force: 1.8, ind: -1, script: 1, think: 3 }); shift(c, 0, 2.1); E.t1 = tt; live(S, E, c); return; }
      if (tt - E.t1 > 3.5 && c.script) { c.force = undefined; c.script = 0; }
    },
  },
  {
    id: 'left_turn', sit: 1, env: ['city'], name: '对向车抢行左转',
    tip: '绿灯不等于安全。过路口前收油备刹，看对向左转车的车轮：轮子一动，就当它会冲过来。',
    arm(S, E) { const hs = Math.ceil((S.ego.s + 95) / CROSS) * CROSS, d = hs - S.ego.s; if (!onRoad(S) || d > 160 || S.actors.some((a) => a.x === way(S).opp[0] && Math.abs(a.s - hs - 14) < 16)) return false; E.a = add(S, { kind: carKind(S), x: way(S).opp[0], lane: way(S).opp[0], s: hs + 9, h: Math.PI, ind: -1, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
    tick(S, E) {
      const c = byID(S, E.a); if (!c) return cancel(S); const D = c.s - 8 - S.ego.s - EGO.l / 2;
      if (E.onset === null) { if (D < room(S, E, 1.08)) { if (E.fake) { E.a = null; c.role = 'traffic'; c.v0 = 11; c.T = 1.3; c.ind = 0; c.force = 0; c.u = 0; c.release = S.t + 4; c.script = 1; return cancel(S); } c.u = 1.8; c.a = 3.6; live(S, E, c); } return; }
      const t = S.t - E.onset; if (c.u > 8 && !E.st) c.a = 0; c.yaw = t > 0.15 && c.h > Math.PI / 2 ? -c.u / 6.4 : 0; if (c.x > S.ego.x - Math.min(2.7, -way(S).opp[0] - 2) && !E.st) { E.st = 1; c.a = -9; E.stT = S.t; } if (E.st && S.t - E.stT > 2.5) { c.a = c.u < 6 ? 2.5 : 0; }
    },
  },
  {
    id: 'red_runner', sit: 1, env: ['city'], name: '横向车辆闯红灯',
    tip: '绿灯过路口也要左右各扫一眼，尤其是视线被楼房或大车挡住时。看不清，就先降速。',
    arm(S, E) {
      const hs = Math.ceil((S.ego.s + 25) / CROSS) * CROSS, D = hs + 1.4 - S.ego.s - EGO.l / 2, T = D / Math.max(S.ego.v, 1); if (!onRoad(S) || T < 3.9 || T > 5.4) return false; // drives in along the side street, hidden by the corner building until late
      const tight = S.country === 'ph', u = tight ? range(S, 2.6, 3.4) : range(S, 6, 7.8); // houses right at the corner: it creeps out, or nobody could stop
      E.a = add(S, { kind: carKind(S), x: S.ego.x + u * (T + 0.05), lane: 99, s: hs + 2.4, h: -Math.PI / 2, u, role: 'crosser' }).id; E.hs = hs; E.fake = fake(S, E, 0.25);
    },
    tick(S, E) {
      const a = byID(S, E.a); if (!a) return cancel(S); const d = E.hs - 10 - S.ego.s, tight = S.country === 'ph'; // past the corner?
      if (E.fake && a.x < (tight ? way(S).verge + 2.2 : 11) + (a.u * a.u) / 14 && a.u > 0) a.a = -7;
      if (E.onset === null) { if (tight ? sight(S, a.s - a.w / 2, a.x - a.l / 2) : d < 5 || a.x < 11.5 + (11.5 * 14) / Math.max(d - 5, 1)) { if (E.fake) { if (a.u < 0.5) cancel(S); return; } live(S, E, a); } }
    },
  },
  // ---- country
  {
    id: 'overtaker', clear: 1, env: ['rural'], name: '对向车占你的车道超车',
    tip: '重刹的同时向右靠，把车道让出来，宁可压路肩也不要正面相撞。千万不要往左躲，对方很可能会回到那一侧。',
    arm(S, E) { if (!onRoad(S) || S.actors.some((a) => dirOf(a) < 0 && a.role === 'traffic' && a.s > S.ego.s + 235 && a.s < S.ego.s + 330)) return false; const f = leader(S); if (f && f.gap < 60) return false; S.actors = S.actors.filter((a) => !(dirOf(a) < 0 && a.s >= S.ego.s + 330)); S.hold = { x: way(S).opp[0] }; const s = S.ego.s + 380; E.b = add(S, { kind: 'truck', x: way(S).opp[0], lane: way(S).opp[0], s, u: 15, v0: 15, T: 1.4, big: 1, h: Math.PI, role: 'traffic', script: 1, think: 9 }).id; E.a = add(S, { kind: 'sedan', x: way(S).opp[0], lane: way(S).opp[0], s: s + 13, u: 16, h: Math.PI, wob: 0.35, role: 'crosser' }).id; },
    tick(S, E) { const c = byID(S, E.a), b = byID(S, E.b); if (!c || !b) return cancel(S); const T = gapTo(S, c) / (S.ego.v + c.u); if (E.onset === null && T < 4.6 && !inSight(S, c)) { if (T < 3.6) { c.wob = 0; Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); b.script = 0; cancel(S); } return; } if (E.onset === null && T < 4.6) { c.wob = 0; c.ind = 1; c.a = 4; shift(c, way(S).opp[0] * 0.1, 1.2); live(S, E, c); } if (c.u > 24) c.a = 0; if (E.onset !== null && !E.back) { if (S.t - E.onset > 1.1) b.force = b.u > 5 ? -4.5 : 0; if (c.s < b.s - 11) { E.back = 1; shift(c, way(S).opp[0], 1); } } if (E.back && c.s < b.s - 25) b.force = undefined; },
  },
  {
    id: 'cow', clear: 1, env: ['rural'], name: '牛从路边走上公路',
    tip: '牲畜走得慢，但不会躲车，而且常常不止一头。提前停住等它过去，不要从它前面抢过。',
    arm(S, E) { if (!onRoad(S)) return false; const s = S.ego.s + out(S); E.a = add(S, { kind: 'cow', x: way(S).verge, lane: 99, s, h: -Math.PI / 2, role: 'crosser' }).id; add(S, { kind: 'cow', x: way(S).verge + 4.1, lane: 99, s: s + 3, h: -1.2, role: 'prop', solid: false }); E.fake = fake(S, E, 0.2); },
    tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { if (gapTo(S, c) < room(S, E, 1.1)) { if (E.fake) return cancel(S); c.u = 1.7; live(S, E, c); } } else if (c.x < 0.4 && !E.st) { E.st = S.t; c.u = 0.5; } if (E.st && S.t - E.st > 2) c.u = 1.9; },
  },
  {
    id: 'tricycle', clear: 1, env: ['rural'], name: '三轮车从岔路突然驶出',
    tip: '乡村路口常常没有信号灯。看到岔路、缺口或停着的农用车就提前收油，随时准备停下。',
    arm(S, E) { if (!onRoad(S)) return false; E.a = add(S, { kind: 'tricycle', x: way(S).verge + (S.country === 'ph' ? 1 : 2.3), lane: 99, s: S.ego.s + out(S), h: -Math.PI / 2, role: 'crosser' }).id; E.fake = fake(S, E, 0.2); },
    tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { if (gapTo(S, c) < room(S, E, 1.1)) { if (E.fake) return cancel(S); c.u = 1.2; c.a = 2.6; live(S, E, c); } } else { if (c.u > 4.2) c.a = 0; if (c.x < S.ego.x + 1.4 && !E.st) { E.st = S.t; c.a = -5; } if (E.st && S.t - E.st > 2.4) c.a = c.u < 3 ? 1.5 : 0; } },
  },
];
for (const d of EVENTS) d.patience = 14; // seconds to wait for the right moment once armed
EVENTS.push(...MORE);
export const byId = Object.fromEntries(EVENTS.map((s) => [s.id, s]));
