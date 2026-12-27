from ed import W
w=W()
w.rep("'f_office_n', 'shop0', 'shop0_n', 'shop1', 'shop1_n']","'f_office_n', 'shop', 'shop_n']")
# facades: mirrored panes, colour per building, warm light of the street lamps on the lower floors
a=w.s.index("    const X = this.tx; this.fac = "); b=w.s.index("    this.ground = new Set(",a)
w.s=w.s[:a]+"""    const X = this.tx, front = (k, o) => this.facade(S({ map: X[k], emissiveMap: X[k + '_n'], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.88, vertexColors: true, ...o })); this.fac = ['f_tower', 'f_brick', 'f_old', 'f_office'].map((k) => front(k)); this.shop = [front('shop')];
"""+w.s[b:]
w.rep("  dull(m) {","""  // House fronts. The picture's alpha marks glass, which mirrors the street. Vertex colour: paint, and in alpha how many
  // lights are on. At night the street lamps reach the lower floors.
  facade(m) {
    m.onBeforeCompile = (s) => { s.uniforms.uTown = this.fx.uTown; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\\n vAt=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vAt; uniform float uTown; float gPane=0.;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); gPane=1.-tx.a; diffuseColor.rgb*=tx.rgb;').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),gPane); diffuseColor.a=1.;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\\n roughnessFactor=mix(roughnessFactor,.07,smoothstep(.3,.8,gPane));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\n totalEmissiveRadiance*=vColor.a; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uTown*exp(-max(0.,vAt.y-2.)*.14)*(.65+.35*cos(vAt.z*.2027));'); }; m.customProgramCacheKey = () => 'facade'; return m;
  }
  paint(g, c, lit = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([c[0], c[1], c[2], lit], i * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; }
  dull(m) {""")
w.rep("uReflOn: { value: 0 } };","uReflOn: { value: 0 }, uTown: { value: 0 } };")
w.rep("this.mesh(tile, b, this.fac[f], true); const s = new THREE.Shape();","this.mesh(tile, this.paint(b, [1, 1, 1], 0.6), this.fac[f], true); const s = new THREE.Shape();")
# city blocks
w.rep("const by = this.fac.map(() => []), sh = [[], []], cap","const PAINT = [[1, 0.99, 0.96], [1, 0.93, 0.8], [0.93, 0.95, 0.98], [1, 0.87, 0.78], [0.82, 0.86, 0.9], [1, 0.96, 0.86], [0.8, 0.78, 0.74], [0.97, 0.9, 0.86]]; let last = -1;\n    const by = this.fac.map(() => []), sh = [], cap")
w.rep("q.setXY(i, (q.getX(i) * bays) / 4 + du, (q.getY(i) * floors) / 4 + dv); } by[f].push(g);","q.setXY(i, (q.getX(i) * bays) / 4 + du, (q.getY(i) * floors) / 4 + dv); } by[f].push(this.paint(g, T.choose(PAINT), rr(0.25, 1)));")
a=w.s.index("      const s = new THREE.BoxGeometry(w0 + 0.2, s0, d + 0.2)"); b=w.s.index("const top = s0 + h;",a)
w.s=w.s[:a]+"""      for (const [wd, off, ry] of [[d, w0 / 2 + 0.1, Math.PI / 2], [d, w0 / 2 + 0.1, -Math.PI / 2], [w0, d / 2 + 0.1, 0], [w0, d / 2 + 0.1, Math.PI]]) { const n = Math.max(1, Math.round((wd + 0.2) / 5)), b = (wd + 0.2) / n; for (let i = 0; i < n; i++) { let c = Math.floor(T.rand() * 16); if (c === last || (c > 13 && T.rand() < 0.4)) c = (c + 5) % 16; last = c; const p = new THREE.PlaneGeometry(b, s0).translate(-wd / 2 - 0.1 + (i + 0.5) * b, s0 / 2, off).rotateY(ry).translate(x, 0, z), q = p.attributes.uv; for (let j = 0; j < 4; j++) q.setXY(j, ((c % 4) + 0.004 + 0.992 * q.getX(j)) / 4, (3 - (c >> 2) + 0.004 + 0.992 * q.getY(j)) / 4); sh.push(this.paint(p, [1, 1, 1], T.rand() < 0.85 ? rr(0.7, 1) : 0.05)); } }
      """+w.s[b:]
w.rep("sh.forEach((l, i) => l.length && this.mesh(tile, mergeG(l), this.shop[i]));","this.mesh(tile, mergeG(sh), this.shop[0]);")
w.rep("translate(x - s * (i - 1) * -0.42, 6.2,","translate(x - s * (i - 1) * 0.42, 6.2,")
w.rep("(f.emissiveIntensity = p.night * 0.75 + Math.max(0, p.lamps - p.night) * 0.3)","(f.emissiveIntensity = p.night * 0.42 + Math.max(0, p.lamps - p.night) * 0.2)")
w.rep("this.town.intensity = this.env === 'city' ? p.night * 0.55 : 0;","this.town.intensity = this.env === 'city' ? p.night * 0.3 : 0; this.fx.uTown.value = p.night * 0.12 + (p.lamps - p.night) * 0.02;")
# street trees are pruned: nothing hangs below about 2.6 m
w.rep("const fine = this.crown(","if (m.aspect > 0.8 && m.aspect < 1) this.prune(geo); const fine = this.crown(")
w.rep("  // every spray of leaves becomes n","""  prune([bark, leaf]) {
    const keep = (g, n, ok) => { const ix = g.index.array, l = []; for (let i = 0; i < ix.length; i += n) if (ok(g.attributes.position, ix.subarray(i, i + n))) l.push(...ix.subarray(i, i + n)); return l; }, far = (p, j) => p.getY(j) < 0.34 && Math.hypot(p.getX(j), p.getZ(j)) > 0.075;
    bark.setIndex(keep(bark, 3, (p, t) => !t.some((j) => far(p, j)))); const p = leaf.attributes, l = [], f = { position: 3, normal: 3, uv: 2 }, out = { position: [], normal: [], uv: [] }, ix = leaf.index.array; let n = 0;
    for (let q = 0; q < p.position.count / 4; q++) { let low = 0; for (let j = 0; j < 4; j++) low += p.position.getY(q * 4 + j) < 0.36; if (low > 1) continue; for (const k in f) for (let j = 0; j < 4 * f[k]; j++) out[k].push(p[k].array[q * 4 * f[k] + j]); for (let j = 0; j < 6; j++) l.push(ix[q * 6 + j] - q * 4 + n); n += 4; }
    for (const k in f) leaf.setAttribute(k, new THREE.Float32BufferAttribute(out[k], f[k])); leaf.setIndex(l);
  }
  // every spray of leaves becomes n""")
w.save()
