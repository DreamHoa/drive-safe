  resize(w, h) {
    this.w = w; this.h = h; const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * this.quality; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.rt.setSize(W, H); const a = w / h; this.postU.asp.value = a; this.cam.aspect = a; this.fov = a > 1 ? 58 - Math.max(0, Math.min(11, (a - 1.78) * 10)) : 66; this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
    // Mirrors stay at their true place on a wide screen and are pulled in just far enough to be seen on a narrower one.
    const t = Math.tan((this.fov * Math.PI) / 360), s = a > 1.15 ? 1 : 0.62, up = globalThis.matchMedia?.('(pointer:coarse)').matches ? 1 : 0; // touch pads fill the lower corners
    this.mir.forEach((m) => {
      const d = EYE[2] - m.at[2], hx = (m.w / 2) * s * 1.1, hy = (m.h / 2) * s * 1.1, X = t * a * d * 0.985 - hx, x0 = m.at[0] - EYE[0], x = Math.sign(x0) * Math.min(Math.abs(x0), m.side ? X : X * 0.92), y = Math.min(m.at[1] - EYE[1] + (m.side ? up * 0.11 : 0), t * d * 0.93 - hy); m.g.position.set(EYE[0] + x, EYE[1] + y, m.at[2]); m.g.scale.setScalar(s);
      if (m.side) this.posts[(m.side + 1) / 2].position.x = a > 1.15 ? x - x0 : 0; const px = Math.min(1024, Math.max(m.side ? 224 : 288, ((m.w * s * H) / (2 * t * d)) * (m.side ? 1.45 : 1.15) * (this.lite ? 0.8 : 1))); m.rt.setSize(Math.round(px), Math.round((px * m.h) / m.w));
    });
  }
  // ---- per frame
  calmDown() { for (const k in this.sway) this.sway[k].x = this.sway[k].v = 0; this.head.x = this.head.v = 0; } // a new scene starts at rest
  // body on its springs: hz how stiff, z how well damped. Small fixed steps so a slow frame cannot make it ring.
  spring(o, to, hz, z, dt) { const w = hz * 6.283; for (let t = Math.min(dt, 0.6); t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; }
  sync(S, dt, time) {
    if (this.to) { this.k = Math.min(1, this.k + dt / this.secs); const k = this.k * this.k * (3 - 2 * this.k), a = this.from, b = this.to; for (const q of NUM) this.P[q] = a[q] + (b[q] - a[q]) * k; for (const q of COL) this.P[q].copy(a[q]).lerp(b[q], k); this.P.sun.copy(a.sun).lerp(b.sun, k).normalize(); const sw = k > 0.5 && this.look !== this.next; if (sw) this.look = this.next; this.applyLook(sw); if (this.k >= 1) this.to = null; }
    if (S.side && S.side !== this.side) this.setSide(S.side); const sd = this.sd, e = S.ego, z = -e.s, ex = e.x * sd, yaw = (e.psi + (e.beta || 0)) * sd, P = this.P, C = this.cam, b = (f, p) => Math.sin(time * f + p); this.time = time;
    // Weight transfer of a well-damped saloon: the nose dips when braking (and rocks back once as the car stops), squats
    // when pulling away, leans out of a lane change. Only a faint slow float otherwise, no buzz.
    const soft = this.calm ? 0.35 : 1, rough = this.env === 'rural' ? 1.5 : 1, hy = this.calm ? 0 : (b(7.3, 0) + b(11.9, 1) * 0.5) * Math.min(1, e.v / 30) * 0.0009 * rough, pitch = (this.pitch = this.spring(this.sway.pitch, e.a * (e.a < 0 ? 0.0046 : 0.0044) * soft, 1.5, 0.62, dt)), roll = (this.roll = this.spring(this.sway.roll, e.ay * 0.0062 * soft, 1.7, 0.7, dt));
    const buzz = this.calm ? 0 : Math.min(1, e.abs || 0) * Math.min(1, e.v / 3) * Math.sin(time * 94); // ABS: 15 pulses a second through floor and wheel, only while it works
    let sx = 0, sy = 0; if (S.hit && !this.calm) { const k = Math.exp(-(S.t - S.hit.t) * 5) * Math.min(1, S.hit.speed / 14); sx = (Math.random() - 0.5) * 0.06 * k; sy = (Math.random() - 0.5) * 0.06 * k; }
    this.carG.position.set(ex, hy * 0.7 + buzz * 0.0012, z); this.carG.rotation.set(pitch + buzz * 0.0007, -yaw, roll * sd, 'YXZ'); this.carG.updateMatrixWorld(); this.headG.position.copy(this.carG.position); this.headG.rotation.copy(this.carG.rotation); this.wheel.rotation.z = -e.st * (0.35 + 1.1 / (1 + e.v * 0.16));
    // Head: a critically damped glance, about 0.2 s each way. The eyes sit in front of the neck, so they travel a little too, and the view widens as peripheral vision takes over.
    { const H = this.head, to = Math.max(-1.9, Math.min(1.9, this.headTarget || 0)), w = Math.abs(to) < Math.abs(H.x) ? 31 : 27, d = H.x - to, q = (H.v + w * d) * dt, k = Math.exp(-w * dt); H.x = to + (d + q) * k; H.v = (H.v - w * q) * k; }
    const hd = this.head.x, turn = Math.min(1, Math.abs(hd) / 1.1), ts = turn * turn * (3 - 2 * turn), c = Math.cos(hd), n = Math.sin(hd), fov = this.fov + (C.aspect > 1 ? 8 * ts : 0); this.postU.turn.value = turn; if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
    C.position.set(EYE[0] + n * 0.1 - (roll / 0.0062) * 0.003, EYE[1], EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0035).applyMatrix4(this.carG.matrixWorld);
    // the neck levels out part of the car's movement; what is left is split over the way the head is facing
    const p = pitch * 0.6 + buzz * 0.0011, r = roll * 0.5; C.rotation.set(0.036 - 0.075 * ts + p * c + r * n + sy, -yaw - (hd + e.st * 0.014) * sd + sx, (r * c - p * n) * sd);
    const f = this.root.userData, first = Math.round(e.s / f.P); f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P)); if (f.hills) f.hills.position.set(0, 0, z); for (const k of f.marks) k.g.position.z = -((Math.floor((e.s - k.off - 280) / k.every) + 1) * k.every + k.off); this.growNear(this.env, f.P, z); // a sign moves on once it is 280 m behind, out of the mirrors
    this.sky.position.copy(C.position); this.skyU.t.value = time; const d = P.sun; this.sun.target.position.set(0, 0, z - 32); this.sun.position.set(d.x * 120, d.y * 120, z - 32 + d.z * 120); this.rainU.t.value = this.fx.uTime.value = this.postU.t.value = time % 600; this.rainU.v.value.set(e.v * Math.sin(yaw), 0, -e.v * Math.cos(yaw)); this.postU.w.value = (time / 1.45) % 1;
    const blink = (time * 1.45) % 1 < 0.52, seen = new Set(), lo = { night: P.lamps > 0.25 ? P.lamps : 0, wet: P.wet > 0.3 ? P.wet : 0, blink, time }, dens = this.scene.fog.density * 0.5, dim = (dz) => Math.exp(-((dens * dz) ** 2)); this.things.length = 0; // lamps carry about twice as far through fog as bodywork
    for (const a of S.actors) {
      let g = this.models.get(a.id); if (!g) { g = build(a); this.models.set(a.id, g); this.scene.add(g); if (a.kind === 'door') g.scale.x = sd; } seen.add(a.id); const dz = a.s - e.s; g.visible = !a.hidden && dz > -330 && dz < 620 && !(a.role === 'walker' && Math.abs(dz) > 110); if (!g.visible) continue;
      g.position.set(a.x * sd, a.y + (this.env === 'city' && (a.x > 4.2 || a.x < -14) ? 0.15 : 0), -a.s); g.rotation.y = -(a.h + a.sway) * sd; const u = g.userData, ch = Math.cos(a.h) * (dz < -1 ? -1 : 1); if (u.lod) u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55); if (u.lights) u.lights({ ...lo, brake: a.brake, ind: a.ind * sd, hazard: a.hazard, v: a.u, flash: a.flash, front: ch < 0.5, back: ch > -0.5, drl: dz < 0 && dz > -200 && a.role !== 'parked', dim: dim(dz) }); // front, back: which end the player can see
      if (u.pose) u.pose(dt, a.u, a.scared); if (u.roll) { if (a.kind === 'box') u.roll.rotation.set(-a.spin * 1.4, a.spin * 0.3, 0); else u.roll.rotation.x -= (a.u / 0.12) * dt; } if (u.hinge) { u.hinge.rotation.y = a.open * 1.15; g.position.set(a.hx * sd, 0, -(a.s + 0.05)); }
      this.things.push({ g, r: (a.l || 5) / 2 + 0.6, small: !u.lights });
    }
    for (const [id, g] of this.models) if (!seen.has(id)) { this.scene.remove(g); this.models.delete(id); } for (const o of this.opp) { o.z -= (o.v + e.v) * dt; if (o.z < -240) o.z += 855; o.g.position.set(o.x * sd, 0, z - o.z); o.g.userData.lod(o.z > 80 || o.z < -10, false); o.g.userData.lights({ ...lo, v: o.v, front: o.z > -1, back: o.z < 1, dim: dim(o.z) }); this.things.push({ g: o.g, r: 5.5 }); }
  }
  // One picture. kind: 0 the driver's eyes, 1 the wet-road reflection, 2 a mirror. Objects are not culled by three.js because
  // the road is bent in the vertex shader, so everything this camera cannot see is left out here.
  draw(cam, rt, kind) {
    cam.updateMatrixWorld(); const r = this.r, m = cam.matrixWorld.elements, l = Math.hypot(m[8], m[10]), fx = -m[8] / l, fz = -m[10] / l, X = m[12], Z = m[14], th = 1 / cam.projectionMatrix.elements[0], az = Math.abs(Math.atan2(fx, -fz)), al = Math.atan(th) + 0.06, ahead = az - al < 1.57, behind = az + al > 1.57, slim = kind === 2 && this.lite;
    for (const o of this.things) { // widened for the shadow it may throw into view
      const dx = o.g.position.x + bendX(Z, o.g.position.z) - X, dz = o.g.position.z - Z, f = dx * fx + dz * fz, s = Math.abs(dz * fx - dx * fz), q = o.r + (kind ? 0 : 3); o.g.visible = f > -q && s < Math.max(f, 0) * th + q * 1.5 && !(kind === 2 && (o.small ? f > 60 : slim && f > 170));
    }
    const u = this.root.userData; for (const t of u.tiles) { const z0 = t.position.z - u.P / 2 - Z, z1 = z0 + u.P; t.visible = (ahead && z0 < 4) || (behind && z1 > -4) ? !(z0 > 4 && !kind && z0 > 170) && !(!ahead && z1 < 4) && !(!behind && z0 > 4) && !(slim && z0 > 160) : false; if (!kind) { const near = z1 > -90 && z0 < 30; if (t.userData.lit !== near) { t.userData.lit = near; for (const q of t.userData.cast) q.castShadow = near; } } }
    for (const k of u.marks) { const dz = k.g.position.z - Z; k.g.visible = dz < 0 ? ahead : behind; }
    const eye = kind === 0; this.carG.visible = eye; this.body.visible = false; for (const k in this.trees) for (const q of this.trees[k].inst) q.visible = eye && q.count > 0; this.rain.visible = this.splash.visible = eye && this.P.rain > 0.02;
    r.shadowMap.autoUpdate = eye; const on = this.fx.uReflOn.value; if (!eye) this.fx.uReflOn.value = 0; if (kind === 2 && cam.userData.door) { this.body.visible = true; this.body.position.copy(this.carG.position); this.body.rotation.copy(this.carG.rotation); }
    r.setRenderTarget(rt); r.render(this.scene, cam); this.fx.uReflOn.value = on;
  }
  // Is this mirror inside the picture? Those behind the driver's head are not worth drawing.
  mirrorSeen(m) { const v = (this.tv ??= V3()); m.g.getWorldPosition(v).project(this.cam); return v.z < 1 && Math.abs(v.x) < 1.25 && Math.abs(v.y) < 1.3; }
  render() {
    const r = this.r, C = this.cam; this.frame++; r.info.reset(); C.updateMatrixWorld(); const wet = this.P.wet > 0.05 && !this.lite; this.fx.uReflOn.value = wet ? 1 : 0;
    if (wet && (this.frame % 2 === 0 || this.frame === 1)) { const q = this.rcam; q.projectionMatrix.copy(C.projectionMatrix); q.projectionMatrixInverse.copy(C.projectionMatrixInverse); q.position.set(C.position.x, -C.position.y, C.position.z); q.rotation.set(-C.rotation.x, C.rotation.y, -C.rotation.z); q.updateMatrixWorld(); this.fx.uRMat.value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); this.draw(q, this.rrt, 1); }
    // one mirror per frame, in turn, so each is refreshed 20 times a second at 60 frames; all of them on the first frame
    const on = this.mirrorOn, list = on ? this.mir.filter((m) => this.mirrorSeen(m)) : []; for (const m of this.mir) m.g.visible = on;
    if (list.length) { const todo = this.frame === 1 || this.fresh ? list : [list[this.mirN++ % list.length]]; this.fresh = false; for (const m of todo) { const c = m.cam, sd = m.side * this.sd, q = (this.tq ??= new THREE.Quaternion()).setFromEuler(this.carG.rotation); c.position.set(...m.from).applyMatrix4(this.carG.matrixWorld); c.rotation.set(-m.down, Math.PI + sd * m.out, 0); c.quaternion.premultiply(q); c.userData.door = m.side; m.mat.uniforms.rain.value = this.P.rain; m.mat.uniforms.cabin.value.copy(this.P.hor).multiplyScalar(0.012 * this.P.amb); this.sky.position.copy(c.position); this.draw(c, m.rt, 2); } this.sky.position.copy(C.position); }
    this.draw(C, this.rt, 0); r.setRenderTarget(null); r.render(this.pscene, this.pcam);
  }
