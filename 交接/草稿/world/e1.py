from ed import W
import re
c=open('cabin.js').read()
def rep(a,b,n=1):
    global c
    assert c.count(a)==n,(c.count(a),a[:80]); c=c.replace(a,b)
rep("l*=max(smoothstep(.915,.945,e.y),step(e.z,-.1)*step(.8,e.y)); if(abs(p.x)>.86) l=1.;","if(abs(p.x)<.86) l*=max(smoothstep(.915,.945,e.y),step(e.z,-.1)*step(.8,e.y));")
a=c.index("const inside = (m, dash)"); b=c.index("// leather grain")
c=c[:a]+"""// at: '' fixed in the car, 'D' the dashboard with its seams, 'W' on the steering wheel (own coordinates, turned with it)
const inside = (m, at = '') => {
  m.onBeforeCompile = (s) => { s.uniforms.uSun = U.sun; s.uniforms.uSpin = U.spin; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vCar; uniform float uSpin;').replace('#include <begin_vertex>', '#include <begin_vertex>\\n vCar=position;' + (at === 'W' ? ` { float c=cos(uSpin),s=sin(uSpin); vec2 r=vec2(c*position.x-s*position.y,s*position.x+c*position.y); vCar=vec3(${DX},.829,.56)+vec3(r.x,r.y*.913,-r.y*.408); }` : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\n' + SUN).replace('#include <lights_fragment_begin>', FIX.sun).replace('#include <dithering_fragment>', FIX.end); if (at === 'D') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', FIX.dash); };
  m.customProgramCacheKey = () => 'inside' + at; return m;
};

"""+c[b:]
rep("abs: { value: 0 },","abs: { value: 0 }, spin: { value: 0 }, eye: { value: V3() },")
rep("a=4.7124-mod(atan(-d.y,d.x)+7.0686,6.2832)+.7854-.7854, k=clamp((3.92699-(atan(-d.y,d.x)<-1.5708?atan(-d.y,d.x)+6.2832:atan(-d.y,d.x)))/4.71239,-.2,1.2);","a=atan(-d.y,d.x), k=(3.92699-(a<-1.5708?a+6.2832:a))/4.71239;")
rep("k = 0.35, dash = false) =>","k = 0.35, at = '') =>"); rep("side: THREE.DoubleSide, ...o }), dash)","side: THREE.DoubleSide, ...o }), at)"); rep("0.55, true), cloth","0.55, 'D'), cloth")
rep("gloss = inside(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.22, envMapIntensity: 0.55, side: THREE.DoubleSide })), satin = inside(new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: 0.85, roughness: 0.38, envMapIntensity: 0.7 }))",
"gl = (at) => inside(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.22, envMapIntensity: 0.55, side: THREE.DoubleSide }), at), sa = (at) => inside(new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: 0.85, roughness: 0.38, envMapIntensity: 0.7 }), at), gloss = gl(''), satin = sa('')")
rep("side: THREE.FrontSide }, 0.35);","side: THREE.FrontSide }, 0.35, 'W');")
rep("spoke(-1), spoke(1)]), gloss,","spoke(-1), spoke(1)]), gl('W'),"); rep("translate(0.122, 0.004, 0.002)]), satin,","translate(0.122, 0.004, 0.002)]), sa('W'),")
rep("}, { aniso: 8 });","});")
rep("U.map.value ??= print();","U.map.value ??= Object.assign(print(), { anisotropy: 8 });")
rep("nt = grain(),","nt = Object.assign(grain(), { anisotropy: 8 }),")
rep("show(0.31, 0.31 * FACE[1] / FACE[0], 0.34, DX, 0.887, 0.058,","show(0.285, 0.285 * FACE[1] / FACE[0], 0.34, DX, 0.878, 0.058,")
rep("translate(DX, 0.815, 0.06), column","translate(DX, 0.803, 0.06), column")
rep("import { M, rb,","import { rb,")
rep("eye: { value: V3() }, veil: U.veil","eye: U.eye, veil: U.veil")
rep("U.car = { value: new THREE.Matrix4() }; // from the world into the car\n","") if "U.car = {" in c else None
rep("export function buildCabin(c, hood)","export function buildCabin(c)")
open('/home/user/drive-safe/site/js/cabin.js','w').write(c)
w=W()
s=w.s; i=s.index("function mergeG(list)"); j=s.index("\n",i); s=s[:i]+s[j+1:]
i=s.index("// a smooth sheet from f(u, v)"); j=s.index("const box = (w, h, d, x"); s=s[:i]+s[j:]
s=s.replace("mesh as part } from './models.js';\n","mesh as part } from './models.js';\nimport { buildCabin, mergeG, bar } from './cabin.js';\n",1)
i=s.index("    // Cabin materials write alpha 0"); j=s.index("    this.buildMirrors(c, soft);\n")
s=s[:i]+"    const k = (this.cabin = buildCabin(c)); this.wheel = k.wheel; this.posts = k.posts; for (const q of k.lit) q.emissive.set(0x2a3038);\n"+s[j:].replace("this.buildMirrors(c, soft)","this.buildMirrors(c, k.soft)",1)
w.s=s
w.rep("this.cabin.forEach((q) => (q.emissiveIntensity = p.night * 0.2));","this.cabin.lit.forEach((q) => (q.emissiveIntensity = p.night * 0.2)); { const u = this.cabin.U; u.lum.value = (0.78 - 0.5 * p.lamps) / p.exp; u.night.value = p.night; u.veil.value.copy(p.hor).lerp(p.zen, 0.5).multiplyScalar(0.05 * p.amb * (1 - p.night * 0.6)); u.veilSun.value.copy(p.sunC).multiplyScalar(p.sunI * 0.018); this.cabin.wiper.visible = p.rain < 0.02; }")
w.rep("this.wheel.rotation.z = -e.st * (0.35 + 1.1 / (1 + e.v * 0.16));","this.wheel.rotation.z = this.cabin.U.spin.value = -e.st * (0.35 + 1.1 / (1 + e.v * 0.16)); this.dash(S, dt);")
w.rep("this.postU.sd.value = sd;","this.postU.sd.value = this.cabin.U.sd.value = sd;")
w.rep("  // ---- rain: world-fixed","""  // instruments: needles follow with a little inertia, the figures change five times a second as in a real car
  dash(S, dt) {
    const e = S.ego, u = this.cabin.U, k = this.fresh ? 1 : Math.min(1, dt * 14), n = Math.abs(e.v); u.v.value += (n - u.v.value) * k; u.rpm.value += ((e.rpm ?? 800 + n * 55) - u.rpm.value) * k; u.s.value = (e.s * 0.6) % 9200;
    if (this.fresh || this.time - (this.dashT ?? -1) > 0.2 || this.time < this.dashT) { this.dashT = this.time; const v = Math.round(n * 3.6); u.dg.value.set(v > 99 ? Math.floor(v / 100) : -1, v > 9 ? Math.floor(v / 10) % 10 : -1, v % 10); }
    const on = (this.time * 1.45) % 1 < 0.52, i = (e.ind || 0) * this.sd; u.ind.value.set(on && (i < 0 || e.hazard) ? 1 : 0, on && (i > 0 || e.hazard) ? 1 : 0); u.abs.value = e.abs && (this.time * 3) % 1 < 0.6 ? 1 : 0; // the arrows and the lamp blink like the real ones
    u.sun.value.copy(this.P.sun).transformDirection(this.carInv.copy(this.carG.matrixWorld).invert()); this.cabin.veil.visible = !this.lite;
  }
  // ---- rain: world-fixed""")
w.rep("this.head = { x: 0, v: 0 }; this.sway","this.carInv = new THREE.Matrix4(); this.head = { x: 0, v: 0 }; this.sway")
w.rep("EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0025).applyMatrix4(this.carG.matrixWorld);","EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0025); this.cabin.U.eye.value.copy(C.position); C.position.applyMatrix4(this.carG.matrixWorld);")
w.save()
