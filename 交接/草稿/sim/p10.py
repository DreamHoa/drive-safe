exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/traffic.js',[
("v: [116, 134], gap: 88","v: [118, 136], gap: 90"),("v: [98, 116], gap: 74","v: [102, 120], gap: 76"),("v: [78, 96], gap: 72","v: [80, 98], gap: 74"),
])
patch('site/js/events.js',[
("const own = (a) => (a.ease ? a.v1 : a.v0);","const own = (a) => (a.ease ? a.v1 : a.vk ?? a.v0);"),
("const ease = (S, a, v, t = 15) => { if (!a.ease)","const ease = (S, a, v, t = 15) => { if (a.vk !== undefined) return; if (!a.ease)"),
("S.t - E.onset > 6 || S.ego.v < 9) go();","S.t - E.onset > 4.5 || S.ego.v < 10) go();"),
("""      // far back in the mirror already? then it is that car; otherwise a new one comes into view
""","""      // someone quick is already on the way up? then it is that car; otherwise a new one comes into view, and those in between let it by
"""),
("c = chaser(S, x); if (c && (c.gap < 105 || c.a.big || c.a.script || c.a.lat)) return false;\n      const a = c && c.gap < 260 ? Object.assign(c.a, o, { plan: undefined, ind: 0 }) :",
 "far = Math.max(165, (u - e.v) * 9), c = S.actors.find((q) => free(q) && q.u > e.v + 9 && Math.abs(q.x - x) < 1.9 && gapBehind(S, q) > 90 && gapBehind(S, q) < 260), back = c ? gapBehind(S, c) : far + 30;\n      const mid = S.actors.filter((q) => q !== c && q.role === 'traffic' && dirOf(q) > 0 && Math.abs(q.x - x) < 2 && gapBehind(S, q) > -3 && gapBehind(S, q) < back); if (mid.some((q) => q.script || q.lat)) return false;\n      for (const q of mid) { const y = freeSide(S, q, 8, 5); if (y === undefined) return false; q.plan = undefined; q.ind = Math.sign(y - q.x); shift(q, y, range(S, 2.2, 3)); }\n      const a = c ? Object.assign(c, o, { u: c.u, plan: undefined, ind: 0 }) :"),
("s: e.s - Math.max(190, (u - e.v) * 11), role: 'traffic', ...o }); S.actors = S.actors.filter((q) => q === a || !(q.role === 'traffic' && Math.abs(q.x - x) < 2 && q.s < a.s + 30 && q.s > a.s - 60));","s: e.s - far, role: 'traffic', ...o }); S.actors = S.actors.filter((q) => q === a || !(q.role === 'traffic' && !q.lat && Math.abs(q.x - x) < 2 && q.s < a.s + 30 && q.s > a.s - 60));"),
])
