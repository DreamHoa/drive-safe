p='site/js/world.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
def cut(a,b,new):  # replace from marker a up to (not including) marker b
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]

# ---- sprites
rep("""'vec4 mvPosition = viewMatrix * vec4(roadBend(modelMatrix[3].xyz), 1.0);');""","""`vec4 mvPosition = viewMatrix * vec4(roadBend(modelMatrix[3].xyz), 1.0);`)
  // FACING: a lamp only shines the way it points (+1 = backwards like a tail lamp, -1 = forwards), and its glare
  // shrinks more slowly than the car with distance, which is how far-off headlights look to the eye.
  .replace('#include <common>', '#include <common>\\n#ifdef FACING\\nvarying float vFace;\\n#endif')
  .replace('#ifndef USE_SIZEATTENUATION', `#ifdef FACING
    { vec3 lampDir = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, FACING)), eye = cameraPosition - roadBend(modelMatrix[3].xyz); float d = length(eye); vFace = smoothstep(-0.05, 0.4, dot(eye / d, lampDir)); scale *= max(1.0, pow(d / 45.0, 0.5)); }
  #endif
  #ifndef USE_SIZEATTENUATION`);
THREE.ShaderLib.sprite.fragmentShader = THREE.ShaderLib.sprite.fragmentShader.replace('#include <common>', '#include <common>\\n#ifdef FACING\\nvarying float vFace;\\n#endif').replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4( diffuse, opacity );
  #ifdef FACING
    diffuseColor.a *= vFace;
  #endif`);
const bendX = (camZ, z) => { const z0 = -camZ; if (z0 < 0) return 0; const d = Math.max(-1300, Math.min(1300, -z - z0)); return 60 * (Math.sin((z0 + d) / 445.634) - Math.sin(z0 / 445.634) - Math.cos(z0 / 445.634) * d / 445.634); }; // roadBend() for the CPU""")

rep("const box = (w, h, d, x, y, z, ry = 0)","""// a smooth sheet from f(u, v) -> [x, y, z], u and v running 0..1
const sheet = (nu, nv, f) => { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); P.push(...q); U.push(q[0] * 3 + q[1] * 2, q[2] * 3); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
const bar = (a, b, w, d) => { const v = b.clone().sub(a), g = new THREE.CylinderGeometry(0.5, 0.5, v.length(), 14, 1).scale(w, 1, d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }; // oval post between two points
const box = (w, h, d, x, y, z, ry = 0)""")

# ---- mirror table + class head
rep("export class World {","""// ---- Driver and mirrors, in metres from the middle of the car on the ground (x right, z back), left-hand drive.
// x flips for left-hand traffic. The passenger mirror really sits 60 degrees off to the side, outside the picture;
// it is moved forward on the wing until it is just inside a 16:9 view. The driver's one is where a saloon has it.
const EYE = [-0.36, 1.235, 1.04];
// at: middle of the glass; w, h: glass size; from: where the reflected view is taken; out: turned outwards (rad); fov: width of view (deg)
// Door mirrors see from 5 degrees inside the car's flank to 19.5 outside: a car whose nose is level with the
// rear door is in none of them, and comes into view again once it has dropped about 7.5 m behind.
const MIRRORS = [
  { side: 0, at: [0, 1.502, 0.34], w: 0.3, h: 0.084, from: [0, 1.3, 0.6], out: 0, down: 0.012, fov: 30 },
  { side: -1, at: [-1.03, 1.028, 0.213], w: 0.208, h: 0.128, from: [-1.03, 1.03, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
  { side: 1, at: [1.08, 1.05, -0.72], w: 0.285, h: 0.175, from: [1.03, 1.03, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
];
const SMALL = 1, GROUND = 2; // render layers: 0 everything, small things only the driver's eye sees, road surfaces the wet-road reflection must skip

export class World {""")
rep("""this.mcam = new THREE.PerspectiveCamera(17, 3.6, 0.5, 700); this.mrt = new THREE.WebGLRenderTarget(432, 120, { samples: 2, type: THREE.HalfFloatType }); ""","""this.cam.layers.enable(SMALL); this.cam.layers.enable(GROUND);
    this.mir = MIRRORS.map((m) => { const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(m.fov * Math.PI / 360) * m.h / m.w) * 180 / Math.PI, m.w / m.h, 0.1, 1500); cam.rotation.order = 'YXZ'; cam.layers.enable(GROUND); return { ...m, cam, rt: new THREE.WebGLRenderTarget(256, 128, { samples: 4, type: THREE.HalfFloatType }) }; }); this.mirN = 0;
    this.side = 'R'; this.sd = 1; this.headTarget = 0; this.head = { x: 0, v: 0 }; this.sway = { pitch: { x: 0, v: 0 }, roll: { x: 0, v: 0 } }; this.things = [];
    """)
rep("this.grounds = []; ","")
rep("for (const x of inst) { x.castShadow = true;","for (const x of inst) { x.castShadow = true; x.scale.x = this.sd;")
rep("; return s; });\n  }\n  // ---- surfaces","; return s; });\n    this.headG = new THREE.Group(); for (const s of this.heads) this.headG.add(s, s.target); this.scene.add(this.headG); // apart from the car body: hiding a light would recompile every material\n  }\n  // ---- surfaces")

# ---- layers and places
rep("if (this.ground.has(mat)) m.userData.ground = 1; g.add(m); return m; }","if (this.ground.has(mat)) m.layers.set(GROUND); g.add(m); return m; }\n  small(m) { m.layers.set(SMALL); return m; }")
rep("im.receiveShadow = true; g.add(im);\n  }\n  terrain","im.receiveShadow = true; g.add(this.small(im));\n  }\n  terrain")
rep("this.mesh(g, mergeG(j), this.m.dark);\n","this.small(this.mesh(g, mergeG(j), this.m.dark));\n")
rep("N = env === 'hwy' ? 4 : 5,","back = env === 'hwy' ? 1 : 2, N = env === 'hwy' ? 4 : 6, // back: tiles kept behind the car for the mirrors\n     ")
rep("this.mesh(tile, mergeG(refl), m.yellow);","this.small(this.mesh(tile, mergeG(refl), m.yellow));")
rep("root.userData = { P, N, tiles: [], ground: [] };","root.userData = { P, N, back, side: 1, tiles: [], text: [], shops: new Set() };")
rep("root.traverse((q) => q.userData.ground && root.userData.ground.push(q)); return root;","""
    root.traverse((q) => { if (q.userData.text) root.userData.text.push(q); if (this.shop.includes(q.material)) root.userData.shops.add(q.geometry); }); for (const t of root.userData.tiles) t.userData.cast = t.children.filter((q) => q.castShadow); return root;
  }
  // Left-hand traffic: the place is reflected as a whole, then whatever carries writing is reflected once more so it reads normally.
  setSide(side) {
    this.side = side; const sd = (this.sd = side === 'L' ? -1 : 1); this.carG.scale.x = this.headG.scale.x = this.postU.sd.value = sd; for (const m of this.mir) m.mat.uniforms.sd.value = sd; for (const k in this.trees) for (const q of this.trees[k].inst) q.scale.x = sd;
    for (const k in this.envs) { const u = this.envs[k].userData; if (u.side === sd) continue; u.side = this.envs[k].scale.x = sd; for (const q of u.text) q.scale.x = sd; for (const g of u.shops) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); a.needsUpdate = true; } }""")
rep("emissiveIntensity: 0.05 })); q.frustumCulled = false; return q; }","emissiveIntensity: 0.05 })); q.frustumCulled = false; q.userData.text = 1; return q; }")
rep("l.push(box(18, 0.11, 0.11, 1, y, z));","l.push(box(18, 0.11, 0.11, 1, y, z)); l.push(box(5.6, 2.8, 0.04, 5.4, 6.9, 0.46), box(5.6, 2.8, 0.04, -2.4, 6.9, 0.46)); // sign backs, seen in the mirrors\n     ")
rep("s.position.set(4.6, 2.6, 0.07); g.add(s);","s.position.set(4.6, 2.6, 0.07); s.userData.text = 1; this.mesh(g, new THREE.CylinderGeometry(0.4, 0.4, 0.02, 32).rotateX(Math.PI / 2).translate(4.6, 2.6, 0.04), this.m.post); g.add(s);")
rep("tile.children.at(-1).userData.ground = 1;","tile.children.at(-1).layers.set(GROUND);")
rep("this.mesh(tile, mergeG(hc), m.dark);","this.small(this.mesh(tile, mergeG(hc), m.dark));")
rep("this.mesh(tile, mergeG(pit), m.dirt);","this.small(this.mesh(tile, mergeG(pit), m.dirt));")
rep("this.mesh(tile, mergeG(bin), m.dark, true);","this.small(this.mesh(tile, mergeG(bin), m.dark, true));")
rep("this.mesh(tile, mergeG(tank), m.rail);","this.small(this.mesh(tile, mergeG(tank), m.rail));")

# ---- car
cut("  // ---- the car around the driver","  // ---- rain: world-fixed",open('/tmp/claude-0/s/023068509043/scratchpad/world/car.js').read())

# ---- post
rep("vel: { value: 0 }, dip: { value: 0 } };","vel: { value: 0 }, dip: { value: 0 }, sd: { value: 1 }, turn: { value: 0 } };")
rep("uniform float rain,t,w,asp,bloom,vel,dip;","uniform float rain,t,w,asp,bloom,vel,dip,sd,turn;")
rep("vec2 of=vec2(0.); float bl=0.,cov=0.; if(rain>.01){ float ag=age(p,bl); vec3 a=drops(p,21.,ag,.20*rain),b=drops(p+3.7,40.,ag,.42*rain); vec2 rp=p; rp.y+=t*.22+sin(p.x*19.+t)*.012; vec3 c=drops(vec2(rp.x,rp.y),9.,ag,.045*rain);","""vec2 of=vec2(0.); float bl=0.,cov=0.;
        // Water sits on the glass: the cabin and the mirrors (alpha 0) stay clear. Turning the head leaves the wiped screen behind; the side window has a few drops of its own and no wiper.
        float glass=smoothstep(.3,.8,textureLod(src,uvv,0.).a), front=1.-smoothstep(.08,.4,turn), wet=rain*glass*max(front,smoothstep(.65,1.,turn)*.4); if(wet>.01){ float ag=age(vec2(p.x*sd,p.y),bl); if(front<.5) ag=9.; bl*=front; vec3 a=drops(p,21.,ag,.20*wet),b=drops(p+3.7,40.,ag,.42*wet); vec2 rp=p; rp.y+=t*.22+sin(p.x*19.+t)*.012; vec3 c=drops(vec2(rp.x,rp.y),9.,ag,.045*wet);""")
rep("smoothstep(0.,1.4,ag))*rain;","smoothstep(0.,1.4,ag))*wet;")
rep("c=mix(c,vec3(.006),bl*rain*.96);","c=mix(c,vec3(.006),bl*wet*.96);")

# ---- scene
rep("  setScene(env, look) {\n","  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.\n  setScene(env, look, side = 'R') {\n")
rep("this.root = this.envs[env]; this.root.visible = true;","this.root = this.envs[env]; this.root.visible = true; this.setSide(side); this.calmDown();")
rep("for (let i = 0; i < 7; i++) { const kind = ['sedan', 'truck', 'suv', 'hatch', 'sedan', 'truck', 'mpv'][i]","for (let i = 0; i < 9; i++) { const kind = ['sedan', 'truck', 'suv', 'hatch', 'sedan', 'truck', 'mpv', 'suv', 'sedan'][i]")
rep("g.position.x = kind === 'truck' ? -21.2 : T.choose([-13.7, -17.5]);","const x = kind === 'truck' ? -21.2 : T.choose([-13.7, -17.5]);")
rep("this.opp.push({ g, z: i * 95 + T.rr(0, 50), v: kind === 'truck' ? 24 : g.position.x > -15 ? 33 : 29 });","this.opp.push({ g, x, z: i * 95 - 190 + T.rr(0, 50), v: kind === 'truck' ? 24 : x > -15 ? 33 : 29 });")
cut("  resize(w, h) {","\n}\n",open('/tmp/claude-0/s/023068509043/scratchpad/world/frame.js').read())
open(p,'w').write(s)
