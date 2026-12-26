exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
t=open('site/js/events.js').read()
i=t.index("const drop = (S, from)"); j=t.index("// Someone running across stops dead"); k=t.index("const inLane ="); 
new='''// Nobody stays in this lane between the player and `to` metres ahead: drivers further on saw the thing first and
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
  if (!E.out && g < Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.5 + 4)) { E.out = 1; shift(a, 2.75, 1.2); if (E.onset === null) live(S, E, h); }
  if (E.out && !E.in && g < -a.l - 5) { E.in = 1; shift(a, 0, 1.8); a.script = 0; a.blind = undefined; }
}
// ---- setting the scene beforehand (stage): ordinary traffic, moved so that a danger will fit in
const ease = (S, a, v, t = 15) => { if (!a.ease) a.v1 = a.v0; a.v0 = Math.max(v, 6); a.ease = S.t + t; };
const free = (a) => a.role === 'traffic' && !a.script && !a.lat && a.plan === undefined && dirOf(a) > 0;
const merge = (S, a, x) => { a.plan = x; a.planT = S.t + 1.1; a.ind = Math.sign(x - a.x); };
const nearest = (S, ok) => { let b = null; for (const a of S.actors) if (a.s > S.ego.s && (!b || a.s < b.s) && ok(a)) b = a; return b; };
// Someone to follow: a car alongside merges in front, or one further on dawdles until the player has caught up.
function wantLeader(S) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 8 || Math.abs(e.x - x) > 1) return f;
  if (f && f.a.role === 'traffic' && f.head < 2.8) { if (free(f.a) && f.a.v0 < e.v + 0.5) ease(S, f.a, e.v + 0.5); return f; }
  const c = nearest(S, (a) => free(a) && !a.big && Math.abs(a.x - x) > 2.6 && Math.abs(a.x - x) < 4.4 && gapTo(S, a) > 6 + e.v * 0.5);
  if (c && gapTo(S, c) < e.v * 2.6) { ease(S, c, e.v + 0.5, 25); if (c.u > e.v - 2.5 && laneFree(S, c, x, 10, 6 + e.v * 0.4)) merge(S, c, x); }
  else for (const a of [c, f && f.a]) if (a && free(a) && gapTo(S, a) < 230) ease(S, a, Math.max(e.v - 6, a.v0 * 0.65), 3);
  return null;
}
// A lorry to come up to, in the next lane or in this one.
function wantTruck(S, flat) {
  const e = S.ego, x = laneOf(S, e.x), ok = (a) => a.big && a.kind !== 'bus' && free(a) && (!flat || a.kind === 'flatbed'); let t = nearest(S, (a) => ok(a) && gapTo(S, a) > 15 && gapTo(S, a) < seen(S) + 90);
  if (!t) { // one of the dots in the distance turns out to be a lorry
    const far = seen(S) + 5, c = nearest(S, (a) => free(a) && a.s > e.s + far && a.s < e.s + far + 90 && Math.abs(a.x - x) < 4.4);
    if (c) { t = c; Object.assign(c, { kind: flat ? 'flatbed' : pick(S, ['truck', 'flatbed']), big: true, l: 9.6, w: 2.6, close: false, v0: c.ease ? c.v0 : range(S, 74, 86) * KMH * (S.env === 'hwy' ? 1 : 0.72) }); }
    else return;
  }
  if (Math.abs(t.x - x) > 4.4) { const y = laneOf(S, (t.x + x) / 2); if (laneFree(S, t, y, 12, 8)) merge(S, t, y); }
  if (gapTo(S, t) > e.v * 3) ease(S, t, Math.max(e.v - 10, t.v0 * 0.72), 3);
}
'''
s2='''// Someone running across stops dead in front of the car and stays there, staring, until it has nearly stopped.
function startle(S, E, a, x, speed) {
  const past = a.h < 0 ? a.x < x : a.x > x;
  if (!E.froze && past) { E.froze = S.t; a.u = 0; a.scared = true; }
  if (E.froze && a.scared && S.t - E.froze > (S.ego.v < 3 ? 1.5 : 4.5)) { a.u = speed; a.scared = false; }
}
'''
t=t[:i]+new+s2+t[k:]
open('site/js/events.js','w').write(t)
patch('site/js/events.js',[
("leader, chaser, laneFree, freeSide, me, rnd, range, pick, clamp } from './traffic.js';\n\n","leader, chaser, laneFree, freeSide, me, seen, rnd, range, pick, clamp } from './traffic.js';\n"),
("const out = (S) => (S.env === 'rural' ? 160 : 250);","const out = (S) => (S.env === 'rural' ? 160 : 205);"),
# lead_brake
("    arm(S, E) { const f = follow(S, 3); if (!f) return false; const a = scripted(f.a); E.a = a.id; E.fake = rnd(S) < 0.22;","    stage: wantLeader,\n    arm(S, E) { const f = follow(S, 3); if (!f) return false; const a = scripted(f.a); E.a = a.id; E.fake = rnd(S) < 0.18;"),
("E.full = rnd(S) < 0.5; },","E.full = rnd(S) < 0.35; },"),
# cutout_brake
("""    arm(S, E) {
      const f = follow(S, 2.8); if (!f) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (!n || n.a.role !== 'traffic' || n.a.script || n.g > 80 ||""","""    stage(S) { const f = wantLeader(S), n = f && ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && free(n.a) && n.g > 100) ease(S, n.a, Math.max(f.a.u - 5, n.a.v0 * 0.7), 3); },
    arm(S, E) {
      const f = follow(S, 3); if (!f) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (!n || n.a.role !== 'traffic' || n.a.script || n.g > 135 ||"""),
# cutout_static
("""    arm(S, E) {
      const f = follow(S, 3); if (!f || f.a.u < 16)""","""    stage: wantLeader,
    arm(S, E) {
      const f = follow(S, 3); if (!f || f.a.u < 16)"""),
("""      if (S.actors.some((a) => a !== f.a && a.role === 'traffic' && Math.abs(a.x - f.a.x) < 2 && a.s > f.a.s && a.s < S.ego.s + 150)) return false; scripted(f.a); drop(S, 145);
      const o = add(S, { kind: pick(S, ['sedan', 'hatch', 'suv']), x: f.a.x, lane: f.a.x, s: f.a.s + 245,""","""      const D = Math.max(seen(S) + 10, gapTo(S, f.a) + 140); if (!clearLane(S, laneOf(S, f.a.x), D + 20, f.a)) return false; scripted(f.a);
      const o = add(S, { kind: pick(S, ['sedan', 'hatch', 'suv']), x: f.a.x, lane: f.a.x, s: S.ego.s + D,"""),
# cut_in
("""    arm(S, E) {
      if (!onRoad(S)) return false; const v = S.ego.v, b = S.mu * G * 0.75;""","""    stage(S) { const c = nearest(S, (a) => free(a) && Math.abs(a.x - S.ego.x) > 2.6 && Math.abs(a.x - S.ego.x) < 4.4 && gapTo(S, a) > 12); if (c && gapTo(S, c) < 160) ease(S, c, Math.max(S.ego.v - 4, c.v0 * 0.7), 3); },
    arm(S, E) {
      if (!onRoad(S)) return false; const v = S.ego.v, b = S.mu * G * 0.75;"""),
("&& g < 16 + cl * 4 +","&& g < 20 + cl * 4.5 +"),
("E.lamp = rnd(S) < 0.6; E.fake = rnd(S) < 0.22;","E.lamp = rnd(S) < 0.6; E.fake = rnd(S) < 0.18;"),
# truck
("""    arm(S, E) {
      if (!onRoad(S)) return false; const c = S.actors.find((a) => { if (!a.big""","""    stage: (S) => wantTruck(S),
    arm(S, E) {
      if (!onRoad(S)) return false; const c = S.actors.find((a) => { if (!a.big"""),
("g < 10 + cl * 4; });","g < 14 + cl * 5; });"),
("    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const g = gapTo(S, a); return a.kind === 'flatbed'","    stage: (S) => wantTruck(S, true),\n    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const g = gapTo(S, a); return a.kind === 'flatbed'"),
# debris
("""    arm(S, E) { if (!onRoad(S) || !openLane(S, S.env === 'rural' ? 105 : 185)) return false; const x = laneOf(S, S.ego.x), a = add(S, { kind: 'tyre', x: x + 0.3, lane: x, s: S.ego.s + out(S), role: 'debris' }); add(S, { kind: 'plank', x: x - 0.4, lane: x, s: a.s + 1.6, role: 'debris' }); E.a = a.id; S.hold = { x }; },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S);""","""    arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: 'tyre', x: x + 0.3, lane: x, s: S.ego.s + out(S), role: 'debris' }); add(S, { kind: 'plank', x: x - 0.4, lane: x, s: a.s + 1.6, role: 'debris', pal: a.id }); E.a = a.id; S.hold = { x }; if (S.env === 'rural') swerver(S, E, a); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a);"""),
("""    arm(S, E) { if (!onRoad(S) || !openLane(S, S.env === 'rural' ? 105 : 185)) return false; const x = laneOf(S, S.ego.x), a = add(S, { kind: pick(S, CARS), x: x + 0.1, lane: x, s: S.ego.s + out(S) + 10, h: range(S, -0.25, 0.25), role: 'static', hazard: rnd(S) < 0.5 }); E.a = a.id; S.hold = { x }; },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S);""","""    arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: pick(S, CARS), x, lane: x, s: S.ego.s + out(S), h: range(S, -0.25, 0.25) * (S.env === 'rural' ? 0.3 : 1), role: 'static', hazard: rnd(S) < 0.5 }); E.a = a.id; S.hold = { x }; if (S.env === 'rural') swerver(S, E, a); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a);"""),
# jam
("a.s > S.ego.s + 330)); S.hold = { all: 1 }","a.s > S.ego.s + 270)); S.hold = { all: 1 }"),
("let s = S.ego.s + 455 + range(S, 0, 14);","let s = S.ego.s + 370 + range(S, 0, 14);"),
# startle args
("startle(S, E, d, E.x + 0.2, 6, 1.5);","startle(S, E, d, E.x + 0.2, 6);"),
# wrong way
("if (S.ego.v < 15 || !openLane(S, 215)) return false; const x = laneOf(S, S.ego.x); const a","const x = laneOf(S, S.ego.x); if (S.ego.v < 15 || !clearLane(S, x, 480)) return false; const a"),
("s: S.ego.s + 600, u: 21,","s: S.ego.s + 430, u: 21,"),
# city
("const b = S.actors.find((a) => a.role === 'parked' && a.kind === 'bus' && a.s > S.ego.s + 60 && a.s < S.ego.s + 190);","const b = nearest(S, (a) => a.role === 'parked' && a.kind === 'bus' && a.s > S.ego.s + 60 && a.s < S.ego.s + 160);"),
("const c = S.actors.find((a) => a.role === 'parked' && a.kind !== 'bus' && a.s > S.ego.s + 70","const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && a.s > S.ego.s + 70"),
("    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const cl = S.ego.v - a.u, g = gapTo(S, a); return a.rider","    stage(S) { if (!S.actors.some((a) => a.rider && gapTo(S, a) > 40 && gapTo(S, a) < 200)) add(S, { kind: 'scooter', x: 1.5, lane: 99, s: S.ego.s + seen(S) + 10, u: range(S, 4.6, 6), role: 'rider', rider: 1 }); },\n    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const cl = S.ego.v - a.u, g = gapTo(S, a); return a.rider"),
("const c = S.actors.find((a) => a.role === 'parked' && ['sedan', 'hatch', 'suv'].includes(a.kind)","const c = nearest(S, (a) => a.role === 'parked' && ['sedan', 'hatch', 'suv'].includes(a.kind)"),
("const c = S.actors.find((a) => a.role === 'parked' && a.kind !== 'bus' && gapTo(S, a) > room(S, E) + S.ego.v &&","const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && gapTo(S, a) > room(S, E) + S.ego.v &&"),
("|| d > 235 ||","|| d > 160 ||"),
("T < 3.9 || T > 4.4","T < 3.9 || T > 5.4"),
])
