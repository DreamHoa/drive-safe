p='/home/claude/drive-safe/site/js/events-more.js'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,a[:80]; t=t.replace(a,b,n)
# helpers
r("// Nobody ahead in this lane for `clear` metres:", """// Narrow roads with one lane each way are full of slow traffic, so the player is nearly always behind somebody. Before a danger that
// needs a free view the cars in front move on a little faster (Philippines only; in China the road is empty often enough).
const moveOn = (S) => { if (S.country !== 'ph') return; const e = S.ego, top = ENVS[S.env].limit * KMH * 1.2; for (const a of S.actors) if (plain(a) && Math.abs(a.x - e.x) < 1.6 && a.s > e.s && a.s < e.s + 170) coax(S, a, Math.max(a.vk ?? a.v0, Math.min(e.v + 4.5, top))); };
// Cars ahead in the player's lane from `from` metres on: those out of view go; true if none is left that can be seen.
const emptied = (S, from) => { const l = S.actors.filter((a) => a.role === 'traffic' && !a.script && Math.abs(a.x) < 2 && a.s > S.ego.s + from), out = new Set(l.filter((a) => gapTo(S, a) > seen(S) || !inSight(S, a))); S.actors = S.actors.filter((a) => !out.has(a)); return out.size === l.length; };
// Whoever is ahead of the player drives round the thing standing in the lane, as people do, when nobody is coming.
const roundIt = (S, b) => { for (const a of S.actors) { const d = b.s - a.s; if (!plain(a) || a.s < S.ego.s || d < 0 || Math.abs(a.x - b.x) > 1.6 || d > 14 + a.u * 2.4 || S.actors.some((c) => c.role === 'traffic' && dirOf(c) < 0 && c.s > a.s && c.s < b.s + 25 + (c.u * d) / Math.max(a.u, 3))) continue; if (a.vk !== undefined) Object.assign(a, { v0: a.vk, T: a.Tk, vk: undefined, Tk: undefined }); a.script = 1; a.ind = -1; a.blind = b.id; shift(a, b.x - (b.w + a.w) / 2 - 0.5, 1.6); later(S, a, [(d + (a.l + b.l) / 2 + 1) / Math.max(a.u, 3), { ...free, blind: undefined }, [0, 1.6]]); } };
// Nobody ahead in this lane for `clear` metres:""")
# swing
r("""name: '对向车绕开路边停车，压到你这边',""","""stage: moveOn, name: '对向车绕开路边停车，压到你这边',""")
r("""if (e.v < 5.5 || midblock(s) < 34 || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false;
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + D - 25));""","""if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 70) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; // whoever is close ahead would be in the other one's way
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + D - 25));""")
r("const e = S.ego, R = way(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 70)","const e = S.ego, R = way(S), f = leader(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 70)")
r("if (T < 2.8 || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) {","if (T < 2.8 || !inSight(S, c) || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) {")
r("if (T < 2.8 || !inSight(S, c) || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) { c.force = c.u > 0 ? -5 : 0; if (c.u < 1 || g < 20) off(); return; }","if (T < 2.8 || !inSight(S, c) || (f && f.a !== b && f.a.s > e.s && f.a.s < c.s + 5)) { c.force = c.u > 0 ? -5 : 0; if (T < 2.8 || g < 20) off(); return; }")
# meet
r("""name: '前面被停车占住，对面正好来车',""","""stage: moveOn, name: '前面被停车占住，对面正好来车',""")
r("(f && f.gap < 60) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; drop(S, 0, 60); S.hold = { all: 1 };","(f && f.gap < 60) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; emptied(S, 60); S.hold = { all: 1 };")
r("if (d > 10 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 3) + 0.3, 1), 5, 11);\n      if (E.onset === null) { if (g < room(S, E, 1.2)) {","if (d > 10 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 3) + 0.3, 1), 5, 11); roundIt(S, b);\n      if (E.onset === null) { if (g < room(S, E, 1.2) && inSight(S, b)) {")
# trike, ped, dog: only where they can be seen
r("if (g > room(S, E)) return; if (E.fake || S.actors.some(","if (g > room(S, E)) return; if (E.fake || !inSight(S, c) || S.actors.some(")
r("if (E.fake || g < room(S, E) - 8) cancel(S); return; }","if (E.fake || g < room(S, E) - 8 || !inSight(S, c)) cancel(S); return; }")
r("if (E.fake) { p.u = 0; p.scared = true; return cancel(S); }","if (E.fake || !inSight(S, p)) { p.u = 0; p.scared = true; return cancel(S); }")
r("if (E.fake) { d.h = 1.9; d.u = 1.5; return cancel(S); }","if (E.fake || !inSight(S, d)) { d.h = 1.9; d.u = 1.5; return cancel(S); }")
# curve_line
r("E.to = way(S).mid + range(S, 0.2, 0.7);","E.to = way(S).mid + range(S, 0.2, 0.7) - (3.5 - way(S).width) * 0.9;")
# bends
r("name: '弯道后面停着车或慢车',","stage: moveOn, name: '弯道后面停着车或慢车',")
r("const d = blind(S, 0.4, 95, 290, shows(S, 1)); if (!d) return false; drop(S, 0, 75); S.hold = { x: 0 };","const d = blind(S, 0.4, 95, 290, shows(S, 1)); if (!d || (!emptied(S, 75) && slow)) return false; S.hold = { x: 0 };")
r("const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < shows(S, 1)","const a = byID(S, E.a); if (!a) return cancel(S); until(S, E, a); if (!E.slow) roundIt(S, a); if (E.onset !== null) return; const g = gapTo(S, a); if (g < shows(S, 1)")
r("name: '弯道后面有人在路上走',","stage: moveOn, name: '弯道后面有人在路上走',")
r("const d = blind(S, x, 95, 290, shows(S, 0)); if (!d) return false; drop(S, 0, 75); S.hold = { x: 0 };","const d = blind(S, x, 95, 290, shows(S, 0)); if (!d || !emptied(S, 75)) return false; S.hold = { x: 0 };")
for n in ["'前面有慢吞吞的农用车'","'乡村路上的坑洼和塌陷'","'路变窄，对面正好来车'","'夜里没开灯的摩托车或行人'"]: r("name: "+n,"stage: moveOn, name: "+n)
# narrow far
r("if (d > 30) return; if (c.s - e.s < 62 + e.v * 2.4 || g < 25) {","if (d > 30) return; if (c.s - e.s < 62 + e.v * 2.4 || g < 25 || !inSight(S, c)) {")
open('/home/claude/scratch/more/em.js','w').write(t)
