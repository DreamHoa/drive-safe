exec(open('/tmp/claude-0/s/023068509043/scratchpad/sim/p1.py').read().split("patch('site")[0])
patch('site/js/sim.js',[
("S.cruise = Math.max(S.ego.v, (S.cruise || 0) - dt * 0.2);","S.cruise = Math.max(S.ego.v, ENVS[S.env].limit * KMH * 0.75, (S.cruise || 0) - dt * 0.1);"),
])
t=open('site/js/events.js').read()
t=t.replace("const ease = (S,","const own = (a) => (a.ease ? a.v1 : a.v0); // the speed this driver likes when nobody is holding them up\nconst ease = (S,")
t=t.replace("a.v0 * 0.65","own(a) * 0.65").replace("t.v0 * 0.72","own(t) * 0.72").replace("n.a.v0 * 0.7)","own(n.a) * 0.7)").replace("c.v0 * 0.7)","own(c) * 0.7)")
open('site/js/events.js','w').write(t)
