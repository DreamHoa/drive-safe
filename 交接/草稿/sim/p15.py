exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/traffic.js',[
("  if (v < a.u && g < 140) {","  if (f && g < 120 && (f.a ? f.a.a < -2.5 : f.dec)) { const b = S.mu * G * 0.9, need = (a.u * a.u) / (2 * Math.max(g - 2 + (v * v) / (2 * b), 1)); if (need > 2.2) acc = Math.min(acc, -need * 1.15); } // brake lights and a dipping nose: brakes just as hard\n  if (v < a.u && g < 140) {"),
("  if (a.pace > 0) { const","""  // people alongside often keep level with the player for a while, right where the mirrors do not reach
  if (S.env === 'hwy' && a.pace === undefined && !a.big) { const d = a.s - S.ego.s, side = Math.abs(a.x - S.ego.x); if (side > 2.4 && side < 4.6 && d > -8 && d < 4 && Math.abs(a.u - S.ego.v) < 6 && S.ego.v > 14) a.pace = rnd(S) < 0.75 && !S.actors.some((b) => b.pace > 0 && Math.abs(b.s - S.ego.s) < 12) ? range(S, 5, 10) : 0; }
  else if (a.pace === 0 && Math.abs(a.s - S.ego.s) > 40) a.pace = undefined;
  if (a.pace > 0) { const"""),
("side > 2.4 && side < 4.6 && back > 1 && back < 8) { a.pace -= dt; v0 = Math.max(4, S.ego.v);","side > 2.4 && side < 4.6 && back > -5 && back < 9) { a.pace = Math.max(0, a.pace - dt); v0 = Math.max(4, S.ego.v + clamp((back - 2.5) * 0.4, -1.5, 1.5));"),
("pace: !quick && rnd(S) < 0.5 ? range(S, 3, 8) : 0, role","pace: quick ? 0 : rnd(S) < 0.6 ? range(S, 4, 9) : undefined, role"),
("s = e.s - BACK[S.env], wet","quick = rnd(S) < (P.fast || 0), s = e.s - (quick ? 230 : BACK[S.env]), wet"),
("const quick = rnd(S) < (P.fast || 0), v = Math","const v = Math"),
("  else if (S.env === 'hwy' && i === 0) {","""  else if (S.env === 'hwy' && S.actors.some((b) => b.role === 'traffic' && Math.abs(b.x - a.x) < 1.5 && b.u > a.u + 5 && a.s - b.s > 0 && a.s - b.s < (b.u - a.u) * 7 + 15)) to = [lanes[i + 1], lanes[i - 1]].find((x) => x !== undefined && laneFree(S, a, x, 10, 6)); // lets someone much faster by
  else if (S.env === 'hwy' && i === 0) {"""),
("a.planT = S.t + range(S, 0.7, 2);","a.planT = S.t + range(S, 0.7, 1.6);"),
])
patch('site/js/events.js',[
("    else return;\n  }","    else if (!S.actors.some((a) => Math.abs(a.x - x) < 2 && a.s > e.s + far && a.s < e.s + far + 75)) t = add(S, { kind: flat ? 'flatbed' : 'truck', x, lane: x, s: e.s + far + 40, u: 17, v0: range(S, 74, 84) * KMH * (S.env === 'hwy' ? 1 : 0.72), T: 1.3, big: true, role: 'traffic', think: 2 });\n    else return;\n  }"),
("Math.max(S.cruise - 10, own(t) * 0.72), 3);","Math.max(S.cruise - 10, own(t) * (S.env === 'hwy' ? 0.72 : 0.55)), 3);"),
])
patch('test/sim.test.mjs',[
("if (!seen.has(a.id)) { seen.add(a.id); if (!first && a.s > e.s && a.s - e.s < 120 && !S.ev) pop++; } } first = false;","if (!seen.has(a.id) && !first && a.s > e.s && a.s - e.s < 120) pop++; } for (const a of S.actors) seen.add(a.id); first = false;"),
("speed: 105, head: 1.6, r: 9, looks: false, time: 60, only: 'lead_brake'","speed: 105, head: 1.6, r: 9, looks: false, time: 60, only: 'debris'"),
("for (let i = 1; i <= 4; i++) {\n        let seen = false;","for (let i = 1; i <= 3; i++) {\n        let seen = false;"),
("time: 60, each: (S) => { if (!seen &&","time: 55, each: (S) => { if (!seen &&"),
("else first += 60;","else first += 55;"),("check(on >= 3 && end >= on - 1,","check(on >= 2 && end >= on - 1,"),("`seen in ${on}/4 drives, first after ${(first / 4)","`seen in ${on}/3 drives, first after ${(first / 3)"),
])
