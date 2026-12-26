exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/sim.js',[
("function stage(S, dt) {\n","function stage(S, dt) {\n  S.cruise = Math.max(S.ego.v, (S.cruise || 0) - dt * 0.2); // the speed the player has been driving at lately\n"),
])
patch('site/js/events.js',[
("if (free(f.a) && f.a.v0 < e.v + 0.5) ease(S, f.a, e.v + 0.5); return f;","if (free(f.a) && f.a.v0 < S.cruise) ease(S, f.a, S.cruise + 0.3); return f;"),
("ease(S, c, e.v + 0.5, 25);","ease(S, c, S.cruise + 0.3, 25);"),
("ease(S, a, Math.max(e.v - 6, a.v0 * 0.65), 3);","ease(S, a, Math.max(S.cruise - 6, a.v0 * 0.65), 3);"),
("ease(S, t, Math.max(e.v - 10, t.v0 * 0.72), 3);","ease(S, t, Math.max(S.cruise - 10, t.v0 * 0.72), 3);"),
("ease(S, n.a, Math.max(f.a.u - 5, n.a.v0 * 0.7), 3);","ease(S, n.a, Math.max(S.cruise - 5, n.a.v0 * 0.7), 3);"),
("ease(S, c, Math.max(S.ego.v - 4, c.v0 * 0.7), 3);","ease(S, c, Math.max(S.cruise - 4, c.v0 * 0.7), 3);"),
])
patch('test/driver.mjs',[
("if (e.v < 2 && gapTo(S, still) > 5) turn(shoulder);","if (e.v < 11 && gapTo(S, still) > Math.max(5, e.v * 2)) turn(shoulder);"),
("{ soft = Math.min(soft, 0); thr = e.v < (settled ? 6 : 2.5) ? 0.4 : 0;","{ soft = Math.min(soft, 0); thr = e.v < (settled ? 9 : 2.5) ? 0.4 : 0;"),
("    if (!ls.includes(M.lane) && f &&","    if (still && M.lane === shoulder && !settled && gapTo(S, still) > e.v * 1.7) need = 0; // slow enough to steer past it\n    if (!ls.includes(M.lane) && f &&"),
])
