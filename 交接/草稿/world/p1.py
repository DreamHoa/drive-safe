from ed import W
import re
w=W(); s=w.s
a=s.index("// Dipped headlights. A SpotLight stands"); b=s.index("THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo(")
s=s[:a]+"""// Headlamps: two real cones from the two lamps, fixed to the car body. Only two liberties: what faces the lamps from close by would
// blind a camera, so its light is held back softly (a pale car at 7 m keeps its shape), and road paint throws light back.
"""+s[b:]
a=s.index("    { float d = length(geometryPosition - spotLight.position); float q"); b=s.index("    #ifdef RETRO")
s=s[:a]+"    { float e = max(directLight.color.r, .001); directLight.color *= mix(1., 1. / (1. + e / 1.7), smoothstep(.12, .5, dot(geometryNormal, directLight.direction)));\n"+s[b:]
a=s.index("    { const s = new THREE.SpotLight(0xfff1de"); b=s.index("this.heads = [s]; }",a)+len("this.heads = [s]; }")
s=s[:a]+"    this.heads = [-0.62, 0.62].map((x) => { const s = new THREE.SpotLight(0xfff0dc, 0, 170, 0.62, 0.9, 1.1); s.position.set(x, 0.72, -2.3); s.target.position.set(x * 1.4 + 0.5, -0.35, -36); return s; });"+s[b:]
w.s=s
w.rep("this.cabin.U.sd.value = this.heads[0].decay = STREET.y = sd;","this.cabin.U.sd.value = STREET.y = sd;")
i=w.s.index("this.headG.rotation.set(pitch * 0.25"); j=w.s.index("*/",i)+2
w.s=w.s[:i]+"this.headG.rotation.copy(this.carG.rotation);"+w.s[j:]
w.rep("p.night * 2.05 + Math.max(0, p.lamps - p.night) * 0.2","p.night * 78 + Math.max(0, p.lamps - p.night) * 14")
# other cars' light on the road
w.rep("    this.splash = mk(","""    { // the light other cars throw on the road in front of them: a flat fan each
      const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        vertexShader: 'varying vec2 u; varying float a; void main(){ u=vec2(position.x*2.,-position.z); a=instanceMatrix[1][0]; mat4 m=instanceMatrix; m[1]=vec4(0.,1.,0.,0.); gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }',
        fragmentShader: 'varying vec2 u; varying float a; void main(){ float v=u.y*26., x=u.x*8., w=.9+v*.27, l=exp(-pow((x+.62)/w,2.))+exp(-pow((x-.62)/w,2.)); float k=smoothstep(0.,2.5,v)*exp(-v/8.)*smoothstep(1.,.6,u.y)*smoothstep(1.,.7,abs(u.x)); gl_FragColor=vec4(vec3(1.,.93,.82)*l*k*a,1.); }' }), 24); q.count = 0; q.frustumCulled = false; q.renderOrder = 4; this.scene.add(q); this.fans = q; }
    this.splash = mk(""")
w.rep("  // Spray behind everything that rolls fast on a wet road.","""  fan(S, z) {
    const q = this.fans, p = this.P, k = p.night * 0.2 + Math.max(0, p.lamps - p.night) * 0.025, m = (this.mm ??= new THREE.Matrix4()); let n = 0; q.visible = k > 0.004; if (!q.visible) return;
    const put = (x, zz, h, half) => { if (n >= 24) return; const s = Math.sin(h), c = Math.cos(h), Z0 = zz - c * half, x0 = x + s * half + bendX(z, Z0); m.set(c * 16, 0, -s * 26, x0, 0, 0, 0, 0.035, s * 16, 0, c * 26, Z0, 0, 0, 0, 1); m.elements[4] = k; q.setMatrixAt(n++, m); };
    for (const a of S.actors) if (!a.hidden && a.role !== 'parked' && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 220) put(a.x * this.sd, -a.s, a.h * this.sd, a.l / 2); for (const o of this.opp) if (o.z > -30 && o.z < 200) put(o.x * this.sd, z - o.z, Math.PI, 2.3);
    q.count = n; q.instanceMatrix.needsUpdate = true;
  }
  // Spray behind everything that rolls fast on a wet road.""")
w.rep("this.spray(S, time, z);","this.spray(S, time, z); this.fan(S, z);")
w.save()
