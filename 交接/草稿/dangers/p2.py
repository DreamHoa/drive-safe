f='/home/claude/drive-safe/site/js/events-more.js'; s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,(a[:80]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r("import { live, cancel } from './events.js';","import { EVENTS, live, cancel } from './events.js';")
r("const curve = (s)","""// Setting the scene between dangers (stage in sim.js): a car drives a little faster or slower for a moment.
const coax = (S, a, v) => { if (a.ease || (a.todo && a.vk === undefined)) return; a.vk ??= a.v0; a.v0 = Math.max(6, v); later(S, a, [1.5, { v0: a.vk, vk: undefined }]); };
const wantLeader = (S) => EVENTS.find((d) => d.id === 'lead_brake').stage?.(S);
// Nobody ahead in this lane for `clear` metres: the car in front pulls over if it can, else the danger waits.
function openLane(S, x, clear) {
  const f = leader(S); if (f && f.gap < clear) { if (!plain(f.a) || f.gap < 12) return false; const y = freeSide(S, f.a, 10, 6); if (y === undefined) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && n.a && n.a.s - S.ego.s < clear) return false; f.a.plan = undefined; f.a.ind = Math.sign(y - f.a.x); shift(f.a, y, 2.5); }
  drop(S, x, clear); return true;
}
const curve = (s)""")
# close_follow
r("id: 'close_follow', sit: 1, env: ['hwy', 'rural'], follow: 1, name: '后车紧贴时，前车刹车',","id: 'close_follow', sit: 1, env: ['hwy', 'rural'], follow: 1, stage: wantLeader, name: '后车紧贴时，前车刹车',")
r("c = c && c.gap < 150 ? c.a : null;\n      if (!c) { if (S.actors.some((a) => a.role === 'traffic' && Math.abs(a.x - e.x) < 2 && a.s < e.s && a.s > e.s - 170)) return false; const x = laneOf(S, e.x); c = add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 140, u: e.v + 6, role: 'traffic', think: 9 }); }",
"c = c && c.gap < 95 ? c.a : null;\n      if (!c) { const x = laneOf(S, e.x); drop(S, x, -260, -100); c = add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 125, u: e.v + 9, role: 'traffic', think: 9 }); }")
r("v0: Math.max(c.v0 || 0, e.v + 7), rt: range(S, 0.55, 0.8)","v0: Math.max(c.v0 || 0, e.v + 10), rt: range(S, 0.55, 0.8)")
r("{ c.v0 = c.u + 1; return cancel(S); }","{ c.v0 = Math.max(12, c.u); return cancel(S); }")
# blind spot
r("id: 'blind_spot', sit: 1, env: ['hwy', 'city'], follow: 1,","id: 'blind_spot', sit: 1, env: ['hwy', 'city'], follow: 1, stage: wantLeader,")
r("if (back && back.big && e.s - back.s < far) continue;\n        const c = back && e.s - back.s < far ? back : add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - far + 15, u: e.v + 5,",
"if (back && back.big && e.s - back.s < 90) continue;\n        const own = back && !back.big && e.s - back.s < 90; if (!own) drop(S, x, -far - 60, -90); const c = own ? back : add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 105, u: e.v + 7,")
r("c.v0 = e.v + 5.5; c.pace = 99;","c.v0 = e.v + 9; c.pace = 99;")
r("const back = e.s - c.s, end = () => { c.pace = 0; c.v0 = c.v1; };","const back = e.s - c.s, end = () => { c.pace = 0; c.v0 = c.v1; }; if (c.pace) c.v0 = e.v + clamp(back * 0.13, 2.5, 9);")
# merge both
r("id: 'merge_both', sit: 1, env: ['hwy', 'city'], name:","""id: 'merge_both', sit: 1, env: ['hwy', 'city'], stage(S) { // someone level with the player two lanes over, or close behind
      const e = S.ego, ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)); if (e.v < 8) return; for (const x of [ls[i - 2], ls[i + 2]]) if (x !== undefined) { const c = S.actors.filter((a) => plain(a) && !a.big && Math.abs(a.x - x) < 1 && Math.abs(a.s - e.s) < 90).sort((p, q) => Math.abs(p.s - e.s) - Math.abs(q.s - e.s))[0]; if (c) coax(S, c, e.v + clamp((e.s + 7 - c.s) * 0.25, -6, 7)); }
      const c = chaser(S); if (c && c.gap < 130 && plain(c.a) && !c.a.big) coax(S, c.a, e.v + (c.gap > 14 ? 7 : 1.5)); wantLeader(S);
    }, name:""")
r("c.gap < 24 && c.rel > -3","c.gap < 28 && c.rel > -4")
r("ds > -0.5 && ds < 15 &&","ds > -1 && ds < 17 &&")
# blowout ok; closure nearer
r("const T0 = 430,","const T0 = 345,"); r("s - 170, { sign: 'works' }","s - 150, { sign: 'works' }"); r("s - 70, { sign: 'lane'","s - 60, { sign: 'lane'")
# ramp: lorries too
r("plain(a) && !a.big && a.x > 3 && a.s > e.s + 8 && a.s < e.s + 170 && a.u < e.v + 1)","plain(a) && a.x > 3 && a.s > e.s + 8 && a.s < e.s + 170 && a.u < e.v + 2)")
# missed exit: look for a moment that fits
r("if (E.fake || !cross || g <","if ((E.fake || !cross || !clearRight() || g < berth(S, c, 1.7) + 3) && d > c.u * 0.9 && !E.fake) return; if (E.fake || !cross || g <")
r("|| S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && a.s > c.s - 14 - Math.max(0, a.u - c.u + 6) * 2 && a.s < c.s + 26))","|| !clearRight())")
r("[16, { hidden: true, solid: false }]); live(S, E, c);","[16, { hidden: true, solid: false }]); live(S, E, c);\n      function clearRight() { return !S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && a.s > c.s - 9 - Math.max(0, a.u - c.u + 4) * 1.6 && a.s < c.s + 18); }")
# city
r("e.v < 5 || Math.abs(e.x) > 0.7 || S.actors.some((a) => a.kind === 'moto'","e.v < 5 || Math.abs(e.x - laneOf(S, e.x)) > 0.7 || S.actors.some((a) => a.kind === 'moto'")
r("const bus = S.actors","const x = laneOf(S, e.x), bus = !x && S.actors")
r("put(S, 'moto', k * 1.6, s, { role: 'rider', solid: true, script: 1, fx: 'ride', keep: k, lo: k < 0 ? -1.78 : 1.42, hi: k < 0 ? -1.46 : 1.58,","put(S, 'moto', x + k * 1.6, s, { role: 'rider', solid: true, script: 1, fx: 'ride', keep: k, lo: x + (k < 0 ? -1.78 : 1.42), hi: x + (k < 0 ? -1.46 : x ? 1.78 : 1.58),")
for i in ['amber_stop','bus_pull','bike_side']: r("id: '%s', sit: 1, env: ['city'],"%i,"id: '%s', sit: 1, env: ['city'], stage: wantLeader,"%i)
# ambulance
r("Math.min(e.v + 8.5, hw ? 40 : 23)) * (S.mu < 0.7 ? 0.9 : 1), back = hw ? 230 : 150;","Math.min(e.v + (hw ? 12 : 8.5), hw ? 42 : 23)) * (S.mu < 0.7 ? 0.92 : 1), back = hw ? 215 : 140;")
# farm
r("(f && f.gap < 150) || S.actors.some((a) => a.kind === 'tractor')) return false; drop(S, 0, 145);","(f && f.gap < 55) || S.actors.some((a) => a.kind === 'tractor')) return false; drop(S, 0, 140);")
r("tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null) { const cl = Math.max(0, S.ego.v - a.u);","tick(S, E, tt) { const t = byID(S, E.a); if (!t) return cancel(S); if (E.onset === null) { const f = leader(S), a = f && f.a.s < t.s ? f.a : t, cl = Math.max(0, S.ego.v - a.u);")
r("if (cl > 2.5) live(S, E, a); else if (gapTo(S, a) < 25) cancel(S); } else if (tt > 45) { a.fx = undefined; a.ax = 0; cancel(S); }","if (cl > 2.5) live(S, E, ...(a === t ? [t] : [a, t])); else if (gapTo(S, t) < 25) cancel(S); } else if (tt > 45) cancel(S);")
# water/rock
r("(hw && !wet) || (f && f.gap < (wet ? 60 : 125))) return false;","(f && f.gap < 60 && wet)) return false;")
r("if (S.actors.some((a) => ['water', 'rock'].includes(a.kind) && a.s > e.s)) return false; E.wet = wet;","if (S.actors.some((a) => ['water', 'rock'].includes(a.kind) && a.s > e.s)) return false; if (!wet && !openLane(S, x, 125)) return false; E.wet = wet;")
r("drop(S, x, 125); S.hold = { x }; const k","S.hold = { x }; const k")
open(f,'w').write(s)
p='/home/claude/drive-safe/site/js/props.js'; s=open(p).read()
r("function board(a, K) { // arrow board on a towed trailer","function board(a, K) { // arrow board on a towed trailer, a.dir: -1 left, 1 right, 2 both ways\n  const dir = a.dir || 1;"); r("ledArrow(a.dir), emissiveMap: ledArrow(a.dir)","ledArrow(dir), emissiveMap: ledArrow(dir)"); r("a.list.length","(a.list ||= [[0, 0]]).length"); r("k = a.sign, P","k = a.sign || 'works', P"); r("in a.down)","in a.down || {})")
open(p,'w').write(s)
