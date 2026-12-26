exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/traffic.js',[
("const e = S.ego, was = me ? past(S, me.rt) : e, wx = me ? past(S, me.rt * 0.75).x : e.x, g = (e.s - s) * dir - EGO.l / 2;\n    if (Math.abs(wx - x) < 1.75 &&",
 "const e = S.ego, rt = me ? me.rt * (me.wary > S.t ? 0.7 : 1) : 0, was = me ? past(S, rt) : e, wx = me ? past(S, rt * 0.75).x : e.x, px = me ? past(S, rt * 0.75 + 0.3).x : wx, g = (e.s - s) * dir - EGO.l / 2;\n    if ((Math.abs(wx - x) < 1.75 || Math.abs(wx + (wx - px) * 2 - x) < 1.4) && // already in the lane, or clearly on the way into it\n     "),
("const mine = f && !f.a, T = a.close && mine ? 0.42 : a.T;","const mine = f && !f.a, wary = a.wary > S.t, T = wary ? Math.max(a.T, 1.4) : a.close && mine ? 0.42 : a.T;"),
])
patch('site/js/sim.js',[
("if (d.arm(S, E) !== false) { S.tries","if (d.arm(S, E) !== false) {\n    // whoever follows the player usually has their eyes on the road as well and drops back a little\n    if (!d.rear) for (const a of S.actors) if (a.role === 'traffic' && Math.abs(a.x - S.ego.x) < 2 && gapBehind(S, a) > -2 && gapBehind(S, a) < 70 && rnd(S) < 0.75) a.wary = S.t + 14;\n    S.tries"),
("a.role === 'traffic' && Math.sign(a.x - e.x) === Math.sign(e.psi); a.a = 0; a.force = rear ? -9 : 0; break;","""a.role === 'traffic' && Math.sign(a.x - e.x) === Math.sign(e.psi); a.a = 0; a.force = 0;
    // both cars carry on together after the impact instead of passing through each other
    const along = a.u * Math.cos(a.h), heavy = a.l > 2.4 && a.kind !== 'cow';
    if (heavy && !side) { const m = a.big || a.kind === 'bus' ? 0.85 : 0.5, vc = Math.max(0, e.v + (along - e.v) * m); e.v = vc; if (Math.abs(Math.sin(a.h)) < 0.6) { a.u = along < 0 ? 0 : vc; a.force = a.u ? S.hit.push = -4 : 0; } }
    break;"""),
])
patch('site/js/events.js',[
("g = gapTo(S, a); return dx > 2.6 && dx < 4.4 && cl > 1 && g > 2 + cl * 2.4 && g < 14 + cl * 5; });","g = gapTo(S, a); return dx > 2.6 && dx < 4.4 && cl > 1 && g > near(S, cl) + cl && g < near(S, cl) + 12 + cl * 3.5; });"),
("E.fake = rnd(S) < 0.2; E.cue = range(S, 1.2, 2);","E.fake = rnd(S) < 0.18; E.cue = range(S, 0.8, 1.4);"),
("if (tt < E.cue) return; c.wob = 0; if (E.fake || gapTo(S, c) < -9) return cancel(S); const w = E.x; shift(c, S.ego.x + Math.sign(c.x - S.ego.x) * 0.95, 1.9);","const cl = S.ego.v - c.u, g = gapTo(S, c); if (tt < E.cue || g > near(S, cl) + cl * 0.6 + 4) { if (tt > 9) cancel(S); return; } c.wob = 0; if (E.fake || g < near(S, cl)) return cancel(S); const w = E.x; shift(c, S.ego.x + Math.sign(c.x - S.ego.x) * 0.95, range(S, 2.4, 3));"),
("if (k > 3.4 && !E.back) {","if ((k > 3.4 || (S.inp.horn && k > 0.4)) && !E.back) {"),
("    id: 'truck_drift', sit: 1,","    // it starts to lean over while there is still room to fall back behind it\n    id: 'truck_drift', sit: 1,"),
("const inLane =","// Distance at which slowing to someone's speed is still possible for a driver who takes 1.4 s to react.\nconst near = (S, cl) => { const c = Math.max(cl, 0); return 2 + c * 1.5 + (c * c) / (2 * S.mu * G * 0.7); };\nconst inLane ="),
("c.wob = 0.3; if (tt < E.cue) return;","c.wob = 0.3; if (S.inp.horn) E.fake = true; if (tt < E.cue) return;"),
("if (inLane(S, a)) live(S, E, a); else cancel(S); }\n      if (E.onset !== null) { a.a = a.u > 8 ? -3.5 : 0;","if (inLane(S, a)) live(S, E, a); else { a.a = -4; return cancel(S); } }\n      if (E.onset !== null) { a.a = -3.5;"),
])
patch('test/driver.mjs',[
("  const turn = (x)","""  // looks over the shoulder: room in that lane now, and nobody arriving there within five seconds
  const clear = (x, front, back) => laneFree(S, me(S), x, front, back) && !S.actors.some((a) => { if (!a.solid || a.role === 'walker' || a.role === 'parked' || Math.abs(a.x - x) > 1.9) return false; const u = a.u * Math.cos(a.h), b = a.s < S.ego.s, c = b ? u - S.ego.v : S.ego.v - u; return c > 0.5 && (b ? gapBehind(S, a) : gapTo(S, a)) / c < 5; });
  const side = (front, back) => { const i = ls.indexOf(laneOf(S, S.ego.x)); return [ls[i - 1], ls[i + 1]].find((x) => x !== undefined && clear(x, front, back)); };
  const turn = (x)"""),
("shoulder = o.env === 'rural' ? 2.7 :","shoulder = o.env === 'rural' ? 3.1 :"),
("turn(freeSide(S, me(S), 4, 4)); }","turn(side(4, 4)); }"),
("E.id === 'wrong_way') turn(freeSide(S, me(S), 6, 4));","E.id === 'wrong_way') turn(side(6, 4));"),
("if (e.v < 9) turn(shoulder);","if (e.v < 3) turn(shoulder);"),
("turn(freeSide(S, me(S), 12, 5));","turn(side(12, 5));"),
("need > g * 0.8) turn(freeSide(S, me(S), 6, 4));","need > g * 0.8) turn(side(6, 4));"),
("[ls[i - 1], ls[i + 1]].find((q) => q !== undefined && laneFree(S, me(S), q, 12, 9))","side(12, 9)"),
("    if (!ls.includes(M.lane) && f &&","    if (seen && !settled && Math.abs(M.lane - e.x) > 1 && E.id === 'wrong_way') need = Math.min(need, g * 0.4); // moving out of its way matters more than stopping\n    if (!ls.includes(M.lane) && f &&"),
])
