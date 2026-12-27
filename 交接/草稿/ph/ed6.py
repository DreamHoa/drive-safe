import sys,re
f=sys.argv[1]; s=open(f).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
i=s.index("      if (/^t\\d/.test(n)) { const im"); j=s.index("\n",i); s=s[:i]+s[j+1:]
rep("PARKED.includes(n) ? 'veh' :","/^t\\d/.test(n) ? 'sky' : PARKED.includes(n) ? 'veh' :")
rep("vertexColors: n !== 'sky', roughness","vertexColors: true, roughness")
rep("n !== 'small', n === 'small' || n === 'veh');","n !== 'small' && n !== 'sky', n === 'small' || n === 'veh');")
rep("q.frustumCulled = false; t.g.add(q); }","q.frustumCulled = false; t.g.add(q); t.night.push(q); }")
rep("w.mesh(t.g, merge(t.poolL), w.m.pool, false, false).renderOrder = 2; }","const q = w.mesh(t.g, merge(t.poolL), w.m.pool, false, false); q.renderOrder = 2; t.night.push(q); t.g.userData.night = t.night; }")
rep("t.haloL = [];","t.haloL = []; t.night = [];")
rep("const d0 = 0;","") if "const d0 = 0;" in s else None
rep("for (const t of u.tiles) { const a = Z -","for (const t of u.tiles) { for (const q of t.userData.night || []) q.visible = w.P.lamps > 0; const a = Z -")
open(f,'w').write(s)
