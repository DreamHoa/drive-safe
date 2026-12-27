import sys
f=sys.argv[1]; s=open(f).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# night: street light on walls, windows warm and not all alike
rep("s.uniforms.uDark = w.phM.dark;","s.uniforms.uDark = w.phM.dark; s.uniforms.uGlow = w.phM.glow;")
rep("varying vec3 vRaw; uniform float uWet, uDark;')","varying vec3 vRaw; uniform float uWet, uDark, uGlow;')\n    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\\n { vec3 c=floor(vec3(vRaw.x*.5,(vRaw.y+.3)/3.1,vRaw.z/2.7)); float a=fract(sin(dot(c,vec3(12.9,78.2,37.7)))*437.5), b=fract(a*57.3); totalEmissiveRadiance*=mix(vec3(1.,.70,.40),vec3(.82,.93,1.),step(.62,a))*mix(.16,.85,b*b); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.52)*uGlow*exp(-max(0.,vRaw.y-2.5)*.16)*(.6+.4*cos(vRaw.z*.2)); }`)")
rep("dark: { value: 0 } }","dark: { value: 0 }, glow: { value: 0 } }")
rep("k.dark.value = p.night;","k.dark.value = p.night; k.glow.value = p.night * (env === 'city' ? 0.2 : env === 'rural' ? 0.035 : 0.05);")
# grass beside the road
rep("c.setRGB(rr(0.75, 1) + 0.45 * dry, rr(0.85, 1.05) + 0.05 * dry, rr(0.6, 0.85) + 0.15 * dry)","c.setRGB(rr(0.9, 1.1) + 0.3 * dry, rr(0.88, 1.05) + 0.1 * dry, rr(0.8, 1) + 0.45 * dry)")
rep("o.scale.set(rr(0.7, 1.4), rr(0.35, 0.8) + 0.3 * sm(-0.5, 1, v), rr(0.7, 1.4));","{ const e = s < 0.13 ? 0.55 : 1; o.scale.set(rr(0.6, 1.3) * e, (rr(0.35, 0.8) + 0.3 * sm(-0.5, 1, v)) * e, rr(0.6, 1.3) * e); }")
rep("vec3 con=vec3(.40,.385,.355)","vec3 con=vec3(.285,.275,.255)")
rep("vec3(.315,.262,.190)*(.55+","vec3(.215,.180,.132)*(.55+")
rep("[[0.60, 1.18, 0.24], [0.44, 0.98, 0.22], [0.80, 1.28, 0.30], [1.18, 0.98, 0.34], [1.15, 1.0, 0.6], [0.40, 0.90, 0.24]]","[[0.95, 1.22, 0.20], [0.76, 1.04, 0.20], [1.15, 1.32, 0.24], [1.42, 1.08, 0.36], [1.25, 1.02, 0.6], [0.66, 0.92, 0.20]]")
rep("k.leaf = leaf({}, 0.3);","for (const g of [0]) { const make = w.leafy; } k.leaf = leaf({}, 0.3);") if False else None
rep("leaf = (o, thr) => w.leafy(S({ map: TX.leaves,","leaf = (o, thr) => dull(w.leafy(S({ map: TX.leaves, color: 0xfff6e2,")
rep("vertexColors: true, ...o }), thr);","vertexColors: true, ...o }), thr));")
rep("const SMALL = /^","function dull(m) { const own = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s) => { own(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\\n diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74);'); }; m.customProgramCacheKey = () => 'dull' + key.call(m); return m; } // real leaves are dusty: less pure green\nconst SMALL = /^")
open(f,'w').write(s)
