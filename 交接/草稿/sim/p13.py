exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/sim.js',[
("if (S.t - E.t0 > 50) cancel(S); }","if (S.t - E.t0 > (byId[E.id].patience ?? 50) || (byId[E.id].patience && S.ego.v < 4)) cancel(S); } // the moment has passed\n   "),
])
patch('site/js/events.js',[
("EVENTS.push(...MORE);","for (const d of EVENTS) d.patience = 14; // seconds to wait for the right moment once armed\nEVENTS.push(...MORE);"),
("if (E.onset === null) { const g = b.s - a.s - (a.l + b.l) / 2, c = a.u - b.u; a.force = 0;","if (E.onset === null) { const g = b.s - a.s - (a.l + b.l) / 2, c = a.u - b.u, m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s) return cancel(S); a.force = 0; // someone moved in between: nothing hidden any more\n       "),
("const g = b.s - a.s - (a.l + b.l) / 2, need = Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.05);","const m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s && m.v < a.u - 3) return cancel(S);\n      const g = b.s - a.s - (a.l + b.l) / 2, need = Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.05);"),
])
