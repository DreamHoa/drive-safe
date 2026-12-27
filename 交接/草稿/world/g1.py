from ed import W
import re
w=W()
# --- sky photographs
a=w.s.index("const LOOK = {"); b=w.s.index("const NUM = [",a)
w.s=w.s[:a]+"""// hor: haze and far hills, the colour the photograph has just above the horizon. pic: photograph of the sky (image, brightness of red, green, blue).
const LOOK = {
  day: { zen: 0x2b68b4, hor: 0xa3b1bd, sun: [-0.45, 0.76, -0.55], sunC: 0xfff0d8, sunI: 4.6, amb: 1.2, fog: 0.0009, exp: 1.02, cc: 0xffffff, disc: 1, pic: ['sky_day', 0.31, 0.335, 0.32] },
  overcast: { zen: 0x8b979f, hor: 0xacb1ba, sun: [0.3, 0.8, -0.3], sunC: 0xeef2f5, sunI: 0.6, amb: 1.35, fog: 0.0019, exp: 1.02, cc: 0xaeb7bd, pic: ['sky_overcast', 0.78, 0.77, 0.74] },
  rain: { zen: 0x59646c, hor: 0x83868a, sun: [0.3, 0.85, -0.2], sunC: 0xdfe6ea, sunI: 0.25, amb: 1.2, fog: 0.005, exp: 1.08, cc: 0x788289, wet: 1, lamps: 0.55, rain: 1, pic: ['sky_rain', 0.29, 0.315, 0.35] },
  dusk: { zen: 0x3a5480, hor: 0xa79a90, sun: [0.55, 0.09, -0.85], sunC: 0xffb27a, sunI: 2.2, amb: 1.2, fog: 0.0013, exp: 1.05, cc: 0xdc9f88, lamps: 0.5, disc: 0.5, pic: ['sky_dusk', 0.42, 0.4, 0.4] },
  night: { zen: 0x05070d, hor: 0x141a26, sun: [-0.3, 0.7, 0.4], sunC: 0x8fa6cc, sunI: 0.2, amb: 0.7, fog: 0.002, exp: 1.2, cc: 0x10151e, lamps: 1, night: 1 },
  fog: { zen: 0xb0b6b9, hor: 0xb3b9bc, sun: [0.2, 0.9, -0.2], sunC: 0xffffff, sunI: 0.25, amb: 1.15, fog: 0.024, exp: 0.98, cc: 0xb4babd, wet: 0.35, lamps: 0.55 },
};
"""+w.s[b:]
w.rep("'exp', 'cloud', 'wet'","'exp', 'wet'")
w.rep("for (const k of COL) o[k] = col(l[k]); return o; };","for (const k of COL) o[k] = col(l[k]); o.pa = o.pb = { t: l.pic?.[0], v: l.pic ? new THREE.Vector4(l.pic[1], l.pic[2], l.pic[3], 1) : new THREE.Vector4(), yaw: Math.atan2(l.sun[0], -l.sun[2]) }; o.mix = 0; return o; }; // pa, pb, mix: from one sky photograph to the next")
a=w.s.index("    this.skyU = {"); b=w.s.index("    this.sky = new THREE.Mesh(new THREE.SphereGeometry",a)
w.s=w.s[:a]+"""    this.skyU = { zen: { value: col(0) }, hor: { value: col(0) }, sun: { value: V3(0, 1, 0) }, sunC: { value: col(0xffffff) }, cc: { value: col(0xffffff) }, night: { value: 0 }, disc: { value: 1 }, ta: { value: null }, tb: { value: null }, va: { value: new THREE.Vector4() }, vb: { value: new THREE.Vector4() }, yaw: { value: new THREE.Vector2() }, mx: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, toneMapped: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sun,sunC,cc; uniform float night,disc,mx; uniform sampler2D ta,tb; uniform vec4 va,vb; uniform vec2 yaw;
      float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      // the upper half of a real sky; the sun stands in the middle of the picture. Stored as the square root of brightness / 4.
      vec3 pic(sampler2D t,vec4 v,vec3 r,float w,vec3 plain){ if(v.w<.5) return plain; vec3 c=textureLod(t,vec2(.5+(atan(r.x,-r.z)-w)/6.28318,clamp(asin(r.y)/1.5708,.002,.998)),0.).rgb; return mix(hor,c*c*4.*v.rgb,smoothstep(-.005,.05,r.y)); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(y,.46)); vec3 r=normalize(vec3(v.x,y,v.z)); c=mix(pic(ta,va,r,yaw.x,c),pic(tb,vb,r,yaw.y,c),mx);
        float s=max(dot(v,normalize(sun)),0.); c+=sunC*disc*(pow(s,90.)*.2+smoothstep(.99985,.99995,s)*24.);
        if(night>.3&&v.y>.05){ vec2 g=v.xz/v.y*160.; float st=step(.9992,h(floor(g)+.5)); vec2 gf=fract(g)-.5; c+=st*vec3(.1)*smoothstep(.45,.1,length(gf))*smoothstep(.1,.5,v.y)*night; }
        gl_FragColor=vec4(c,1.); }` });
"""+w.s[b:]
w.rep("u.sun.value.copy(p.sun); u.cloud.value = p.cloud; u.night.value","u.sun.value.copy(p.sun); u.night.value")
w.rep("u.disc.value = p.disc; }","u.disc.value = p.disc; const T0 = (q) => (q.t?.isTexture ? q.t : this.tx[q.t] || this.tx.sky_day); u.ta.value = T0(p.pa); u.tb.value = T0(p.pb); u.va.value.copy(p.pa.v); u.vb.value.copy(p.pb.v); u.yaw.value.set(p.pa.yaw, p.pb.yaw); u.mx.value = p.mix; }")
w.rep("this.skyU.t.value = time; ","")
w.rep("keep[k] = u[k].value?.clone ? u[k].value.clone() : u[k].value;","keep[k] = u[k].value?.isTexture || !u[k].value?.clone ? u[k].value : u[k].value.clone();")
w.rep("if (u[k].value?.copy) u[k].value.copy(keep[k])","if (u[k].value?.copy && !u[k].value.isTexture) u[k].value.copy(keep[k])")
w.rep("this.from.sun.copy(this.P.sun);","this.from.sun.copy(this.P.sun); this.from.pa = this.P.mix > 0.5 ? this.P.pb : this.P.pa;")
w.rep("this.P.sun.copy(a.sun).lerp(b.sun, k).normalize();","this.P.sun.copy(a.sun).lerp(b.sun, k).normalize(); this.P.pa = a.pa; this.P.pb = b.pa; this.P.mix = k;")
w.rep("let n = 0; const img = [","let n = 0; const skies = ['day', 'overcast', 'rain', 'dusk'], img = [")
w.rep("total = img.length + ","total = img.length + skies.length + ")
w.rep("await Promise.all([loadModels(step),","await Promise.all([loadModels(step), ...skies.map(async (k) => { const t = (this.tx['sky_' + k] = await get('sky_' + k, { srgb: false, repeat: false, aniso: 1 })); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }),")
# --- foliage
w.rep("reflectedLight.indirectDiffuse += diffuseColor.rgb *","reflectedLight.directSpecular *= .25; reflectedLight.indirectSpecular *= .12; // glancing light would bleach the flat pictures of trees\\n reflectedLight.indirectDiffuse += diffuseColor.rgb *")
w.rep("  leafy(q, through) {","""  // Leaves: slightly larger sprays, lit as one round crown rather than leaf by leaf, and darker towards the inside.
  crown(g) {
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = V3(), s = V3(), v = V3(), q = V3(), m = V3(), ao = new Float32Array(N * 3); for (let i = 0; i < N; i++) c.add(v.fromBufferAttribute(p, i)); c.divideScalar(N); for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).sub(c); s.x += v.x * v.x; s.y += v.y * v.y; s.z += v.z * v.z; } s.set(Math.sqrt(s.x / N), Math.sqrt(s.y / N), Math.sqrt(s.z / N)).multiplyScalar(1.9);
    for (let i = 0; i < N; i += 4) { m.set(0, 0, 0); for (let j = 0; j < 4; j++) m.add(v.fromBufferAttribute(p, i + j)); m.divideScalar(4); q.copy(m).sub(c).divide(s); const r = Math.min(1, q.length()), k = (0.3 + 0.7 * r * r) * (0.82 + 0.18 * Math.max(-1, Math.min(1, q.y))); q.normalize(); for (let j = 0; j < 4; j++) { v.fromBufferAttribute(p, i + j).sub(m).multiplyScalar(1.28).add(m); p.setXYZ(i + j, v.x, v.y, v.z); v.fromBufferAttribute(n, i + j).multiplyScalar(0.45).add(q).normalize(); n.setXYZ(i + j, v.x, v.y, v.z); ao.fill(k, (i + j) * 3, (i + j) * 3 + 3); } }
    g.setAttribute('color', new THREE.BufferAttribute(ao, 3)); return g;
  }
  leafy(q, through) {""")
w.rep("    bark.repeat.set(m.rep[0]","    this.crown(geo[1]); bark.repeat.set(m.rep[0]")
w.rep("multiplyScalar(0.78), alphaTest: 0.38,","multiplyScalar(0.8), vertexColors: true, alphaTest: 0.38,")
w.rep("roughness: 0.8 }), 0.32);","roughness: 0.8 }), 0.5);")
w.rep("color: 0xaab0a0, alphaTest: 0.4,","color: 0xb4b8a4, alphaTest: 0.4,")
w.rep("roughness: 0.9 }), 0.22);","roughness: 0.9 }), 0.35);")
# far to the side the pictures stay on; only trees next to the road become full models
w.rep("{ float dz = cameraPosition.z - (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).z; if (dz < HIDE_NEAR","{ float dz = cameraPosition.z - (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).z, dx = abs(instanceMatrix[3].x + 4.5); if (dx < NEAR_X && dz < HIDE_NEAR")
w.rep("if (d > t.near || d < -14) continue;","if (d > t.near || d < -14 || Math.abs(x + 4.5) >= NEAR_X) continue;")
w.rep("im.defines = { HIDE_NEAR: near.toFixed(1) };","im.defines = { HIDE_NEAR: near.toFixed(1), NEAR_X: NEAR_X.toFixed(1) };")
w.rep("const SMALL = 1,","const NEAR_X = 21.5; // m either side of the middle of the road where trees are full models\nconst SMALL = 1,")
w.rep("im.setColorAt(i, c.setScalar(0.82 + 0.3 * ((Math.sin(x * 12.9 + z * 7.3) + 1) / 2)));","im.setColorAt(i, this.tint(c, x, z));")
w.rep("t.inst[1].setColorAt(n, c.setScalar(0.82 + 0.3 * ((Math.sin(x * 12.9 + tz * 7.3) + 1) / 2)));","t.inst[1].setColorAt(n, this.tint(c, x, tz));")
w.rep("  growNear(env, P, z) {","  tint(c, x, z) { const a = Math.sin(x * 12.9 + z * 7.3), b = Math.sin(x * 5.1 - z * 3.7), k = 0.95 + 0.17 * a; return c.setRGB(k * (1.02 + 0.13 * b), k, k * (0.92 - 0.12 * b)); } // no two trees quite the same green\n  growNear(env, P, z) {")
# --- asphalt
a=w.s.index("        vec2 rp=vec2(vRaw.x,mod(vRaw.z,2100.));"); b=w.s.index("        gPud=uWet*",a)
w.s=w.s[:a]+"""        vec2 rp=vec2(vRaw.x,mod(vRaw.z,2100.)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4, far=distance(vBent,cameraPosition); diffuseColor.rgb*=(.9+.2*big)*(.95+.1*vn(rp*vec2(7.,.035)+40.))*(1.+.4*smoothstep(12.,140.,far));
        float lx=abs(fract((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5)-.5)*${w.toFixed(2)}; float tr=exp(-pow((lx-.8)/.34,2.)); diffuseColor.rgb*=1.-.1*tr-.13*exp(-lx*lx*7.)*(.5+vn(rp*vec2(.4,.02)));
        float seam=smoothstep(.016,.004,abs(lx-${(w / 2).toFixed(2)}+.14+.02*vn(rp*vec2(0.,.6)))); diffuseColor.rgb*=1.-.3*seam*smoothstep(90.,30.,far);
        float cr=abs(vn(rp*vec2(.55,.16)+3.)-.5); float crk=smoothstep(.009,.002,cr)*step(.84,vn(rp*.05+9.)); diffuseColor.rgb*=1.-.3*crk;
        { vec2 pc=vec2(floor((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5),floor(rp.y/19.)); float q=hh(pc+3.7); if(q>${patch}){ vec2 pq=vec2(lx/${w.toFixed(2)}*2.,abs(fract(rp.y/19.)-.5)*2.); float pe=smoothstep(.93,.925,pq.x)*smoothstep(.3+q*.4,.297+q*.4,pq.y); diffuseColor.rgb*=1.-.17*pe; } } // a mended stretch of one lane now and then
"""+w.s[b:]
w.rep("roadFx(m, lanes, w) {","roadFx(m, lanes, w, patch = 0.975) {")
w.rep("0, 3.3), rural:","0, 3.3, 0.93), rural:")
w.rep("'road' + lanes + w;","'road' + lanes + w + patch;")
# --- hood
w.rep("this.hood.position.y = -0.085; c.add(this.hood);","this.hood.position.y = -0.085; c.add(this.hood); this.hood.material.envMap = this.scene.environment; // its own strength: seen through a tinted windscreen")
w.rep("this.scene.environmentIntensity = p.amb;","this.scene.environmentIntensity = p.amb; this.hood.material.envMapIntensity = p.amb * 0.62;")
# --- woods along the motorway
a=w.s.index("      for (let i = 0; i < 210; i++) { const s = i % 2 ? 1 : -1, d = 7 +"); b=w.s.index("for (const q in L) this.plant(tile, env, q, L[q]);",a)
w.s=w.s[:a]+"""      // a planted belt of trees along both sides, thick with a few gaps, bushes under its edge, loose trees behind
      const put = (s, d, z, kind, h) => { const x = s > 0 ? 9 + d : -26.6 - d; L[kind].push([x, z, h, rr(0, 6), y(x, z)]); }, thick = (s, z) => 0.62 + 0.5 * Math.sin(z * k * 2 + s) + 0.3 * Math.sin(z * k * 5 + s * 2.2), tree = () => { const q = T.rand(); return q < 0.46 ? 'oak' : q < 0.86 ? 'ash' : 'pine'; };
      for (const s of [1, -1]) { [6.8, 11, 15, 20, 26, 33, 42].forEach((d, i) => { for (let z = -P / 2; z < P / 2; z += i ? 5.2 : 7.5) { const zz = z + rr(-2, 2); if (T.rand() > thick(s, zz) + i * 0.05) continue; const q = tree(); put(s, d + rr(-1.4, 1.4), zz, q, (q === 'pine' ? rr(9, 14) : rr(7, 11.5)) * (i ? 1 : 0.85)); } }); for (let i = 0; i < 60; i++) put(s, 50 + 130 * T.rand(), rr(-P / 2, P / 2), tree(), rr(8, 14)); for (let i = 0; i < 95; i++) { const z = rr(-P / 2, P / 2); if (T.rand() < thick(s, z) + 0.15) put(s, rr(8, 14), z, i % 3 ? 'bush' : 'bush2', rr(1.4, 3.2)); } for (let i = 0; i < 26; i++) put(s, rr(3.5, 7), rr(-P / 2, P / 2), i % 3 ? 'bush2' : 'bush', rr(0.7, 1.5)); }
      """+w.s[b:]
w.rep("this.plant(tile, env, 'bush', hedge);","this.plant(tile, env, 'bush2', hedge);")
w.save()
