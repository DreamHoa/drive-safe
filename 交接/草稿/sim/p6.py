exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/traffic.js',[
("rest: [2, 6], wait: 3,","rest: [3, 7.5], wait: 3,"),
("rest: [0.6, 2.5], wait: 1.5,","rest: [0.8, 3], wait: 1.5,"),
("A = (a.big ? 0.8 : 1.6) * (a.u < v0 * 0.6 ? 1.6 : 1); // people pull away briskly after a hold-up","A = (a.big ? 0.9 : 1.8) * (a.u < v0 * 0.65 ? 1.65 : 1); // people pull away briskly after a hold-up"),
])
patch('site/js/sim.js',[
("a.leave ??= S.t + 7;","a.leave ??= S.t + (a.role === 'debris' ? 4 : 5);"),
])
patch('site/js/events.js',[
("// Someone running across stops dead in front of the car and stays there, staring, until it has nearly stopped.","// Someone running across stops dead in front of the car and stays there, staring, until it is no longer about to hit them."),
("if (E.froze && a.scared && S.t - E.froze > (S.ego.v < 3 ? 1.5 : 4.5)) {","const k = S.t - E.froze; if (E.froze && a.scared && k > 1.3 && (k > 4.5 || S.ego.v < 3 || gapTo(S, a) / S.ego.v > 2)) {"),
("} else if (E.full ? tt - E.t1 > 5.5 :","} else if (E.full ? tt - E.t1 > 4.2 :"),
("E.a = scripted(f.a).id; E.b = scripted(n.a).id; E.x = x;","E.a = scripted(f.a).id; E.b = scripted(n.a).id; E.x = x; E.lo = rnd(S) < 0.6 ? n.a.u * range(S, 0.2, 0.4) : -1;"),
("a.sharp = 1; if (inLane(S, a) && gapTo(S, a) < S.ego.v * 3.2) live(S, E, b); else cancel(S); } }","a.sharp = 1; if (inLane(S, a) && gapTo(S, a) < S.ego.v * 3.2) live(S, E, b); else cancel(S); } }\n      if (b.force < 0 && b.u < E.lo) b.force = 0; if (E.onset !== null && b.force === 0 && S.t - E.onset > 2.5) { b.force = undefined; b.script = 0; }"),
("} else if (S.t - E.onset > 6) go();","} else if (S.t - E.onset > 6 || S.ego.v < 9) go();"),
("    id: 'dog', env:","    id: 'dog', clear: 1, env:"),("    id: 'runner', env:","    id: 'runner', clear: 1, env:"),("    id: 'cow', env:","    id: 'cow', clear: 1, env:"),("    id: 'tricycle', env:","    id: 'tricycle', clear: 1, env:"),
("if (E.st && S.t - E.st > 3) c.u = 1.6;","if (E.st && S.t - E.st > 2) c.u = 1.9;"),
])
