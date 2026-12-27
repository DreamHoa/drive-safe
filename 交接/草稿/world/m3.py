from ed import W
w=W()
w.rep("if (gap > 0. && at.y < 4.) reflectedLight","if (gap > .15 && at.y < 3.) reflectedLight")
w.rep("(.55 + .45 * sin(at.z * .83) * sin(at.z * .31));","(.55 + .45 * sin(at.z * .83) * sin(at.z * .31)) * max(.2, dot(geometryNormal, viewMatrix[1].xyz));")
w.rep("fade = 1. - dz * dz / 225.;","fade = 1. - abs(dz * dz * dz) / 3375.;")
w.rep("smoothstep(.02, .5, l.y) * 72. / (d * d + 6.) * fade * fade;","smoothstep(-.15, .3, l.y) * 135. / (d * d + 8.) * fade;")
w.rep("smoothstep(1., 5.5, f) * d / .65)","smoothstep(.2, 3.4, f) * d / .65)")
w.rep("mix(.8 + 1.5 * exp(-q * q)","mix(.8 + 1.9 * exp(-q * q)")
w.rep("p.night * 1.15 + Math.max(0, p.lamps - p.night) * 0.4)","p.night * 1.7 + Math.max(0, p.lamps - p.night) * 0.5)")
w.rep("(h.y<.22?.04:.35+1.5*h.y*h.y)","(h.y<.12?.04:.4+1.4*h.y*h.y)")
w.rep("sun: [0.32, 0.095, -0.94], sunC: 0xff9a52, sunI: 3,","sun: [0.3, 0.15, -0.94], sunC: 0xff9048, sunI: 2.9,")
w.rep("pic: ['sky_dusk', 0.33, 0.285, 0.27]","pic: ['sky_dusk', 0.29, 0.24, 0.225]")
w.rep("hor: 0xb48570,","hor: 0xad7d66,")
# no single glint may flood the picture
w.rep("// Haze glows towards a low sun.","THREE.ShaderChunk.opaque_fragment = '#ifdef STANDARD\\noutgoingLight = min(outgoingLight, vec3(9.));\\n#endif\\n' + THREE.ShaderChunk.opaque_fragment; // no single glint may flood the picture\n// Haze glows towards a low sun.")
# spray
w.rep("    this.splash = mk(","""    { // spray thrown up by wheels: soft puffs that grow and thin out behind each car, up to 90 at once
      const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 u; varying float a, r; void main(){ vec3 c=instanceMatrix[3].xyz; a=instanceMatrix[1][1]; r=instanceMatrix[2][2]; u=position.xy; vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*instanceMatrix[0][0]*vec2(1.25,1.); a*=smoothstep(2.,9.,-v.z); gl_Position=projectionMatrix*v; }',
        fragmentShader: 'varying vec2 u; varying float a, r; uniform vec3 c; void main(){ float l=length(u), n=sin(u.x*4.+r*9.)*sin(u.y*5.-r*7.)*.5+sin(u.x*9.-r*5.)*sin(u.y*8.+r*3.)*.3; float m=smoothstep(1.,.1,l+n*.28); gl_FragColor=vec4(c*.92,a*m*m); }' }), 90); q.count = 0; q.frustumCulled = false; q.renderOrder = 7; this.scene.add(q); this.mist = q; }
    this.splash = mk(""")
w.rep("  // One picture. kind: 0 the driver's eyes","""  // Spray behind everything that rolls fast on a wet road.
  spray(S, time, z) {
    const q = this.mist, wet = this.P.rain, m = (this.mm ??= new THREE.Matrix4()); let n = 0; q.visible = wet > 0.02; if (!q.visible) return;
    const trail = (x, back, v, big, dir, id) => { const k = Math.min(1, Math.max(0, v - 7) / 18) * wet; if (k <= 0) return; for (let j = 0; j < 6 && n < 90; j++) { const f = (j + ((time * v) / 2.2 + id * 0.37) % 1) / 6, d = 0.2 + f * (big ? 17 : 11), s = (big ? 0.75 : 0.5) + f * (big ? 2.1 : 1.35), pz = back + dir * d; m.elements.fill(0); m.elements[0] = s; m.elements[5] = k * (big ? 0.3 : 0.22) * Math.min(1, f * 9) * (1 - f) ** 1.3; m.elements[10] = (id * 1.7 + j * 2.3 + Math.floor((time * v) / 2.2 + id * 0.37)) % 6.28; m.elements[12] = x + bendX(z, pz) + (j % 2 ? 0.55 : -0.55); m.elements[13] = s * 0.62; m.elements[14] = pz; m.elements[15] = 1; q.setMatrixAt(n++, m); } };
    const near = S.actors.filter((a) => !a.hidden && a.u > 7 && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 170).sort((a, b) => Math.abs(a.s - S.ego.s) - Math.abs(b.s - S.ego.s)); for (const a of near.slice(0, 9)) { const c = Math.cos(a.h) < 0 ? -1 : 1; trail(a.x * this.sd, -(a.s - (c * a.l) / 2), a.u, a.l > 6.5, c, (a.id * 7) % 11); }
    for (const [i, o] of this.opp.entries()) if (o.z > -20 && o.z < 170) trail(o.x * this.sd, z - o.z - 2.4, o.v, false, -1, i);
    q.count = n; q.instanceMatrix.needsUpdate = true;
  }
  // One picture. kind: 0 the driver's eyes""")
w.rep("this.sky.position.copy(C.position); this.lightAt(z);","this.sky.position.copy(C.position); this.lightAt(z); this.spray(S, time, z);")
w.save()
