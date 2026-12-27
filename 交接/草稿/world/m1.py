from ed import W
w=W()
# --- headlamps: a bright pool 6-22 m ahead with soft sides, light climbing to the right verge
w.rep("float cut = -.0092 + clamp(x * g * .27, 0., .028), lit = smoothstep(cut + .0045, cut - .002, dot(ray, up) * g), wide = x / (5.2 + .15 * f);",
      "float a = x * g, cut = -.0092 + clamp(a * .27, 0., .028) + clamp((a - .13) * .4, 0., .14) + clamp((-a - .24) * .3, 0., .05), lit = smoothstep(cut + .0045 + .1 * max(cut, 0.), cut - .002, dot(ray, up) * g), wide = (x - .05 * f) / (3.5 + .23 * f);")
w.rep("(mix(.055, 1., lit) * exp(-pow(d / 50., 1.5) - wide * wide) * smoothstep(1.5, 6.5, f) * d / .65)","(mix(.06, 1., lit) * exp(-pow(d / 50., 1.5) - wide * wide) * smoothstep(1., 5.5, f) * d / .65)")
w.rep("directLight.color *= mix(1., min(1., (1.9 + .075 * d) * .65 / d), smoothstep(.1, .45, dot(geometryNormal, directLight.direction))); }`);",
"""float q = (d - 9.) / 11.; directLight.color *= mix(.8 + 1.5 * exp(-q * q), min(1., (1.55 + .06 * d) * .65 / d), smoothstep(.1, .45, dot(geometryNormal, directLight.direction)));
    #ifdef RETRO
      directLight.color *= 2.2; // glass beads in the paint
    #endif
    }`) + `
  #ifdef STANDARD
  if (uStreet.x > 0.) { // street lamps every 30 m on both kerbs, and the light that falls out of the shops: x lamps, y side of the road, z shops
    vec3 at = cameraPosition + geometryPosition * mat3(viewMatrix); IncidentLight lamp; lamp.visible = true; float dz = (fract(at.z / 30.) - .5) * 30.;
    for (int i = 0; i < 2; i++) { vec3 l = vec3((i == 0 ? 2.5 : -12.4) * uStreet.y - at.x, 8.5 - at.y, -dz); float d = length(l), fade = 1. - dz * dz / 225.; l /= d;
      lamp.color = vec3(1., .74, .45) * uStreet.x * smoothstep(.02, .5, l.y) * 72. / (d * d + 6.) * fade * fade; lamp.direction = normalize((viewMatrix * vec4(l, 0.)).xyz); RE_Direct( lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
    float x = at.x * uStreet.y, gap = x > -4.95 ? 11.4 - x : x + 21.3; if (gap > 0. && at.y < 4.) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .9, .76) * uStreet.z * exp(-gap / 3.2) * (.55 + .45 * sin(at.z * .83) * sin(at.z * .31));
  }
  #endif`;
const STREET = { x: 0, y: 1, z: 0, w: 0 }; for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.uStreet = { value: STREET }; // one object for all materials
THREE.ShaderChunk.lights_pars_begin = '#ifdef STANDARD\\nuniform vec4 uStreet;\\n#endif\\n' + THREE.ShaderChunk.lights_pars_begin;""")
w.rep("p.night * 1.6 + Math.max(0, p.lamps - p.night) * 0.2","p.night * 1.9 + Math.max(0, p.lamps - p.night) * 0.2")
w.rep("for (const z of [19, 50, 81, 110])","for (const z of [15, 45, 75, 105])")
w.rep("this.town.intensity = this.env === 'city' ? p.night * 0.17 : 0; this.fx.uTown.value = p.night * 0.12 + (p.lamps - p.night) * 0.02;",
"""const glow = p.night + Math.max(0, p.lamps - p.night) * 0.18, own = this.env === 'city' && this.country === 'cn'; STREET.x = own ? glow : 0; STREET.z = own ? p.night * 0.5 + Math.max(0, p.lamps - p.night) * 0.1 : 0;
    this.town.intensity = this.env === 'city' ? p.night * (own ? 0.07 : 0.17) : 0; this.fx.uTown.value = p.night * 0.12 + (p.lamps - p.night) * 0.02;""")
w.rep("m.pool.opacity = p.night * 0.26 + Math.max(0, p.lamps - p.night) * 0.05;","m.pool.opacity = own ? 0 : p.night * 0.26 + Math.max(0, p.lamps - p.night) * 0.05;")
w.rep("this.cabin.U.sd.value = this.heads[0].decay = sd;","this.cabin.U.sd.value = this.heads[0].decay = STREET.y = sd;")
# --- windows: every room its own lamp, curtain or darkness
w.rep("  facade(m) {","  facade(m, bays = 0) { // bays: rooms across the picture (4 floors high); 0 for shops")
w.rep("totalEmissiveRadiance*=vColor.a; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uTown*exp(-max(0.,vAt.y-2.)*.14)*(.65+.35*cos(vAt.z*.2027));');",
"""totalEmissiveRadiance*=vColor.a; ' + (bays ? `{ vec2 g=vMapUv*vec2(${bays}.,4.), c=floor(g), f=fract(g); vec3 h=fract(sin(vec3(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1)),dot(c,vec2(73.1,52.2)))+vColor.a*61.)*43758.5); float e=dot(emissive,vec3(.333));
        vec3 t=h.x<.55?vec3(1.,.66,.33):h.x<.8?vec3(1.,.84,.6):vec3(.8,.93,1.); float drawn=step(.5,h.z), lamp=exp(-dot((f-vec2(.5,.66))*vec2(1.5,2.),(f-vec2(.5,.66))*vec2(1.5,2.))*3.);
        totalEmissiveRadiance=pow(dot(texture2D(emissiveMap,vMapUv).rgb,vec3(.333)),1.6)*e*(.55+.45*vColor.a)*t*(h.y<.22?.04:.35+1.5*h.y*h.y)*mix(.35+1.1*lamp,.62+.2*sin(f.x*95.)*sin(f.x*23.),drawn); }` : '') + ` totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uTown*exp(-max(0.,vAt.y-2.)*.1);`);""")
w.rep("m.customProgramCacheKey = () => 'facade'; return m;","m.customProgramCacheKey = () => 'facade' + bays; return m;")
w.rep("front = (k, o) => this.facade(S({","front = (k, n) => this.facade(S({")
w.rep("roughness: 0.88, vertexColors: true, ...o }));","roughness: 0.88, vertexColors: true }), n);")
w.rep("'f_office'].map((k) => front(k));","'f_office'].map((k) => front(k, k === 'f_office' ? 12 : 4));")
w.rep("(f.emissiveIntensity = p.night * 0.42 + Math.max(0, p.lamps - p.night) * 0.2)","(f.emissiveIntensity = p.night * 1.15 + Math.max(0, p.lamps - p.night) * 0.4)")
w.rep("p.night * 0.36 + Math.max(0, p.lamps - p.night) * 0.26)","p.night * 0.5 + Math.max(0, p.lamps - p.night) * 0.3)")
w.rep("this.skyU.hor.value.lerp(col(0x3a3430), p.night * 0.7); this.scene.fog.color.copy(this.skyU.hor.value); }","this.skyU.hor.value.lerp(col(0x3b3540), p.night * 0.6); this.skyU.zen.value.lerp(col(0x0a1428), p.night * 0.8); this.scene.fog.color.copy(this.skyU.hor.value); }")
# --- weather and evening
w.rep("hor: 0x83868a, sun: [0.3, 0.85, -0.2], sunC: 0xdfe6ea, sunI: 0.25, amb: 1.2, fog: 0.005, exp: 1.08, cc: 0x788289, wet: 1, lamps: 0.55, rain: 1, pic: ['sky_rain', 0.29, 0.315, 0.35] }",
      "hor: 0x7d878d, sun: [0.3, 0.85, -0.2], sunC: 0xdfe6ea, sunI: 0.2, amb: 1.1, fog: 0.0078, exp: 1.08, cc: 0x788289, wet: 1, lamps: 0.7, rain: 1, pic: ['sky_rain', 0.172, 0.205, 0.226] }")
w.rep("dusk: { zen: 0x3a5480, hor: 0xa79a90, sun: [0.55, 0.09, -0.85], sunC: 0xffb27a, sunI: 2.2, amb: 1.2, fog: 0.0013, exp: 1.05, cc: 0xdc9f88, lamps: 0.5, disc: 0.5, pic: ['sky_dusk', 0.42, 0.4, 0.4] }",
      "dusk: { zen: 0x4a4f78, hor: 0xb48570, sun: [0.32, 0.095, -0.94], sunC: 0xff9a52, sunI: 3, amb: 1.1, fog: 0.0024, exp: 1.02, cc: 0xdc9f88, lamps: 0.8, disc: 0.7, pic: ['sky_dusk', 0.33, 0.285, 0.27] }")
w.rep("(this.env === 'city' && this.look !== 'fog' ? 1.5 : 1)","(this.env === 'city' && this.look !== 'fog' && !p.rain ? 1.5 : 1)")
w.rep("const bendX = ","""// Haze glows towards a low sun.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(/fogColor\\s*,\\s*fogFactor/, 'fogTint, fogFactor').replace('#ifdef USE_FOG', `#ifdef USE_FOG
  vec3 fogTint = fogColor;
  #if defined(STANDARD) && NUM_DIR_LIGHTS > 0
    fogTint += directionalLights[0].color * .1 * pow(max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.), 9.);
  #endif`);
const bendX = """)
w.rep("diffuseColor.rgb*=mix(1.,.5,uWet);`","diffuseColor.rgb*=mix(1.,.42,uWet);`")
w.rep("for(int i=-2;i<=2;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.011*(1.6-gPud)),.002,.998),lod).rgb*(.2);","for(int i=-4;i<=4;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.017*(1.4-gPud)),.002,.998),lod).rgb*(.111);")
w.rep("c=mix(vec3(l),c,.93); c*=1.-dip;","c=mix(vec3(l),c,.93); c.g-=max(0.,c.g-max(c.r,c.b))*.55*rain; c*=1.-dip; // green goes dull in the rain\\n       ".replace("\\n","\n"))
w.s=w.s.replace("concrete: thi","concrete: thi")
w.rep("const X = this.tx, front =","for (const k of ['white', 'yellow']) (this.m[k].defines ??= {}).RETRO = ''; const X = this.tx, front =")
w.save()
