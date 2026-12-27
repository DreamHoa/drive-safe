p='/home/user/drive-safe/site/js/game.js'; t=open(p).read()
def sub(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
sub("import { World } from './world.js';","import { curve, nextBend } from './road.js';\nimport { World } from './world.js';")
sub("function place() { const pool = EVENTS.filter((d) => d.env.includes(S.env));","const suits = (d, env) => d.env.includes(env) && (!d.fits || d.fits(ENVS[env])), homeOf = (d) => ROADS.find((k) => d.env[0] === k && suits(d, k)) ?? ROADS.find((k) => suits(d, k)); // some dangers need a second lane, others a narrow street\nfunction place() { const pool = EVENTS.filter((d) => suits(d, S.env));")
sub("env = id ? (byId[id].env.includes(want) ? want : byId[id].env[0]) : want;","env = id ? (suits(byId[id], want) ? want : homeOf(byId[id]) ?? byId[id].env[0]) : want;")
i=t.index("  const log = store.practice || {}, some"); j=t.index("\n",i); L=t[i:j]
L=L.replace("some = (f) => EVENTS.filter(f).length;","all = EVENTS.filter(homeOf), some = (f) => all.filter(f).length;").replace("${EVENTS.length}","${all.length}"); t=t[:i]+L+t[j:]
sub("const fits = EVENTS.filter((s) => filter","const fits = all.filter((s) => filter"); sub("fits.filter((s) => s.env[0] === k)","fits.filter((s) => homeOf(s) === k)")
sub("const slid = most(since(h.t - 1.5), (q) => q.skid) > 0.3;","const slid = most(since(h.t - 1.5), (q) => q.skid) > 0.3, B = tooFast();")
sub("    say(d ? '躲避时方向打得太大","    if (B) { out.title = `弯道冲出去，撞上${what}`; say(`进弯时 ${B.v} km/h，这个弯适合 ${B.fit} km/h 以下${S.look === 'rain' ? '，雨天还要再慢' : ''}。`); out.tip = '看到弯道先松油门，在直线上就把车刹慢，再打方向。弯里不要急刹，也不要猛打方向。'; if (d) { out.name = ''; out.rows = []; } return out; }\n    say(d ? '躲避时方向打得太大")
sub("say(`你开到了${sideName(w)}边的对向车道上。`); out.tip =","const B = tooFast(); if (B) { say(`进弯时 ${B.v} km/h，这个弯适合 ${B.fit} km/h 以下，车被甩到了对向车道。`); out.tip = '弯前先减速，过弯时靠自己车道的右侧开。'; return out; } say(`你开到了${sideName(w)}边的对向车道上。`); out.tip =")
sub("// Why it happened, in plain words.","// Did a bend taken too fast throw the car out? How fast it was at the way in, and what would have been right.\nfunction tooFast() {\n  const h = S.hit, l = since(h.t - 4), k = Math.max(0, ...film.filter((f) => f.t > h.t - 2.5 && f.t <= h.t).map((f) => Math.abs(curve(S.env, S.country, f.ego.s)))); if (k < 1 / 600 || !l.length) return null;\n  const fit = Math.sqrt((S.mu < 0.7 ? 1.9 : 2.4) / k), v = most(l, (q) => q.v); return v > fit * 1.25 ? { v: kmh(v), fit: Math.max(20, Math.round((fit * 3.6) / 5) * 5) } : null;\n}\n\n// Why it happened, in plain words.")
sub("function pause() { mode = 'pause';","// The first bends that are coming up too fast: say it once, early enough to do something about it.\nfunction bendHint() { if (hintT > 0 || S.ev || S.hit || trip.bend || (store.bends || 0) >= 3) return; const b = nextBend(S.env, S.country, S.ego.s); if (b.to > 20 && b.to < 40 + S.ego.v * 6 && S.ego.v > Math.sqrt(2.2 * b.r) * 1.12) { trip.bend = 1; store.bends = (store.bends || 0) + 1; save(); hint('前面有弯，先减速再转弯', 3.5); } }\nfunction pause() { mode = 'pause';")
sub("  if ((hudT -= dt) > 0) return; hudT = 0.12;","  if ((hudT -= dt) > 0) return; hudT = 0.12; if (!demo) bendHint();")
i=t.index("  if (above) { const C = world.cam, back"); j=t.index("\n",i)
t=t[:i]+"  if (above) { const C = world.cam, back = c.rear ? 20 : 13.5, up = c.rear ? 10 : 6.4, a = world.at(e.s - back, e.x * 0.7, up), b = world.at(e.s + (c.rear ? -1 : 4), e.x * 0.7, 0.6); C.position.set(a.x, a.y, a.z); C.lookAt(b.x, b.y, b.z); world.postU.turn.value = 0; world.sky.position.copy(C.position); }"+t[j:]
i=t.index("v = q && world.cam.position.clone().set("); j=t.index(".project(world.cam)",i); print(t[i:j])
t=t[:i]+"p = q && world.at(q.s, q.x, (q.y || 0) + (q.l > 6 ? 3.3 : q.l > 1.5 ? 1.75 : q.kind === 'person' || q.kind === 'waver' ? 1.95 : 1.1)), v = q && world.cam.position.clone().set(p.x, p.y, p.z)"+t[j:]
open(p,'w').write(t)
