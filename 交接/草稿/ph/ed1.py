import re
f='site/js/ph.js'; s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,(s.count(a),a[:90]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
# trunks: bark lies along the picture, mirrored from ring to ring
a=s.index('function trunk('); b=s.index('function frond(')
s=s[:a]+'''const BARK = [0.004, 0.496], WOOD = [0.504, 0.996]; // where the two barks lie in the strip below the leaves
function trunk(S, pts, r0, r1, n = 7, c = [1, 1, 1], bark = BARK) {
  const ring = pts.map((p, j) => { const r = r0 + (r1 - r0) * (j / (pts.length - 1)) ** 0.7, d = pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), t = [0, 0.5, 1, 0.5][j % 4]; return Array.from({ length: n + 1 }, (_, i) => { const v = V(Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)).applyQuaternion(q); return S.vert(v.clone().multiplyScalar(r).add(p), v, bark[0] + (bark[1] - bark[0]) * t, 0.008 + 0.18 * Math.abs(1 - (2 * i) / n), c); }); });
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) S.quad(ring[j][i + 1], ring[j][i], ring[j + 1][i], ring[j + 1][i + 1]);
}
'''+s[b:]
# leaves live in the left half of the upper part of the picture
rep("vert(p, n, u, v, c = [1, 1, 1]) { this.p.push","vert(p, n, u, v, c = [1, 1, 1]) { if (this.area) { u = this.area[0] + u * 0.5; v = 0.2 + v * 0.8; } this.p.push")
rep("constructor() { this.p = []; this.n","constructor(area) { this.area = area; this.p = []; this.n")
rep("const COCO = [0.85 / 8","const LEFT = [0], RIGHT = [0.5]; // halves of the leaf picture\nconst COCO = [0.85 / 8")
rep("const L = new Strips(), B = new Strips()","const L = new Strips(LEFT), B = new Strips()",0)
rep("const L = new Strips(), [u0","const L = new Strips(LEFT), [u0"); rep("function rice() { const L = new Strips();","function rice() { const L = new Strips(LEFT);")
rep("return B.vert(v.clone().add(o), v.normalize(), 0.5, 0.02, c)","return B.vert(v.clone().add(o), v.normalize(), 0.2, 0.1, c)")
rep("near ? 7 : 4, [0.62, 0.72, 0.36], 3)","near ? 7 : 4, [0.62, 0.72, 0.36])"); rep("[0.68, 0.78, 0.36], 2.4)","[0.68, 0.78, 0.36])")
rep("0.24, 0.13, near ? 9 : 5)","0.21, 0.125, near ? 9 : 5)")
rep("return [B.geo(), L.geo()];","return merge([B.geo(), L.geo()], true);",0); rep("return [null, L.geo()]","return L.geo()",0)
a=s.index("const PLANT = {};"); b=s.index("\n",s.index("function growAll()"))
s=s[:a]+'''// Broad trees: a crown of leafy twigs, each a flat picture standing on the surface of a lumpy dome, dark inside and below.
//   mango: tall dense dome on a short trunk; rain: rain tree / acacia, wide flat umbrella on spreading limbs. Both 9 m high.
function broad(rain, near) {
  const L = new Strips(RIGHT), B = new Strips(), [cy, rx, ry, th] = rain ? [7.0, 5.6, 2.0, 2.3] : [5.3, 3.5, 3.6, 1.5], n = near ? (rain ? 120 : 135) : 30, size = near ? 2.5 : rain ? 4.3 : 3.7, a0 = rr(0, 6), lump = (d) => 1 + 0.13 * Math.sin(3 * Math.atan2(d.z, d.x) + a0) + 0.1 * Math.sin(5.3 * d.y + a0 * 2 + 2 * Math.atan2(d.z, d.x)), lean = rr(-0.3, 0.3);
  trunk(B, [V(0, -0.2, 0), V(lean * 0.4, th * 0.5, 0), V(lean, th, 0.1)], rain ? 0.36 : 0.32, 0.25, near ? 9 : 5, [0.8, 0.8, 0.8], WOOD);
  for (let i = 0; i < (near ? 6 : 3); i++) { const a = (i / (near ? 6 : 3)) * TAU + a0, k = rx * (i % 2 ? 0.45 : 0.68), y = cy + ry * rr(-0.25, 0.25), p0 = V(lean, th - 0.15, 0.1); trunk(B, [p0, V(Math.cos(a) * k * 0.45, th + (y - th) * (rain ? 0.62 : 0.5), Math.sin(a) * k * 0.45), V(Math.cos(a) * k, y, Math.sin(a) * k)], 0.17, 0.05, near ? 6 : 3, [0.7, 0.7, 0.7], WOOD); }
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.62 * (i + 0.5)) / n, q = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.39996 + rr(-0.25, 0.25), d = V(Math.cos(a) * q, y, Math.sin(a) * q), r = lump(d) * (near ? (i % 4 ? rr(0.84, 1.0) : rr(0.5, 0.75)) : rr(0.72, 0.88)), p = V(d.x * rx * r, cy + d.y * ry * r, d.z * rx * r), w = size * rr(0.85, 1.2), az = a + rr(-0.75, 0.75), tilt = Math.asin(Math.max(-0.4, Math.min(0.95, y * (rain ? 1.15 : 0.95) + rr(-0.25, 0.25)))) * 0.75;
    const R = V(-Math.sin(az), 0, Math.cos(az)), U = V(-Math.cos(az) * Math.sin(tilt), Math.cos(tilt), -Math.sin(az) * Math.sin(tilt)), roll = rr(-0.5, 0.5), X = R.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U, Math.sin(roll)), Y = U.clone().multiplyScalar(Math.cos(roll)).addScaledVector(R, -Math.sin(roll)), nn = d.clone().multiply(V(1, 1.25, 1)).add(V(0, 0.25, 0)).normalize(), u0 = T.rand() < 0.6 ? 0.004 : 0.504, v0 = rain ? 0.02 : 0.52, fl = T.rand() < 0.5, g = (0.5 + 0.62 * sm(-0.7, 0.75, y)) * (0.45 + 0.62 * Math.min(1, r)) * rr(0.86, 1.14);
    L.quad(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, z]) => L.vert(p.clone().addScaledVector(X, x * w).addScaledVector(Y, z * w * 0.94), nn.clone().addScaledVector(X, x * 0.5).normalize(), u0 + 0.492 * (fl ? 0.5 - x : x + 0.5), v0 + 0.46 * (z + 0.5), [g * (rain ? 1.06 : 1), g, g * (rain ? 0.86 : 0.95)])));
  }
  return merge([B.geo(), L.geo()], true);
}
const PLANT = {}; // name -> { near, far, swap: distance from which the simple one stands in, cap: most detailed ones at a time }
function growAll() {
  if (PLANT.palm0) return; [8, 10.5, 13].forEach((h, i) => { PLANT['palm' + i] = { near: palm(h, 1), far: palm(h, 0), swap: 62, cap: 16 }; }); PLANT.banana = { near: banana(1), far: banana(0), swap: 38, cap: 16 }; PLANT.bamboo = { near: bamboo(1), far: bamboo(0), swap: 55, cap: 8 };
  for (const [n, r] of [['mango0', 0], ['mango1', 0], ['rain', 1]]) PLANT[n] = { near: broad(r, 1), far: broad(r, 0), swap: 58, cap: 24 };
  PLANT.bush = { far: shrub(0) }; PLANT.bloom = { far: shrub(1, 8) }; PLANT.rice = { far: rice(), detail: 1 };
}'''+s[b:]
# trees of the old library -> ours
rep("tree(kind, x, z, h, y = 0) { (this.tr[kind] ??= []).push([x, z, h, rr(0, 6), y]); return this; }","tree(kind, x, z, h, y = 0) { const n = kind === 'ash' ? 'rain' : T.rand() < 0.5 ? 'mango0' : 'mango1'; return this.grow(n, x, z, { y, s: (h / 9) * rr(0.92, 1.12), sy: h / 9 }); }")
rep("this.tr = {}; ","")
a=s.index("    for (const n in this.tr) {"); b=s.index("\n",a); s=s[:a]+s[b+1:]
rep(" for (const n in w.trees) delete w.trees[n].lists[env + '@ph'];","")
# far plants: one mesh a tile
a=s.index("    for (const [n, l] of this.pl) {"); b=s.index("\n",a)
s=s[:a]+'''    const green = [[], []], M4 = o.matrix; for (const [n, l] of this.pl) { // simple plants of a tile are joined; those that are swapped for a detailed one close by carry where they stand
      const t = PLANT[n], shade = (x, z) => 0.84 + 0.3 * ((Math.sin(x * 12.9 + z * 7.3) + 1) / 2);
      if (t.detail) { const im = new THREE.InstancedMesh(t.far, k.leafSmall, l.length); l.forEach(([x, y, z, ry, s, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); im.setMatrixAt(i, M4); im.setColorAt(i, c.setScalar(shade(x, z))); }); im.frustumCulled = false; im.receiveShadow = true; im.userData.detail = true; this.g.add(im); continue; }
      for (const [x, y, z, ry, s, sy] of l) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); const g = t.far.clone().applyMatrix4(M4), a = g.attributes.color, f = shade(x, z); for (let i = 0; i < a.count * 3; i++) a.array[i] *= f; const q = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { q[i * 2] = z; q[i * 2 + 1] = t.swap || 0; } g.setAttribute('org', new THREE.BufferAttribute(q, 2)); green[t.swap ? 0 : 1].push(g); }
      if (t.swap) ((t.lists ??= {})[env] ??= []).push(...l.map((q) => { const r = [...q]; r[2] -= off; return r; }));
    }
    green.forEach((q, i) => q.length && this.mesh(merge(q, true, true), k.leafFar, !!i)); // only bushes throw a shadow; tall plants do once they are close and detailed
'''+s[b+1:]
rep("function merge(list, colour = false) {","function merge(list, colour = false, org = false) {"); rep("...(colour ? { color: 3 } : {}) }","...(colour ? { color: 3 } : {}), ...(org ? { org: 2 } : {}) }")
# materials
rep(" k.trunk = S({ map: barkTex(), vertexColors: true, roughness: 0.95 });",''' k.leafFar = leaf({}, 0.3); {
    const own = k.leafFar.onBeforeCompile; k.leafFar.onBeforeCompile = (s) => { own(s); s.uniforms.uNear = k.near; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nattribute vec2 org; uniform float uNear;').replace('#include <project_vertex>', '#include <project_vertex>\\n { float dz = cameraPosition.z - (modelMatrix * vec4(0., 0., org.x, 1.)).z; if (dz < org.y * uNear && dz > -14. * uNear) gl_Position = vec4(0., 0., -2., 1.); }'); }; k.leafFar.customProgramCacheKey = () => 'phfar'; }''')
rep("k = (w.phM = { w });","k = (w.phM = { w, near: { value: 1 } });")
a=s.index("function barkTex()"); b=s.index("\n",a); s=s[:a]+s[b+1:]
# near instances
rep("t.inst = [new THREE.InstancedMesh(t.near[0], k.trunk, t.cap), new THREE.InstancedMesh(t.near[1], k.leaf, t.cap)];","t.inst = [new THREE.InstancedMesh(t.near, k.leaf, t.cap)];")
rep("for (const g of [...(t.near || []), ...t.far]) g?.dispose();","t.near?.dispose(); t.far.dispose();")
rep("function details(w, cam, kind) { // before","function details(w, cam, kind) { w.phM.near.value = kind === 0 ? 1 : 0; // before")
rep("for (const f of ['map', 'normalMap']) m[f]?.dispose(); m.dispose();","for (const f of ['map', 'normalMap']) if (!(m[f] && Object.values(TX).includes(m[f]))) m[f]?.dispose(); m.dispose();")
rep("// Detailed broad-leaved trees come from world.trees under the key env + '@ph'; call growNear with the period 2 * P for them.\n","")
open(f,'w').write(s)
