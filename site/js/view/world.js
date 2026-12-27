// The picture as a whole: loads everything, sets up a scene, and in every frame calls the parts in their order.
import * as THREE from '../../lib/three.module.js';
import { setPlates } from '../models/cars/vehicle.js';
import { FILES as MODELS, loadModels } from '../models/index.js';
import { FILES as TREES, loadTrees } from '../models/trees/index.js';
import { HOME, HOME_NAME, ABROAD } from '../places/index.js';
import { SMALL, GROUND, still } from '../places/kit/ground.js';
import { buildMaterials } from '../places/kit/materials.js';
import { FILES as OWN, loadOwn } from '../places/kit/model.js';
import { FILES as PICTURES, loadPictures } from '../places/kit/pictures.js';
import * as ROAD from '../sim/road.js';
import { showActors } from './actors.js';
import { fan } from './beams.js';
import { buildCar } from './car.js';
import { STREET, OPEN, layCourse, loose, placeAt } from './course.js';
import { drawPicture } from './draw.js';
import { MIRRORS, placeMirrors, drawMirrors } from './mirrors.js';
import { setOpposite } from './opposite.js';
import { hall, skyFor, shoot } from './photograph.js';
import { buildPost } from './post.js';
import { buildRain } from './rain.js';
import { ride, calmDown } from './ride.js';
import { moveScenery } from './scenery.js';
import { patchShaders } from './shaders.js';
import { FILES as SKIES, loadSkies, buildSky, buildLights, lightAt } from './sky.js';
import { spray } from './spray.js';
import { look1, applyLook, drift, changing } from './weather.js';

patchShaders();
export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.1, 6000); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam); this.rcam = new THREE.PerspectiveCamera(); this.rcam.rotation.order = 'YXZ';
    this.cam.layers.enable(SMALL); this.cam.layers.enable(GROUND);
    this.mir = MIRRORS.map((m) => { const cam = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(m.fov * Math.PI / 360) * m.h / m.w) * 180 / Math.PI, m.w / m.h, 0.1, 1500); cam.rotation.order = 'YXZ'; cam.layers.enable(GROUND); return { ...m, cam, rt: new THREE.WebGLRenderTarget(256, 128, { samples: 4, type: THREE.HalfFloatType }) }; }); this.mirN = 0;
    this.side = 'R'; this.sd = 1; this.headTarget = 0; this.carInv = new THREE.Matrix4(); this.head = { x: 0, v: 0 }; this.sway = { pitch: { x: 0, v: 0 }, roll: { x: 0, v: 0 } }; this.things = [];
    this.rrt = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.country = HOME_NAME; this.place = HOME; this.abroad = {}; this.models = new Map(); this.envs = {}; this.envMaps = {}; this.opp = []; this.quality = 1; this.mirrorOn = true; this.frame = 0; this.time = 0; this.pitch = this.roll = 0;
    this.fx = { uWet: { value: 0 }, uRefl: { value: this.rrt.texture }, uRMat: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uReflOn: { value: 0 }, uTown: { value: 0 } };
  }
  async load(tick) {
    this.tx = {}; let n = 0; const total = PICTURES + SKIES + TREES + MODELS + OWN(HOME_NAME), step = () => tick(++n / total);
    await Promise.all([loadModels(step), ...loadSkies(this.tx, step), ...loadPictures(this.tx, step), ...loadTrees(this, step), ...loadOwn(HOME_NAME, step)]);
    buildSky(this); buildLights(this); buildMaterials(this); buildCar(this); this.carG.traverse((q) => { if (q.material && !q.material.isShaderMaterial) q.material = still(q.material); }); buildRain(this); buildPost(this);
  }
  // Left-hand traffic: the place is reflected as a whole, then whatever carries writing is reflected once more so it reads normally.
  setSide(side) {
    this.side = side; const sd = (this.sd = side === 'L' ? -1 : 1); this.carG.scale.x = this.headG.scale.x = this.postU.sd.value = this.cabin.U.sd.value = STREET.y = sd; for (const m of this.mir) m.mat.uniforms.sd.value = sd; for (const k in this.trees) for (const q of this.trees[k].inst) q.scale.x = sd;
    for (const k in this.envs) { const u = this.envs[k].userData; if (u.side === sd) continue; u.side = this.envs[k].scale.x = sd; for (const q of u.text) q.scale.x = sd; for (const g of u.shops) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); a.needsUpdate = true; } }
  }
  // ---- weather and time of day
  // Another country's roads: a module of its own (places/) with its own pictures, fetched when first asked for. progress(0..1).
  // Call and await this before setScene(…, country); it returns at once when everything is there already.
  loadCountry(c, progress = () => {}) {
    if (!ABROAD[c]) { progress(1); return Promise.resolve(); } const o = (this.abroad[c] ??= {}); o.tell = progress;
    return (o.ready ??= (async () => { let n = 0; o.mod = await ABROAD[c](); await o.mod.load(() => o.tell(Math.min(1, ++n / o.mod.FILES))); o.ok = true; o.tell(1); })().catch((e) => { o.mod?.free(this); delete this.abroad[c]; throw e; }));
  }
  // Only the roads of one country are kept: the others give their memory back.
  setCountry(c) {
    if (c === this.country) return; this.around.queue.length = 0; const mine = this.country;
    for (const k in this.envs) { const g = this.envs[k], keep = new Set([...Object.values(this.m), ...this.fac, ...this.shop, this.hillM]); this.scene.remove(g); g.traverse((q) => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); if (q.userData.text && q.isMesh && !keep.has(q.material)) { q.material.map?.dispose(); q.material.dispose(); } }); delete this.envs[k]; for (const t in this.trees) { this.trees[t].cross.dispose(); delete this.trees[t].lists[k]; } }
    for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); if (mine === HOME_NAME) for (const k in this.tx) this.tx[k].dispose(); // pictures go back to the graphics card by themselves when needed again
    const old = this.abroad[mine]; if (old?.ok) { old.mod.free(this); delete this.abroad[mine]; } this.root = null; this.country = c; this.place = this.abroad[c]?.mod || HOME; setPlates(c);
  }
  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.
  setScene(env, look, side = 'R', country = HOME_NAME) {
    if (ABROAD[country] && !this.abroad[country]?.ok) { console.warn(country + ' is not loaded: await loadCountry() first'); country = HOME_NAME; }
    this.setCountry(country); side = this.place.ONE_SIDE || side; const key = (this.grove = country === HOME_NAME ? env : env + '@' + country); if (this.root) this.root.visible = false; this.env = env; if (!this.envs[key]) { const g = (this.envs[key] = this.place.build(env, this)); this.scene.add(g); } this.root = this.envs[key]; this.root.visible = true; this.setSide(side); this.far = []; this.root.traverse((q) => q.userData.far && this.far.push(q)); calmDown(this); this.fresh = true; this.look = look; this.P = look1(this, look); this.from = this.to = null; applyLook(this, true); for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); setOpposite(this);
  }
  resize(w, h) {
    this.w = w; this.h = h; const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * this.quality; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.rt.setSize(W, H); const a = w / h; this.postU.asp.value = a; this.cam.aspect = a; this.fov = a > 1 ? 58 - Math.max(0, Math.min(11, (a - 1.78) * 10)) : 66; this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
    placeMirrors(this, a, H);
  }
  // ---- per frame
  sync(S, dt, time) {
    changing(this, dt); if (S.side && S.side !== this.side) this.setSide(S.side); const e = S.ego, z = -e.s, yaw = (e.psi + (e.beta || 0)) * this.sd; layCourse(this, e.s); lightAt(this, z); this.time = time;
    ride(this, S, dt, time); moveScenery(this, S);
    this.sky.position.copy(this.cam.position); spray(this, S, time, z); fan(this, S, z); this.rainU.t.value = this.fx.uTime.value = this.postU.t.value = time % 600; this.rainU.v.value.set(e.v * Math.sin(yaw), 0, -e.v * Math.cos(yaw)); this.postU.w.value = (time / 1.45) % 1;
    showActors(this, S, dt, time);
  }
  // ---- for the page and the tests
  calmDown() { calmDown(this); }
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
    drawMirrors(this, mirrorTurn);
    OPEN.x = this.cab ? 0 : 1; drawPicture(this, C, this.rt, 0); OPEN.x = 0; this.fresh = false; this.carG.visible = this.cab; r.setRenderTarget(null); r.render(this.pscene, this.pcam);
  }
}
