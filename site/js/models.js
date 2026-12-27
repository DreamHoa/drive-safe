// Vehicles, people, animals and debris. Detailed models are loaded from models/;
// see credits in index.html. Local axes: forward -z, right +x, up +y, origin on the ground.
import { asset, data } from './assets.js';
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { clone as cloneSkinned } from '../lib/SkeletonUtils.js';
import * as T from './tex.js';
import { PROPS, buildProp } from './props.js';
import { KINDS, FILES as META, filesFor, modelOf, bigFile, plateType, colorsOf } from './fleet.js';
import { carPaint, carGlass, withDirt, mixMat, plateMat, plateSize } from './carmat.js';

export const BASE = new URL('../', import.meta.url).href;
const std = (o) => new THREE.MeshStandardMaterial(o);
export const M = {}, CAR = {}, WHO = {}; let CLIPS = {};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const CARFILES = filesFor('cn'), PEOPLE = ['m1', 'm2', 'm3', 'm4', 'f1', 'f2', 'k1', 'k2', 'cow', 'cow2', 'dog'];

export async function loadModels(tick) {
  const clips = await data(BASE + 'models/clips.json');
  materials();
  // decode textures through <img>: pages in a sandbox may not fetch blob: addresses
  const cib = self.createImageBitmap; try { self.createImageBitmap = undefined; } catch { /* read-only here */ }
  try {
    await Promise.all([...CARFILES.map((n) => loadCar(n).then(tick)), ...PEOPLE.map(async n => {
      const g = await loadGLB(n);
      WHO[n] = prepBody(n, g.scene);
      tick();
    })]);
    if (!Object.keys(CAR).length) throw new Error('没有成功加载车辆模型');
  } finally {
    try { self.createImageBitmap = cib; } catch { /* same */ }
  }
  for (const k in clips) CLIPS[k] = clips[k];
}
const loadGLB = n => asset(BASE + `models/${n}.glb`, url => loader.loadAsync(url));
export const FILES = CARFILES.length + PEOPLE.length;
// One vehicle file. Missing or broken: a warning, and build() takes another car of the same class (modelOf in fleet.js)
export async function loadCar(n) {
  try { if (!CAR[n]) CAR[n] = prepCar(n, (await loadGLB(n)).scene, META[n]); return true; } catch (e) { delete CAR[n]; console.warn(`car file ${n}: ${e?.message || e}; another one takes its place`); return false; }
}

function materials() {
  M.glass = carGlass(0.8); M.darkglass = carGlass(0.93); M.glassF = carGlass(0.5); M.glassR = carGlass(0.8); M.cover = carGlass(0.06, { color: 0x222426 }); M.coverR = carGlass(0.42, { color: 0x3a0406 }); const lens = (e) => carGlass(0.5, { color: 0x980a0c, side: THREE.DoubleSide, emissive: 0xff0a18, emissiveIntensity: e }); M.coverL = lens(0); M.coverLit = [M.coverL, lens(0.12), lens(0.9)];
  const red = (i, c = 0x260305) => std({ color: c, roughness: 0.22, emissive: 0xff0a18, emissiveIntensity: i }), wh = (i, e = 0xf3f6ff) => std({ color: 0xb9bdc2, roughness: 0.25, emissive: e, emissiveIntensity: i });
  M.lamp = { tail: [red(0.0), red(2.6), red(7)], brake: [red(0.0, 0x4a0608), red(8)], ind: [std({ color: 0x5a3c22, roughness: 0.3 }), std({ color: 0xff9010, emissive: 0xff7a08, emissiveIntensity: 8 })], head: [wh(0), wh(9, 0xfff3e2)], drl: [wh(0), wh(3), wh(1.4)] };
  M.trim = std({ color: 0x101113, roughness: 0.65 }); M.tyre = std({ color: 0x131313, roughness: 0.93 }); M.chrome = std({ color: 0xc8ccd0, metalness: 0.95, roughness: 0.24 }); M.steel = std({ color: 0x3b3e41, roughness: 0.6, metalness: 0.55 });
  M.wood = std({ color: 0x8a6a44, roughness: 0.92 }); M.card = std({ map: T.cardboard(), roughness: 0.95 }); M.skin = std({ color: 0xb98a6a, roughness: 0.7 });
  M.tail = [std({ color: 0x5a0606, roughness: 0.12, emissive: 0xff1408, emissiveIntensity: 0.02 }), std({ color: 0x7a0808, roughness: 0.12, emissive: 0xff1408, emissiveIntensity: 0.9 }), std({ color: 0xff2010, roughness: 0.12, emissive: 0xff1a0a, emissiveIntensity: 7 })].map((m) => Object.assign(m, { transparent: true, opacity: 0.55, depthWrite: false }));
  M.tail[1].opacity = 0.75; M.tail[2].opacity = 0.95;
  M.head = [std({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false }), std({ color: 0xffffff, emissive: 0xfff1dc, emissiveIntensity: 9, transparent: true, opacity: 0.85, depthWrite: false })];
  M.amber = std({ color: 0xff9010, emissive: 0xff8a08, emissiveIntensity: 8 });
  M.blob = new THREE.MeshBasicMaterial({ map: T.blob(), color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); M.glow = T.glow(); M.mist = T.mist();
  M.truckBack = std({ map: T.truckMarks(), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }); M.led = std({ map: T.ledSign(), emissiveMap: T.ledSign(), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.4 });
}

// ---- vehicles
// Node names in a car file: hi, mid, lo (levels of detail), wheel (one front-left wheel around its own axle, placed at
// meta.wheels), tail, brake, ind, head, drl (lamps, lit at run time), shadow (baked dark patch on the road under the car).
const PARTS = ['hi', 'mid', 'lo', 'wheel', 'tail', 'brake', 'ind', 'head', 'drl', 'shadow'], LAMPS = ['tail', 'brake', 'ind', 'head', 'drl'];
function prepCar(name, scene, meta) {
  scene.updateMatrixWorld(true); const out = { name, hi: [], mid: [], lo: [], wheel: [], meta: { ...meta } };
  const take = (o) => { const g = o.geometry.clone(); if (g.attributes.position.isInterleavedBufferAttribute || g.attributes.position.normalized || !(g.attributes.position.array instanceof Float32Array)) { const a = g.attributes.position, f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); } g.applyMatrix4(o.matrixWorld); return g; };
  scene.traverse((o) => {
    if (!o.isMesh) return; let p = o; while (p && !PARTS.includes(p.name)) p = p.parent; const part = p ? p.name : 'hi', m = o.material, n = m.name; if (LAMPS.includes(part)) { out[part] = take(o); return; }
    if (part === 'shadow') { out.shadow = mesh(take(o), new THREE.MeshBasicMaterial({ alphaMap: m.map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0, 0, false); return; }
    let mat = m; if (/^glassd/.test(n)) mat = out.meta.gen ? M.glassR : M.darkglass; else if (/^glass/.test(n)) mat = out.meta.gen ? M.glassF : M.glass; else if (/^coverr/.test(n)) mat = M.coverR; else if (/^coverl/.test(n)) mat = M.coverL; else if (/^cover/.test(n)) mat = M.cover; else if (n === 'mix') mat = 'mix'; else if (/^led/.test(n)) mat = M.led; else if (/^paint/.test(n)) mat = 'paint'; else if (/^(seat|int|driver)/.test(n)) { m.envMapIntensity = 0.35; m.userData.clean = 1; } else if (/^(chrome|mirror|lens|refl)/.test(n)) m.userData.clean = 1;
    if (mat.isMaterial) { if (!mat.transparent) mat.side = THREE.FrontSide; if (mat.map) mat.map.anisotropy = 8; } if (mat === 'paint') { if (m.aoMap) out.ao = m.aoMap; if (m.map) { out.wear = m.map; m.map.anisotropy = 8; } } const e = { g: take(o), m: mat }; if (n.startsWith('led')) { const a = e.g.attributes.position, b = e.g.attributes.normal, u = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { const back = b.getZ(i) > 0; u[i * 2] = 0.5 + (back ? 1 : -1) * a.getX(i) / (back ? 1.32 : 1.92); u[i * 2 + 1] = (a.getY(i) - 2.43) / 0.56; if (a.getZ(i) > 0) u[i * 2 + 1] = (a.getY(i) - 2.43) / 0.24; else u[i * 2 + 1] = (a.getY(i) - 2.73) / 0.26; } e.g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } out[part].push(e);
  });
  if (!out.hi.length) throw new Error('no parts called hi');
  { const q = out.meta, b = new THREE.Box3(); for (const e of out.hi) { e.g.computeBoundingBox(); b.union(e.g.boundingBox); } const v = b.getSize(new THREE.Vector3()); q.l ??= v.z; q.w ??= v.x; q.h ??= v.y; q.tail ??= [q.w * 0.36, q.h * 0.58, q.l * 0.46]; q.head ??= [q.w * 0.36, q.h * 0.46, -q.l * 0.45]; q.big ??= bigFile(name); if (out.wheel.length && !q.wheels) { console.warn(`car file ${name}: no wheels in fleet.json`); out.wheel = []; } }
  if (!out.lo.length) out.lo = out.hi; if (!out.mid.length) out.mid = null;
  // glare sits in the middle of the lamp glass
  const mid = (g, t) => { if (!g) return t; const a = g.attributes.position, q = [0, 0, 0]; let n = 0; for (let i = 0; i < a.count; i++) if (a.getX(i) > 0.3) { q[0] += a.getX(i); q[1] += a.getY(i); q[2] += a.getZ(i); n++; } return n ? q.map((v) => v / n) : t; };
  const mt = out.meta; out.tp = mid(out.tail, mt.tail); out.hp = mid(out.head, mt.head);
  // find the bodywork behind the plate so the number plate sits flush
  const ray = new THREE.Raycaster(), test = out.hi.map((e) => new THREE.Mesh(e.g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))), L = out.meta.l;
  const probe = (y, d) => { ray.set(new THREE.Vector3(0, y, d * (L / 2 + 1)), new THREE.Vector3(0, 0, -d)); let best = null; for (const x of [-0.2, 0, 0.2]) { ray.ray.origin.x = x; const h = ray.intersectObjects(test)[0]; if (h && (best === null || (h.point.z - best) * d > 0)) best = h.point.z; } return best === null ? d * L / 2 : best; };
  const y1 = out.meta.plate ? out.meta.plate[1] : 0.62, y2 = out.meta.plateF ? out.meta.plateF[1] : 0.42; out.pl = [[y1, probe(y1, 1) + 0.012], [y2, probe(y2, -1) - 0.012], !!mt.big]; if (mt.back) out.backZ = probe(2.2, 1) + 0.012;
  // new cars: lean the plate with the panel and keep all four corners clear of it
  if (out.meta.gen) out.pl.forEach((q, i) => { if (i > 1) return; const d = i ? -1 : 1, at = (y) => Math.max(...[-0.23, -0.12, 0, 0.12, 0.23].map((x) => { ray.set(new THREE.Vector3(x, y, d * (L / 2 + 1)), new THREE.Vector3(0, 0, -d)); const h = ray.intersectObjects(test)[0]; return h ? h.point.z * d : -9; })), a = at(q[0] + 0.065), b = at(q[0] - 0.065), t = Math.max(-0.35, Math.min(0.35, Math.atan2(b - a, 0.13))); q[1] = d * (Math.max((a + b) / 2, at(q[0])) + 0.008); q[2] = t; });
  return out;
}
const paint = (c) => carPaint(c, { kind: 'solid', dirt: 0.12 }); // for scooters, bonnets and other small parts
// solid whites, blacks and reds; metallic greys, blues and the rest, as they are sold
const finish = (c) => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); return h.l > 0.86 ? 'pearl' : h.s > 0.55 && (h.h < 0.04 || h.h > 0.96 || (h.h > 0.08 && h.h < 0.17)) ? 'solid' : 'metal'; };
const sprite = (g, c, x, y, z, s) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.glow, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); o.visible = false; g.add(o); return o; };
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false; return m; };
function blob(g, l, w) { const b = mesh(new THREE.PlaneGeometry(w * 1.42, l * 1.13).rotateX(-Math.PI / 2), M.blob, 0, 0.02, 0, false); b.renderOrder = 1; g.add(b); return g; }
let PLATES = 'cn'; export const setPlates = (c) => { PLATES = c; };
const DIRTY = [0.1, 0.22, 0.4, 0.75];

function vehicle(file, color, id = Math.floor(T.rand() * 1e4)) {
  const c = CAR[file], g = new THREE.Group(), hi = new THREE.Group(), md = new THREE.Group(), lo = new THREE.Group(), m = c.meta, [r, f, big] = c.pl, S = [-1, 1]; g.add(hi, md, lo); md.visible = lo.visible = false;
  const vr = (id * 7 + 3) % 4, look = { file, variant: vr, seed: vr * 0.37 + 0.1, dirt: DIRTY[vr], l: m.l, fz: m.wheels ? m.wheels[0][2] : -m.l * 0.29, rz: m.wheels ? m.wheels[2][2] : m.l * 0.29, ao: c.ao, wear: c.wear, vao: !!m.gen }, P = carPaint(color, { ...look, kind: finish(color) });
  const skin = (q, w) => (q === 'paint' ? P : q === 'mix' ? mixMat({ ...look, wheel: w }) : q.transparent || q.userData.clean || q === M.led ? q : withDirt(q, look)), fill = (list, to, sh, w) => { for (const e of list) { const q = mesh(e.g, skin(e.m, w), 0, 0, 0, sh && !e.m.transparent); if (q.material.transparent) q.renderOrder = 2; q.receiveShadow = sh; to.add(q); } };
  fill(c.hi, hi, true); if (c.mid) fill(c.mid, md, true); fill(c.lo, lo, false);
  // wheels turn; at speed the spokes smear into a disc
  const wheels = []; if (c.wheel.length) for (const [x, y, z] of m.wheels) { const pivot = new THREE.Group(), spin = new THREE.Group(); fill(c.wheel, spin, true, true); pivot.position.set(x, y, z); if (x > 0) pivot.rotation.y = Math.PI; pivot.add(spin); g.add(pivot); wheels.push([spin, x > 0 ? 1 : -1, pivot]); }
  const type = plateType(PLATES, m), pm = plateMat(type), ps = plateSize[type === 'yellow' ? 'big' : type], pg = new THREE.PlaneGeometry(...ps), pr = mesh(pg, pm, 0, r[0], r[1], false), pf = mesh(pg, pm, 0, f[0], f[1], false); pf.rotation.y = Math.PI; pr.rotation.x = -(m.plate?.[3] ?? r[2] ?? 0); if (f[2]) pf.rotation.x = f[2]; hi.add(pr, pf); if (c.mid) { md.add(pr.clone(), pf.clone()); lo.add(pr.clone(), pf.clone()); }
  const gen = !!m.gen, L = gen ? M.lamp : { tail: M.tail, head: M.head }, lamp = {}; for (const k of LAMPS) if (c[k]) { const q = lamp[k] = mesh(c[k], L[k][0], 0, 0, 0, false); q.renderOrder = gen ? 0 : 3; g.add(q); }
  const t = c.tp, h = c.hp, TS = S.map((s) => sprite(g, 0xff2412, s * t[0], t[1], t[2] + 0.015, 1)), HS = S.map((s) => sprite(g, 0xfff0d8, s * h[0], h[1], h[2] - 0.015, 1)), IS = S.map((s) => sprite(g, 0xff9418, s * (t[0] + 0.1), t[1], t[2] + 0.01, 0.8)), IL = lamp.ind ? null : S.map((s) => { const q = mesh(new THREE.SphereGeometry(0.045, 10, 8), M.amber, s * (t[0] + 0.1), t[1], t[2] + 0.02, false); q.visible = false; g.add(q); return q; });
  if (lamp.ind) { g.remove(lamp.ind); const src = c.ind, side = (s) => { const p = src.attributes.position, ix = src.index, l = []; for (let i = 0; i < ix.count; i += 3) if (p.getX(ix.getX(i)) * s > 0) l.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); const q = src.clone(); q.setIndex(l); return q; }; c.indS ??= S.map(side); lamp.ind = S.map((s, i) => { const q = mesh(c.indS[i], M.lamp.ind[0], 0, 0, 0, false); g.add(q); return q; }); }
  const mist = [0, 1, 2].map((i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.mist, color: 0xc4ccd1, transparent: true, depthWrite: false, opacity: 0 })); o.visible = false; g.add(o); return o; });
  if (c.backZ) hi.add(mesh(new THREE.PlaneGeometry(2.2, 2.2), M.truckBack, 0, 2.02, c.backZ, false));
  const u = g.userData; u.level = -1;
  // far, sh: old switch; dz: distance in metres, picks one of three levels where the car has them
  u.lod = (far, sh, dz) => {
    const d = Math.abs(dz ?? (far ? 99 : 0)), lv = far && !(c.mid && dz > 0 && dz < 62) ? 2 : c.mid && d > 26 ? 1 : 0; if (u.level !== lv) { u.level = lv; hi.visible = lv === 0; md.visible = lv === 1; lo.visible = lv === 2; for (const w of wheels) w[2].visible = lv === 0; } if (u.sh !== sh) { u.sh = sh; for (const G of [hi, md]) for (const q of G.children) if (q.material !== M.truckBack && q.material !== pm && !q.material.transparent) q.castShadow = sh; }
  };
  // o: night, wet, blink, time, brake, ind, hazard, v; flash: high beam blinking at the player; front, back: which end the
  // player can see (left out: both); drl: daytime running lamps; dim: how much of a lamp gets through the fog
  u.lights = (o) => {
    if (!u.aim) { u.aim = 1; for (const s of HS) s.material.defines = { FACING: '-1.0' }; for (const s of TS) s.material.defines = { FACING: '1.0' }; for (const s of IS) s.material.color.setRGB(2.4, 1.05, 0.1); } // sprite shader in world.js
    if (o.time !== undefined) { const dt = Math.min(0.1, Math.max(0, o.time - (u.time ?? o.time))); u.time = o.time; if (dt) for (const [w, s] of wheels) w.rotation.x += s * (o.v || 0) * dt / m.wheels[0][1]; }
    const on = o.night || 0, dim = o.dim ?? 1, front = o.front !== false, back = o.back !== false, fl = !!o.flash && (o.time * 3) % 1 < 0.55; if (lamp.tail) lamp.tail.material = L.tail[o.brake && !(gen && lamp.brake) ? 2 : on ? 1 : gen && m.drlTail ? 1 : 0]; if (lamp.brake) lamp.brake.material = L.brake[o.brake ? 1 : 0]; if (m.glow) for (const q of u.lens ??= (() => { const l = []; g.traverse((e) => e.material === M.coverL && l.push(e)); return l; })()) q.material = M.coverLit[o.brake ? 2 : on ? 1 : 0]; if (lamp.head) lamp.head.material = L.head[on || fl ? 1 : 0]; if (lamp.drl) lamp.drl.material = L.drl[on ? 2 : 1];
    for (const s of TS) { s.visible = back && (!!o.brake || on > 0); s.scale.setScalar((big ? 1.1 : 1) * (o.brake ? 0.9 + on * 1.1 : 0.7)); s.material.opacity = (o.brake ? 0.45 + on * 0.5 : 0.5 * on) * dim * (gen ? 0.75 : 1); }
    for (const s of HS) { s.visible = front && (on > 0 || fl || (!!o.drl && !lamp.drl)); s.scale.setScalar(fl ? 2.4 + on * 2 : on > 0 ? 0.8 + on * 0.7 : 0.55); s.material.opacity = (fl ? 1 : on > 0 ? 0.4 + 0.6 * on : 0.6) * dim; const k = fl ? 4 + on * 4 : 1 + on * 0.8; s.material.color.setRGB(k, k * (fl ? 0.95 : 0.86), k * (fl ? 0.86 : 0.7)); }
    const nose = front && !back; S.forEach((s, i) => { const v = !!((o.hazard || o.ind * s > 0) && o.blink); IS[i].visible = v; if (lamp.ind) lamp.ind[i].material = M.lamp.ind[v ? 1 : 0]; else IL[i].visible = v; IS[i].scale.setScalar((nose ? 1.1 : 0.8) * (gen ? 0.5 + on * 0.4 : 1)); if (v) for (const q of IL ? [IS[i], IL[i]] : [IS[i]]) q.position.set(s * ((nose ? h : t)[0] + 0.1), (nose ? h : t)[1], nose ? h[2] - 0.02 : t[2] + 0.02); }); // indicators move to the end in view
    const sp = o.wet && o.v > 9 ? Math.min(1, (o.v - 8) / 24) * o.wet : 0; mist.forEach((q, i) => { q.visible = sp > 0.02 && u.level < 2; if (!q.visible) return; const k = (o.time * 2.3 + i / 3 + g.id * 0.37) % 1, w = (big ? 1.9 : 1.15); q.position.set(Math.sin(g.id + i * 2.1) * 0.35, 0.35 + k * 0.75 * w, m.l / 2 + 0.4 + k * 5.5 * w); q.scale.set((1.6 + k * 2.6) * w, (0.8 + k * 1.8) * w, 1); q.material.rotation = g.id + i + k; q.material.opacity = sp * 0.34 * Math.sin(k * Math.PI) * (big ? 1.25 : 1); });
  };
  u.lod(false, true, 0); u.lights({}); if (c.shadow) { const q = c.shadow.clone(); q.renderOrder = 1; g.add(q); return g; } return blob(g, m.l, m.w);
}
function crates(g) {
  const P = (geo, m, x, y, z) => { const q = mesh(geo, m, x, y, z); q.receiveShadow = true; g.add(q); return q; }, z0 = -2.35, z1 = 4.72, L = z1 - z0, zc = (z0 + z1) / 2, blue = std({ color: 0x2a4d74, roughness: 0.55, metalness: 0.35 });
  P(new THREE.BoxGeometry(2.42, 0.12, L), M.wood, 0, 1.12, zc); for (const s of [-1, 1]) { P(new THREE.BoxGeometry(0.05, 0.62, L), blue, s * 1.2, 1.47, zc); for (let z = z0 + 0.1; z < z1; z += 0.88) P(new THREE.BoxGeometry(0.08, 0.7, 0.07), M.steel, s * 1.23, 1.45, z); } for (const z of [z0, z1]) P(new THREE.BoxGeometry(2.42, 0.62, 0.05), blue, 0, 1.47, z); for (const x of [-0.8, 0, 0.8]) P(new THREE.BoxGeometry(0.06, 0.62, 0.03), M.steel, x, 1.47, z1 + 0.03);
  const box = new THREE.BoxGeometry(0.75, 0.72, 0.78), im = new THREE.InstancedMesh(box, M.card, 60), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; for (let z = z0 + 0.5; z < z1 - 0.3; z += 0.82) for (let x = -0.78; x < 1; x += 0.78) for (let y = 0; y < (z > 3.6 ? 1 : 2); y++) if (n < 60) { o.position.set(x + T.rr(-0.02, 0.02), 1.55 + y * 0.73, z + T.rr(-0.02, 0.02)); o.rotation.y = T.rr(-0.05, 0.05); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n++, c.setScalar(T.rr(0.75, 1.05))); } im.count = n; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); return g;
}
function taxiSign(g) {
  const s = mesh(new THREE.BoxGeometry(0.58, 0.13, 0.17), std({ map: T.taxiSign(), emissive: 0xffd65a, emissiveMap: T.taxiSign(), emissiveIntensity: 0.6, roughness: 0.4 }), 0, 1.6, 0.0); g.add(s); return g;
}

// ---- people and animals
function prepBody(name, scene) {
  let root = null, hip = 0; scene.traverse((o) => { if (/^Bip0\d$/.test(o.name)) { root = o.name; hip = o.position.y; } if (o.isMesh) { o.frustumCulled = false; const m = o.material; m.roughness = 0.85; m.metalness = 0; if (m.map) m.map.anisotropy = 4; if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.45; m.side = THREE.DoubleSide; } } }); return { scene, root, hip };
}
const clipCache = {};
function clipFor(n, who) {
  const key = n + who.root + who.hip.toFixed(3); if (clipCache[key]) return clipCache[key]; const c = CLIPS[n], k = who.hip / 0.895, tr = [];
  for (const [bone, kind, t, v] of c.tr) { const node = THREE.PropertyBinding.sanitizeNodeName(who.root + bone); if (kind === 't') { if (bone) continue; const p = v.slice(); for (let i = 0; i < p.length; i += 3) { p[i] = 0; p[i + 1] *= k; p[i + 2] = 0; } tr.push(new THREE.VectorKeyframeTrack(node + '.position', t, p)); } else tr.push(new THREE.QuaternionKeyframeTrack(node + '.quaternion', t, v)); }
  return (clipCache[key] = new THREE.AnimationClip(key, c.dur, tr));
}
const STRIDE = { walk: 1.214, fwalk: 1.4565, run: 3.5037, frun: 2.12 };
function person(o = {}) {
  const id = o.who || (o.child ? T.choose(['k1', 'k2']) : o.dark ? 'm3' : T.choose(['m1', 'm2', 'm3', 'm4', 'f1', 'f2'])), who = WHO[id], g = new THREE.Group(), b = cloneSkinned(who.scene); b.rotation.y = Math.PI; g.add(b); b.traverse((q) => { if (q.isMesh) q.castShadow = true; });
  if (o.dark) b.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.color.setScalar(0.5); } });
  const mx = new THREE.AnimationMixer(b), f = id[0] === 'f', names = o.seated ? ['sit'] : ['idle', f ? 'fwalk' : 'walk', f ? 'frun' : 'run'], ac = names.map((n) => { const a = mx.clipAction(clipFor(n, who)); a.play(); a.weight = 0; return a; }); let dist = T.rr(0, 2), t = T.rr(0, 1); const w = [0, 0, 0], sc = who.hip / 0.895;
  if (o.seated) { ac[0].weight = 1; mx.update(0.01); const arm = (n, x, y, z) => { const q = b.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(who.root + ' ' + n)); if (q) q.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); }; arm('L UpperArm', 0, 0, -0.75); arm('R UpperArm', 0, 0, -0.75); arm('L Forearm', 0, 0, 0.45); arm('R Forearm', 0, 0, 0.45); }
  else g.userData.pose = (dt, u, scared) => { dist += u * dt; t += dt; const k = u < 0.15 ? 0 : u < 2.3 ? 1 : 2; for (let i = 0; i < 3; i++) { w[i] += ((i === k ? 1 : 0) - w[i]) * Math.min(1, dt * 12 + 0.02); ac[i].weight = w[i]; } if (dt > 0.5) for (let i = 0; i < 3; i++) ac[i].weight = w[i] = i === k ? 1 : 0; ac[0].time = t % ac[0].getClip().duration; for (const i of [1, 2]) { const c = ac[i].getClip().duration, s = STRIDE[names[i]] * sc; ac[i].time = ((dist / s) * c) % c; } mx.update(0); b.rotation.y = Math.PI + (scared ? 1.1 : 0); };
  if (!o.seated) g.userData.pose(1, 0); return o.seated ? g : blob(g, 0.6, 0.55);
}
function beast(id, cow) {
  const who = WHO[id], g = new THREE.Group(), b = cloneSkinned(who.scene); b.rotation.y = Math.PI; g.add(b); b.traverse((q) => { if (q.isMesh) q.castShadow = true; }); const p = cow ? 'cow' : 'dog', B = {}, get = (n) => { const q = b.getObjectByName(`${p}_${n.replace(/ /g, '_')}`); if (q) B[n] = [q, q.quaternion.clone()]; }; ['L Thigh', 'R Thigh', 'L Calf', 'R Calf', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm', 'Neck', 'Spine1', 'Tail'].forEach(get);
  const e = new THREE.Euler(), q = new THREE.Quaternion(), rot = (n, a) => { if (B[n]) B[n][0].quaternion.copy(B[n][1]).multiply(q.setFromEuler(e.set(0, 0, a))); }; let ph = 0;
  g.userData.pose = (dt, u) => { ph += u * dt * (cow ? 4.6 : 3.1); const go = Math.min(1, u / (cow ? 0.8 : 2)), A = go * (cow ? 0.32 : 0.75), leg = (n, m, o) => { rot(n, Math.sin(ph + o) * A); rot(m, -Math.max(0, Math.cos(ph + o)) * A * 1.2); }; const o = cow ? [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5] : [0, 0.5, Math.PI, Math.PI + 0.5]; leg('L Thigh', 'L Calf', o[0]); leg('R Thigh', 'R Calf', o[1]); leg('L UpperArm', 'L Forearm', o[2]); leg('R UpperArm', 'R Forearm', o[3]); if (!cow) { rot('Spine1', Math.sin(ph) * 0.16 * go); b.position.y = Math.abs(Math.sin(ph)) * 0.07 * go; } rot('Neck', Math.sin(ph * 0.5) * 0.05); };
  return blob(g, cow ? 2.2 : 1.1, cow ? 0.8 : 0.4);
}

// ---- two- and three-wheelers with a real rider
const rb = (w, h, d, r = 0.04) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -(d - r) / 2); return g; };
function wheel(g, x, z, R, w) { g.add(mesh(new THREE.TorusGeometry(R - w * 0.42, w * 0.5, 12, 30).rotateY(Math.PI / 2), M.tyre, x, R, z)); const h = mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, w * 0.35, 24).rotateZ(Math.PI / 2), M.steel, x, R, z); g.add(h); }
function scooter() {
  const g = new THREE.Group(), body = paint(T.choose([0xd9dcdd, 0x20262c, 0x9c1f1c, 0x2f5f86])), y = std({ map: T.deliveryBox(), roughness: 0.7 }), P = (geo, m, x, yy, z, rx = 0) => { const q = mesh(geo, m, x, yy, z); q.rotation.x = rx; g.add(q); return q; }; wheel(g, 0, -0.64, 0.23, 0.1); wheel(g, 0, 0.6, 0.23, 0.11);
  P(rb(0.27, 0.1, 0.62), M.trim, 0, 0.32, -0.12); P(rb(0.3, 0.34, 0.66, 0.1), body, 0, 0.55, 0.42); P(rb(0.3, 0.1, 0.72, 0.05), M.trim, 0, 0.77, 0.32); P(rb(0.36, 0.58, 0.1, 0.05), body, 0, 0.64, -0.46, -0.28); P(rb(0.16, 0.1, 0.34, 0.05), body, 0, 0.5, -0.66, -0.1); P(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), M.steel, 0, 0.62, -0.56, -0.28); P(rb(0.3, 0.18, 0.14, 0.05), body, 0, 0.98, -0.42, -0.3); const hb = P(new THREE.CylinderGeometry(0.015, 0.015, 0.66, 8), M.trim, 0, 1.03, -0.36); hb.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const m = P(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), M.trim, s * 0.26, 1.13, -0.38); m.rotation.z = -s * 0.4; P(rb(0.11, 0.08, 0.02, 0.02), M.darkglass, s * 0.31, 1.23, -0.38); }
  P(rb(0.46, 0.44, 0.46, 0.03), y, 0, 1.03, 0.83); P(rb(0.16, 0.07, 0.04, 0.02), M.tail[1], 0, 0.62, 0.78); const r = person({ seated: true, who: 'm4' in WHO ? T.choose(['m1', 'm2']) : 'm1' }); r.position.set(0, 0.24, 0.32); g.add(r); const hm = P(new THREE.SphereGeometry(0.145, 24, 16, 0, 6.3, 0, 1.9), y, 0, 1.53, 0.2); hm.scale.z = 1.15; return blob(g, 1.8, 0.6);
}
function tricycle() {
  const g = new THREE.Group(), c = std({ color: 0x8e2620, roughness: 0.6, metalness: 0.2 }), P = (geo, m, x, y, z, rx = 0) => { const q = mesh(geo, m, x, y, z); q.rotation.x = rx; g.add(q); return q; };
  for (const s of [-1, 1]) { P(new THREE.BoxGeometry(0.04, 0.38, 1.6), c, s * 0.58, 0.84, 0.62); wheel(g, s * 0.62, 0.72, 0.29, 0.13); } P(new THREE.BoxGeometry(1.2, 0.05, 1.6), M.wood, 0, 0.66, 0.62); for (const z of [-0.18, 1.42]) P(new THREE.BoxGeometry(1.2, 0.38, 0.04), c, 0, 0.84, z); for (let i = 0; i < 9; i++) P(rb(0.34, 0.3, 0.42, 0.08), i % 3 ? M.card : std({ color: 0xc9c2ac, roughness: 1 }), -0.36 + (i % 3) * 0.36, 0.84 + (i > 5 ? 0.18 : 0), 0.08 + Math.floor(i / 3) * 0.48);
  P(rb(0.34, 0.36, 0.7, 0.06), c, 0, 0.56, -0.5); P(rb(0.34, 0.09, 0.5, 0.04), M.trim, 0, 0.78, -0.42); P(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 10), M.steel, 0, 0.72, -1.12, -0.3); P(rb(0.4, 0.42, 0.06, 0.04), c, 0, 0.82, -1.02, -0.3); wheel(g, 0, -1.22, 0.27, 0.11); const h = P(new THREE.CylinderGeometry(0.016, 0.016, 0.74, 8), M.trim, 0, 1.13, -0.96); h.rotation.z = Math.PI / 2; const r = person({ seated: true, who: 'm2' }); r.position.set(0, 0.24, -0.42); g.add(r); return blob(g, 2.9, 1.2);
}
function prop(k) {
  const g = new THREE.Group();
  if (k === 'ball') { const m = mesh(new THREE.SphereGeometry(0.12, 24, 18), std({ map: T.ball(), roughness: 0.55 }), 0, 0.12); g.add(m); g.userData.roll = m; }
  if (k === 'box') { const p = new THREE.Group(); p.position.y = 0.38; p.add(mesh(new THREE.BoxGeometry(0.75, 0.72, 0.78), M.card)); g.add(p); g.userData.roll = p; }
  if (k === 'tyre') { const t = mesh(new THREE.TorusGeometry(0.36, 0.14, 14, 34).rotateX(Math.PI / 2), M.tyre, 0, 0.14); g.add(t); for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(T.rr(0.12, 0.4), 0.03, T.rr(0.1, 0.5)), M.tyre, T.rr(-0.6, 0.6), 0.03, T.rr(-0.9, 0.9)); s.rotation.y = T.rr(0, 3); g.add(s); } blob(g, 1, 1); }
  if (k === 'plank') { for (let i = 0; i < 5; i++) { const p = mesh(new THREE.BoxGeometry(1.5, 0.04, 0.12), M.wood, T.rr(-0.1, 0.1), 0.05 + (i % 2) * 0.1, i * 0.17 - 0.34); p.rotation.set(T.rr(-0.05, 0.05), (i - 2) * 0.09, T.rr(-0.04, 0.04)); g.add(p); } for (const x of [-0.55, 0.5]) g.add(mesh(new THREE.BoxGeometry(0.09, 0.09, 0.9), M.wood, x, 0.07, 0)); blob(g, 0.9, 1.6); }
  if (k === 'door') { const p = new THREE.Group(), d = mesh(rb(1.02, 0.6, 0.07, 0.05).rotateY(Math.PI / 2), paint(0xd6d8d9), 0, 0.6, 0.52), w = mesh(rb(0.86, 0.4, 0.03, 0.08).rotateY(Math.PI / 2), M.darkglass, 0, 1.09, 0.5), i = mesh(rb(0.94, 0.5, 0.03, 0.05).rotateY(Math.PI / 2), M.trim, 0.05, 0.6, 0.52); p.add(d, w, i); g.add(p); g.userData.hinge = p; }
  return g;
}
// A country's own vehicles: kind -> maker(a, KIT) that returns a group. Filled by that country's file, emptied when it is left
export const LOCAL = {}, KIT = { M, T, std, mesh, blob, rb, wheel, paint, person, vehicle, sprite };
const EXTRA = { taxiSign, crates }; // what a kind carries on top of its model ("extra" in fleet.json)
function drivable(kind, a) {
  const k = KINDS[kind], q = modelOf(kind, a.id, (f) => !!CAR[f]); if (!q) throw new Error('no vehicles'); const c = colorsOf(kind), swap = !k.models?.includes(q);
  const g = vehicle(q.file, k.colors && !c.includes(a.color) ? T.choose(c) : a.color ?? c[0]); if (q.scale) g.scale.setScalar(q.scale); if (EXTRA[k.extra] && !swap) EXTRA[k.extra](g); return g;
}
export function build(a) {
  const own = LOCAL[a.kind]; if (own) return own(a, KIT);
  if (PROPS.has(a.kind)) return buildProp(a, KIT);
  const k = a.kind; if (KINDS[k]?.models) return drivable(k, a); switch (k) {
    case 'person': return person({ dark: a.dark }); case 'child': return person({ child: true }); case 'scooter': return scooter(); case 'tricycle': return tricycle(); case 'dog': return beast('dog', false); case 'cow': return beast(a.id % 2 ? 'cow' : 'cow2', true); default: return prop(k);
  }
}
export function egoHood(color) { // only the far part of the bonnet shows above the dashboard
  const n = 32, m = 16, pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, u = (i / n) * 2 - 1, w = 0.9 - 0.13 * t ** 3, z = -0.5 - 1.75 * t - 0.16 * (1 - u * u) * t, y = 0.9 - 0.13 * t - 0.12 * t ** 5 - 0.055 * Math.abs(u) ** 5 + 0.022 * Math.exp(-(((Math.abs(u) - 0.6) / 0.09) ** 2)) * (1 - t * 0.5); pos.push(u * w, y, z); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const q = paint(color).clone(); q.side = THREE.DoubleSide; return new THREE.Mesh(g, q);
}
export { rb, mesh, prepCar, vehicle };
