import sys
f=sys.argv[1]; s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]; s=s.replace(a,b)
import re
s=re.sub(r"export const LOOK = \{.*?\n","export const LOOK = {}; // the photographed skies of world.js suit these roads as they are\n",s,1)
rep("tree(kind, x, z, h, y = 0) {","tree(kind, x, z, h, y = 0, slim = 1) { // slim: narrower crown, for trees pruned beside a street\n   ")
rep("s: (h / 9) * rr(0.92, 1.12), sy: h / 9 }","s: (h / 9) * rr(0.92, 1.12) * slim, sy: h / 9 }")
rep("t.tree(n, x, z, h, 0.1);","t.tree(n, x, z, h, 0.1, 0.62);")
rep("t.tree(n, x, z, h, gy(x, z) - 0.05);","t.tree(n, x, z, h, gy(x, z) - 0.05, Math.abs(x + 1.7) < 14 ? 0.78 : 1);")
rep("g = (0.6 + 0.8 * sm(-0.7, 0.75, y)) * (0.45 + 0.62 * Math.min(1, r))","g = (0.86 + 0.6 * sm(-0.7, 0.75, y)) * (0.58 + 0.5 * Math.min(1, r))")
rep("add(V(0, 0.25, 0)).normalize(), u0","add(V(0, 0.55, 0)).normalize(), u0")
rep("roughness: 1, envMapIntensity: 0.5, vertexColors: true, ...o }), thr)","roughness: 1, envMapIntensity: 0.95, vertexColors: true, ...o }), thr)")
rep("t.lampL = []; t.poolL = [];","t.lampL = []; t.poolL = []; t.haloL = [];")
rep("t.light = (x, y, z) => { t.lampL.push(","t.light = (x, y, z) => { t.haloL.push(x, y - 0.1, z); t.lampL.push(")
rep("t.mesh(merge(t.lampL), w.m.lamp, false, true);","t.mesh(merge(t.lampL), w.m.lamp, false, true); if (w.m.halo) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(t.haloL, 3)); const q = new THREE.Points(h, w.m.halo); q.frustumCulled = false; t.g.add(q); }")
open(f,'w').write(s)
