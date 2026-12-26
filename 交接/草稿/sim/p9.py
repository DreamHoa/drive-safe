exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/events.js',[
("else { a.a = -4; return cancel(S); } }\n      if (E.onset !== null) { a.a = -3.5;","else { a.ghost = 1; return cancel(S); } }\n      if (E.onset !== null) { a.ghost = 1;"),
])
patch('site/js/traffic.js',[
("    else if (a.role === 'rider' && !a.script)","    else if (a.ghost) { const f = ahead(S, a, a.s, a.x, -1); a.a = f && f.g - a.l / 2 < 5 + (a.u * a.u) / 9 ? -7 : a.u > 8 ? -3.5 : a.u < 7 ? 1.5 : 0; a.hazard = true; } // going the wrong way and has noticed: creeps on, stops for what is in front\n    else if (a.role === 'rider' && !a.script)"),
])
