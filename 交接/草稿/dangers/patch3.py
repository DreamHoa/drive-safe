p='/home/claude/drive-safe/site/js/events-more.js'; t=open(p).read()
def r(a,b,n=1):
    global t
    assert t.count(a)>=1,a[:80]; t=t.replace(a,b,n)
r("""  verge(S, a, dt, e) {""","""  stroll(S, a, dt, e) { // on foot at the edge of the road, facing the traffic: steps off it when a car comes, and never walks into one that has stopped
    const g = gapTo(S, a); if (g > 30 || g < -EGO.l) return; if (!a.off1 && (a.held = (a.held || 0) + dt) > 0.7) { a.off1 = 1; shift(a, a.ax, 2); }
    const in_ = Math.abs((a.lat ? a.lat.x1 : a.x) - e.x) < EGO.w / 2 + 0.55; a.u = in_ && g < 5 && e.v < 6 ? 0 : a.v0; if (in_ && g < 5 && e.v < 0.5 && !a.lat && (a.wait = (a.wait || 0) + dt) > 1) { a.wait = 0; shift(a, e.x + (EGO.w / 2 + 0.75) * (a.ax > e.x - 0.6 || e.x < 1 ? 1 : -1), 1.4); }
  },
  verge(S, a, dt, e) {""")
r("u: 1.25, h: back ? 0 : Math.PI, dark: S.look === 'night' && rnd(S) < 0.5, fx: back ? 'aside' : undefined,","u: 1.25, v0: 1.25, h: back ? 0 : Math.PI, dark: S.look === 'night' && rnd(S) < 0.5, fx: back ? 'aside' : 'stroll',")
r("if (!a) return cancel(S); if (E.onset !== null) { if (dirOf(a) < 0 && !a.lat && S.t - E.onset > 1.2 && gapTo(S, a) < 30) for (const q of [a, p]) if (q) shift(q, way(S).shoulder + (q === p ? 0.8 : 0.2), 2); return; } const g = gapTo(S, a);","if (!a) return cancel(S); until(S, E, a); if (E.onset !== null) return; const g = gapTo(S, a);")
r("else if (tt > 45 || g < 0) cancel(S); }, // someone coming towards the car sees it and steps off the road","else if (tt > 45 || g < 0) cancel(S); },")
open('/home/claude/scratch/more/em.mjs','w').write(t)
