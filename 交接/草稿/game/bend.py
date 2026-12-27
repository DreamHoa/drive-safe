import sys
root=sys.argv[1]
def ed(p,L):
    p=root+'/'+p; t=open(p).read()
    for a,b in L:
        assert t.count(a)==1,(p,t.count(a),a[:80]); t=t.replace(a,b)
    open(p,'w').write(t)
ed('site/js/ego.js',[
("// Metres, seconds, radians. x and headings are positive to the right.\n","// Metres, seconds, radians. x and headings are positive to the right. s runs along the road and psi is measured from its\n// direction, so on a bend the road turns away under a car that goes straight on.\nimport { curve } from './road.js';\n"),
("function wanted(S, inp) {","function wanted(S, inp, turn) { // turn: how fast the road itself is turning, rad/s"),
("return clamp(-(e.psi - e.beta) * e.v * 2.1 - e.r * e.v * 0.25, -4.2, 4.2);","return clamp(-(e.psi - e.beta) * e.v * 2.1 - (e.r - turn) * e.v * 0.25, -4.2, 4.2);"),
("export function stepEgo(S, inp, env, dt) {","// On a bend the hands follow the road most of the way by themselves; the rest is the player's: without steering the car\n// drifts slowly outwards. They never pull harder than a calm driver would, so a bend taken too fast runs wide.\nconst HANDS = 0.86, CALM = 0.42;\n// bend: a comfortable speed here, with room to slow down for what is coming; cruise control keeps to it\nexport function stepEgo(S, inp, env, dt, bend = 99) {"),
("a = clamp((S.set - e.v) * 1.2, -1.2, Math.min(1.6, thrust(e.v)));","a = clamp((Math.min(S.set, bend) - e.v) * 1.2, bend < S.set ? -2 : -1.2, Math.min(1.6, thrust(e.v)));"),
("const want = wanted(S, inp), v2","const k0 = curve(S.env, S.country, e.s), pull = S.hit ? 0 : clamp(k0 * e.v * e.v * HANDS, -mg * CALM, mg * CALM) / (1 + Math.max(0, 0.95 - mu) * 0.0255 * e.v), want = wanted(S, inp, k0 * e.v) + pull, v2"),
("    e.psi = clamp(e.psi + e.r * h, -1.2, 1.2);\n    e.s += (e.v * Math.cos(e.psi) - e.vy * Math.sin(e.psi)) * h;","    const ds = (e.v * Math.cos(e.psi) - e.vy * Math.sin(e.psi)) / Math.max(0.3, 1 - k0 * e.x); // the inside of a bend is shorter\n    e.psi = clamp(e.psi + (e.r - k0 * ds) * h, -1.2, 1.2); e.s += ds * h;"),
])
ed('site/js/traffic.js',[
("import { G, KMH, EGO } from './ego.js';","import { G, KMH, EGO } from './ego.js';\nimport { curve } from './road.js';"),
("// ---- how they drive -----------------------------------------------------\n","""// ---- bends ----------------------------------------------------------------
// The speed at which people take the road at s, going in direction dir: 0.22 g sideways, and slowing down in time.
// The same as bendSpeed() in road.js, but looked up in a table and for both directions.
const STEP = 5, SIDE = 2.2, EASE = 1.5, tables = {};
function bendTable(S) {
  const key = S.country + S.env; if (tables[key]) return tables[key]; const n = WRAP / STEP, v = Array.from({ length: n }, (_, i) => { const k = Math.abs(curve(S.env, S.country, i * STEP)); return k > 1e-5 ? Math.min(99, Math.sqrt(SIDE / k)) : 99; }), f = Float32Array.from(v), b = Float32Array.from(v);
  for (let i = 2 * n - 1; i >= 0; i--) { const p = i % n, q = (p + 1) % n; f[p] = Math.min(f[p], Math.sqrt(f[q] ** 2 + 2 * EASE * STEP)); } for (let i = 0; i < 2 * n; i++) { const p = i % n, q = (p + n - 1) % n; b[p] = Math.min(b[p], Math.sqrt(b[q] ** 2 + 2 * EASE * STEP)); }
  return (tables[key] = { f, b });
}
export function easySpeed(S, s, dir = 1) { const t = bendTable(S), n = WRAP / STEP, i = ((Math.floor(s / STEP) % n) + n) % n; return (dir > 0 ? t.f : t.b)[i] * (S.mu < 0.7 ? 0.9 : 1); }

// ---- how they drive -----------------------------------------------------
"""),
("  const want = (f && f.a && f.v < 0.5","  v0 = Math.min(v0, easySpeed(S, a.s, d) * (a.big ? 0.82 : a.quick ? 1.18 : 0.93 + (a.id % 7) * 0.025)); // everybody slows down for a bend, lorries most\n  const want = (f && f.a && f.v < 0.5"),
("v0 = Math.max(4, S.ego.v + clamp((back - 1.8) * 0.4, -1.5, 7));","v0 = Math.min(Math.max(4, S.ego.v + clamp((back - 1.8) * 0.4, -1.5, 7)), easySpeed(S, a.s) * 1.1);"),
("a.s += a.u * Math.cos(a.h) * dt;","a.s += (a.u * Math.cos(a.h) * dt) / Math.max(0.3, 1 - curve(S.env, S.country, a.s) * a.x);"),
])
ed('site/js/sim.js',[
("(!d.looks || d.looks.includes(S.look)) && (!S.only","(!d.looks || d.looks.includes(S.look)) && (!d.fits || d.fits(ENVS[S.env])) && (!S.only"),
("me, populate, stepActors, setCountry } from","me, populate, stepActors, setCountry, easySpeed } from"),
("laneOf, halfW, freeSide, me };","laneOf, halfW, freeSide, me, easySpeed };"),
("stepEgo(S, inp, ENVS[S.env], dt);","stepEgo(S, inp, ENVS[S.env], dt, easySpeed(S, S.ego.s));"),
])
ed('test/driver.mjs',[
("freeSide, me, byId,","freeSide, me, easySpeed, byId,"),
("  const V = o.speed * KMH, ls","  const V0 = o.speed * KMH; let V = V0; const ls"),
("    const e = S.ego, E = S.ev, on","    V = Math.min(V0, easySpeed(S, S.ego.s) * (o.bend ?? (o.looks ? 1 : 1.25))); // slows down for bends\n    const e = S.ego, E = S.ev, on"),
("thr = e.v < V - 0.3 ? Math.min(1, (V - e.v) * 0.5) : 0, soft = 0;","thr = e.v < V - 0.3 ? Math.min(1, (V - e.v) * 0.5) : 0, soft = V < V0 && e.v > V + 0.4 ? Math.min(3.5, (e.v - V) * 1.3) : 0;"),
])
