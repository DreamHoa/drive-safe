from ed import W
w=W()
# headlamps: hold back by light alone, near only; leaves are left free
w.rep("{ float e = directLight.color.r * dot(diffuseColor.rgb, vec3(.3, .6, .1)); directLight.color *= 1.12 * mix(1., 1. / (1. + e * .8), smoothstep(.12, .5, dot(geometryNormal, directLight.direction)));",
"""{
    #ifdef LEAF
      directLight.color *= 1.9; // a crown is a thousand leaves turned every way
    #else
      directLight.color *= 1.12 * mix(1., 1. / (1. + .5 * max(directLight.color.r - 1.4, 0.)), smoothstep(.12, .5, dot(geometryNormal, directLight.direction))); // by the light alone, so black rubber stays black; beyond some 40 m nothing is held back
    #endif""")
w.rep("lamp.direction = normalize((viewMatrix * vec4(l, 0.)).xyz); RE_Direct(","""lamp.direction = normalize((viewMatrix * vec4(l, 0.)).xyz);
      #ifdef LEAF
        reflectedLight.directDiffuse += diffuseColor.rgb * lamp.color * .1; // light that has come through the leaves
      #endif
      RE_Direct(""")
w.rep("q.alphaToCoverage = true; q.onBeforeCompile = (s) => {","q.alphaToCoverage = true; q.onBeforeCompile = (s) => { s.fragmentShader = '#define LEAF\\n' + s.fragmentShader;")
# halo
w.rep("halo: new THREE.PointsMaterial({ map: T.glow(), color: col(0xffd7a8).multiplyScalar(2.2), size: 3.4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }) };",
"halo: new THREE.PointsMaterial({ color: col(0xffd7a8).multiplyScalar(1.6), size: 2.6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }) };\n    this.m.halo.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', '{ float d = min(length(gl_PointCoord - .5) * 2., 1.), k = 1. - d * d; diffuseColor.a *= k * k * k * (.12 + .88 * exp(-d * d * 14.)); }').replace('#include <fog_fragment>', '#ifdef USE_FOG\\n gl_FragColor.rgb *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * .5);\\n#endif'); }; // dies away to nothing before its rim; haze dims it instead of tinting the whole disc")
w.rep("this.m.halo.opacity = Math.min(1, p.lamps * 1.1) * (0.35 + 0.65 * p.night);","{ const haze = Math.min(1, Math.max(p.rain, p.fog > 0.006 ? 1 : 0)); this.m.halo.opacity = Math.min(1, p.lamps * 1.1) * (0.3 + 0.7 * p.night) * (0.45 + 0.55 * haze); this.m.halo.size = 1.9 + 1.7 * haze; } // clear air hardly glows, rain and fog do;")
# reflection
w.rep("this.visible_","",0) if 0 else None
w.rep("&& !(kind === 2 && (o.small ? f > 60 : slim && f > 170));","&& !(kind === 2 && (o.small ? f > 60 : slim && f > 170)) && !(kind === 1 && f > 82);")
w.rep("u.draw?.(this, cam, kind);","u.draw?.(this, cam, kind); const left = kind === 1 ? this.spare(Z) : null;")
w.rep("r.render(this.scene, cam); this.fx.uReflOn.value = on;","r.render(this.scene, cam); this.fx.uReflOn.value = on; if (left) for (const q of left) q.visible = true;")
w.rep("  bend(camZ, z) {","""  // What a wet road cannot show: flat things seen from below, plates and thin trim, cabins further off, tiles deep in the haze.
  spare(Z) {
    const out = [], hide = (q) => { if (q.visible) { q.visible = false; out.push(q); } }, box = (q) => { const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
    for (const o of this.things) if (o.g.visible) { const far = Z - o.g.position.z > 30, l = (o.g.userData.spare ??= (() => { const l = [[], []]; o.g.traverse((q) => { if (!q.isMesh || q.isSkinnedMesh) return; const b = box(q), n = (q.geometry.index || q.geometry.attributes.position).count / 3, h = b.max.y - b.min.y; if (h < 0.1 || (n <= 2 && h < 0.3)) l[0].push(q); else if (/interior/i.test(q.material.name)) l[1].push(q); }); return l; })()); l[0].forEach(hide); if (far) l[1].forEach(hide); }
    const u = this.root.userData; for (const t of u.tiles) { if (!t.visible) continue; if (t.position.z + u.P / 2 - Z < -200) { hide(t); continue; } (t.userData.spare ??= t.children.filter((q) => { if (q.isPoints) return true; if (!q.isMesh || q.isInstancedMesh) return false; const b = box(q); return b.max.y + q.position.y < 0.2 || (b.max.x - b.min.x < 0.03 && b.max.y < 1); })).forEach(hide); }
    return out;
  }
  bend(camZ, z) {""")
w.save()
