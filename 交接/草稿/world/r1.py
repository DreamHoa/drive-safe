from ed import W
w=W()
w.rep("import { buildCabin, mergeG, bar } from './cabin.js';\n","import { buildCabin, mergeG, bar } from './cabin.js';\nimport { Surround } from './reflect.js';\n")
i=w.s.index("  envFor(look) {"); j=w.s.index("  skyParams(p)")
w.s=w.s[:i]+"""  // A plain sky over grey ground, as light for the photographs that become the real surroundings (reflect.js).
  skyFor(look) {
    if (this.envMaps[look]) return this.envMaps[look]; const p = params(LOOK[look]), u = this.skyU, keep = {}; for (const k in u) keep[k] = u[k].value?.clone ? u[k].value.clone() : u[k].value; this.skyParams(p); u.disc.value = 0;
    const s = new THREE.Scene(); s.add(this.sky.clone()); s.children[0].position.set(0, 0, 0); const gr = new THREE.Mesh(new THREE.CircleGeometry(90, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.night ? 0x060607 : look === 'dusk' ? 0x4a4038 : 0x5f615b })); gr.position.y = -2; s.add(gr); this.envMaps[look] = this.around.pm.fromScene(s, 0.012, 0.1, 200).texture; for (const k in u) if (u[k].value?.copy) u[k].value.copy(keep[k]); else u[k].value = keep[k]; return this.envMaps[look];
  }
  // the photographs: nothing that moves, and no sun disc, because the sun is a light of its own
  shoot(all) {
    const S = this.around, x = 0, f = this.root.userData, d0 = this.skyU.disc.value, at = this.sky.position.clone(), sc = this.scene; this.skyU.disc.value = 0.08 * d0;
    const draw = (cam, rt, i) => { const z = S.eye.position.z; if (!i) { this.growNear(this.grove, f.P * (f.twin || 1), z); this.sky.position.copy(S.eye.position); this.lightAt(z); this.r.shadowMap.needsUpdate = true; } this.draw(cam, rt, 3, i); };
    if (all) S.all(this.here, x, draw); else S.refresh(this.here, x, draw); this.skyU.disc.value = d0; this.sky.position.copy(at); this.growNear(this.grove, f.P * (f.twin || 1), -this.here); this.lightAt(-this.here);
  }
  lightAt(z) { const d = this.P.sun; this.sun.target.position.set(0, 0, z - 32); this.sun.position.set(d.x * 120, d.y * 120, z - 32 + d.z * 120); }
"""+w.s[j:]
w.rep(" this.pm = new THREE.PMREMGenerator(this.r);"," this.around = new Surround(this.r); this.scene.environment = this.around.out.texture;")
w.rep("if (swap) this.scene.environment = this.envFor(this.look); ","")
w.rep("this.secs = secs; this.envFor(look); }","this.secs = secs; }")
w.rep("this.sun.target.position.set(0, 0, z - 32); this.sun.position.set(d.x * 120, d.y * 120, z - 32 + d.z * 120); ","this.lightAt(z); ")
w.rep("const d = P.sun; this.lightAt","this.lightAt")
w.rep("this.growNear(this.env, f.P, z);","this.here = e.s; this.growNear(this.grove, f.P * (f.twin || 1), z);")
w.rep("this.setSide(side); this.calmDown();","this.grove = env; this.setSide(side); this.calmDown();")
w.rep("root.userData = { P, N, back, side: 1,","root.userData = { P, N, back, side: 1, hall: env === 'hwy' ? [15, 31, 9] : env === 'rural' ? [8.5, 12, 11] : [11.5, 21.4, 34], ")
# draw kind 3
w.rep("  draw(cam, rt, kind) {\n","  draw(cam, rt, kind, face = 0) {\n")
w.rep("l = Math.hypot(m[8], m[10]), fx = -m[8] / l, fz = -m[10] / l, X = m[12], Z = m[14], th = 1 / cam.projectionMatrix.elements[0], az","l = Math.hypot(m[8], m[10]) || 1, flat = kind === 3 && (face === 2 || face === 3), fx = -m[8] / l, fz = -m[10] / l, X = m[12], Z = m[14], th = flat ? 9 : Math.abs(1 / cam.projectionMatrix.elements[0]), az")
w.rep("ahead = az - al < 1.57, behind = az + al > 1.57,","ahead = flat || az - al < 1.57, behind = flat || az + al > 1.57,")
w.rep("o.g.visible = f > -q &&","o.g.visible = kind !== 3 && f > -q &&")
w.rep("const eye = kind === 0; this.carG.visible = eye && this.cab;","const eye = kind === 0, shot = kind === 3; this.carG.visible = eye && this.cab;")
w.rep("q.visible = eye && q.count > 0;","q.visible = (eye || shot) && q.count > 0;")
w.rep("r.setRenderTarget(rt); r.render(this.scene, cam);","if (!shot) r.setRenderTarget(rt); r.render(this.scene, cam);") 
w.rep("    const wet = this.P.wet > 0.05 && !this.lite;","""    if (this.fresh) { this.around.fill(this.skyFor(this.look)); this.shoot(true); } else if (this.to || this.settle > 0) { this.settle = this.to ? 18 : this.settle - 1; this.shoot(false); }
    if (this.fresh || this.frame % 2) this.around.slide(this.here, this.hall());
    const wet = this.P.wet > 0.05 && !this.lite;""")
w.rep("  // Is this mirror inside the picture?","  hall() { const [r, l, h] = this.root.userData.hall || [12, 20, 20]; return this.sd > 0 ? [r, l, h] : [l, r, h]; } // how far off the fronts stand that slide by in reflections\n  // Is this mirror inside the picture?")
w.save()
