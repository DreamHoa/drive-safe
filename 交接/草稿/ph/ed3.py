import sys
f=sys.argv[1]; s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,(s.count(a),a[:90]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
rep("SHEETS = [...HOUSES, 'props', 'sky']","SHEETS = [...HOUSES, 'props', 'sky', 'veh']")
rep("const TX = {}, GEO = {};","const PARKED = ['jeepney', 'trike', 'moto', 'stall', 'guard']; // share the picture 'veh'\nconst TX = {}, GEO = {};")
rep("vertexColors: n === 'props'","vertexColors: n === 'props' || n === 'veh'")
rep("const one = [[], []];","const one = [[], [], []];"); rep("one[SMALL.test(n) ? 1 : 0].push(g);","one[PARKED.includes(n) ? 2 : SMALL.test(n) ? 1 : 0].push(g);")
rep("one.forEach((q, i) => q.length && this.mesh(merge(q, true), k.props, !i, !!i));","one.forEach((q, i) => q.length && this.mesh(merge(q, true), i < 2 ? k.props : k.veh, i !== 1, !!i));")
# grass that stands on the ground, in green and dry patches
a=s.index("  t.tufts = (n, l) =>"); b=s.index("\n",a)
s=s[:a]+'''  t.tufts = (n, l, gy) => {
    const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.5, 0.75).translate(0, 0.34, 0).rotateY(i * R90 + 0.4)), geo = merge(q); q.forEach((g) => g.dispose()); geo.attributes.normal.array.forEach((_, i, a) => (a[i] = i % 3 === 1 ? 1 : 0)); const im = new THREE.InstancedMesh(geo, t.k.tuft, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (const [x0, x1, s] of l) for (let k = 0; k < Math.floor(n * s) && i < n; k++) { const x = rr(x0, x1), z = rr(-P / 2, P / 2), v = Math.sin(x * 0.9 + z * 0.21) + Math.sin(z * 0.53 + x * 0.3 + 2) + rr(-0.8, 0.8), dry = sm(0.3, 1.6, v); if (v < -1.5) continue; o.position.set(x, gy(x, z) - 0.03, z); o.rotation.y = rr(0, 6); o.scale.set(rr(0.7, 1.4), rr(0.35, 0.8) + 0.3 * sm(-0.5, 1, v), rr(0.7, 1.4)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i++, c.setRGB(rr(0.75, 1) + 0.45 * dry, rr(0.85, 1.05) + 0.05 * dry, rr(0.6, 0.85) + 0.15 * dry)); }
    im.count = i; im.frustumCulled = false; im.receiveShadow = true; t.g.add(w.small(im));
  };
  // fiesta bunting: little flags on a string
  t.bunting = (a, b, sag, set = 0) => {
    const F = (t.flags ??= new Strips()), C = [[0xc8202a, 0x1f4fa8, 0xf0c62c, 0xf2f2ec], [0xe04a86, 0x35a067, 0xf2a42a, 0x3f8fd0, 0xf4f1e8]][set], d = b.clone().sub(a), L = d.length(), n = Math.floor(L / 0.34), e = V(d.x, 0, d.z).normalize(), nn = V(-e.z, 0.4, e.x).normalize(), c = new THREE.Color(); t.cable(a, b, sag, 0.005, 10);
    for (let i = 1; i < n; i++) { if (T.rand() < 0.06) continue; const k = i / n, p = V(a.x + d.x * k, a.y + d.y * k - 4 * sag * k * (1 - k), a.z + d.z * k), h = rr(0.24, 0.3), sw = rr(-0.09, 0.09), col = c.set(C[i % C.length]).toArray().map((q) => q * rr(0.8, 1)); F.i.push(F.vert(p.clone().addScaledVector(e, -0.12), nn, 0, 0, col), F.vert(p.clone().add(V(-e.z * sw, -h, e.x * sw)), nn, 0, 0, col), F.vert(p.clone().addScaledVector(e, 0.12), nn, 0, 0, col)); }
  };'''+s[b:]
rep("const done = t.done.bind(t); t.done = (env, off) => {","const done = t.done.bind(t); t.done = (env, off) => { if (t.flags) t.mesh(t.flags.geo(), t.k.flag, false, true);")
rep("[-13, -10.4, 0.3]]);","[-13, -10.4, 0.3]], gy);"); rep("[[9.8, 15, 0.8], [-9.6, -7.8, 0.2]]);","[[9.8, 15, 0.8], [-9.6, -7.8, 0.2]], (x, z) => (x > 0 ? gy(x, z) : 0.1));")
rep("[[5.0, 6.4, 0.03], [6.0, 7.4, 0.12], [7.0, 9.4, 0.33], [9.2, 11.4, 0.08], [-9.6, -8.4, 0.03], [-10.6, -9.4, 0.11],","[[5.6, 6.6, 0.03], [6.3, 7.6, 0.12], [7.0, 9.6, 0.36], [9.2, 11.4, 0.10], [-10.1, -9.2, 0.03], [-11.1, -9.9, 0.11],"); rep("t.tufts(2000,","t.tufts(2400,")
rep("k.tuft = w.m.tuft.clone();","k.flag = S({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); k.tuft = w.m.tuft.clone();")
# city cables: thick lashed bundles and loose loops round the poles
rep("  t.drop = (x, y, z, x1","""  t.mess = (n, x, z, y0 = 0) => { const h = TALL[n] * 0.6; for (let i = 0; i < 5; i++) { const a = rr(-1.4, 1.4), y = y0 + h + rr(-0.6, 0.7); t.cable(V(x + rr(-0.12, 0.12), y, z + a), V(x + rr(-0.12, 0.12), y + rr(-0.5, 0.5), z + a + rr(0.8, 2.6)), rr(0.25, 0.9), T.rand() < 0.3 ? 0.018 : 0.008, 7); } for (let i = 0; i < 2; i++) t.cable(V(x + 0.17, y0 + h, z + 0.1 * i), V(x + 0.2, y0 + rr(1.2, 3), z + rr(-0.15, 0.15)), 0, 0.012, 3); };
  t.drop = (x, y, z, x1""")
rep("9, q + rr(-0.05, 0.05)); }\n  };","9, q + rr(-0.05, 0.05)); }\n    if (n > 8) for (const [q, h, r] of [[0.1, 0.1, 0.042], [-0.12, -0.25, 0.03]]) c(q, ha * lo + h, hb * lo + h, rr(0.45, 0.65), r, 9);\n  };")
rep("t.pole(n, x, z, sx, 0.12); [...ps,","{ t.pole(n, x, z, sx, 0.12); if (Math.abs(z - bridge) > 20) t.mess(n, x, z, 0.12); } [...ps,")
# parked things: province
rep("  if (yard.length) t.mesh(","""  const side = (n, x, z, dir, tint, o = {}) => t.put(n, x, z, dir * R90 + (o.turn ?? rr(-0.06, 0.06)), { y: gy(x, z) + 0.01, tint, ...o }), PAINT = [0xc93a2e, 0x2f6fb4, 0x2f8f5b, 0xe2b32e, 0xe9e7df]; // dir 1: nose forwards
  if (id === 'A') {
    for (const [z, c] of [[-6.4, 1], [-9.3, 2], [-12.2, 0]]) side('trike', 7.3, z, 1, PAINT[c], { turn: 0.5 }); side('trike', 6.9, 3.2, 1, PAINT[3], { turn: 0.35 }); side('jeepney', -11.0, 49.5, -1, 0xd9dde0); side('trike', -10.6, 31, -1, PAINT[4]); side('trike', 7.6, -45.5, 1, PAINT[2]);
    for (const [x, z, d, c] of [[8.9, 13.2, 0.2, 0], [8.9, 14.1, 0.1, 1], [7.0, -51.3, 1, 4], [-11.8, 55.2, -1, 0], [8.7, 35.6, 0.6, 1]]) side('moto', x, z, d, PAINT[c]); side('stall', 8.7, 77, -1, 0x2f6cb0); t.sign('small14', 7.32, 2.3, 77, -R90, 1.5, 0, { back: false });
    for (const [z0, z1, y0, y1, k] of [[-2, -2.5, 6.2, 6.6, 0], [-6, -7, 6.3, 6.4, 0], [4, 4.5, 6.2, 6.5, 0], [10, 9, 6.4, 6.2, 1], [-13, -14, 6.4, 6.3, 1], [-20, -21, 6.5, 6.2, 0]]) t.bunting(V(px, y0, z0), V(-12.6, y1, z1), rr(0.5, 0.8), k); yard.push([5.4, 9.2, -15, -4]);
  } else { side('trike', 7.2, 9.4, 1, PAINT[1]); side('moto', 7.6, -17, 1, PAINT[0]); side('stall', 8.6, 31, -1, 0xd9722c); t.sign('small14', 7.22, 2.3, 31, -R90, 1.5, 0, { back: false }); side('trike', -11, 73, -1, PAINT[3]); yard.push([4.8, 9.4, 27.5, 34.5]); }
  if (yard.length) t.mesh(""")
rep("0x000000","0x000000") if "0x000000" in s else None
# parked things: city
rep("  t.sign('tarp4', 5.35, 4.4,","""  const PAINT = [0x9c2620, 0x25518c, 0x1c1d20, 0xd8d6cf, 0x2c6b48, 0xd9a92a], row = (sx, z, n) => { for (let i = 0; i < n; i++) sx > 0 ? t.put('moto', 4.98, z + i * 1.25, R90 - 0.42 + rr(-0.08, 0.08), { y: 0.14, tint: pick(PAINT) }) : t.put('moto', -16.3, z + i * 0.72, Math.PI + 0.35 + rr(-0.12, 0.12), { y: 0.14, tint: pick(PAINT) }); }; // on the right people walk between 5.4 and 7.6 m: that strip stays free
  for (const [sx, z, n] of A ? [[1, -26, 5], [1, -70, 4], [1, 24, 3], [1, 97, 4], [-1, -30, 4], [-1, 46, 5], [-1, -98, 4]] : [[1, -52, 5], [1, 40, 4], [1, 84, 5], [-1, 18, 4], [-1, -48, 5], [-1, 70, 4]]) row(sx, z, n);
  for (const [sx, z, c] of A ? [[-1, -20, 0x2f8f5b], [-1, 30, 0xd9722c], [-1, 68, 0x2f6cb0]] : [[-1, 52, 0xd9722c], [-1, 24, 0x2f6cb0], [-1, -78, 0x2f6cb0]]) t.put('stall', sx > 0 ? 6.9 : -16.8, z, -sx * R90, { y: 0.14, tint: c });
  for (let i = 0; i < 4; i++) t.put('guard', 4.75, (A ? 44 : -66) + i * 1.65, R90 + rr(-0.05, 0.05), { y: 0.14 });
  for (const [x, z, r, n, c] of A ? [[17, -5.9, 0, 'jeepney', 0xd9dde0], [26, -5.9, 0, 'jeepney', 0x2f6fb4], [14.5, 5.9, Math.PI, 'trike', 0xc93a2e], [18, 5.9, Math.PI, 'trike', 0x2f8f5b], [-25, 5.9, Math.PI, 'jeepney', 0xc93a2e], [-22, -5.9, 0, 'trike', 0x2f6fb4]] : [[15, 5.8, Math.PI, 'jeepney', 0xe2b32e], [15, -6, 0, 'trike', 0x2f6fb4], [18.4, -6, 0, 'trike', 0xe2b32e], [-24, -5.9, 0, 'jeepney', 0xd9dde0], [-27, 5.9, Math.PI, 'trike', 0xc93a2e]]) t.put(n, x, z, r, { tint: c });
  if (!A) for (const [z, d] of [[33, 3], [38, -2], [43, 2], [49, -3], [55, 2]]) t.bunting(V(4.7, 6.3, z), V(-14.6, 6.4, z + d), rr(0.5, 0.9), z % 2 ? 0 : 1);
  t.sign('tarp4', 5.35, 4.4,""")
rep("u.env = env; u.place","u.twin = 2; u.hall = { hwy: [20, 34, 7], rural: [12, 15, 3.5], city: [8.5, 18.4, 9] }[env]; u.env = env; u.place")
rep("// ---- small geometry helpers","// tropical light: a higher sun and a deeper blue sky\nexport const LOOK = { day: { zen: 0x1f5cad, hor: 0xbdd3e4, sun: [-0.45, 0.78, -0.5], sunI: 4.4, cloud: 0.36 } };\n\n// ---- small geometry helpers")
rep("//   free(world)         give back","//   LOOK                light of its own: replaces single values of the LOOK of world.js\n//   free(world)         give back")
open(f,'w').write(s)
s=open(f).read(); rep("post(t, 'post', 'v40', 4.5","post(t, 'post', 'v60', 4.5"); open(f,'w').write(s)
s=open(f).read()
a=s.index("const HOUSES = "); b=s.index("const PARKED")
s=s[:a]+"""const HOUSES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'r1', 'r2', 'r3', 'r4', 'r5'], SHEETS = ['city', 'rural', 'props', 'veh', 'sky'], GLOW = ['city', 'rural', 'sky']; // pictures, and those with lit windows at night
"""+s[b:]
rep("GLOW.length + 6;","GLOW.length + 7;")
rep("let SIGN = null, SLOT = null","let SIGN = null, SLOT = null, PLOT = null")
rep("await Promise.all([model(), ","const plan = json('img/ph/atlas.json').then((j) => { PLOT = j; tick(); }); await Promise.all([plan.then(model), ")
rep("GEO[o.name] = q; }); tick();","""if (PLOT[o.name]) { const [, x, y, turn, W, H] = PLOT[o.name], uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, x + W * (turn ? v : u), y + H * (turn ? 1 - u : v)); } } GEO[o.name] = q; }); tick();""")
rep("vertexColors: n === 'props' || n === 'veh'","vertexColors: n !== 'sky'")
a=s.index("    const one = [[], [], []];"); b=s.index("    const green = ")
s=s[:a]+"""    const one = {}; for (const [n, l] of this.l) { // houses share a picture per kind of road, street furniture another: joined into one mesh each; small things that may vanish at a distance apart
      const pose = ([x, y, z, ry, s, , sy]) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); return o.matrix; };
      if (/^t\\d/.test(n)) { const im = new THREE.InstancedMesh(GEO[n], k.sky, l.length); l.forEach((q, i) => { im.setMatrixAt(i, pose(q)); im.setColorAt(i, c.set(q[5])); }); im.frustumCulled = false; this.g.add(im); continue; }
      const G = GEO[n], nv = G.attributes.position.count, bag = (one[PLOT[n] ? PLOT[n][0] : PARKED.includes(n) ? 'veh' : SMALL.test(n) ? 'small' : 'props'] ??= []); for (const q of l) { const g = G.clone().applyMatrix4(pose(q)), a = new Float32Array(nv * 3); c.set(q[5]); for (let i = 0; i < nv; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); bag.push(g); } }
    for (const n in one) this.mesh(merge(one[n], true), n === 'small' ? k.props : k[n], n !== 'small', n === 'small' || n === 'veh');
"""+s[b:]
open(f,'w').write(s)
s=open(f).read()
rep("for (const n of SHEETS) k[n] = baked(w, n);","for (const n of SHEETS) k['x' + n] = baked(w, n); /* x: a picture made in Blender */")
rep("n === 'small' ? k.props : k[n], n !== 'small'","n === 'small' ? k.xprops : k['x' + n], n !== 'small'"); rep("k.sky, l.length","k.xsky, l.length"); rep("for (const n of GLOW) k[n].emissive","for (const n of GLOW) k['x' + n].emissive")
open(f,'w').write(s)
s=open(f).read()
rep("s.uniforms.uWet = w.fx.uWet; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uWet;')","s.uniforms.uWet = w.fx.uWet; s.uniforms.uDark = w.phM.dark; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vRaw; varying vec3 vBent;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vRaw; uniform float uWet, uDark;')")
rep("diffuseColor.rgb*=mix(1.,.72,uWet);')","diffuseColor.rgb*=mix(1.,.72,uWet)*mix(1.,mix(.10,1.,smoothstep(17.,3.,vRaw.y)),uDark); /* street light does not reach up there */')")
rep("const m = new THREE.MeshStandardMaterial({ map: TX[n], vertexColors: n !== 'sky'","const m = new THREE.MeshStandardMaterial({ defines: { STANDARD: '', ROAD_FX: 1 }, map: TX[n], vertexColors: n !== 'sky'")
rep("near: { value: 1 } }","near: { value: 1 }, dark: { value: 0 } }")
rep("k['x' + n].emissiveIntensity = e * (n === 'sky' ? 0.8 : 1); k.shop.emissiveIntensity = p.night * 0.5 + dim * 0.12;","k['x' + n].emissiveIntensity = e * { sky: 0.7, city: 1.5, rural: 1.2 }[n]; k.dark.value = p.night; k.shop.emissiveIntensity = p.night * (env === 'rural' ? 0.13 : 0.5) + dim * 0.12;")
rep("t.sign('small14', 7.32, 2.3, 77,","t.sign('small14', 7.41, 1.98, 77,"); rep("t.sign('small14', 7.22, 2.3, 31,","t.sign('small14', 7.31, 1.98, 31,")
rep("  if (A) t.put('foot',","  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; t.poolL.push(new THREE.PlaneGeometry(6, 9).rotateX(-R90).translate(s > 0 ? 6.6 : -16.6, 0.17, -100 + i * 18 + rr(-4, 4))); }\n  if (A) t.put('foot',")
rep("R('r4', -83, 14, { turn: -0.1 });","R('r4', -83, 14, { turn: -0.1 }); for (const [x, z] of [[8.6, 10.4], [8.4, -47], [-11.6, 52], [11, 27], [-14, 17]]) t.poolL.push(new THREE.PlaneGeometry(7, 9).rotateX(-R90).translate(x, 0.05, z));")
open(f,'w').write(s)
s=open(f).read()
rep("ln(cr*3.,.017)*smoothstep(.42,.5,","ln(cr*3.,.017)*${f(o.crack ?? 1)}*smoothstep(.42,.5,"); rep("float seam=ln(","al*=${f(o.crack ?? 1)}; float seam=ln(") if False else None
rep("zmod: 2400, patch: 0.012 }","zmod: 2400, patch: 0.012, crack: 0.4 }"); rep("k.hwy = roadMat(w, 'asphalt', { color: 0xf0f1f4","k.hwy = roadMat(w, 'asphalt', { color: 0xd6d8dc")
open(f,'w').write(s)
