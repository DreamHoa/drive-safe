// The Philippines: expressway near Metro Manila, a Manila street, a provincial road.
//
// HOW TO PLUG IT IN (nothing in world.js has to change)
//   import * as PH from './ph.js';
//   await PH.loadPH(tick);      // once, about 25 files; tick() after each. May run later, while China is already on screen.
//   PH.install(world);          // before setScene: from now on setScene('hwy' | 'city' | 'rural', look) shows the Philippine roads
//   PH.uninstall(world);        // back to the original roads. Both sets stay in memory, so switching again is instant.
// Call setScene after either of them. Traffic drives on the right as in the original, so side stays 'R'.
//
// THE SAME RULES AS world.js
//   metres; forward is -z (z = -s), x to the right, 0 = middle of the default lane; lanes, kerbs, barriers and the
//   junctions every 240 m are exactly where the simulation expects them (see EDGE). Roads bend in the shared shader.
//   One tile is 420 m (hwy) or 240 m (city, rural). There are two different tiles, A and B, laid alternately, so the
//   view repeats after 840 or 480 m; both divide the distances after which the simulation wraps around.
//   buildPH(env, world) returns what World.buildEnv returns: a Group with userData { P, N, back, tiles, marks, hills ... },
//   plus userData.place(s), which puts the tiles where they belong.
// Models are drawn as instances. Their pictures carry baked corner shading and dirt; the alpha channel marks paint that
// may be recoloured, so the same building can be cream here and mint there.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import * as T from './tex.js';
import { BASE } from './models.js';

const HOUSES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'r1', 'r2', 'r3', 'r4', 'r5'], SHEETS = [...HOUSES, 'props', 'sky'], GLOW = [...HOUSES, 'sky'];
const TX = {}, GEO = {}; let SIGN = null, SLOT = null, ready = null;
export const FILES = SHEETS.length + GLOW.length + 6;

export function loadPH(tick = () => {}) {
  return (ready ??= (async () => {
    const TL = new THREE.TextureLoader(), tex = async (n, o = {}) => { const t = await TL.loadAsync(BASE + 'img/ph/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; TX[n] = t; tick(); }, json = (f) => fetch(BASE + f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
    const model = async () => { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(BASE + 'models/ph/ph.glb'); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const q = new THREE.BufferGeometry(); q.setIndex(o.geometry.index); for (const k of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } q.applyMatrix4(o.matrixWorld); GEO[o.name] = q; }); tick(); };
    await Promise.all([model(), json('models/ph/ph.json').then((j) => { SLOT = j; tick(); }), json('img/ph/signs.json').then((j) => { SIGN = j; tick(); }), ...SHEETS.map((n) => tex(n)), ...GLOW.map((n) => tex(n + '_e', { aniso: 2 })), tex('shop'), tex('road'), tex('leaves', { aniso: 4 })]);
  })());
}

// ---- small geometry helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z), rr = T.rr, pick = T.choose, TAU = Math.PI * 2;
const strip = (x0, x1, len, y = 0, uv = 4, seg = 10) => { const n = Math.max(1, Math.round(len / seg)), g = new THREE.PlaneGeometry(x1 - x0, len, 1, n).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); return g; };
const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
function merge(list, colour = false) { // indexed merge of position, normal, uv (and colour)
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const at = { position: 3, normal: 3, uv: 2, ...(colour ? { color: 3 } : {}) }, out = new THREE.BufferGeometry(), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const k in at) { const f = new Float32Array(nv * at[k]); let o = 0; for (const g of list) { const a = g.attributes[k]; if (a) f.set(a.array, o); else f.fill(1, o, o + g.attributes.position.count * at[k]); o += g.attributes.position.count * at[k]; } out.setAttribute(k, new THREE.BufferAttribute(f, at[k])); }
  let v = 0, i = 0; for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const q of g.index.array) I[i++] = q + v; else for (let q = 0; q < n; q++) I[i++] = q + v; v += n; } out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
class Strips { // growing list of quads with position, normal, uv, colour
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(p, n, u, v, c = [1, 1, 1]) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(...c); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}

// ---- plants. Leaves come from one picture, 8 x 8 units: coconut frond, banana leaf, bamboo, rice, bushes.
function trunk(S, pts, r0, r1, n = 7, c = [1, 1, 1], uvy = 1.6) { let L = 0; const ring = []; pts.forEach((p, j) => { if (j) L += p.distanceTo(pts[j - 1]); const r = r0 + (r1 - r0) * (j / (pts.length - 1)) ** 0.7, d = (pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(0, j - 1)])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d); ring.push(Array.from({ length: n + 1 }, (_, i) => { const v = V(Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)).applyQuaternion(q); return S.vert(v.clone().multiplyScalar(r).add(p), v, i / n, L / uvy, c); })); }); for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < n; i++) S.quad(ring[j][i + 1], ring[j][i], ring[j + 1][i], ring[j + 1][i + 1]); }
function frond(S, base, az, el, L, droop, half, row, seg, fold, c, u0 = 0, u1 = 1) { // an arching leaf folded along its rib. row: [middle of the picture row, half height]
  let p = base.clone(), e = el; const out = V(Math.cos(az), 0, Math.sin(az)), side = V(-Math.sin(az), 0, Math.cos(az)); let last = null;
  for (let j = 0; j <= seg; j++) { const t = j / seg, d = out.clone().multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)), up = out.clone().multiplyScalar(-Math.sin(e)).add(V(0, Math.cos(e), 0)), u = u0 + (u1 - u0) * t, w = half, k = up.clone().multiplyScalar(0.75).add(out.clone().multiplyScalar(0.25)).add(V(0, 0.3, 0)).normalize(), l = p.clone().addScaledVector(side, w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold)), r = p.clone().addScaledVector(side, -w * Math.cos(fold)).addScaledVector(up, -w * Math.sin(fold));
    const a = [S.vert(l, k.clone().addScaledVector(side, 0.45).normalize(), u, row[0] + row[1], c), S.vert(p, k, u, row[0], c), S.vert(r, k.clone().addScaledVector(side, -0.45).normalize(), u, row[0] - row[1], c)]; if (last) { S.quad(last[0], last[1], a[1], a[0]); S.quad(last[1], last[2], a[2], a[1]); } last = a; p.addScaledVector(d, L / seg); e -= droop / seg * (0.5 + t); }
}
const COCO = [0.85 / 8, 0.8 / 8], BANA = [2.45 / 8, 0.72 / 8], DRY = [6 / 8, 0.55 / 8];
function palm(h, near) {
  const L = new Strips(), B = new Strips(), lean = rr(-0.9, 0.9), lz = rr(-0.9, 0.9), P = (t) => V(lean * t * t * h * 0.1, h * t, lz * t * t * h * 0.1), n = near ? 9 : 4; trunk(B, Array.from({ length: n + 1 }, (_, i) => P(i / n)), 0.24, 0.13, near ? 9 : 5); const top = P(1), N = near ? 27 : 14;
  for (let i = 0; i < N; i++) { const q = i / N, az = i * 2.4 + rr(-0.15, 0.15), el = 1.32 - q * 1.55 + rr(-0.1, 0.1), g = rr(0.8, 1.12) * (1 - 0.15 * q); frond(L, top.clone().add(V(Math.cos(az) * 0.1, 0.1 - q * 0.25, Math.sin(az) * 0.1)), az, el, rr(3.7, 4.5), 1.15 + 0.55 * q + rr(-0.15, 0.25), near ? 0.56 : 0.72, COCO, near ? 7 : 4, 0.5 + 0.25 * q, [g * (1 + 0.2 * q), g, g * 0.95]); }
  if (near) { for (let i = 0; i < 4; i++) frond(L, top.clone().add(V(0, -0.35, 0)), rr(0, 6), -0.75, rr(2.6, 3.4), 0.9, 0.42, DRY, 4, 0.8, [1, 0.95, 0.9], 0.53, 0.97); for (let i = 0; i < 9; i++) { const a = i * 2.2, g = new THREE.IcosahedronGeometry(0.14, 0).toNonIndexed(), p = g.attributes.position, c = i % 3 ? [0.42, 0.62, 0.22] : [0.75, 0.62, 0.25], o = top.clone().add(V(Math.cos(a) * 0.3, -0.32 - (i % 3) * 0.14, Math.sin(a) * 0.3)); for (let j = 0; j < p.count; j += 3) B.i.push(...[0, 1, 2].map((q) => { const v = V(p.getX(j + q), p.getY(j + q), p.getZ(j + q)); return B.vert(v.clone().add(o), v.normalize(), 0.5, 0.02, c); })); } }
  return [B.geo(), L.geo()];
}
function banana(near) {
  const L = new Strips(), B = new Strips(); for (const [x, z, h, m] of [[0, 0, 2.5, 8], [0.7, 0.35, 1.9, 6], [-0.55, 0.5, 1.5, 5], [0.1, -0.7, 2.1, 7]]) { const lean = rr(-0.15, 0.15); trunk(B, [V(x, 0, z), V(x + lean * 0.5, h * 0.5, z), V(x + lean, h, z)], 0.14, 0.07, near ? 7 : 4, [0.62, 0.72, 0.36], 3); const k = near ? m : Math.ceil(m * 0.6); for (let i = 0; i < k; i++) { const g = rr(0.85, 1.12), old = i > k * 0.8; frond(L, V(x + lean, h - 0.05, z), i * 2.4 + rr(-0.3, 0.3) + x * 3, 1.38 - (i / k) * 1.0, rr(1.7, 2.5) * (h / 2.3), 1.0 + (i / k) * 1.3, 0.33 * (near ? 1 : 1.15), BANA, near ? 6 : 3, 0.35, old ? [1.25 * g, 1.0 * g, 0.55 * g] : [g, g, g]); } } return [B.geo(), L.geo()];
}
function bamboo(near) {
  const L = new Strips(), B = new Strips(), n = near ? 20 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.25 + 0.6 * Math.sqrt(i / n), h = rr(7, 10.5), k = rr(1.6, 3.6), P = (t) => V(Math.cos(a) * (r + k * t ** 2.4), h * (t - 0.12 * t ** 4), Math.sin(a) * (r + k * t ** 2.4)), m = near ? 6 : 3; trunk(B, Array.from({ length: m + 1 }, (_, j) => P(j / m)), 0.055, 0.012, near ? 5 : 3, [0.68, 0.78, 0.36], 2.4);
    const q = near ? 7 : 4; for (let j = 0; j < q; j++) { const t = 0.34 + (0.68 * j) / q, p = P(t), w = near ? rr(1.7, 2.5) : rr(2.6, 3.4), y = rr(0, TAU), c = Math.cos(y), s = Math.sin(y), g = rr(0.8, 1.2), nn = V(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6).normalize(), dy = -rr(0.2, 0.7), id = [[0, 0.5, 0.005, 0.24], [1, 0.5, 0.48, 0.24], [1, -0.5, 0.48, 0.4], [0, -0.5, 0.005, 0.4]].map(([u, v, tu, tv]) => L.vert(V(p.x + c * u * w, p.y + (0.25 - v) * w * 0.55 + dy * u * w * 0.4, p.z + s * u * w), nn, tu, 0.36 + (tv - 0.24) * 1.75, [g, g, g])); L.quad(id[3], id[2], id[1], id[0]); } } return [B.geo(), L.geo()];
}
function shrub(kind, k = 7) { const L = new Strips(), [u0, u1, v0, v1] = kind ? [0.545, 0.98, 0.83, 0.99] : [0.01, 0.5, 0.625, 0.995]; for (let i = 0; i < k; i++) { const y = (i / k) * Math.PI + rr(-0.2, 0.2), c = Math.cos(y), s = Math.sin(y), w = rr(0.85, 1.15), h = rr(0.8, 1.05), ox = rr(-0.18, 0.18), oz = rr(-0.18, 0.18), g = rr(0.75, 1.15), t = rr(-0.25, 0.25), id = [[-0.5, 0, u0, v0], [0.5, 0, u1, v0], [0.5, 1, u1, v1], [-0.5, 1, u0, v1]].map(([a, b, u, v]) => L.vert(V(ox + c * a * w - s * t * b, b * h, oz + s * a * w + c * t * b), V(c * a * 1.6, 0.35 + b * 0.8, s * a * 1.6).normalize(), u, v, [g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b), g * (0.6 + 0.4 * b)])); L.quad(...id); } return [null, L.geo()]; }
function rice() { const L = new Strips(); for (let i = 0; i < 3; i++) { const y = i * 1.05 + 0.3, c = Math.cos(y), s = Math.sin(y), id = [[-0.5, 0, 0.545, 0.408], [0.5, 0, 0.965, 0.408], [0.5, 1, 0.965, 0.628], [-0.5, 1, 0.545, 0.628]].map(([a, b, u, v]) => L.vert(V(c * a * 1.3, b * 0.75, s * a * 1.3), V(0, 1, 0), u, v)); L.quad(...id); } return [null, L.geo()]; }
const PLANT = {}; // name -> { near: [trunk, leaf], far: [trunk, leaf], swap: distance }
function growAll() { if (PLANT.palm0) return; [8, 10.5, 13].forEach((h, i) => { PLANT['palm' + i] = { near: palm(h, 1), far: palm(h, 0), swap: 62, cap: 9 }; }); PLANT.banana = { near: banana(1), far: banana(0), swap: 38, cap: 9 }; PLANT.bamboo = { near: bamboo(1), far: bamboo(0), swap: 55, cap: 5 }; PLANT.bush = { far: shrub(0) }; PLANT.bloom = { far: shrub(1, 8) }; PLANT.rice = { far: rice(), detail: 1 }; }

// ---- materials
const worn = (n, a, b) => { const f = T.tileNoise(n, a), g = T.tileNoise(n, b); return (i) => f[i] * 0.55 + g[i] * 0.45; };
function kerbTex(c1, c2) { const n = 256, f = worn(n, 7, 60), g = T.tileNoise(n, 24); return T.canvasTex(n, n, (q) => { const d = q.createImageData(n, n); for (let i = 0; i < n * n; i++) { const x = i % n, a = x < n / 2 ? c1 : c2, w = Math.min(1, Math.max(0, (f[i] - 0.5) * 7)), k = 0.82 + 0.3 * g[i], con = [132, 128, 120]; for (let j = 0; j < 3; j++) d.data[i * 4 + j] = (a[j] * (1 - w) + con[j] * w) * k; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); }, { repeat: true }); }
function barkTex() { const n = 128, f = T.tileNoise(n, 9), g = T.tileNoise(n, 50); return T.canvasTex(n, n, (q) => { const d = q.createImageData(n, n); for (let i = 0; i < n * n; i++) { const y = ((i / n) | 0) + f[i] * 5, r = (y % 12.8) / 12.8, k = (0.62 + 0.3 * r + 0.3 * (g[i] - 0.5)) * (r < 0.12 ? 0.55 : 1); d.data[i * 4] = 158 * k; d.data[i * 4 + 1] = 148 * k; d.data[i * 4 + 2] = 130 * k; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); }, { repeat: true }); }
// baked pictures: alpha 0.5..1 = how much of the surface takes the instance colour. Rain darkens and polishes them; dark window glass always shines.
function baked(w, n) {
  const m = new THREE.MeshStandardMaterial({ map: TX[n], roughness: 0.92, ...(TX[n + '_e'] ? { emissiveMap: TX[n + '_e'], emissive: 0xffffff, emissiveIntensity: 0 } : {}) });
  m.onBeforeCompile = (s) => { s.uniforms.uWet = w.fx.uWet; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet;')
    .replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); float pm=clamp(tx.a*2.-1.,0.,1.), glz=(1.-pm)*smoothstep(.030,.012,dot(tx.rgb,vec3(.33))); diffuseColor.rgb*=tx.rgb;')
    .replace('#include <color_fragment>', '#ifdef USE_INSTANCING_COLOR\n diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,pm);\n#endif\n diffuseColor.rgb*=mix(1.,.72,uWet);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,uWet),.16,glz);'); }; m.customProgramCacheKey = () => 'phbaked'; return m;
}
function signMat(n) { return new THREE.MeshStandardMaterial({ map: TX[n], emissiveMap: TX[n], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55 }); }
// Cables: a ribbon always turned to the eye. Far away it keeps a minimum width and fades instead, so it does not flicker.
function wireMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.75, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 along; varying float vThin;').replace('#include <begin_vertex>', 'vec3 wp=(modelMatrix*vec4(position,1.)).xyz, vd=cameraPosition-wp; float dd=length(vd), hw=max(abs(along.w),dd*.00062); vThin=min(1.,abs(along.w)/hw+.12); vec3 transformed=position+normalize(cross(vd,along.xyz))*hw*sign(along.w);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <color_fragment>', 'diffuseColor.a*=vThin;'); }; m.customProgramCacheKey = () => 'phwire'; return m;
}
// Road surface. Based on World.roadFx (tyre tracks, stains, water film), with what is typical here: concrete slabs with tarred
// joints, slabs replaced by asphalt, utility trenches, alligator cracks, an asphalt overlay that ends in a ragged edge.
function roadMat(w, tex, o) {
  const m = w.surface({ color: o.color }, tex, o.uv ?? 1.35, o.bump ?? 0.9), f = (x) => Number(x).toFixed(3), W = o.w, key = 'phroad' + JSON.stringify(o); m.defines = { ...(m.defines || {}), ROAD_FX: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, w.fx); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; float gPud=0.;
      float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      float ln(float d,float r){ float a=fwidth(d)*.75+1e-4; return smoothstep(r+a,r-a,d)*min(1.,r/a*1.2); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 rp=vec2(vRaw.x,mod(-vRaw.z,${f(o.zmod)})); float far=smoothstep(160.,40.,length(vRaw-cameraPosition)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4; diffuseColor.rgb*=.80+.40*big;
      float lx=abs(fract((vRaw.x-(${f(o.x0)}))/${f(W)}+.5)-.5)*${f(W)}; float tr=exp(-pow((lx-.8)/.32,2.));
      ${o.slab ? `
      float jw=.03*(vn(rp*vec2(.9,7.))-.5), row=floor((vRaw.x-(${f(o.x0 + W / 2)}))/${f(W)}); vec2 id=vec2(row+20.,floor(rp.y/${f(o.slab)})); float jz=abs(fract(rp.y/${f(o.slab)}+.5)-.5)*${f(o.slab)}, jx=${f(W / 2)}-lx, r1=hh(id*1.7+3.), r2=hh(id*2.3+11.);
      diffuseColor.rgb*=.86+.26*r1; diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,1.,.93),r2);
      diffuseColor.rgb*=1.-.13*tr-.20*exp(-lx*lx*5.)*(.6+.5*vn(rp*vec2(.8,.12)));
      float e=min(jz,jx); diffuseColor.rgb*=1.-.22*smoothstep(.5,.0,e)*vn(rp*2.3+4.); // edges of the slabs wear first
      float ck=abs(vn(rp*vec2(.9,.5)+id*7.)-.5), ck2=abs(vn(rp*vec2(3.1,2.6)+id*3.)-.5); float crk=ln(ck,.006)*step(.62,r2)*far; crk=max(crk,.7*ln(ck2,.02)*step(.86,r1)*far); diffuseColor.rgb*=1.-.55*crk;
      float ed=.10*(vn(rp*3.7)-.5)+.05*(vn(rp*11.)-.5), pat=step(.905,hh(id*3.1+5.))*smoothstep(0.,.05,min(jz,jx)-.03+ed); float tx0=rp.x-(${f(o.trench ?? 99)}); pat=max(pat,smoothstep(.62,.56,abs(tx0)+ed*.8)*step(.3,vn(vec2(rp.y*.021,3.))));
      vec3 asph=vec3(.050,.051,.053)*(.75+.6*texture2D(map,vMapUv*2.3).g)*(.8+.5*vn(rp*vec2(.7,.3)+2.)); diffuseColor.rgb=mix(diffuseColor.rgb,asph,pat*.93);
      float jt=max(ln(abs(jz+jw*.4),.016+.02*r2),ln(abs(jx+jw*.3),.012)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),jt*.85*(1.-pat));` : `
      diffuseColor.rgb*=1.-.16*tr-.13*exp(-lx*lx*8.);
      float seam=ln(abs(lx-${f(W / 2)}+.12+.03*vn(rp*vec2(0.,.6))),.012); diffuseColor.rgb*=1.-.35*seam;
      float al=smoothstep(.60,.76,vn(rp*vec2(.16,.045)+31.))*smoothstep(1.2,.5,abs(lx-.8)); vec2 vp=rp*vec2(3.6,3.0); float vc=min(abs(vn(vp)-.5),abs(vn(vp*1.37+9.)-.5)); diffuseColor.rgb*=1.-.5*al*ln(vc,.045)*far; // alligator cracks in the wheel tracks
      float cr=abs(vn(rp*vec2(.55,.16)+3.)-.5); diffuseColor.rgb*=1.-.45*ln(cr,.006)*step(.6,vn(rp*.05+9.));
      vec2 pc=floor(vec2(rp.x/2.4,rp.y/6.)), pf=fract(vec2(rp.x/2.4,rp.y/6.))-.5; float ph=hh(pc+17.); vec2 ps=vec2(.22+.24*hh(pc+3.),.14+.32*hh(pc+8.)); float pe=max((abs(pf.x)-ps.x)*2.4,(abs(pf.y)-ps.y)*6.)+.05*(vn(rp*6.)-.5); float pat=step(${f(1 - (o.patch ?? 0.06))},ph)*smoothstep(.02,-.02,pe); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(hh(pc+2.)>.5?.62:1.28),pat); diffuseColor.rgb*=1.-.5*step(${f(1 - (o.patch ?? 0.06))},ph)*ln(abs(pe),.018);
      ${o.shoulder ? `float sx=max(rp.x-(${f(o.shoulder[1])}),(${f(o.shoulder[0])})-rp.x)+.16*(vn(rp*vec2(0.,1.3))-.5)+.06*(vn(rp*5.)-.5); float sh=smoothstep(-.015,.03,sx); vec3 con=vec3(.40,.385,.355)*(.62+.75*texture2D(map,vMapUv*.7).g)*(.78+.42*vn(rp*vec2(.9,.2)+40.)); float sj=abs(fract(rp.y/3.+.5)-.5)*3.; con*=1.-.6*ln(sj+.02*vn(rp*3.),.012); con*=1.-.5*ln(abs(vn(rp*vec2(1.1,.5)+60.)-.5),.006); con=mix(con,vec3(.21,.175,.125),smoothstep(.5,.8,vn(rp*vec2(.55,.10)+80.)+max(0.,sx-1.2)*.35)*.7); diffuseColor.rgb=mix(diffuseColor.rgb,con,sh); tr*=1.-sh;` : ''}`}
      gPud=uWet*smoothstep(.42,.74,vn(rp*vec2(.5,.13)+21.)*.62+vn(rp*vec2(2.1,.6))*.2+tr*.24); diffuseColor.rgb*=mix(1.,${o.slab ? '.62' : '.5'},uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor-.12*tr, mix(.42,.07,gPud), min(1.,uWet*1.2));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35,0.,.97)));')
      .replace('#include <opaque_fragment>', `if(uWet*uReflOn>.02){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5; vec2 jig=(normal.xy)*.02*(1.-gPud)+ (vn(rp*9.+vec2(0.,uTime*7.))-.5)*.006*gPud; vec3 vd=normalize(cameraPosition-vBent); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec3 rf=vec3(0.); float lod=mix(4.2,1.2,gPud); for(int i=-2;i<=2;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.011*(1.6-gPud)),.002,.998),lod).rgb*(.2); outgoingLight=mix(outgoingLight,rf,clamp(fr*uWet*(.42+.58*gPud),0.,.92)); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => key; return m;
}
const GROUND = 2, DETAIL = 230; // render layer of road surfaces (as in world.js); beyond this many metres small things are left out
function materials(w) {
  if (w.phM) return w.phM; growAll(); const S = (o) => new THREE.MeshStandardMaterial(o), k = (w.phM = { w });
  for (const n of SHEETS) k[n] = baked(w, n); k.shop = signMat('shop'); k.road = signMat('road'); k.wire = wireMat();
  const leaf = (o, thr) => w.leafy(S({ map: TX.leaves, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.72, vertexColors: true, ...o }), thr); k.leaf = leaf({}, 0.3); k.leafSmall = leaf({}, 0.4); k.leafSmall.defines = { HIDE_FAR: '150.0' }; k.trunk = S({ map: barkTex(), vertexColors: true, roughness: 0.95 });
  k.kerb = S({ map: kerbTex([206, 152, 30], [30, 30, 32]), roughness: 0.85 }); k.kerbRed = S({ map: kerbTex([142, 62, 46], [150, 70, 52]), roughness: 0.85 }); k.kerbW = S({ map: kerbTex([205, 203, 194], [196, 196, 190]), roughness: 0.85 });
  k.city = roadMat(w, 'concrete', { color: 0xc4bfb6, x0: 0, w: 3.3, slab: 4.5, zmod: 3600, trench: 2.9, uv: 0.8, bump: 0.7 }); k.side = roadMat(w, 'concrete', { color: 0xb9b4aa, x0: 0, w: 4, slab: 4.5, zmod: 3600, uv: 0.8, bump: 0.7 });
  k.rural = roadMat(w, 'asphalt', { color: 0xf4f4f4, x0: 0, w: 3.5, zmod: 2400, shoulder: [-6.5, 3.0], patch: 0.05 }); k.hwy = roadMat(w, 'asphalt', { color: 0xf0f1f4, x0: 0, w: 3.75, zmod: 2400, patch: 0.012 });
  k.walk = w.surface({ color: 0xb3aea4 }, 'concrete', 0.7, 0.8); k.tiles = w.surface({ color: 0xa8a199 }, 'pave', 0.6); k.verge = w.surface({ color: 0xa2b26c }, 'grass', 1.5, 0.8); k.earth = w.surface({ color: 0xb9a88f }, 'dirt', 1.1); k.crop = w.surface({ color: 0xffffff, vertexColors: true }, 'grass', 1.2, 0.7); k.water = S({ color: 0x4b4a3a, roughness: 0.07, metalness: 0.0, envMapIntensity: 1.6 });
  for (const m of [k.city, k.side, k.rural, k.hwy, k.walk, k.tiles, k.verge, k.earth, k.crop, k.kerb, k.kerbRed, k.kerbW, k.water]) w.ground.add(m); return k;
}

// ---- one stretch of road being filled with things
const PASTEL = [0xf3e6c4, 0xe9c98f, 0xbfd8c4, 0xe6b9a4, 0xa9c8d6, 0xe8e4da, 0xd9d3c6, 0xc9a184, 0xd98f7a, 0xf0d9a0, 0x9fbfae, 0xcdbfd4, 0xe2e6e4, 0xc4cdb0, 0xb9b2a6], VIVID = [0xd8563f, 0x3f86b8, 0x4f9a63, 0xe0b23c, 0x8a5b9e];
class Tile {
  constructor(w, P) { this.w = w; this.P = P; this.k = materials(w); this.g = new THREE.Group(); this.l = new Map(); this.pl = new Map(); this.tr = {}; this.sg = { shop: [], road: [] }; this.wr = { p: [], a: [], i: [] }; }
  put(n, x, z, ry = 0, o = {}) { let l = this.l.get(n); if (!l) this.l.set(n, (l = [])); l.push([x, o.y || 0, z, ry, o.s || 1, o.tint ?? 0xffffff, o.sy || 0]); return this; }
  grow(n, x, z, o = {}) { let l = this.pl.get(n); if (!l) this.pl.set(n, (l = [])); l.push([x, o.y || 0, z, o.ry ?? rr(0, 6), o.s || 1, o.sy || 0]); return this; }
  tree(kind, x, z, h, y = 0) { (this.tr[kind] ??= []).push([x, z, h, rr(0, 6), y]); return this; }
  mesh(geo, mat, cast = false, detail = false) { const m = this.w.mesh(this.g, geo, mat, cast); m.userData.detail = detail; return m; }
  // a picture from the sign sheets, facing +z before turning; its grey back is seen in the mirrors
  sign(n, x, y, z, ry, wd, hg, o = {}) { const [at, u0, v0, u1, v1, asp] = SIGN[n], h = hg || wd / asp, blank = at === 'road' ? 0.008 : 0.02, L = this.sg[at], shape = o.shape, g = shape === 'disc' ? new THREE.CircleGeometry(0.5, 28) : shape === 'tri' ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.39, 0, 0.5, -0.39, 0, 0, 0.5, 0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0.0, 0.11, 1.0, 0.11, 0.5, 1], 2)).setIndex([0, 1, 2]) : new THREE.PlaneGeometry(1, 1), u = g.attributes.uv; if (o.back !== false) { const b = g.clone(), bu = b.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 0.5 + bu.getX(i) * 0.01, blank + bu.getY(i) * 0.005); b.rotateY(Math.PI).scale(wd, h, 1).translate(0, 0, -(o.t ?? 0.03)).rotateY(ry).translate(x, y, z); L.push(b); } for (let i = 0; i < u.count; i++) u.setXY(i, u0 + (u1 - u0) * u.getX(i), v0 + (v1 - v0) * u.getY(i)); L.push(g.scale(wd, h, 1).rotateY(ry).translate(x, y, z)); return this; }
  cable(a, b, sag, r = 0.012, n = 8) { const W = this.wr, d = b.clone().sub(a), s0 = W.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, y = -4 * sag * t * (1 - t), tg = V(d.x, d.y - 4 * sag * (1 - 2 * t), d.z).normalize(); for (const s of [r, -r]) { W.p.push(a.x + d.x * t, a.y + d.y * t + y, a.z + d.z * t); W.a.push(tg.x, tg.y, tg.z, s); } if (i < n) { const q = s0 + i * 2; W.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  done(env, off) { // off: where this tile sits in the A/B pair, for the trees that swap to a detailed model close by
    const w = this.w, k = this.k, o = new THREE.Object3D(), c = new THREE.Color();
    for (const [n, l] of this.l) { const mat = HOUSES.includes(n) ? k[n] : /^t\d/.test(n) ? k.sky : k.props, im = new THREE.InstancedMesh(GEO[n], mat, l.length); l.forEach(([x, y, z, ry, s, tint, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(tint)); }); im.frustumCulled = false; im.castShadow = !/^t\d/.test(n); im.receiveShadow = true; im.userData.detail = /^(junk|pots|cart|iron|block|post|bamboo)/.test(n); this.g.add(im); }
    for (const [n, l] of this.pl) { const t = PLANT[n], small = t.detail; t.far.forEach((g, j) => { if (!g) return; let mat = j ? (small ? k.leafSmall : k.leaf) : k.trunk; if (t.swap) mat = k[n + j] ??= Object.assign(mat.clone(), { onBeforeCompile: mat.onBeforeCompile, customProgramCacheKey: mat.customProgramCacheKey, defines: { ...(mat.defines || {}), HIDE_NEAR: t.swap.toFixed(1) } }); const im = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, y, z, ry, s, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy || s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setScalar(0.84 + 0.3 * ((Math.sin(x * 12.9 + z * 7.3) + 1) / 2))); }); im.frustumCulled = false; im.castShadow = !small && !t.swap; im.receiveShadow = true; im.userData.detail = !!small; this.g.add(im); }); if (t.swap) ((t.lists ??= {})[env] ??= []).push(...l.map((q) => { const r = [...q]; r[2] -= off; return r; })); }
    for (const n in this.tr) { const t = w.trees[n], keep = t.lists[env + '@ph'] || []; w.plant(this.g, env + '@ph', n, this.tr[n]); t.lists[env + '@ph'] = [...keep, ...this.tr[n].map((q) => { const r = [...q]; r[1] -= off; return r; })]; }
    for (const n in this.sg) if (this.sg[n].length) this.mesh(merge(this.sg[n]), k[n], true); const W = this.wr; if (W.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W.p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(W.a, 4)); g.setIndex(W.i); const m = new THREE.Mesh(g, k.wire); m.frustumCulled = false; m.renderOrder = 3; m.userData.detail = true; m.userData.reach = 420; this.g.add(m); }
    this.g.userData.detail = this.g.children.filter((q) => q.userData.detail); return this.g;
  }
}
const dashes = (P, x, len, gap, w, z0 = -P / 2, z1 = P / 2) => { const l = []; for (let z = z0; z < z1 - 0.1; z += len + gap) l.push(strip(x - w / 2, x + w / 2, len, 0.012, 1, len).translate(0, 0, z + len / 2 + gap / 2)); return l; };
