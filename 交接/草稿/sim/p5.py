exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('test/driver.mjs',[
("const cl = e.v - a.u * Math.cos(a.h) * (a.a < -2 ? 0 : 1); if (cl > 0)","const stop = shoulder && a.role === 'debris' ? 7 : 2.5, cl = e.v - a.u * Math.cos(a.h) * (a.a < -2 ? 0 : 1); if (cl > 0)"),
(": cl ** 2 / (2 * Math.max(d - 2.5, 0.5)));",": cl ** 2 / (2 * Math.max(d - stop, 0.5)));"),
("if (e.v < 3) turn(shoulder);","if (e.v < 2 && gapTo(S, still) > 5) turn(shoulder);"),
("thr = e.v < 6 ? 0.4 : 0;","thr = e.v < (settled ? 6 : 2.5) ? 0.4 : 0;"),
])
