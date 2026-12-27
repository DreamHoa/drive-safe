// The look shared by all vehicles: paint, window glass, dirt, number plates.
import * as THREE from '../lib/three.module.js';
import * as T from './tex.js';

const NOISE = `
float cHash(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float cNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(cHash(i), cHash(i + vec3(1,0,0)), f.x), mix(cHash(i + vec3(0,1,0)), cHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(cHash(i + vec3(0,0,1)), cHash(i + vec3(1,0,1)), f.x), mix(cHash(i + vec3(0,1,1)), cHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float cFbm(vec3 p){ return cNoise(p) * .55 + cNoise(p * 2.1 + 7.) * .3 + cNoise(p * 4.3 + 3.) * .15; }`;

// Road dirt in the car's own space: spray low down and behind the wheels, a film on the tail, thin dust on top. uCar: length, front axle z, rear axle z, seed
const DIRT = `
  float dirtA = 0.; vec3 dirtC = vec3(.19, .165, .135);
  { vec3 q = vCar + uCar.w * 13.7; float n = cFbm(q * 6.), m = cFbm(q * vec3(31., 9., 31.)), up = max(vCarN.y, 0.);
    float low = smoothstep(.62, .16, vCar.y + (n - .5) * .22), sp = 0.;
    for (int i = 0; i < 2; i++) { float dz = vCar.z - (i == 0 ? uCar.y : uCar.z); sp = max(sp, smoothstep(.75, .15, length(vec2(dz - .42, (vCar.y - .34) * 1.2))) * step(-.05, dz)); }
    float tail = smoothstep(.25, .8, vCarN.z) * smoothstep(1.15, .35, vCar.y);
    dirtA = uDirt * clamp(low * (.35 + .5 * n) + sp * (.25 + .5 * m) * step(vCarN.y, .6) + tail * (.18 + .35 * m) + .10 * n + up * .16 * n, 0., .92);
    dirtC *= .75 + .5 * m; }`;
const dirtU = (o) => ({ uDirt: { value: o.dirt ?? 0.3 }, uCar: { value: new THREE.Vector4(o.l || 4.6, o.fz ?? -1.35, o.rz ?? 1.35, o.seed || 0) } });
function carSpace(sh, u) {
  Object.assign(sh.uniforms, u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar, vCarN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position; vCarN = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCar, vCarN; uniform float uDirt; uniform vec4 uCar;${NOISE}`);
}
// Shade baked into the mesh: _ao.x = how open the place is (gaps, wheel wells, cabin), _ao.y = metal (only used by mixMat)
const SHADE = (k) => `
  { float ao = clamp(vAO.x * ${k}, 0., 1.); ao = max(mix(ao, ao * ao, .45), .07); reflectedLight.indirectDiffuse *= ao; float so = clamp(pow(saturate(dot(geometryNormal, geometryViewDir)) + ao, exp2(-16. * material.roughness - 1.)) - 1. + ao, 0., 1.);
    reflectedLight.indirectSpecular *= so; reflectedLight.directDiffuse *= smoothstep(0., .22, ao); reflectedLight.directSpecular *= smoothstep(.05, .3, ao);
    #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= smoothstep(.04, .42, ao);
    #endif
  }`;
function shaded(sh, k = '1.22') { // paint takes a bigger k: only deep gaps go dark, or pale cars look smudged
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 _ao; varying vec2 vAO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO = _ao;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAO;').replace('#include <aomap_fragment>', '#include <aomap_fragment>' + SHADE(k));
}
const put = (sh, chunk, code) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`, code); };

// kind: 'solid' | 'metal' | 'pearl' | 'matt'. Metal flakes are far below a pixel at road distances, so they only widen the
// highlight of the base layer and make it darker at grazing angles; the clear coat above carries the sharp reflections.
const KIND = { solid: [0, 0.62, 1], metal: [0.72, 0.42, 1], pearl: [0.22, 0.45, 1], matt: [0.35, 0.55, 0.25] };
const paints = new Map();
export function carPaint(color, o = {}) {
  const kind = o.kind || 'solid', key = [color, kind, o.ao?.uuid, o.wear?.uuid, o.variant || 0, o.file, o.vao].join(); if (paints.has(key)) return paints.get(key);
  const [metalness, roughness, cc] = KIND[kind], old = !!o.wear, m = new THREE.MeshPhysicalMaterial({ color, metalness: old ? 0.12 : metalness, roughness: old ? 0.5 : roughness, clearcoat: old ? 0.5 : cc, clearcoatRoughness: old ? 0.22 : 0.045, aoMap: o.ao || null, map: o.wear || null });
  const u = dirtU(o); m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    carSpace(sh, u);
    put(sh, 'map_fragment', `${DIRT}
      ${old ? 'vec4 wear = texture2D(map, vMapUv); wear.a *= mix(.55, 1.25, cNoise(vCar * 2.3 + uCar.w * 9.)); wear.a = clamp(wear.a, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, wear.rgb, wear.a); dirtA = max(dirtA, wear.a);' : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb, dirtC, ${old ? '0.' : 'dirtA'});`);
    put(sh, 'roughnessmap_fragment', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dirtA);');
    put(sh, 'metalnessmap_fragment', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - dirtA;');
    // panels are never perfectly flat: a slow ripple keeps reflections alive
    put(sh, 'clearcoat_normal_fragment_maps', `#include <clearcoat_normal_fragment_maps>
      { vec3 w = vec3(cNoise(vCar * 11.), cNoise(vCar * 11. + 19.), cNoise(vCar * 11. + 41.)) - .5; clearcoatNormal = normalize(clearcoatNormal + w * .012); }`);
    put(sh, 'lights_physical_fragment', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - min(1., dirtA * 1.15); material.clearcoatRoughness = mix(material.clearcoatRoughness, .35, min(1., dirtA * 2.));');
    if (o.vao) shaded(sh, '1.75');
  };
  m.customProgramCacheKey = () => 'carpaint' + old + !!o.vao; paints.set(key, m); return m;
}

// Dirt on any other opaque part (tyres, plastic, wheels): same rules as on the paint
const dirtied = new Map();
export function withDirt(src, o) {
  const key = src.uuid + (o.variant || 0) + o.file; if (dirtied.has(key)) return dirtied.get(key);
  const m = src.clone(), u = dirtU(o); m.name = src.name; m.onBeforeCompile = (sh) => { carSpace(sh, u); put(sh, 'map_fragment', `#include <map_fragment>${DIRT}\ndirtA *= .8; diffuseColor.rgb = mix(diffuseColor.rgb, dirtC, dirtA);`); put(sh, 'roughnessmap_fragment', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dirtA);'); put(sh, 'metalnessmap_fragment', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - dirtA;'); };
  m.customProgramCacheKey = () => 'cardirt'; dirtied.set(key, m); return m;
}

// All plain parts of a new-format car in one material: colour and roughness per vertex (color), shade and metal (_ao)
const mixes = new Map();
export function mixMat(o = {}) {
  const key = (o.variant || 0) + o.file + !!o.wheel; if (mixes.has(key)) return mixes.get(key);
  const u = dirtU({ ...o, dirt: (o.dirt ?? 0.3) * (o.wheel ? 0.55 : 0.9) }), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); m.name = 'mix';
  m.onBeforeCompile = (sh) => {
    carSpace(sh, u); shaded(sh); put(sh, 'color_fragment', '');
    put(sh, 'map_fragment', `diffuseColor = vec4(vColor.rgb, 1.); ${DIRT}\ndirtA *= smoothstep(.06, .3, vAO.x); diffuseColor.rgb = mix(diffuseColor.rgb, dirtC * .7, dirtA * .8);`);
    put(sh, 'roughnessmap_fragment', 'float roughnessFactor = mix(vColor.a, .95, dirtA);'); put(sh, 'metalnessmap_fragment', 'float metalnessFactor = vAO.y * (1. - dirtA);');
  };
  m.customProgramCacheKey = () => 'carmix'; mixes.set(key, m); return m;
}

// Window glass: what is behind it shows through the tint, the reflection lies on top at full strength (also where the pane
// is clear), stronger at grazing angles. Tint: how much light the pane stops.
export function carGlass(tint = 0.6, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0x05080a, metalness: 0, roughness: o.rough ?? 0.03, ior: 1.52, transparent: true, opacity: tint, depthWrite: false, side: o.side ?? THREE.FrontSide });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = (sh) => {
    put(sh, 'opaque_fragment', `float ndv = saturate(dot(geometryNormal, geometryViewDir)), fr = .04 + .96 * pow(1. - ndv, 5.);
      float ga = mix(diffuseColor.a, 1., fr); gl_FragColor = vec4(totalDiffuse * diffuseColor.a + totalSpecular + totalEmissiveRadiance, ga);`);
    put(sh, 'fog_fragment', THREE.ShaderChunk.fog_fragment.replace(/fogColor\s*,\s*fogFactor/, 'fogColor * gl_FragColor.a, fogFactor'));
  };
  m.customProgramCacheKey = () => 'carglass'; return m;
}

// ---- number plates. Made-up numbers in the real layouts: type 'blue', 'green' (new-energy, 8 signs), 'yellow' (lorries, buses), 'ph', 'phy' (for hire there: meta.hire)
const PROV = '京沪粤浙苏川湘鄂鲁豫闽皖', LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', pick = (s) => s[Math.floor(T.rand() * s.length)], digit = () => String(Math.floor(T.rand() * 10));
const FONT = '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei","Heiti SC",sans-serif', LATIN = '"DIN Condensed","Bahnschrift Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif';
function plateMap(type) {
  const W = type === 'green' ? 480 : type.startsWith('ph') ? 390 : 440, H = 140;
  return T.canvasTex(W, H, (g) => {
    const ink = type === 'blue' ? '#eef1f3' : type.startsWith('ph') ? '#17181a' : '#121314';
    if (type === 'green') { const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#e2f3e4'); a.addColorStop(0.3, '#a5e0b2'); a.addColorStop(1, '#1fae62'); g.fillStyle = a; } else if (type === 'blue') { const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#1a4f9f'); a.addColorStop(1, '#0c3a86'); g.fillStyle = a; } else g.fillStyle = type === 'ph' ? '#dcdedb' : '#d99b12';
    g.fillRect(0, 0, W, H); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.roundRect(5.5, 5.5, W - 11, H - 11, 9); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    const sign = (c, x, w, h = 92, font = LATIN) => { g.save(); g.font = `700 100px ${font}`; const b = g.measureText(c), bw = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent; g.translate(x, H / 2 + 2); g.scale(Math.min(w / bw, h / bh * 1.05), h / bh); g.fillText(c, (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); g.restore(); };
    if (type.startsWith('ph')) { let x = 52; for (let i = 0; i < 7; i++) { sign(i < 3 ? pick(LET) : digit(), x, 34, 74); x += i === 2 ? 58 : 43; } }
    else {
      const n = type === 'green' ? 8 : 7, cw = type === 'green' ? 42 : 45, pitch = type === 'green' ? 52 : 57; let x = type === 'green' ? 37 : 38; sign(pick(PROV), x, cw, 90, FONT); x += pitch; sign(pick(LET), x, cw); const gap = type === 'green' ? 22 : 34; g.beginPath(); if (type !== 'green') { g.arc(x + pitch / 2 + gap / 2 - 6, H / 2, 5, 0, 7); g.fill(); } x += gap - 12;
      for (let i = 2; i < n; i++) { x += pitch; sign(type === 'green' && i === 2 ? pick('DF') : T.rand() < 0.2 ? pick(LET) : digit(), x, cw); }
    }
    const b = g.createLinearGradient(0, H * 0.5, 0, H); b.addColorStop(0, 'rgba(70,60,48,0)'); b.addColorStop(1, 'rgba(70,60,48,.16)'); g.fillStyle = b; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,52,42,${T.rr(0.03, 0.16)})`; g.fillRect(T.rand() * W, T.rand() * H, T.rr(1, 5), T.rr(1, 4)); }
    for (const x of [W * 0.17, W * 0.83]) { g.fillStyle = '#9a9d9f'; g.beginPath(); g.arc(x, 17, 4.5, 0, 7); g.fill(); }
  });
}
const pool = {}, SETS = 36; // a new number for every car; only after 36 of a kind do they come round again
export function plateMat(type) {
  const q = pool[type] ??= { n: 0, a: [] }, i = q.n++ % SETS;
  return q.a[i] ??= (() => { const map = plateMap(type); map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, roughness: 0.4, color: 0xeeeeee, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.012 }); })();
}
export const plateSize = { blue: [0.44, 0.14], green: [0.48, 0.14], yellow: [0.44, 0.14], big: [0.44, 0.22], ph: [0.39, 0.14], phy: [0.39, 0.14] };
