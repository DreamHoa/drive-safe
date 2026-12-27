import * as THREE from '../../lib/three.module.js';
import { data, asset } from '../core/assets.js';
import { setPlates } from '../models/cars/vehicle.js';
import { FILES, loadModels, build } from '../models/index.js';
import { BASE } from '../models/kit/files.js';
import { growTree } from '../models/trees/grow.js';
import { buildEnv } from '../places/cn/old.js';
import { placeSigns } from '../places/kit/bends.js';
import { SMALL, GROUND, still } from '../places/kit/ground.js';
import { buildMaterials } from '../places/kit/materials.js';
import { growNear } from '../places/kit/plants.js';
import * as ROAD from '../sim/road.js';
import { fan } from './beams.js';
import { buildCar, EYE, dash } from './car.js';
import { STREET, layCourse, putAt, loose, placeAt } from './course.js';
import { drawPicture } from './draw.js';
import { NUM, COL } from './looks.js';
import { MIRRORS, mirrorSeen } from './mirrors.js';
import { setOpposite } from './opposite.js';
import { hall, skyFor, shoot } from './photograph.js';
import { buildPost } from './post.js';
import { buildRain } from './rain.js';
import { patchShaders } from './shaders.js';
import { buildSky, buildLights, lightAt } from './sky.js';
import { spray } from './spray.js';
import { look1, applyLook, drift } from './weather.js';

const ABROAD = { ph: () => import('../places/ph/index.js') }; // countries beside China

patchShaders();
export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.1, 6000); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam); this.rcam = new THREE.PerspectiveCamera(); this.rcam.rotation.order = 'YXZ';
    this.cam.layers.enable(SMALL); this.cam.layers.enable(GROUND);
    this.mir = MIRRORS.map((m) => { const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(m.fov * Math.PI / 360) * m.h / m.w) * 180 / Math.PI, m.w / m.h, 0.1, 1500); cam.rotation.order = 'YXZ'; cam.layers.enable(GROUND); return { ...m, cam, rt: new THREE.WebGLRenderTarget(256, 128, { samples: 4, type: THREE.HalfFloatType }) }; }); this.mirN = 0;
    this.side = 'R'; this.sd = 1; this.headTarget = 0; this.carInv = new THREE.Matrix4(); this.head = { x: 0, v: 0 }; this.sway = { pitch: { x: 0, v: 0 }, roll: { x: 0, v: 0 } }; this.things = [];
    this.rrt = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.country = 'cn'; this.abroad = {}; this.models = new Map(); this.envs = {}; this.envMaps = {}; this.opp = []; this.quality = 1; this.mirrorOn = true; this.frame = 0; this.time = 0; this.pitch = this.roll = 0;
    this.fx = { uWet: { value: 0 }, uRefl: { value: this.rrt.texture }, uRMat: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uReflOn: { value: 0 }, uTown: { value: 0 } };
  }
  async load(tick) {
    let n = 0; const skies = ['day', 'overcast', 'rain', 'dusk'], img = ['asphalt', 'asphalt_n', 'grass', 'grass_n', 'dirt', 'dirt_n', 'pave', 'pave_n', 'concrete', 'concrete_n', 'f_tower', 'f_tower_n', 'f_brick', 'f_brick_n', 'f_old', 'f_old_n', 'f_office', 'f_office_n', 'shop', 'shop_n'], kinds = ['oak', 'ash', 'aspen', 'pine', 'bush', 'bush2'], total = img.length + skies.length + kinds.length * 3 + FILES, step = () => tick(++n / total); this.tx = {};
    const TL = new THREE.TextureLoader(), get = async (f, o = {}) => { const t = await asset(BASE + 'img/' + f + '.webp', (u) => TL.loadAsync(u)); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 16; step(); return t; };
    const lib = await data(BASE + 'img/trees.json'); this.trees = {};
    await Promise.all([loadModels(step), ...skies.map(async (k) => { const t = (this.tx['sky_' + k] = await get('sky_' + k, { srgb: false, repeat: false, aniso: 1 })); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }), ...img.map(async (f) => { this.tx[f] = await get(f, { srgb: !/^(asphalt|grass|dirt|pave|concrete)_n$/.test(f) }); }), ...kinds.map(async (k) => { const [bin, bark, leaf] = await Promise.all([data(BASE + `img/tree_${k}.bin`, 'arrayBuffer').then((b) => (step(), b)), get('bark_' + k), get('leaf_' + k, { repeat: false, aniso: 4 })]); this.trees[k] = growTree(this, lib[k], bin, bark, leaf); })]);
    buildSky(this); buildLights(this); buildMaterials(this); buildCar(this); this.carG.traverse((q) => { if (q.material && !q.material.isShaderMaterial) q.material = still(q.material); }); buildRain(this); buildPost(this);
  }
  // Left-hand traffic: the place is reflected as a whole, then whatever carries writing is reflected once more so it reads normally.
  setSide(side) {
    this.side = side; const sd = (this.sd = side === 'L' ? -1 : 1); this.carG.scale.x = this.headG.scale.x = this.postU.sd.value = this.cabin.U.sd.value = STREET.y = sd; for (const m of this.mir) m.mat.uniforms.sd.value = sd; for (const k in this.trees) for (const q of this.trees[k].inst) q.scale.x = sd;
    for (const k in this.envs) { const u = this.envs[k].userData; if (u.side === sd) continue; u.side = this.envs[k].scale.x = sd; for (const q of u.text) q.scale.x = sd; for (const g of u.shops) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); a.needsUpdate = true; } }
  }
  // ---- weather and time of day
  // Another country's roads: a module of its own (ph.js) with its own pictures, fetched when first asked for. progress(0..1).
  // Call and await this before setScene(…, country); it returns at once when everything is there already.
  loadCountry(c, progress = () => {}) {
    if (!ABROAD[c]) { progress(1); return Promise.resolve(); } const o = (this.abroad[c] ??= {}); o.tell = progress;
    return (o.ready ??= (async () => { let n = 0; o.mod = await ABROAD[c](); await o.mod.load(() => o.tell(Math.min(1, ++n / o.mod.FILES))); o.ok = true; o.tell(1); })().catch((e) => { o.mod?.free(this); delete this.abroad[c]; throw e; }));
  }
  // Only the roads of one country are kept: the others give their memory back.
  setCountry(c) {
    if (c === this.country) return; this.around.queue.length = 0; const mine = this.country;
    for (const k in this.envs) { const g = this.envs[k], keep = new Set([...Object.values(this.m), ...this.fac, ...this.shop, this.hillM]); this.scene.remove(g); g.traverse((q) => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); if (q.userData.text && q.isMesh && !keep.has(q.material)) { q.material.map?.dispose(); q.material.dispose(); } }); delete this.envs[k]; for (const t in this.trees) { this.trees[t].cross.dispose(); delete this.trees[t].lists[k]; } }
    for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); if (mine === 'cn') for (const k in this.tx) this.tx[k].dispose(); // pictures go back to the graphics card by themselves when needed again
    const old = this.abroad[mine]; if (old?.ok) { old.mod.free(this); delete this.abroad[mine]; } this.root = null; this.country = c; this.mod = this.abroad[c]?.mod; setPlates(c);
  }
  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.
  setScene(env, look, side = 'R', country = 'cn') {
    if (ABROAD[country] && !this.abroad[country]?.ok) { console.warn(country + ' is not loaded: await loadCountry() first'); country = 'cn'; }
    if (country === 'ph') side = 'R'; this.setCountry(country); const key = (this.grove = country === 'cn' ? env : env + '@' + country); if (this.root) this.root.visible = false; this.env = env; if (!this.envs[key]) { const g = (this.envs[key] = this.mod ? this.mod.build(env, this) : buildEnv(this, env)); if (this.mod) g.userData.twin ??= 2; this.scene.add(g); } this.root = this.envs[key]; this.root.visible = true; this.setSide(side); this.far = []; this.root.traverse((q) => q.userData.far && this.far.push(q)); this.calmDown(); this.fresh = true; this.look = look; this.P = look1(this, look); this.from = this.to = null; applyLook(this, true); for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); setOpposite(this);
  }
  resize(w, h) {
    this.w = w; this.h = h; const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * this.quality; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.rt.setSize(W, H); const a = w / h; this.postU.asp.value = a; this.cam.aspect = a; this.fov = a > 1 ? 58 - Math.max(0, Math.min(11, (a - 1.78) * 10)) : 66; this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
    // Mirrors stay at their true place on a wide screen and are pulled in just far enough to be seen on a narrower one.
    const t = Math.tan((this.fov * Math.PI) / 360), s = a > 1.15 ? 1 : 0.62, up = globalThis.matchMedia?.('(pointer:coarse)').matches ? 1 : 0; // touch pads fill the lower corners
    this.mir.forEach((m) => {
      const d = EYE[2] - m.at[2], hx = (m.w / 2) * s * 1.1, hy = (m.h / 2) * s * 1.1, X = t * a * d * 0.985 - hx, x0 = m.at[0] - EYE[0], x = Math.sign(x0) * Math.min(Math.abs(x0), m.side ? X : X * 0.92), y = Math.min(m.at[1] - EYE[1] + (m.side ? up * 0.11 : 0), t * d * 0.93 - hy); m.g.position.set(EYE[0] + x, EYE[1] + y, m.at[2]); m.g.scale.setScalar(s);
      if (m.side) this.posts[(m.side + 1) / 2].position.x = a > 1.15 ? x - x0 : 0; const px = Math.min(1024, Math.max(m.side ? 224 : 288, ((m.w * s * H) / (2 * t * d)) * (m.side ? 1.45 : 1.15) * (this.lite ? 0.8 : 1))); { const pw = Math.round(px), ph = Math.round((px * m.h) / m.w); if (pw !== m.rt.width || ph !== m.rt.height) { m.rt.setSize(pw, ph); m.blank = true; } } // a new size empties the picture
    });
  }
  // ---- per frame
  calmDown() { for (const k in this.sway) this.sway[k].x = this.sway[k].v = 0; this.head.x = this.head.v = 0; } // a new scene starts at rest
  // body on its springs: hz how stiff, z how well damped. Small fixed steps so a slow frame cannot make it ring.
  spring(o, to, hz, z, dt) { const w = hz * 6.283; for (let t = Math.min(dt, 0.6); t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; }
  sync(S, dt, time) {
    if (this.to) { this.k = Math.min(1, this.k + dt / this.secs); const k = this.k * this.k * (3 - 2 * this.k), a = this.from, b = this.to; for (const q of NUM) this.P[q] = a[q] + (b[q] - a[q]) * k; for (const q of COL) this.P[q].copy(a[q]).lerp(b[q], k); this.P.sun.copy(a.sun).lerp(b.sun, k).normalize(); this.P.pa = a.pa; this.P.pb = b.pa; this.P.mix = k; const sw = k > 0.5 && this.look !== this.next; if (sw) this.look = this.next; applyLook(this, sw); if (this.k >= 1) this.to = null; }
    if (S.side && S.side !== this.side) this.setSide(S.side); const sd = this.sd, e = S.ego; layCourse(this, e.s); lightAt(this, -e.s); const z = -e.s, ex = e.x * sd, yaw = (e.psi + (e.beta || 0)) * sd, P = this.P, C = this.cam, b = (f, p) => Math.sin(time * f + p); this.time = time;
    // Weight transfer of a well-damped saloon: the nose dips when braking (and rocks back once as the car stops), squats
    // when pulling away, leans out of a lane change. Only a faint slow float otherwise, no buzz.
    const soft = this.calm ? 0.35 : 1, rough = this.env === 'rural' ? 1.5 : 1, hy = this.calm ? 0 : (b(7.3, 0) + b(11.9, 1) * 0.5) * Math.min(1, e.v / 30) * 0.0009 * rough, pitch = (this.pitch = this.spring(this.sway.pitch, e.a * (e.a < 0 ? 0.0046 : 0.0044) * soft, 1.5, 0.62, dt)), roll = (this.roll = this.spring(this.sway.roll, e.ay * 0.0062 * soft, 1.7, 0.7, dt));
    const buzz = this.calm ? 0 : Math.min(1, e.abs || 0) * Math.min(1, e.v / 3) * Math.sin(time * 94); // ABS: 15 pulses a second through floor and wheel, only while it works
    let sx = 0, sy = 0; if (S.hit && !this.calm) { const k = Math.exp(-(S.t - S.hit.t) * 5) * Math.min(1, S.hit.speed / 14); sx = (Math.random() - 0.5) * 0.06 * k; sy = (Math.random() - 0.5) * 0.06 * k; }
    const age = S.bump ? S.t - S.bump.t : 9, bump = !this.calm && age < 0.6 ? S.bump.k * 0.038 * Math.sin(age * 35) * Math.exp(-age * 7) : 0; // a pothole or a hard edge
    this.carG.position.set(ex, bump + hy * 0.7 + buzz * 0.0012, z); this.carG.rotation.set(pitch + buzz * 0.0007, -yaw, roll * sd, 'YXZ'); this.carG.updateMatrixWorld(); this.headG.position.copy(this.carG.position); this.headG.rotation.copy(this.carG.rotation); this.wheel.rotation.z = this.cabin.U.spin.value = e.dl === undefined ? -e.st * (0.35 + 1.1 / (1 + e.v * 0.16)) : Math.max(-8, Math.min(8, -e.dl * 15)); /* dl: angle of the front wheels, 15: steering ratio */ dash(this, S, dt);
    // Head: a critically damped glance, about 0.2 s each way. The eyes sit in front of the neck, so they travel a little too, and the view widens as peripheral vision takes over.
    { const H = this.head, to = Math.max(-1.9, Math.min(1.9, this.headTarget || 0)), w = Math.abs(to) < Math.abs(H.x) ? 31 : 27, d = H.x - to, q = (H.v + w * d) * dt, k = Math.exp(-w * dt); H.x = to + (d + q) * k; H.v = (H.v - w * q) * k; }
    const hd = this.head.x, turn = Math.min(1, Math.abs(hd) / 1.1), ts = turn * turn * (3 - 2 * turn), c = Math.cos(hd), n = Math.sin(hd), fov = this.fov + (C.aspect > 1 ? 8 * ts : 0); this.postU.turn.value = turn; if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
    C.position.set(EYE[0] + n * 0.1 - (roll / 0.0062) * 0.003, EYE[1], EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0025); this.cabin.U.eye.value.copy(C.position); C.position.applyMatrix4(this.carG.matrixWorld);
    // the neck levels out part of the car's movement; what is left is split over the way the head is facing
    const p = pitch * 0.6 + buzz * 0.0011, r = roll * 0.5; C.rotation.set(0.036 - 0.075 * ts + p * c + r * n + sy, -yaw - (hd + e.st * 0.014) * sd + sx, (r * c - p * n) * sd);
    const f = this.root.userData, first = Math.round(e.s / f.P); if (f.place) f.place(e.s); else f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P)); if (f.hills) { f.hills.position.set(0, 0, z); f.hills.rotation.y = this.course; } for (const k of f.marks) k.g.position.z = -((Math.floor((e.s - k.off - 280) / k.every) + 1) * k.every + k.off); if (f.bends) placeSigns(this, f.bends, e.s); this.here = e.s; this.S = S; growNear(this, this.grove, f.P * (f.twin || 1), z); f.sync?.(this, S, z); // a sign moves on once it is 280 m behind, out of the mirrors
    this.sky.position.copy(C.position); spray(this, S, time, z); fan(this, S, z); this.rainU.t.value = this.fx.uTime.value = this.postU.t.value = time % 600; this.rainU.v.value.set(e.v * Math.sin(yaw), 0, -e.v * Math.cos(yaw)); this.postU.w.value = (time / 1.45) % 1;
    const blink = (time * 1.45) % 1 < 0.52, seen = new Set(), lo = { night: P.lamps > 0.25 ? P.lamps : 0, wet: P.wet > 0.3 ? P.wet : 0, blink, time }, dens = this.scene.fog.density * 0.5, dim = (dz) => Math.exp(-((dens * dz) ** 2)); this.things.length = 0; // lamps carry about twice as far through fog as bodywork
    for (const a of S.actors) {
      let g = this.models.get(a.id); if (!g) { g = loose(build(a)); this.models.set(a.id, g); this.scene.add(g); if (a.kind === 'door' || g.userData.flip) g.scale.x = sd; } seen.add(a.id); const dz = a.s - e.s; g.visible = !a.hidden && dz > -330 && dz < 620 && !(a.role === 'walker' && Math.abs(dz) > 110); if (!g.visible) continue;
      putAt(this, g, a.s, a.x, a.y + (this.env === 'city' && (a.x > 4.2 || a.x < -14) ? 0.15 : 0), a.h + a.sway); const u = g.userData, ch = Math.cos(a.h) * (dz < -1 ? -1 : 1); if (u.lod) u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55, dz); if (u.lights) u.lights({ ...lo, brake: a.brake, ind: a.ind * sd, hazard: a.hazard, v: a.u, flash: a.flash, front: ch < 0.5, back: ch > -0.5, drl: dz < 0 && dz > -200 && a.role !== 'parked', dim: dim(dz) }); // front, back: which end the player can see
      if (u.pose) u.pose(dt, a.u, a.scared); if (u.roll) { if (a.kind === 'box') u.roll.rotation.set(-a.spin * 1.4, a.spin * 0.3, 0); else u.roll.rotation.x -= (a.u / 0.12) * dt; } if (u.hinge) { u.hinge.rotation.y = a.open * 1.15; putAt(this, g, a.s + 0.05, a.hx, 0, a.h + a.sway); }
      this.things.push({ g, r: (a.l || 5) / 2 + 0.6, small: !u.lights });
    }
    for (const [id, g] of this.models) if (!seen.has(id)) { this.scene.remove(g); this.models.delete(id); } for (const o of this.opp) { o.z -= (o.v + e.v) * dt; if (o.z < -240) o.z += 855; putAt(this, o.g, e.s + o.z, o.x, 0, Math.PI); o.g.userData.lod(o.z > 80 || o.z < -10, false, o.z); o.g.userData.lights({ ...lo, v: o.v, front: o.z > -1, back: o.z < 1, dim: dim(o.z) }); this.things.push({ g: o.g, r: 5.5 }); }
  }
  // ---- for the page and the tests
  at(s, x, y) { return placeAt(this, s, x, y); } // where the simulation's s, x, y is in the picture, see course.js
  loose(g) { return loose(g); }
  drift(look, secs) { drift(this, look, secs); } // the weather changes over so many seconds
  draw(...a) { drawPicture(this, ...a); }
  render() {
    const r = this.r, C = this.cam; this.frame++; r.info.reset(); C.updateMatrixWorld(); this.cab = this.carG.visible; // test pages hide the cabin
    // On slow computers the cars reflect the sky only; coming back from that, the road is photographed afresh.
    if (this.lite) { if (this.fresh || this.skyLook !== this.look) this.around.fill(skyFor(this, this.look)); this.skyLook = this.look; }
    else if (this.fresh || this.skyLook) { this.skyLook = null; this.fresh = true; this.around.fill(skyFor(this, this.look)); shoot(this, true); } else if (this.to || this.settle > 0) { this.settle = this.to ? 18 : this.settle - 1; shoot(this, false); }
    if (!this.lite && (this.fresh || this.frame % 2)) this.around.slide(this.here, hall(this), (s) => ROAD.heading(this.env, this.country, s) * this.sd);
    const wet = this.P.wet > 0.05 && !this.lite; this.fx.uReflOn.value = wet ? 1 : 0;
    const mirrorTurn = !wet || this.frame % 3 || this.fresh; // in the wet every third frame draws the reflection instead of a mirror, so no frame has to do both
    if (wet && (this.frame % 3 === 0 || this.fresh)) { const q = this.rcam; q.projectionMatrix.copy(C.projectionMatrix); q.projectionMatrixInverse.copy(C.projectionMatrixInverse); q.position.set(C.position.x, -C.position.y, C.position.z); q.rotation.set(-C.rotation.x, C.rotation.y, -C.rotation.z); q.updateMatrixWorld(); this.fx.uRMat.value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); drawPicture(this, q, this.rrt, 1); }
    // one mirror per frame, in turn, so each is refreshed 20 times a second at 60 frames; all of them on the first frame of a scene
    const on = this.mirrorOn, list = on ? this.mir.filter((m) => mirrorSeen(this, m)) : []; for (const m of this.mir) m.g.visible = on;
    if (list.length && (mirrorTurn || list.some((m) => m.blank))) { const next = list[this.mirN++ % list.length], todo = this.fresh ? list : list.filter((m) => m.blank || (m === next && mirrorTurn)); const tip = -this.carG.rotation.x, lean = -this.carG.rotation.z; // only a hint of the car's pitch, or a hard stop would tip the car behind out of the glass just when it matters
      for (const m of todo) { m.blank = false; const c = m.cam, sd = m.side * this.sd; c.position.set(...m.from).applyMatrix4(this.carG.matrixWorld); c.rotation.set(-m.down + tip * 0.2, Math.PI + sd * m.out + this.carG.rotation.y, lean * 0.3); c.userData.door = m.side; m.mat.uniforms.rain.value = this.P.rain; m.mat.uniforms.cabin.value.copy(this.P.hor).multiplyScalar(0.012 * this.P.amb); this.sky.position.copy(c.position); drawPicture(this, c, m.rt, 2); } this.sky.position.copy(C.position); }
    drawPicture(this, C, this.rt, 0); this.fresh = false; this.carG.visible = this.cab; r.setRenderTarget(null); r.render(this.pscene, this.pcam);
  }
}
