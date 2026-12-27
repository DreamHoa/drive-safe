// Scene: sky, light, weather, road surroundings, first-person camera, final image.
import { asset, data } from './assets.js';
import * as THREE from '../lib/three.module.js';
import * as T from './tex.js';
import * as CARS from './models.js';
import { buildCabin, mergeG, bar } from './cabin.js';
import { Surround } from './reflect.js';
import * as ROAD from './road.js';
import { relief, signBox, real, pavement, tactile, laneArrow } from './street.js';
import { house, houses, raise, maize, pylon, hoarding } from './country.js';
const { M, build, egoHood, loadModels, FILES, BASE, rb, mesh: part } = CARS;

// ---- Road alignment -------------------------------------------------------
// Everything is modelled along a straight axis (x across, z = -s) and turned onto the real centre line of road.js by the vertex
// shader: place, direction and normals. The picture's origin is the player's spot on that line, looking along the road there, so
// nothing near the car moves and all cameras, lamps and shadows share one space. The line is handed over as NODES points
// around the player: x, z (relative), heading, and packed the reach of the land to the right and to the left.
// Three kinds of object: scenery is bent point by point; what carries the attribute pin (x, z, half its length) is turned as one
// stiff piece about that spot (houses); what stands LIFT metres up has been put in its true place by World.put() (traffic).
const WIDE = [-120, -60, -24, 0, 24, 60, 120]; // m to the side: where scenery is tested for being in the picture
const NODES = 96, LIFT = 200, LAND = 170; // LAND: how far out the scenery goes
const LINE = new Float32Array(NODES * 4), LINE0 = { x: 0, y: 0, z: 0, w: 0 }; // LINE0: s of the player, s of node 0, 1 / spacing (0 = leave everything straight), height of the crests
const BEND = `
uniform vec4 uRoad[${NODES}]; uniform vec4 uRoad0; attribute vec3 pin;
#ifdef STANDARD
varying vec4 vRoad; // where this is on the straight road: x, z; and the direction of the road there: sin, cos
#endif
// place (x, z from the player) and direction (sin, cos) of the centre line at s, and the reach of the land (right, left)
void roadLine(float s, out vec2 c, out vec2 h, out vec2 lim){
  float u = (s - uRoad0.y) * uRoad0.z, i = clamp(floor(u), 0., ${NODES - 2}.), t = u - i, d = 1. / uRoad0.z; vec4 a = uRoad[int(i)], b = uRoad[int(i) + 1];
  lim = mix(vec2(fract(a.w) * 1024., floor(a.w)), vec2(fract(b.w) * 1024., floor(b.w)), clamp(t, 0., 1.)); vec2 ha = vec2(sin(a.z), cos(a.z)), hb = vec2(sin(b.z), cos(b.z));
  if (t < 0.) { h = ha; c = a.xy + t * d * vec2(h.x, -h.y); return; } if (t > 1.) { h = hb; c = b.xy + (t - 1.) * d * vec2(h.x, -h.y); return; }
  vec2 ta = d * vec2(ha.x, -ha.y), tb = d * vec2(hb.x, -hb.y), e = b.xy - a.xy; float q = t * t;
  c = a.xy + t * ta + q * (3. * e - 2. * ta - tb) + q * t * (ta + tb - 2. * e);
  vec2 v = ta + 2. * t * (3. * e - 2. * ta - tb) + 3. * q * (ta + tb - 2. * e); h = normalize(vec2(v.x, -v.y));
}
// on the inside of a bend the land is drawn together, so that it ends where the land of the next stretch begins
float roadSide(float x, vec2 lim){ float a = abs(x), L = x > 0. ? lim.x : lim.y, k = L * .45; if (a <= k || L > ${LAND}.) return x; float c = 1. / (L - k) - 1. / (${LAND}. - k); return sign(x) * (k + (a - k) / (1. + c * (a - k))); }
float roadRise(float s){ float a = s / 222.817, b = uRoad0.x / 222.817; return uRoad0.w * (sin(a) - sin(b) - cos(b) * (a - b)); }
vec3 roadBend(vec3 p){
  if (uRoad0.z == 0.) return p; vec2 c, h, lim; roadLine(-p.z, c, h, lim); float x = roadSide(p.x, lim);
  return vec3(c.x + h.y * x, p.y + roadRise(-p.z), c.y + h.x * x - uRoad0.x);
}
// direction (sin, cos) by which something at p has been turned
vec2 roadTurn(vec3 p){
  #ifdef NOBEND
    return vec2(0., 1.);
  #endif
  if (uRoad0.z == 0. || modelMatrix[3].y > ${LIFT / 2}.) return vec2(0., 1.); vec2 c, h, lim; roadLine(pin.z > 0. ? -(modelMatrix * vec4(0., 0., pin.y, 1.)).z : -p.z, c, h, lim); return h;
}
vec3 roadSpin(vec3 v, vec2 h){ return vec3(h.y * v.x - h.x * v.z, v.y, h.x * v.x + h.y * v.z); }
// the true place of a point of the straight world
vec3 roadPlace(vec3 p){
  #ifdef NOBEND
    return p;
  #endif
  if (modelMatrix[3].y > ${LIFT / 2}.) return p - vec3(0., ${LIFT}., 0.);
  if (pin.z > 0. && uRoad0.z > 0.) {
    vec3 q = (modelMatrix * vec4(pin.x, 0., pin.y, 1.)).xyz; vec2 c, h, lim, c1, h1, l1; roadLine(-q.z, c, h, lim); roadLine(-q.z + 6., c1, h1, l1);
    float x = roadSide(q.x, lim), k = (h1.x * h.y - h1.y * h.x) / 6.; x += sign(x) * max(0., k * sign(x)) * pin.z * pin.z * .5; // inside a bend a long front stands back, or its ends would reach over the kerb
    vec3 v = roadSpin(p - vec3(q.x, 0., q.z), h); return vec3(c.x + h.y * x + v.x, v.y + roadRise(-q.z), c.y + h.x * x - uRoad0.x + v.z);
  }
  return roadBend(p);
}
// for street lamps on traffic: back from the true place to the straight road
vec4 roadBack(vec3 p){ vec2 q = vec2(p.x, p.z + uRoad0.x), c, h, l; float s = uRoad0.x - q.y; for (int i = 0; i < 4; i++) { roadLine(s, c, h, l); s += clamp(dot(q - c, vec2(h.x, -h.y)), -40., 40.); } roadLine(s, c, h, l); return vec4(dot(q - c, vec2(h.y, h.x)), -s, h); }
`;
THREE.ShaderChunk.fog_pars_vertex += '\n#ifndef BEND_FN\n#define BEND_FN\n' + BEND + '\n#endif\n';
for (const k in THREE.ShaderLib) if (/fog_pars_vertex|project_vertex|worldpos_vertex/.test(THREE.ShaderLib[k].vertexShader)) { const s = THREE.ShaderLib[k]; if (!s.vertexShader.includes('fog_pars_vertex')) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#include <fog_pars_vertex>'); s.uniforms.uRoad = { value: LINE }; s.uniforms.uRoad0 = { value: LINE0 }; } // shared by reference: written once a frame
THREE.ShaderChunk.defaultnormal_vertex += `
#ifdef BEND_FN
  { vec4 q = vec4(position, 1.);
    #ifdef USE_INSTANCING
      q = instanceMatrix * q;
    #endif
    vec2 h = roadTurn((modelMatrix * q).xyz); mat3 v = mat3(viewMatrix); transformedNormal = v * roadSpin(transformedNormal * v, h); }
#endif`;
THREE.ShaderChunk.worldpos_vertex = THREE.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', `worldPosition = modelMatrix * worldPosition;
	#ifdef BEND_FN
	  worldPosition.xyz = roadPlace(worldPosition.xyz);
	#endif`);
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `
#if defined(BEND_FN)
  mvPosition = modelMatrix * mvPosition;
  #ifdef ROAD_FX
    vRaw = mvPosition.xyz;
  #endif
  #ifdef STANDARD
    vRoad = vec4(mvPosition.x, mvPosition.z, 0., 1.);
  #endif
  #ifdef HIDE_NEAR
    { float dz = -uRoad0.x - (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).z, dx = abs(instanceMatrix[3].x + 4.5); if (dx < NEAR_X && dz < HIDE_NEAR && dz > -14.0 && uRoad0.z > 0. && !isOrthographic) mvPosition.y -= 500.0; }
  #endif
  #ifdef HIDE_FAR
    if (abs(-uRoad0.x - mvPosition.z) > HIDE_FAR) mvPosition.y -= 500.0;
  #endif
  #ifdef STANDARD
    vRoad.zw = roadTurn(mvPosition.xyz);
  #endif
  mvPosition.xyz = roadPlace(mvPosition.xyz);
  #if defined(STANDARD) && !defined(NOBEND)
    if (uRoad0.z > 0. && modelMatrix[3].y > ${LIFT / 2}.) vRoad = roadBack(mvPosition.xyz);
  #endif
  #ifdef ROAD_FX
    vBent = mvPosition.xyz;
  #endif
  mvPosition = viewMatrix * mvPosition;
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif`);
THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace('vec4 mvPosition = modelViewMatrix[ 3 ];', `vec4 mvPosition = viewMatrix * vec4(roadPlace(modelMatrix[3].xyz), 1.0);`)
  // FACING: a lamp only shines the way it points (+1 = backwards like a tail lamp, -1 = forwards), and its glare
  // shrinks more slowly than the car with distance, which is how far-off headlights look to the eye.
  .replace('#include <common>', '#include <common>\n#ifdef FACING\nvarying float vFace;\n#endif')
  .replace('#ifndef USE_SIZEATTENUATION', `#ifdef FACING
    { vec3 lampDir = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, FACING)), eye = cameraPosition - roadPlace(modelMatrix[3].xyz); float d = length(eye); vFace = smoothstep(-0.05, 0.4, dot(eye / d, lampDir)); scale *= max(1.0, pow(d / 45.0, 0.5)); }
  #endif
  #ifndef USE_SIZEATTENUATION`)
  // drawn a little nearer than it is, so the road and the car's own nose do not slice the glare
  .replace('gl_Position = projectionMatrix * mvPosition;', `#ifdef FACING
    mvPosition.xyz *= 1.0 - min(0.25, 6.0 / max(length(mvPosition.xyz), 0.1));
  #endif
  gl_Position = projectionMatrix * mvPosition;`);
THREE.ShaderLib.sprite.fragmentShader = THREE.ShaderLib.sprite.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef FACING\nvarying float vFace;\n#endif').replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4( diffuse, opacity );
  #ifdef FACING
    diffuseColor.a *= vFace;
  #endif`).replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef FACING\n diffuseColor.a *= mix(.12, 1., smoothstep(0., .7, texture2D(map, vMapUv).a)) * smoothstep(.05, .45, vMapUv.y);\n#endif'); // tighter core, faint wide halo (these lamps are brighter than white), fading where it would meet the road
// Headlamps: two real cones from the two lamps, fixed to the car body. Only two liberties: what faces the lamps from close by would
// blind a camera, so its light is held back softly (a pale car at 7 m keeps its shape), and road paint throws light back.
{ // a crown lets a third of the sun through: its own shadow is soft and green, not black
  const a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', c = THREE.ShaderChunk.lights_fragment_begin, i = c.indexOf(a); if (i < 0) throw new Error('three.js changed: leaf shadow');
  const j = c.indexOf(';', i), line = c.slice(i, j + 1); THREE.ShaderChunk.lights_fragment_begin = c.replace(line, `#ifdef LEAF\n\t\t${line.replace('directLight.color *=', 'directLight.color *= .34 + .66 * (').replace(/;$/, ');')}\n\t\t#else\n\t\t${line}\n\t\t#endif`);
}
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', `getSpotLightInfo( spotLight, geometryPosition, directLight );
    {
    #ifdef LEAF
      directLight.color *= vec3(1.9, 2.1, 1.7); // a crown is a thousand leaves turned every way
    #else
      directLight.color *= 1.12 * mix(1., 1. / (1. + .5 * max(directLight.color.r - 1.4, 0.)), smoothstep(.12, .5, dot(geometryNormal, directLight.direction))); // by the light alone, so black rubber stays black; beyond some 40 m nothing is held back
    #endif
    #ifdef RETRO
      directLight.color *= 2.2; // glass beads in the paint
    #endif
    }`) + `
  #ifdef STANDARD
  #ifdef LEAF
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.85, .8, .6) * uStreet.w * 1.7; // what street and house fronts throw back lights the whole crown
  #endif
  if (uStreet.x > 0.) { // street lamps every 30 m on both kerbs, and the light that falls out of the shops: x lamps, y side of the road, z shops
    vec3 at = vec3(vRoad.x, cameraPosition.y + dot(geometryPosition, viewMatrix[1].xyz), vRoad.y); IncidentLight lamp; lamp.visible = true; float dz = (fract(at.z / 30.) - .5) * 30.;
    for (int i = 0; i < 2; i++) { vec3 l = vec3((i == 0 ? 2.5 : -12.4) * uStreet.y - at.x, 8.5 - at.y, -dz); float d = length(l), fade = 1. - abs(dz * dz * dz) / 3375.; l /= d;
      lamp.color = vec3(1., .67, .37) * uStreet.x * smoothstep(-.15, .3, l.y) * (.25 + .75 * max(l.y, 0.) * max(l.y, 0.)) * 270. / (d * d + 14.) * fade; lamp.direction = normalize((viewMatrix * vec4(vRoad.w * l.x - vRoad.z * l.z, l.y, vRoad.z * l.x + vRoad.w * l.z, 0.)).xyz);
      #ifdef LEAF
        lamp.color *= vec3(1.05, 1.25, 1.5);
      #endif
      RE_Direct( lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
    float x = at.x * uStreet.y, gap = x > -4.95 ? 11.4 - x : x + 21.3; if (gap > .15 && at.y < 3.) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .9, .76) * uStreet.z * exp(-gap / 3.2) * (.55 + .45 * sin(at.z * .83) * sin(at.z * .31)) * max(.2, dot(geometryNormal, viewMatrix[1].xyz));
  }
  #endif`;
const STREET = { x: 0, y: 1, z: 0, w: 0 }; for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.uStreet = { value: STREET }; // one object for all materials
THREE.ShaderChunk.lights_pars_begin = '#ifdef STANDARD\nuniform vec4 uStreet; varying vec4 vRoad;\n#endif\n' + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.opaque_fragment = '#ifdef STANDARD\noutgoingLight = min(outgoingLight, vec3(9.));\n#endif\n' + THREE.ShaderChunk.opaque_fragment; // no single glint may flood the picture
// Haze glows towards a low sun.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG', `#ifdef USE_FOG
  vec3 fogTint = fogColor;
  #if defined(STANDARD) && NUM_DIR_LIGHTS > 0
    fogTint += directionalLights[0].color * .1 * pow(max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.), 9.);
  #endif
  #define fogColor fogTint`);

const col = (h) => new THREE.Color(h), V3 = (...a) => new THREE.Vector3(...a);
// hor: haze and far hills, the colour the photograph has just above the horizon. pic: photograph of the sky (image, brightness of red, green, blue).
const LOOK = {
  day: { zen: 0x2b68b4, hor: 0xa3b1bd, sun: [-0.45, 0.76, -0.55], sunC: 0xfff0d8, sunI: 4.6, amb: 1.2, fog: 0.0012, exp: 1.02, cc: 0xffffff, disc: 1, film: 1, pic: ['sky_day', 0.31, 0.335, 0.32] },
  overcast: { zen: 0x8b979f, hor: 0xacb1ba, sun: [0.3, 0.8, -0.3], sunC: 0xeef2f5, sunI: 0.6, amb: 1.35, fog: 0.0019, exp: 1.02, cc: 0xaeb7bd, film: 1, pic: ['sky_overcast', 0.78, 0.77, 0.74] },
  rain: { zen: 0x59646c, hor: 0x7d878d, sun: [0.3, 0.85, -0.2], sunC: 0xdfe6ea, sunI: 0.2, amb: 1.1, fog: 0.0078, exp: 1.08, cc: 0x788289, wet: 1, lamps: 0.7, rain: 1, pic: ['sky_rain', 0.172, 0.205, 0.226] },
  dusk: { zen: 0x4a4f78, hor: 0xad7d66, sun: [0.3, 0.15, -0.94], sunC: 0xffbd8a, sunI: 2.4, amb: 1.1, fog: 0.0024, exp: 1.02, cc: 0xdc9f88, lamps: 0.8, disc: 0.7, pic: ['sky_dusk', 0.27, 0.216, 0.16] },
  night: { zen: 0x070a12, hor: 0x1b2331, sun: [-0.3, 0.7, 0.4], sunC: 0x8fa6cc, sunI: 0.07, amb: 0.9, fog: 0.002, exp: 1.2, cc: 0x10151e, lamps: 1, night: 1 },
  fog: { zen: 0xb0b6b9, hor: 0xb3b9bc, sun: [0.2, 0.9, -0.2], sunC: 0xffffff, sunI: 0.25, amb: 1.15, fog: 0.024, exp: 0.98, cc: 0xb4babd, film: 1, wet: 0.35, lamps: 0.55 },
};
const NUM = ['sunI', 'amb', 'fog', 'exp', 'wet', 'lamps', 'night', 'rain', 'disc', 'film'], COL = ['zen', 'hor', 'sunC', 'cc'];
const params = (l) => { const o = { sun: V3(...l.sun).normalize() }; for (const k of NUM) o[k] = l[k] || 0; for (const k of COL) o[k] = col(l[k]); o.pa = o.pb = { t: l.pic?.[0], v: l.pic ? new THREE.Vector4(l.pic[1], l.pic[2], l.pic[3], 1) : new THREE.Vector4(0, 0, 0, 0), yaw: Math.atan2(l.sun[0], -l.sun[2]) }; o.mix = 0; return o; }; // pa, pb, mix: from one sky photograph to the next

const strip = (x0, x1, len, y = 0, uv = 4, seg = x1 - x0 < 1 ? 2 : 5) => { const n = Math.max(1, Math.round(len / seg)), g = new THREE.PlaneGeometry(x1 - x0, len, 1, n).rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 0); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, -p.getZ(i) / uv); return g; };
const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);

// ---- Driver and mirrors, in metres from the middle of the car on the ground (x right, z back), left-hand drive.
// x flips for left-hand traffic. The passenger mirror really sits 60 degrees off to the side, outside the picture;
// it is moved forward on the wing until it is just inside a 16:9 view. The driver's one is where a saloon has it.
const EYE = [-0.36, 1.235, 1.04];
// at: middle of the glass; w, h: glass size; from: where the reflected view is taken; out: turned outwards (rad); fov: width of view (deg)
// Door mirrors see from 5 degrees inside the car's flank to 19.5 outside: a car whose nose is level with the
// rear door is in none of them, and comes into view again once it has dropped about 7.5 m behind.
const MIRRORS = [
  { side: 0, at: [0, 1.502, 0.34], w: 0.3, h: 0.084, from: [0, 1.3, 0.6], out: 0, down: 0.012, fov: 30 },
  { side: -1, at: [-1.03, 1.028, 0.213], w: 0.208, h: 0.128, from: [-0.895, 1.04, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
  { side: 1, at: [1.08, 1.05, -0.72], w: 0.285, h: 0.175, from: [0.895, 1.04, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
];
const LEAF = { aspen: 'ash', bush: 'ash', bush2: 'ash' }; // trees that wear another one's leaves
const FRONTS = ['f_tower', 'f_brick', 'f_old', 'f_office', 'f_new', 'f_tile', 'f_farm'];
const NEAR_X = 21.5; // m either side of the middle of the road where trees are full models
const SMALL = 1, GROUND = 2; // render layers: 0 everything, small things only the driver's eye sees, road surfaces the wet-road reflection must skip

const ABROAD = { ph: () => import('./ph.js') }; // countries beside China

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
    let n = 0; const skies = ['day', 'overcast', 'rain', 'dusk'], img = ['asphalt', 'asphalt_n', 'grass', 'grass_n', 'dirt', 'dirt_n', 'pave', 'pave_n', 'concrete', 'concrete_n', 'f_tower', 'f_tower_n', 'f_brick', 'f_brick_n', 'f_old', 'f_old_n', 'f_office', 'f_office_n', 'f_new', 'f_new_n', 'f_tile', 'f_tile_n', 'f_farm', 'f_farm_n', 'shop', 'shop_n'], kinds = ['oak', 'ash', 'aspen', 'pine', 'bush', 'bush2'], total = img.length + skies.length + kinds.length * 2 + 3 + FILES, step = () => tick(++n / total); this.tx = {};
    const TL = new THREE.TextureLoader(), get = async (f, o = {}) => { const t = await asset(BASE + 'img/' + f + '.webp', (u) => TL.loadAsync(u)); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 16; step(); return t; };
    const lib = await data(BASE + 'img/trees.json'), leaves = {}; this.trees = {};
    await Promise.all([loadModels(step), ...skies.map(async (k) => { const t = (this.tx['sky_' + k] = await get('sky_' + k, { srgb: false, repeat: false, aniso: 1 })); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }), ...img.map(async (f) => { this.tx[f] = await get(f, { srgb: !/^(asphalt|grass|dirt|pave|concrete)_n$/.test(f) }); }), ...kinds.map(async (k) => { const [bin, bark, leaf] = await Promise.all([data(BASE + `img/tree_${k}.bin`, 'arrayBuffer').then((b) => (step(), b)), get('bark_' + k), (leaves[LEAF[k] || k] ??= get('leaf_' + (LEAF[k] || k), { repeat: false, aniso: 4 }))]); this.trees[k] = this.treeKind(lib[k], bin, bark, leaf); })]);
    this.buildSky(); this.buildLights(); this.buildMaterials(); this.buildCar(); this.carG.traverse((q) => { if (q.material && !q.material.isShaderMaterial) q.material = this.still(q.material); }); this.buildRain(); this.buildPost();
  }
  // ---- trees: full models close by, two crossed pictures of the same model further off, painted here when the game loads
  treeKind(m, bin, bark, leaf) {
    let o = 0; const geo = m.parts.map(([k, ni, small]) => { const g = new THREE.BufferGeometry(), al = (n) => { const s = o; o += (n + 3) & ~3; return s; }; g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, al(k * 8), k * 4), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, al(k * 4), k * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, al(k * 8), k * 2), 2)); const s = al(ni * (small ? 2 : 4)); g.setIndex(new THREE.BufferAttribute(small ? new Uint16Array(bin, s, ni) : new Uint32Array(bin, s, ni), 1)); return g; });
    for (const g of geo) { const a = g.attributes.position, n = g.attributes.normal, f = new Float32Array(a.count * 3), h = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i) * 2; f[i * 3 + 1] = a.getY(i) * 2; f[i * 3 + 2] = a.getZ(i) * 2; h[i * 3] = n.getX(i); h[i * 3 + 1] = n.getY(i); h[i * 3 + 2] = n.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(h, 3)); }
    if (m.aspect > 0.8 && m.aspect < 1) this.prune(geo); const fine = this.crown(this.denser(geo[1], 5, 0.52)); geo[1] = this.crown(this.denser(geo[1], 2, 0.78)); bark.repeat.set(m.rep[0], m.rep[1]); const bm = new THREE.MeshStandardMaterial({ map: bark, color: m.tint[0], roughness: 0.95 }), lm = this.leafy(new THREE.MeshStandardMaterial({ map: leaf, color: col(m.tint[1]).multiplyScalar(1.05), vertexColors: true, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.8 }), 0.34);
    const w = m.aspect * 1.08, [imp, bumps] = this.portrait([[geo[0], bark, bm.color], [fine, leaf, lm.color]], w), q = [0, 1].map((i) => { const p = new THREE.PlaneGeometry(w, 1.05).translate(0, 0.525, 0), u = p.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (u.getX(j) + i) / 2); return p.rotateY(i * Math.PI / 2); }), cross = mergeG(q), n = cross.attributes.normal, ps = cross.attributes.position; for (let i = 0; i < n.count; i++) { const v = V3(ps.getX(i) * 0.9, (ps.getY(i) - 0.35) * 1.1 + 0.35, ps.getZ(i) * 0.9).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    const near = m.aspect > 0.95 ? 24 : 50, im = this.leafy(new THREE.MeshStandardMaterial({ map: imp, color: 0xffffff, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.9 }), 0.3, bumps); im.defines = { HIDE_NEAR: near.toFixed(1), NEAR_X: NEAR_X.toFixed(1) };
    const cap = near < 40 ? 60 : 14, inst = [new THREE.InstancedMesh(geo[0], bm, cap), new THREE.InstancedMesh(geo[1], lm, cap)]; for (const x of inst) { x.castShadow = true; x.scale.x = this.sd; x.frustumCulled = false; x.count = 0; this.scene.add(x); } return { near, cap, cross, im, inst, lists: {} };
  }
  prune([bark, leaf]) {
    const keep = (g, n, ok) => { const ix = g.index.array, l = []; for (let i = 0; i < ix.length; i += n) if (ok(g.attributes.position, ix.subarray(i, i + n))) l.push(...ix.subarray(i, i + n)); return l; }, far = (p, j) => p.getY(j) < 0.34 && Math.hypot(p.getX(j), p.getZ(j)) > 0.075;
    bark.setIndex(keep(bark, 3, (p, t) => !t.some((j) => far(p, j)))); const p = leaf.attributes, l = [], f = { position: 3, normal: 3, uv: 2 }, out = { position: [], normal: [], uv: [] }, ix = leaf.index.array; let n = 0;
    for (let q = 0; q < p.position.count / 4; q++) { let low = 0; for (let j = 0; j < 4; j++) low += p.position.getY(q * 4 + j) < 0.36; if (low > 1) continue; for (const k in f) for (let j = 0; j < 4 * f[k]; j++) out[k].push(p[k].array[q * 4 * f[k] + j]); for (let j = 0; j < 6; j++) l.push(ix[q * 6 + j] - q * 4 + n); n += 4; }
    for (const k in f) leaf.setAttribute(k, new THREE.Float32BufferAttribute(out[k], f[k])); leaf.setIndex(l);
  }
  // every spray of leaves becomes n smaller ones scattered over the same spot: finer foliage from the same small file
  denser(g, n, k) {
    const p = g.attributes.position.array, m = g.attributes.normal.array, t = g.attributes.uv.array, Q = p.length / 12, P = new Float32Array(Q * n * 12), N = new Float32Array(Q * n * 12), U = new Float32Array(Q * n * 8), I = [], src = g.index.array, r = T.rand; let o = 0;
    for (let q = 0; q < Q; q++) { const b = q * 12, c = [0, 1, 2].map((i) => (p[b + i] + p[b + 3 + i] + p[b + 6 + i] + p[b + 9 + i]) / 4), e = [0, 1, 2].map((i) => p[b + 3 + i] - p[b + i]), f = [0, 1, 2].map((i) => p[b + 9 + i] - p[b + i]);
      for (let j = 0; j < n; j++) { const a = (r() - 0.5) * 1.5, u = (r() - 0.5) * 0.95, v = (r() - 0.5) * 0.95, w = (r() - 0.5) * 0.35, ca = Math.cos(a) * k, sa = Math.sin(a) * k; for (let h = 0; h < 4; h++, o++) { const x = h === 0 || h === 1 ? -0.5 : 0.5, y = h === 1 || h === 2 ? 0.5 : -0.5, X = x * ca - y * sa + u, Y = x * sa + y * ca + v; for (let i = 0; i < 3; i++) { P[o * 3 + i] = c[i] + f[i] * X + e[i] * Y + m[b + i] * w * Math.hypot(...e); N[o * 3 + i] = m[b + h * 3 + i]; } U[o * 2] = t[q * 8 + h * 2]; U[o * 2 + 1] = t[q * 8 + h * 2 + 1]; } const z = o - 4; for (let i = 0; i < 6; i++) I.push(z + (src[q * 6 + i] - q * 4)); } }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(P, 3)); d.setAttribute('normal', new THREE.BufferAttribute(N, 3)); d.setAttribute('uv', new THREE.BufferAttribute(U, 2)); d.setIndex(I); return d;
  }
  // Leaves lit as one round crown rather than each by itself, and darker towards the inside.
  crown(g) {
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = V3(), s = V3(), v = V3(), q = V3(), m = V3(), ao = new Float32Array(N * 3); for (let i = 0; i < N; i++) c.add(v.fromBufferAttribute(p, i)); c.divideScalar(N); for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).sub(c); s.x += v.x * v.x; s.y += v.y * v.y; s.z += v.z * v.z; } s.set(Math.sqrt(s.x / N), Math.sqrt(s.y / N), Math.sqrt(s.z / N)).multiplyScalar(1.9);
    for (let i = 0; i < N; i += 4) { m.set(0, 0, 0); for (let j = 0; j < 4; j++) m.add(v.fromBufferAttribute(p, i + j)); m.divideScalar(4); q.copy(m).sub(c).divide(s); const r = Math.min(1, q.length()), k = (0.3 + 0.7 * r * r) * (0.82 + 0.18 * Math.max(-1, Math.min(1, q.y))); q.normalize(); for (let j = 0; j < 4; j++) { v.fromBufferAttribute(n, i + j).multiplyScalar(0.7).add(q).normalize(); n.setXYZ(i + j, v.x, v.y, v.z); ao.fill(k, (i + j) * 3, (i + j) * 3 + 3); } }
    g.setAttribute('color', new THREE.BufferAttribute(ao, 3)); return g;
  }
  // Paints a tree from the front and from the side into one picture (left half, right half), and which way each spot faces into another.
  portrait(parts, w) {
    const r = this.r, make = (srgb) => new THREE.WebGLRenderTarget(1024, 640, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace }), out = [make(true), make(false)], sc = [new THREE.Scene(), new THREE.Scene()], cam = new THREE.OrthographicCamera(-w / 2, w / 2, 1.05, 0, 0.1, 10), tone = r.toneMapping, clear = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    for (const [g, map, color] of parts) { const leaf = !!g.attributes.color, o = { map, color, vertexColors: leaf, alphaTest: leaf ? 0.4 : 0, side: THREE.DoubleSide, toneMapped: false, fog: false }; sc[0].add(new THREE.Mesh(g, new THREE.MeshBasicMaterial(o))); const m = new THREE.MeshBasicMaterial(o); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;').replace('#include <opaque_fragment>', 'outgoingLight=normalize(vN)*.5+.5;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'facing'; sc[1].add(new THREE.Mesh(g, m)); }
    r.toneMapping = THREE.NoToneMapping; const sh = r.shadowMap.enabled; r.shadowMap.enabled = false; out.forEach((rt, i) => { r.setClearColor(i ? new THREE.Color(0.5, 0.8, 0.5) : col(0x37461c), 0); r.setRenderTarget(rt); r.clear(); r.autoClear = false; for (const v of [0, 1]) { rt.viewport.set(v * 512, 0, 512, 640); rt.scissor.set(v * 512, 0, 512, 640); rt.scissorTest = true; r.setRenderTarget(rt); cam.position.set(v ? 5 : 0, 0, v ? 0 : 5); cam.rotation.y = v * Math.PI / 2; cam.updateMatrixWorld(); r.render(sc[i], cam); } r.autoClear = true; rt.scissorTest = false; });
    r.setRenderTarget(null); r.toneMapping = tone; r.shadowMap.enabled = sh; r.setClearColor(clear, ca); return out.map((q) => q.texture);
  }
  // Light both faces of a leaf alike and let some sun through, most when looking towards the sun. bumps: picture of which way each spot faces (portrait).
  leafy(q, through, bumps) {
    q.alphaToCoverage = true; q.onBeforeCompile = (s) => { s.fragmentShader = '#define LEAF\n' + s.fragmentShader; if (bumps) { s.uniforms.bumps = { value: bumps }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying mat3 vTurn; varying vec3 vPane;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { mat4 a=modelMatrix*instanceMatrix; vec2 rh=roadTurn((a*vec4(position,1.)).xyz); vTurn=mat3(roadSpin(normalize(a[0].xyz),rh),normalize(a[1].xyz),roadSpin(normalize(a[2].xyz),rh)); vPane=vTurn*(uv.x<.5?vec3(0.,0.,1.):vec3(1.,0.,0.)); }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying mat3 vTurn; varying vec3 vPane; uniform sampler2D bumps;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(vTurn*normalize(texture2D(bumps,vMapUv).xyz*2.-1.),0.)).xyz);').replace('#include <map_fragment>', '#include <map_fragment>\n { vec3 e=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz); diffuseColor.a*=smoothstep(.12,.4,abs(dot(normalize(e.xz),normalize(vPane.xz)))); }'); } // a pane seen edge-on fades out
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <alphatest_fragment>', '#ifdef USE_MAP\n { vec2 sz=vec2(textureSize(map,0)), dx=dFdx(vMapUv*sz), dy=dFdy(vMapUv*sz); diffuseColor.a*=1.+.3*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.32,.58,.1)))*vec3(1.04,1.,.9),diffuseColor.rgb,.72); }\n#endif\n#include <alphatest_fragment>').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directSpecular *= .05; reflectedLight.indirectSpecular *= .12; // glancing light would bleach leaves\n reflectedLight.directDiffuse *= vec3(.74,.78,.36); // a sunlit leaf turns yellow-green, never white\n reflectedLight.indirectDiffuse += diffuseColor.rgb * ${through.toFixed(2)} * (reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.02)) * .5 + directLight.color * (.02 + .2 * pow(max(dot(-geometryViewDir, directLight.direction), 0.), 3.)));`); }; q.customProgramCacheKey = () => 'leaf' + through + !!bumps; return q;
  }
  plant(group, env, kind, list) { // list of [x, z, height, yaw, y]
    const t = this.trees[kind]; (t.lists[env] ??= []).push(...list); const im = new THREE.InstancedMesh(t.cross, t.im, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, z, h, ry, y], i) => { o.position.set(x, y, z); o.scale.setScalar(h); o.rotation.y = ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, this.tint(c, x, z)); }); im.frustumCulled = false; im.userData.far = 1; group.add(im);
  }
  tint(c, x, z) { const a = Math.sin(x * 12.9 + z * 7.3), b = Math.sin(x * 5.1 - z * 3.7), k = 0.95 + 0.17 * a; return c.setRGB(k * (1.02 + 0.13 * b), k, k * (0.92 - 0.12 * b)); } // no two trees quite the same green
  growNear(env, P0, z) { // lists: those of a tile, repeated every P0, and with a * those that stand at one place of the whole road
    // fill the detailed instances around the car
    const o = (this.o3 ??= new THREE.Object3D()), c = (this.c3 ??= new THREE.Color());
    for (const k in this.trees) { const t = this.trees[k]; let n = 0; for (const [l, P] of [[t.lists[env], P0], [t.lists[env + '*'], ROAD.WRAP]]) if (l) for (const [x, tz, h, ry, y] of l) { if (n >= t.cap) break; const rel = z - tz, w = tz + Math.round((rel - (t.near - 14) / 2) / P) * P, d = z - w; if (d > t.near || d < -14 || Math.abs(x + 4.5) >= NEAR_X) continue; o.position.set(x, y, w); o.scale.setScalar(h); o.rotation.y = ry; o.updateMatrix(); t.inst[0].setMatrixAt(n, o.matrix); t.inst[1].setMatrixAt(n, o.matrix); t.inst[1].setColorAt(n, this.tint(c, x, tz)); n++; } for (const q of t.inst) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = true; } if (t.inst[1].instanceColor) t.inst[1].instanceColor.needsUpdate = true; }
  }
  // ---- sky and light
  buildSky() {
    this.skyU = { zen: { value: col(0) }, hor: { value: col(0) }, sun: { value: V3(0, 1, 0) }, sunC: { value: col(0xffffff) }, cc: { value: col(0xffffff) }, night: { value: 0 }, disc: { value: 1 }, ta: { value: null }, tb: { value: null }, va: { value: new THREE.Vector4() }, vb: { value: new THREE.Vector4() }, yaw: { value: new THREE.Vector2() }, mx: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, toneMapped: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sun,sunC,cc; uniform float night,disc,mx; uniform sampler2D ta,tb; uniform vec4 va,vb; uniform vec2 yaw;
      float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      // the upper half of a real sky; the sun stands in the middle of the picture. Stored as the square root of brightness / 4.
      vec3 pic(sampler2D t,vec4 v,vec3 r,float w,vec3 plain){ if(v.w<.5) return plain; vec3 c=textureLod(t,vec2(.5+(atan(r.x,-r.z)-w)/6.28318,clamp(asin(r.y)/1.5708,.002,.998)),0.).rgb; return mix(hor,c*c*4.*v.rgb,smoothstep(-.005,.05,r.y)); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(y,.46)); vec3 r=normalize(vec3(v.x,y,v.z)); c=mix(pic(ta,va,r,yaw.x,c),pic(tb,vb,r,yaw.y,c),mx);
        float s=max(dot(v,normalize(sun)),0.); c+=sunC*disc*(pow(s,90.)*.2+smoothstep(.99985,.99995,s)*24.);
        if(night>.3&&v.y>.05){ vec2 g=v.xz/v.y*160.; float st=step(.9992,h(floor(g)+.5)); vec2 gf=fract(g)-.5; c+=st*vec3(.1)*smoothstep(.45,.1,length(gf))*smoothstep(.1,.5,v.y)*night; }
        gl_FragColor=vec4(c,1.); }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky); this.around = new Surround(this.r); this.scene.environment = this.around.out.texture;
  }
  // A plain sky over grey ground, as light for the photographs that become the real surroundings (reflect.js).
  skyFor(look) {
    const key = this.country + look; if (this.envMaps[key]) return this.envMaps[key]; const p = this.look1(look), u = this.skyU, keep = {}; for (const k in u) keep[k] = u[k].value?.isTexture || !u[k].value?.clone ? u[k].value : u[k].value.clone(); this.skyParams(p); u.disc.value = 0;
    const s = new THREE.Scene(); s.add(this.sky.clone()); s.children[0].position.set(0, 0, 0); const gr = new THREE.Mesh(new THREE.CircleGeometry(90, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.night ? 0x060607 : look === 'dusk' ? 0x4a4038 : 0x5f615b })); gr.position.y = -2; s.add(gr); this.envMaps[key] = this.around.pm.fromScene(s, 0.012, 0.1, 200).texture; for (const k in u) if (u[k].value?.copy && !u[k].value.isTexture) u[k].value.copy(keep[k]); else u[k].value = keep[k]; return this.envMaps[key];
  }
  // the photographs: nothing that moves, and no sun disc, because the sun is a light of its own
  shoot(all) {
    const S = this.around, x = 0, f = this.root.userData, d0 = this.skyU.disc.value, at = this.sky.position.clone(), sc = this.scene; this.skyU.disc.value = 0.08 * d0;
    const draw = (cam, rt, i) => { const z = S.eye.position.z; this.line(-z); if (!i) { this.growNear(this.grove, f.P * (f.twin || 1), z); f.sync?.(this, this.S, z); this.sky.position.copy(S.eye.position); this.lightAt(z); this.r.shadowMap.needsUpdate = true; } this.draw(cam, rt, 3, i); };
    if (all) S.all(this.here, x, draw); else S.refresh(this.here, x, draw); this.skyU.disc.value = d0; this.sky.position.copy(at); this.growNear(this.grove, f.P * (f.twin || 1), -this.here); f.sync?.(this, this.S, -this.here); this.line(this.here); this.lightAt(-this.here);
  }
  lightAt(z) { const d = (this.sunNow ??= V3()), w = this.P.sun, c = Math.cos(this.course), k = Math.sin(this.course); d.set(c * w.x + k * w.z, w.y, c * w.z - k * w.x); this.sky.rotation.y = this.course; // sky, sun and hills keep their place while the road turns
    this.sun.target.position.set(0, 0, z - 32); this.sun.position.set(d.x * 190, d.y * 190, z - 32 + d.z * 190); }
  skyParams(p) { const u = this.skyU; for (const k of COL) u[k].value.copy(p[k]); u.sun.value.copy(p.sun); u.night.value = p.night; u.disc.value = p.disc; const T0 = (q) => (q.t?.isTexture ? q.t : this.tx[q.t] || this.tx.sky_day); u.ta.value = T0(p.pa); u.tb.value = T0(p.pb); u.va.value.copy(p.pa.v); u.vb.value.copy(p.pb.v); u.yaw.value.set(p.pa.yaw, p.pb.yaw); u.mx.value = p.mix; }
  buildLights() {
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.near = 1; c.far = 340; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05; this.scene.add(this.sun, this.sun.target); this.town = new THREE.HemisphereLight(0xffd9ae, 0x8a7a68, 0); this.scene.add(this.town); this.scene.fog = new THREE.FogExp2(0xffffff, 0.001); this.scene.userData.fx = this.fx; /* props.js reads the wet-road reflection from here */
    this.heads = [-0.62, 0.62].map((x) => { const s = new THREE.SpotLight(0xfff0dc, 0, 170, 0.62, 0.9, 1.1); s.position.set(x, 0.72, -2.3); s.target.position.set(x * 1.4 + 0.5, -0.35, -36); return s; });
    this.headG = new THREE.Group(); for (const s of this.heads) this.headG.add(s, s.target); this.scene.add(this.headG); // apart from the car body: hiding a light would recompile every material
  }
  // ---- surfaces
  surface(o, name, uv, k = 1) { const c = this.tx[name].clone(), n = this.tx[name + '_n'].clone(); c.repeat.setScalar(uv); n.repeat.setScalar(uv); c.needsUpdate = n.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(k, k), roughness: 0.95, ...o }); }
  // House fronts. The picture's alpha marks glass, which mirrors the street. Vertex colour: paint, and in alpha how many
  // lights are on. At night the street lamps reach the lower floors.
  facade(m, bays = 0) { // bays: rooms across the picture (4 floors high); 0 for shops
    m.onBeforeCompile = (s) => { s.uniforms.uTown = this.fx.uTown; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uTown; float gPane=0.;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); gPane=1.-tx.a; diffuseColor.rgb*=tx.rgb;').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),gPane); diffuseColor.a=1.;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.07,smoothstep(.3,.8,gPane));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor.a; ' + (bays ? `{ vec2 g=vMapUv*vec2(${bays}.,4.), c=floor(g), f=fract(g); vec3 h=fract(sin(vec3(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1)),dot(c,vec2(73.1,52.2)))+floor(vColor.a*64.+.5))*43758.5); float e=dot(emissive,vec3(.333));
        vec3 t=h.x<.55?vec3(1.,.66,.33):h.x<.8?vec3(1.,.84,.6):vec3(.8,.93,1.); float drawn=step(.5,h.z), lamp=exp(-dot((f-vec2(.5,.66))*vec2(1.5,2.),(f-vec2(.5,.66))*vec2(1.5,2.))*3.);
        totalEmissiveRadiance=pow(dot(texture2D(emissiveMap,vMapUv).rgb,vec3(.333)),1.6)*e*(.55+.45*vColor.a)*t*(h.y<.12?.04:.4+1.4*h.y*h.y)*mix(.35+1.1*lamp,.62+.2*sin(f.x*95.)*sin(f.x*23.),drawn); }` : '') + ` totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*uTown*exp(-max(0.,vAt.y-2.)*.1);`); }; m.customProgramCacheKey = () => 'facade' + bays; return m;
  }
  // Far hills: gullies and woods show faintly through the haze instead of one flat colour.
  ridges(m) { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHill;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vHill=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vHill; float hq(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); } float hw(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
    { float a=atan(vHill.x,vHill.z)*2400., h=max(vHill.y,0.); float g=hw(vec2(a/46.+hw(vec2(a/120.,h/70.))*2.2,h/150.))*.6+hw(vec2(a/17.+h/40.,h/48.))*.4; diffuseColor.rgb*=1.+(g-.5)*.34*smoothstep(0.,60.,h); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.12,smoothstep(70.,0.,h)); }`); }; m.customProgramCacheKey = () => 'ridges'; return m; }
  pale(uv, k = 1.75) { const q = this.surface({}, 'concrete', uv, 0.7); q.color.setRGB(k, k * 1.03, k * 1.09); return q; } // weathered plaster: the concrete picture, washed out
  still(m) { if (Object.values(M).includes(m)) m = m.clone(); (m.defines ??= {}).NOBEND = ''; m.needsUpdate = true; return m; } // never bent with the road: the car around the driver, far hills
  pin(g, x, z, half) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([x, z, half], i * 3); g.setAttribute('pin', new THREE.BufferAttribute(a, 3)); return g; } // turn as one stiff piece about x, z; half = half its length along the road (at least 0.1). All parts merged into one mesh need it
  paint(g, c, lit = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([c[0], c[1], c[2], lit], i * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; }
  dull(m) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= .3; reflectedLight.indirectSpecular *= .15;'); }; m.customProgramCacheKey = () => 'dull'; return m; } // grass has no sheen when seen from low down
  // Farmland: long plots side by side, each with its own crop, sown in rows, with a trodden path between them. wild: only patchy meadow.
  land(m, wild) {
    m.defines = { ...(m.defines || {}), ROAD_FX: 1 }; m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRaw; varying vec3 vBent;
        float lh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
        float ln(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q=vec2(vRaw.x,mod(vRaw.z,2400.)); float gy=dot(diffuseColor.rgb,vec3(.3,.6,.1))/.085, a=ln(q*.035)*.6+ln(q*.13)*.4, b=ln(q*vec2(.9,.7)), far=length(vViewPosition);
          vec3 meadow=mix(vec3(.105,.135,.036),vec3(.215,.205,.075),smoothstep(.3,.75,a))*(.8+.4*b); meadow=mix(meadow,vec3(.225,.18,.115),smoothstep(.72,.86,ln(q*.21+5.))*.5);
          ${wild ? 'vec3 g=meadow;' : `float side=sign(q.x), dx=abs(q.x+1.75)-17.; vec2 w=vec2(46.,30.), c=vec2(floor(dx/w.x),0.); c.y=floor(q.y/w.y+lh(vec2(c.x,side))*.9); vec2 f=vec2(fract(dx/w.x),fract(q.y/w.y+lh(vec2(c.x,side))*.9)); float k=lh(c+side*31.+11.);
          float along=lh(c+4.)<.6?q.x:q.y, sp=k<.3?.34:k<.62?.95:k<.8?.28:1.35, rw=abs(fract(along/sp)-.5)*2., px=max(fwidth(along)/sp,.001), ro=mix(smoothstep(.25,.75,rw),.5,smoothstep(.25,.9,px));
          vec3 leaf=k<.3?vec3(.115,.20,.045):k<.62?vec3(.075,.135,.035):k<.8?vec3(.36,.29,.115):vec3(.10,.165,.05), soil=k<.3?vec3(.10,.125,.05):vec3(.205,.155,.10); float full=k<.3?.86:k<.62?.72:k<.8?.95:k<.92?.5:.1;
          vec3 crop=mix(soil,leaf,clamp(ro*1.25*full+full*.35,0.,1.))*(.78+.3*a+.2*b); float bank=max(smoothstep(.985,.995,abs(f.x-.5)*2.),smoothstep(.965,.985,abs(f.y-.5)*2.)); crop=mix(crop,meadow*1.1,bank);
          vec3 g=mix(meadow,crop,smoothstep(-1.,1.5,dx+b));`}
          diffuseColor.rgb=g*mix(gy,1.,smoothstep(25.,160.,far))*vColor.rgb; }`).replace('#include <color_fragment>', '')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= .3; reflectedLight.indirectSpecular *= .15;');
    }; m.customProgramCacheKey = () => 'land' + !!wild; return m;
  }
  roadFx(m, lanes, w, patch = 0.975, edge = [-99, 99]) { // tyre-polished tracks, large-scale stains, and a water film that mirrors the scene
    m.defines = { ...(m.defines || {}), ROAD_FX: 1 }; m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.fx); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRaw; varying vec3 vBent; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; float gPud=0.,gTar=0.;
        float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 rp=vec2(vRaw.x,mod(vRaw.z,2100.)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4, far=distance(vBent,cameraPosition); diffuseColor.rgb*=(.9+.2*big)*(.95+.1*vn(rp*vec2(7.,.035)+40.))*(1.+.4*smoothstep(12.,140.,far));
        float lx=abs(fract((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5)-.5)*${w.toFixed(2)}; float tr=exp(-pow((lx-.8)/.34,2.)); diffuseColor.rgb*=1.-.1*tr-.13*exp(-lx*lx*7.)*(.5+vn(rp*vec2(.4,.02)));
        float seam=smoothstep(.016,.004,abs(lx-${(w / 2).toFixed(2)}+.14+.02*vn(rp*vec2(0.,.6)))); diffuseColor.rgb*=1.-.3*seam*smoothstep(90.,30.,far);
        float cr=abs(vn(rp*vec2(.55,.16)+3.)-.5); float crk=smoothstep(.009,.002,cr)*step(.84,vn(rp*.05+9.)); diffuseColor.rgb*=1.-.3*crk;
        { vec2 pc=vec2(floor((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5),floor(rp.y/19.)); float q=hh(pc+3.7); if(q>${patch}){ vec2 pq=vec2(lx/${w.toFixed(2)}*2.,abs(fract(rp.y/19.)-.5)*2.); float pe=smoothstep(.93,.925,pq.x)*smoothstep(.3+q*.4,.297+q*.4,pq.y); diffuseColor.rgb*=1.-.17*pe; } } // a mended stretch of one lane now and then
        { // cracks sealed with tar: across the road every 15 to 40 m, and here and there along the seam between lanes
          float id=floor(rp.y/21.), h1=hh(vec2(id,4.3)), h2=hh(vec2(id,9.1)), zz=fract(rp.y/21.)*21.-3.-h1*15.+(vn(vec2(rp.x*.9,id*7.))-.5)*1.1+(vn(vec2(rp.x*4.,id))-.5)*.16; float on=step(.45,h2)*step(rp.x,mix(-1.,12.,hh(vec2(id,2.2))))*step(-mix(2.,30.,h1),rp.x);
          float tz=max(fwidth(zz),.004), tar=on*smoothstep(.034+tz,.034-tz*.3,abs(zz))*min(1.,.07/tz); float sx=lx-${(w / 2).toFixed(2)}+.10+.05*vn(vec2(rp.y*.8,3.)), tx=max(fwidth(sx),.004); tar=max(tar,smoothstep(.022+tx,.022-tx*.3,abs(sx))*step(.62,vn(vec2(rp.y*.021,floor(rp.x/${w.toFixed(2)}))))*min(1.,.04/tx)); gTar=tar;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),tar*.72);
          vec2 kc=vec2(floor((vRaw.x-(${lanes.toFixed(2)}))/${w.toFixed(2)}+.5),floor(rp.y/57.)); float kh=hh(kc+17.3), kz=fract(rp.y/57.)*57.; float sk=step(.74,kh)*smoothstep(6.,9.,kz)*smoothstep(12.+kh*30.,10.+kh*22.,kz); float kd=(vRaw.x-(${lanes.toFixed(2)})-kc.x*${w.toFixed(2)})-(kz-6.)*(kh-.87)*.10; diffuseColor.rgb*=1.-.34*sk*(smoothstep(.13,.07,abs(kd-.74))+smoothstep(.13,.07,abs(kd+.74)))*(.6+.4*vn(rp*vec2(30.,.7))); // where somebody braked hard
          float de=min(vRaw.x-(${edge[0].toFixed(2)}),${edge[1].toFixed(2)}-vRaw.x); float dust=smoothstep(1.1,.0,de+.5*vn(rp*vec2(1.3,.35))-.15)*(.45+.55*vn(rp*vec2(.8,2.1))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.14),dust*.55); // grit along the edges
        }
        gPud=uWet*smoothstep(.42,.74,vn(rp*vec2(.5,.13)+21.)*.62+vn(rp*vec2(2.1,.6))*.2+tr*.24); diffuseColor.rgb*=mix(1.,.42,uWet);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor-.12*tr-.2*gTar, mix(.42,.07,gPud), min(1.,uWet*1.2));')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35+smoothstep(6.,45.,length(vViewPosition))*.9,0.,.97)));')
        .replace('#include <opaque_fragment>', `if(uWet*uReflOn>.02){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5; vec2 jig=(normal.xy)*.02*(1.-gPud)+ (vn(rp*9.+vec2(0.,uTime*7.))-.5)*.006*gPud; vec3 vd=normalize(cameraPosition-vBent); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec3 rf=vec3(0.); float lod=mix(4.2,1.2,gPud); for(int i=-4;i<=4;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.017*(1.4-gPud)),.002,.998),lod).rgb*(.111); outgoingLight=mix(outgoingLight,rf,clamp(fr*uWet*(.42+.58*gPud),0.,.92)); }\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'road' + lanes + w + patch + edge; return m;
  }
  buildMaterials() {
    const S = (o) => new THREE.MeshStandardMaterial(o), A = (o) => S({ ...o, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.m = { hwy: this.roadFx(this.surface({ color: 0xcfd2d8 }, 'asphalt', 1.35, 0.9), 0, 3.75, 0.975, [-7.6, 8.9]), city: this.roadFx(this.surface({ color: 0xc4c8ce }, 'asphalt', 1.35, 0.9), 0, 3.3, 0.93, [-14, 4.1]), rural: this.roadFx(this.surface({ color: 0xe6e8ec }, 'asphalt', 1.35, 1), 0, 3.5, 0.975, [-6.4, 2.95]),
      white: A({ map: T.paint([225, 226, 222], 0.3), roughness: 0.55 }), yellow: A({ map: T.paint([214, 158, 38], 0.3), roughness: 0.55 }), grass: this.land(this.surface({ color: 0xffffff, vertexColors: true }, 'grass', 1.6, 0.8), true), field: this.land(this.surface({ color: 0xffffff, vertexColors: true }, 'grass', 1.4, 0.8)), dirt: this.dull(this.surface({ color: 0xd6cdbd }, 'dirt', 1.9)), pave: this.surface({ color: 0xc8c6c2 }, 'pave', 0.75), curb: this.surface({ color: 0xbab8b2 }, 'concrete', 1), concrete: this.surface({ color: 0xd8d6d0 }, 'concrete', 0.6),
      rail: S({ color: 0xb2b8bb, metalness: 0.75, roughness: 0.38, side: THREE.DoubleSide }), post: S({ color: 0x84898c, metalness: 0.5, roughness: 0.55 }), dark: S({ color: 0x33373a, roughness: 0.6, metalness: 0.3 }), lamp: S({ color: 0xf2f2ee, emissive: 0xffd9a0, emissiveIntensity: 0 }), green: S({ color: 0x0c5a36, emissive: 0x23ff90, emissiveIntensity: 5 }), off: S({ color: 0x14100f, roughness: 0.5 }), wall: this.surface({ color: 0xe6e0d2 }, 'concrete', 0.3), roof: S({ color: 0x7d4a3a, roughness: 0.9 }), window: S({ color: 0x11161a, roughness: 0.08 }),
      pool: new THREE.MeshBasicMaterial({ map: T.glow(), color: 0xffd3a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      halo: new THREE.PointsMaterial({ color: col(0xffd7a8).multiplyScalar(1.6), size: 2.6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }) };
    this.m.halo.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', '{ float d = min(length(gl_PointCoord - .5) * 2., 1.), k = 1. - d * d; diffuseColor.a *= k * k * k * (.12 + .88 * exp(-d * d * 14.)); }').replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * .5);\n#endif'); }; // dies away to nothing before its rim; haze dims it instead of tinting the whole disc
    this.m.tuft = this.leafy(S({ map: T.tuft(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 }), 0.4); this.m.tuft.defines = { HIDE_FAR: '95.0' };
    for (const k of ['white', 'yellow']) (this.m[k].defines ??= {}).RETRO = ''; const X = this.tx, front = (k, n) => this.facade(S({ map: X[k], emissiveMap: X[k + '_n'], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.88, vertexColors: true }), n); this.fac = FRONTS.map((k) => front(k, k === 'f_office' ? 12 : 4)); this.shop = [front('shop')];
    this.ground = new Set([this.m.hwy, this.m.city, this.m.rural, this.m.white, this.m.yellow, this.m.grass, this.m.field, this.m.dirt, this.m.pave, this.m.curb]); // arrows and the strip for the blind join when the town is built
  }
  mesh(g, geo, mat, cast = false, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; m.frustumCulled = false; if (this.ground.has(mat)) m.layers.set(GROUND); g.add(m); return m; }
  small(m) { m.layers.set(SMALL); return m; }
  tufts(g, P, n, xs) { // xs: list of [x0, x1, share]
    const q = [0, 1].map((i) => new THREE.PlaneGeometry(1.5, 0.75).translate(0, 0.33, 0).rotateY(i * Math.PI / 2 + 0.4)), geo = mergeG(q), nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); const im = new THREE.InstancedMesh(geo, this.m.tuft, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0; for (const [x0, x1, s] of xs) for (let k = 0; k < Math.floor(n * s) && i < n; k++, i++) { const x = T.rr(x0, x1); o.position.set(x, x > 9 || x < -26 ? 0.0 : 0, T.rr(-P / 2, P / 2)); o.rotation.y = T.rr(0, 6); o.scale.set(T.rr(0.7, 1.4), T.rr(0.35, 1.05), T.rr(0.7, 1.4)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(T.rr(0.5, 0.95), T.rr(0.62, 0.88), T.rr(0.5, 0.85))); } im.count = i; im.frustumCulled = false; im.receiveShadow = true; g.add(this.small(im));
  }
  terrain(g, P, x0, x1, mat, amp, base = -0.4, dir = 1, shade = 0) { // shade: how dark the ground gets under the trees, from 6 m off the road
    const nx = 30, nz = 28, geo = new THREE.PlaneGeometry(1, P, nx, nz).rotateX(-Math.PI / 2), p = geo.attributes.position, u = geo.attributes.uv, k = (Math.PI * 2) / P; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, z = p.getZ(i), d = Math.abs(x1 - x0) * t * t, x = x0 + dir * d; p.setXYZ(i, x, base + this.hill(d, x, z * k, amp), z); u.setXY(i, x / 4, z / 4); } if (dir < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } geo.computeVertexNormals(); { const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const d = Math.abs(p.getX(i) - x0), z = p.getZ(i) * k; c.fill(1 - shade * Math.min(1, Math.max(0, (d - 5) / 6)) * Math.min(1, Math.max(0.2, (110 - d) / 50)) + 0.1 * Math.sin(z * 3 + d * 0.09) * Math.sin(z * 7 - d * 0.05), i * 3, i * 3 + 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); } this.mesh(g, geo, mat);
  }
  hill(d, x, zk, amp) { return amp * (1 - Math.exp(-d / 60)) * (0.7 + 0.5 * Math.sin(zk + x * 0.021) + 0.35 * Math.sin(zk * 2 + x * 0.045)); }
  dashes(P, x, len, gap, w) { const l = []; for (let z = -P / 2; z < P / 2 - 0.1; z += len + gap) l.push(strip(x - w / 2, x + w / 2, len, 0.012, 1, len).translate(0, 0, z + len / 2 + gap / 2)); return l; }
  rail(g, P, x, side) {
    const sh = [[0, 0.52], [0.02, 0.535], [0.07, 0.56], [0.08, 0.59], [0.07, 0.62], [0.02, 0.655], [0, 0.69], [0.02, 0.725], [0.07, 0.76], [0.08, 0.79], [0.07, 0.82], [0.02, 0.845], [0, 0.86]], K = sh.length, n = P / 10, pos = [], idx = []; for (let j = 0; j <= n; j++) for (const [dx, y] of sh) pos.push(x - side * dx, y, -P / 2 + j * 10); for (let j = 0; j < n; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i; idx.push(a, a + 1, a + K, a + 1, a + K + 1, a + K); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); this.mesh(g, q, this.m.rail, true);
    const l = [], j = []; for (let z = -P / 2 + 2; z < P / 2; z += 4) { l.push(box(0.12, 0.9, 0.14, x + side * 0.15, 0.4, z), box(0.12, 0.2, 0.2, x + side * 0.07, 0.69, z)); j.push(box(0.012, 0.3, 0.012, x - side * 0.082, 0.69, z + 1.95)); } this.mesh(g, mergeG(l), this.m.post, true); this.small(this.mesh(g, mergeG(j), this.m.dark));
  }
  // ---- places
  buildEnv(env) {
    const P = env === 'hwy' ? 420 : 240, back = env === 'hwy' ? 1 : 2, N = env === 'hwy' ? 4 : 6, // back: tiles kept behind the car for the mirrors
      root = new THREE.Group(), tile = new THREE.Group(), m = this.m, rr = T.rr, k = (Math.PI * 2) / P;
    if (env === 'hwy') {
      this.mesh(tile, strip(-8.2, 9.0, P, 0, 4, 6), m.hwy); this.mesh(tile, strip(-26.6, -9.3, P, 0), m.hwy); this.mesh(tile, strip(-10.3, -7.1, P, 0.06), m.dirt);
      const w = [strip(-5.79, -5.63, P, 0.012, 1), strip(5.63, 5.79, P, 0.012, 1), strip(-11.9, -11.74, P, 0.012, 1), strip(-23.3, -23.14, P, 0.012, 1)]; for (const x of [-1.875, 1.875, -15.6, -19.35]) w.push(...this.dashes(P, x, 6, 9, 0.15)); this.mesh(tile, mergeG(w), m.white);
      this.rail(tile, P, 9.15, 1); this.rail(tile, P, -7.0, -1); this.rail(tile, P, -10.4, 1); this.rail(tile, P, -26.8, -1); this.terrain(tile, P, 9.0, 330, m.grass, 9, -0.12, 1, 0.55); this.terrain(tile, P, -26.6, -330, m.grass, 9, -0.12, -1, 0.55); this.tufts(tile, P, 3000, [[9.5, 17, 0.62], [-10, -7.4, 0.3], [-31, -27.2, 0.08]]);
      const y = (x, z) => (x > 0 ? this.hill(x - 9, x, z * k, 9) : this.hill(-26.6 - x, x, z * k, 9)) - 0.25, hedge = [], L = { oak: [], ash: [], pine: [], bush: [], bush2: [] }; for (let z = -P / 2; z < P / 2; z += 2.1) hedge.push([-8.7 + rr(-0.12, 0.12), z, rr(1.25, 1.6), rr(0, 6), -0.12]); this.plant(tile, env, 'bush2', hedge);
      // a planted belt of trees along both sides, thick with a few gaps, bushes under its edge, loose trees behind
      const put = (s, d, z, kind, h) => { const x = s > 0 ? 9 + d : -26.6 - d; L[kind].push([x, z, h, rr(0, 6), y(x, z)]); }, thick = (s, z) => 0.62 + 0.5 * Math.sin(z * k * 2 + s) + 0.3 * Math.sin(z * k * 5 + s * 2.2), tree = () => { const q = T.rand(); return q < 0.46 ? 'oak' : q < 0.86 ? 'ash' : 'pine'; };
      for (const s of [1, -1]) { [6.8, 11, 15, 20, 26, 33, 42].forEach((d, i) => { for (let z = -P / 2; z < P / 2; z += i ? 5.2 : 7.5) { const zz = z + rr(-2, 2); if (T.rand() > thick(s, zz) + i * 0.05) continue; const q = tree(); put(s, d + rr(-1.4, 1.4), zz, q, (q === 'pine' ? rr(9, 14) : rr(7, 11.5)) * (i ? 1 : 0.85)); } }); for (let i = 0; i < 60; i++) put(s, 50 + 130 * T.rand(), rr(-P / 2, P / 2), tree(), rr(8, 14)); for (let i = 0; i < 95; i++) { const z = rr(-P / 2, P / 2); if (T.rand() < thick(s, z) + 0.15) put(s, rr(8, 14), z, i % 3 ? 'bush' : 'bush2', rr(1.4, 3.2)); } for (let i = 0; i < 26; i++) put(s, rr(3.5, 7), rr(-P / 2, P / 2), i % 3 ? 'bush2' : 'bush', rr(0.7, 1.5)); }
      for (const q in L) this.plant(tile, env, q, L[q]); pylon(this, tile, -74, P); { const far = houses(); for (const [x, z, flat] of [[96, -60, 0], [104, -38, 1], [92, -14, 0], [118, -50, 0], [-120, 80, 0], [-128, 104, 1], [-116, 128, 0]]) house(far, this, { x, z, y: y(x, z) + 0.3, flat }); raise(this, tile, far); }
      const refl = []; for (let z = -P / 2; z < P / 2; z += 20) refl.push(box(0.09, 0.09, 0.03, 9.05, 0.95, z), box(0.09, 0.09, 0.03, -6.9, 0.95, z)); this.small(this.mesh(tile, mergeG(refl), m.yellow));
    } else if (env === 'rural') {
      this.mesh(tile, strip(-6.5, 3.0, P, 0, 4, 6), m.rural); this.mesh(tile, mergeG([strip(1.62, 1.75, P, 0.012, 1), strip(-5.25, -5.12, P, 0.012, 1)]), m.white); this.mesh(tile, mergeG(this.dashes(P, -1.75, 4, 6, 0.14)), m.yellow); this.mesh(tile, strip(2.9, 6.6, P, -0.02, 4), m.dirt); this.mesh(tile, strip(-10.1, -6.4, P, -0.02, 4), m.dirt); this.terrain(tile, P, 5.6, 330, m.field, 3, -0.05); this.terrain(tile, P, -9.2, -330, m.field, 3, -0.05, -1); this.tufts(tile, P, 2600, [[3.5, 10, 0.55], [-14, -7, 0.45]]);
      const y = (x, z) => (x > 0 ? this.hill(Math.max(0, x - 5.6), x, z * k, 3) : this.hill(Math.max(0, -9.2 - x), x, z * k, 3)) - 0.12, L = { aspen: [], oak: [], bush: [], bush2: [], ash: [] }; for (let z = -P / 2 + 3; z < P / 2; z += 8.5) for (const x of [7.6, -11.2]) if (T.rand() > 0.1) { const zz = z + rr(-1.2, 1.2), xx = x + rr(-0.3, 0.3); L.aspen.push([xx, zz, rr(9, 13), rr(0, 6), y(xx, zz)]); } for (let i = 0; i < 60; i++) { const x = i % 2 ? rr(6, 12) : rr(-16, -9.5), z = rr(-P / 2, P / 2); L[i % 3 ? 'bush2' : 'bush'].push([x, z, rr(0.7, 1.7), rr(0, 6), y(x, z)]); } for (let i = 0; i < 46; i++) { const x = (i % 2 ? 1 : -1) * rr(48, 190), z = rr(-P / 2, P / 2); L[i % 3 ? 'oak' : 'ash'].push([x, z, rr(7, 12), rr(0, 6), y(x, z)]); } for (const q in L) this.plant(tile, env, q, L[q]);
      const pl = [], wr = []; for (let z = -P / 2 + 20; z < P / 2; z += 48) pl.push(new THREE.CylinderGeometry(0.11, 0.17, 9, 12).translate(9.9, 4.5, z), box(1.7, 0.1, 0.1, 9.9, 8.4, z)); for (const x of [9.2, 9.9, 10.6]) wr.push(new THREE.BoxGeometry(0.02, 0.02, P, 1, 1, 24).translate(x, 8.5, 0)); this.mesh(tile, mergeG(pl), m.concrete, true); this.mesh(tile, mergeG(wr), m.dark);
      const vill = houses(), gy = (x, z) => y(x, z) + 0.12; for (const [x, z, len, flat] of [[23.5, -88, 14.4, 0], [24.5, -66, 14.4, 1], [23, -46, 7.2, 0], [25, -26, 14.4, 0], [42, -76, 14.4, 0], [45, -40, 14.4, 1], [-29, 28, 14.4, 0], [-28, 50, 14.4, 1], [-30, 72, 7.2, 0], [-28.5, 90, 14.4, 0], [-48, 40, 14.4, 1], [-110, -60, 14.4, 0], [-118, -38, 14.4, 0], [104, 60, 14.4, 1], [112, 84, 14.4, 0]]) house(vill, this, { x, z, y: gy(x, z) + 0.25, len, flat }); raise(this, tile, vill);
      maize(this, tile, [[13.5, 1, 6, 66], [-18.5, -1, -96, -10]], gy);
    } else this.buildCity(tile, P);
    root.userData = { P, N, back, side: 1, hall: env === 'hwy' ? [15, 31, 9] : env === 'rural' ? [8.5, 12, 11] : [11.5, 21.4, 34],  tiles: [], text: [], shops: new Set() }; for (let i = 0; i < N; i++) { const c = i ? tile.clone() : tile; root.add(c); root.userData.tiles.push(c); }
    if (env !== 'city') { const pos = [], idx = [], nn = 220; for (let i = 0; i <= nn; i++) { const a = (i / nn) * Math.PI * 2, R = 2300, h = 90 + 70 * Math.sin(a * 5 + 1) + 55 * Math.sin(a * 11) + 24 * Math.sin(a * 23 + 2) + 12 * Math.sin(a * 47) + 6 * Math.sin(a * 101); pos.push(Math.sin(a) * R, -30, Math.cos(a) * R, Math.sin(a) * R * 1.12, Math.max(18, h) * (env === 'rural' ? 0.8 : 1.1), Math.cos(a) * R * 1.12); } for (let i = 0; i < nn; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.hillM ??= this.ridges(this.still(new THREE.MeshBasicMaterial({ color: 0x88a0ac, side: THREE.DoubleSide, fog: false }))); const h = new THREE.Mesh(g, this.hillM); h.frustumCulled = false; h.renderOrder = -5; root.add(h); root.userData.hills = h; }
    if (env === 'city') { // roofs of the town beyond, seen through the gaps where a street turns
      const pos = [], put = (a, da, R, h) => { const c = [Math.sin(a) * R, Math.cos(a) * R], d = [Math.sin(a + da) * R, Math.cos(a + da) * R]; pos.push(c[0], -20, c[1], d[0], -20, d[1], d[0], h, d[1], c[0], -20, c[1], d[0], h, d[1], c[0], h, c[1]); };
      for (const [R, lo, hi] of [[1500, 40, 190], [1100, 22, 95]]) for (let a = 0; a < 6.283; ) { const w = rr(0.018, 0.05); put(a, w, R, T.rand() < 0.2 ? rr(hi * 0.6, hi) : rr(lo, hi * 0.6)); a += w; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.townM ??= this.still(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false })); const h = new THREE.Mesh(g, this.townM); h.frustumCulled = false; h.renderOrder = -5; root.add(h); root.userData.hills = h; }
    root.userData.bends = this.bendSigns(root, env); root.userData.marks = env === 'hwy' ? this.gantries(root) : env === 'rural' ? this.ruralSigns(root) : []; 
    root.traverse((q) => { if (q.userData.text) root.userData.text.push(q); if (this.shop.includes(q.material)) root.userData.shops.add(q.geometry); }); for (const t of root.userData.tiles) t.userData.cast = t.children.filter((q) => q.castShadow); return root;
  }
  // Left-hand traffic: the place is reflected as a whole, then whatever carries writing is reflected once more so it reads normally.
  setSide(side) {
    this.side = side; const sd = (this.sd = side === 'L' ? -1 : 1); this.carG.scale.x = this.headG.scale.x = this.postU.sd.value = this.cabin.U.sd.value = STREET.y = sd; for (const m of this.mir) m.mat.uniforms.sd.value = sd; for (const k in this.trees) for (const q of this.trees[k].inst) q.scale.x = sd;
    for (const k in this.envs) { const u = this.envs[k].userData; if (u.side === sd) continue; u.side = this.envs[k].scale.x = sd; for (const q of u.text) q.scale.x = sd; for (const g of u.shops) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); a.needsUpdate = true; } }
  }
  // Warning signs before sharp bends and the row of arrows on their outer side.
  bendSigns(root, env, country = 'cn', o = {}) { // o: { warn, arrow: textures, x: [right, left] edge of the verge, from: radius below which a bend is signed }
    if (env === 'city') return null; const x = o.x || (env === 'hwy' ? [10.3, -7.9] : [4.7, -8.3]), from = o.from || (env === 'hwy' ? 960 : 175), step = env === 'hwy' ? 32 : 9, m = this.m, D = ROAD.bends(env, country);
    const warnT = o.warn || T.canvasTex(256, 256, (g) => { const tri = (k, c) => { g.fillStyle = c; g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 26 * k; g.beginPath(); g.moveTo(128, 128 - 92 * k); g.lineTo(128 + 98 * k, 128 + 78 * k); g.lineTo(128 - 98 * k, 128 + 78 * k); g.closePath(); g.fill(); g.stroke(); }; tri(1, '#111'); tri(0.84, '#f2b90f'); g.strokeStyle = '#111'; g.lineWidth = 17; g.lineCap = 'butt'; g.beginPath(); g.moveTo(108, 192); g.lineTo(108, 150); g.quadraticCurveTo(108, 122, 140, 112); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(170, 98); g.lineTo(132, 88); g.lineTo(146, 134); g.fill(); });
    const arrowT = o.arrow || T.canvasTex(128, 192, (g) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#1550a8'; g.fillRect(6, 6, 116, 180); g.fillStyle = '#f4f6f8'; g.beginPath(); g.moveTo(22, 26); g.lineTo(62, 26); g.lineTo(108, 96); g.lineTo(62, 166); g.lineTo(22, 166); g.lineTo(68, 96); g.fill(); });
    const face = (t, w, h, y, cut) => { const g = new THREE.PlaneGeometry(w, h).translate(0, y, 0.04), q = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.5, alphaTest: cut ? 0.5 : 0 }); const k = g.clone(), u = k.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); return [[g, q], [k, q]]; }, post = (h, w, b) => mergeG([new THREE.CylinderGeometry(0.035, 0.035, h, 8).translate(0, h / 2, 0), ...(b ? [box(w, b[1] - b[0], 0.02, 0, (b[0] + b[1]) / 2, 0.02)] : [])]);
    const set = (list, n) => list.map(([g, q]) => { const i = new THREE.InstancedMesh(g, q, n); i.count = 0; i.frustumCulled = false; i.receiveShadow = true; root.add(i); return i; });
    const big = env === 'hwy' ? 1.5 : 1, W = set([[post(2.9 * big, 0), m.post], ...face(warnT, 1.05 * big, 1.05 * big, 2.5 * big, true)], 8), A = set([[post(1.55 * big, 0.6 * big, [0.62 * big, 1.5 * big]), m.post], ...face(arrowT, 0.6 * big, 0.88 * big, 1.06 * big)], 60);
    const w = [], a = []; for (const b of D) if (b.r < from) { w.push([b.s - (env === 'hwy' ? 220 : 65), x[0], b.dir]); for (let s = b.s + b.ease * 0.4; s < b.end + 4; s += step) a.push([s, b.dir > 0 ? x[1] : x[0], b.dir]); }
    const hedge = {}; for (const h of ROAD.hedges(env, country)) { // thick growth on the inner side of sharp bends
      const x0 = h.side > 0 ? 7.1 : -10.6, d = h.side, add = (k, x, s, tall) => (hedge[k] ??= []).push([x, -s, tall, T.rr(0, 6), -0.15]);
      for (let s = h.from; s < h.to; s += 1.7) { add(T.rand() < 0.5 ? 'bush' : 'bush2', x0 + T.rr(-0.25, 0.35), s + T.rr(-0.4, 0.4), T.rr(2.3, 3.3)); if (T.rand() < 0.6) add('bush', x0 + d * T.rr(1.6, 3), s, T.rr(2.8, 4)); } for (let s = h.from + 3; s < h.to; s += T.rr(5, 9)) add(T.rand() < 0.5 ? 'oak' : 'ash', x0 + d * T.rr(3.5, 9), s, T.rr(6, 9.5)); }
    const grown = Object.entries(hedge).map(([k, l]) => { const t = this.trees[k], i = new THREE.InstancedMesh(t.cross, t.im, 420); t.lists[env + '*'] = l; i.count = 0; i.frustumCulled = false; i.userData.far = 1; i.setColorAt(0, new THREE.Color(1, 1, 1)); root.add(i); return [l, i]; });
    return { W, A, w, a, grown, at: null, mats: [W[1].material, A[1].material] };
  }
  placeSigns(u, s) { // those from 70 m behind to 420 m ahead
    if (u.at !== null && Math.abs(s - u.at) < 25) return; u.at = s; const o = (this.o3 ??= new THREE.Object3D()), L = ROAD.WRAP; o.rotation.set(0, 0, 0);
    for (const [l, i] of u.grown) { let n = 0; const c = (this.c3 ??= new THREE.Color()); for (const [x, tz, h, ry, y] of l) { const d = ((((-tz - s + 200) % L) + L) % L) - 200; if (d > 520 || n >= 420) continue; o.position.set(x, y, -(s + d)); o.rotation.y = ry; o.scale.setScalar(h); o.updateMatrix(); i.setMatrixAt(n, o.matrix); i.setColorAt(n++, this.tint(c, x, tz)); } i.count = n; i.visible = n > 0; i.instanceMatrix.needsUpdate = i.instanceColor.needsUpdate = true; } o.rotation.y = 0;
    for (const [list, set] of [[u.w, u.W], [u.a, u.A]]) { const n = [0, 0, 0], add = (i) => set[i].setMatrixAt(n[i]++, o.matrix); for (const [q, x, dir] of list) { const d = ((((q - s + 100) % L) + L) % L) - 100; if (d > 450 || n[0] >= set[0].instanceMatrix.count) continue; o.position.set(x, 0, -(s + d)); o.scale.setScalar(1); o.updateMatrix(); add(0); add(dir > 0 ? 1 : 2); } set.forEach((i, j) => { i.count = n[j]; i.visible = n[j] > 0; i.instanceMatrix.needsUpdate = true; }); }
  }
  gantries(root) {
    const out = [], m = this.m, S = (t, w, h) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.05 })); q.frustumCulled = false; q.userData.text = 1; return q; }, add = (every, off, fn) => { const g = new THREE.Group(); fn(g); root.add(g); out.push({ g, every, off }); };
    add(1400, 260, (g) => { const l = [box(0.35, 7.6, 0.35, 9.9, 3.8, 0), box(0.35, 7.6, 0.35, -7.9, 3.8, 0)]; for (const y of [6.1, 7.5]) for (const z of [-0.35, 0.35]) l.push(box(18, 0.11, 0.11, 1, y, z)); l.push(box(5.6, 2.8, 0.04, 5.4, 6.9, 0.46), box(5.6, 2.8, 0.04, -2.4, 6.9, 0.46)); // sign backs, seen in the mirrors
      for (let x = -7.9; x < 9.9; x += 1.1) l.push(box(0.06, 1.4, 0.06, x, 6.8, 0.35), new THREE.BoxGeometry(0.05, 1.75, 0.05).rotateZ(0.67).translate(x + 0.55, 6.8, 0.35)); this.mesh(g, mergeG(l), m.post, true); const a = S(T.guideSign([['滨江  临港', 0.08, 0.3, 120], ['24 km', 0.94, 0.3, 90, 'right'], ['出口 218B', 0.08, 0.7, 92], ['2 km', 0.94, 0.7, 90, 'right']]), 5.6, 2.8); a.position.set(5.4, 6.9, 0.5); g.add(a); const b = S(T.guideSign([['云岭  直行', 0.5, 0.36, 120, 'center'], ['↑', 0.5, 0.74, 130, 'center']]), 5.6, 2.8); b.position.set(-2.4, 6.9, 0.5); g.add(b); });
    add(1400, 960, (g) => { this.mesh(g, mergeG([box(70, 1.6, 9, -6, 7.0, 0), box(70, 0.35, 9.8, -6, 7.9, 0), box(70, 0.8, 0.2, -6, 8.5, 4.8), box(70, 0.8, 0.2, -6, 8.5, -4.8), ...[-8.7, 13.5, -31].flatMap((x) => [-2.6, 2.6].map((z) => new THREE.CylinderGeometry(0.65, 0.65, 6.3, 24).translate(x, 3.1, z))), ...[-8.7, 13.5, -31].map((x) => box(1.6, 0.7, 8, x, 6.0, 0))]), m.concrete, true); });
    add(700, 90, (g) => { this.mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 3.2, 12).translate(10.1, 1.6, 0), m.post, true); const s = S(T.limitSign(120), 1.2, 1.2); s.geometry = new THREE.CircleGeometry(0.62, 40); s.position.set(10.1, 3.2, 0.08); g.add(s); }); add(700, 500, (g) => { this.mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 3, 12).translate(10.3, 1.5, 0), m.post, true); const s = S(T.guideSign([['保持车距', 0.5, 0.52, 150, 'center']], 768, 320), 2.4, 1); s.position.set(10.3, 3, 0.08); g.add(s); });
    [[420, ['文明驾驶  平安到家', '系好安全带  保持车距  不要疲劳驾驶'], ['#1c6fb5', '#0d3f7c'], '#ffffff'], [1190, ['绿水青山  滨江人家', '生态文化旅游节  欢迎您'], ['#2c8a4b', '#0f5a3a'], '#fff7d6']].forEach(([off, t, bg, ink]) => add(1400, off, (g) => { const X = 23; this.mesh(g, mergeG([new THREE.CylinderGeometry(0.55, 0.7, 15, 20).translate(X, 7, 0), box(18, 0.5, 0.5, X, 12.6, 0), box(18, 0.5, 0.5, X, 17.6, 0), box(18, 5.9, 0.12, X, 15.2, -0.55), ...[-8, -4, 0, 4, 8].map((d) => box(0.3, 5.9, 0.9, X + d, 15.2, 0))]), m.post, true); const q = S(hoarding(t, bg, ink), 18, 6); q.position.set(X, 15.2, 0.56); g.add(q); }));
    add(1400, 640, (g) => { const l = [box(0.4, 7, 0.4, 10.1, 3.5, 0), box(0.4, 7, 0.4, -7.9, 3.5, 0)]; for (const z of [-0.6, 0.6]) for (const h of [6.4, 7.2]) l.push(box(18.2, 0.12, 0.12, 1.1, h, z)); for (let x = -7.4; x < 10; x += 1.5) l.push(box(0.06, 0.9, 0.06, x, 6.8, 0.6), box(0.06, 0.9, 0.06, x, 6.8, -0.6), box(0.06, 0.06, 1.2, x, 7.2, 0)); for (const x of [-3.75, 0, 3.75, 7.3]) l.push(box(0.5, 0.36, 0.2, x - 0.6, 6.1, 0.7), box(0.16, 0.16, 0.5, x + 0.5, 6.15, 0.8), box(0.3, 0.22, 0.3, x + 1, 6.12, -0.7)); this.mesh(g, mergeG(l), m.rail, true); }); return out;
  }
  ruralSigns(root) { const t70 = T.limitSign(70), g = new THREE.Group(); this.mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 2.8, 12).translate(4.6, 1.4, 0), this.m.post, true); const s = new THREE.Mesh(new THREE.CircleGeometry(0.4, 40), new THREE.MeshStandardMaterial({ map: t70, roughness: 0.5, emissiveMap: t70, emissive: 0xffffff, emissiveIntensity: 0.05 })); s.position.set(4.6, 2.6, 0.07); s.userData.text = 1; this.mesh(g, new THREE.CylinderGeometry(0.4, 0.4, 0.02, 32).rotateX(Math.PI / 2).translate(4.6, 2.6, 0.04), this.m.post); g.add(s); root.add(g); return [{ g, every: 600, off: 200 }]; }
  buildCity(tile, P) {
    const A2 = (o) => new THREE.MeshStandardMaterial(o);
    const m = this.m, rr = T.rr, H = P / 2, env = 'city'; this.mesh(tile, strip(-14, 4.1, P, 0, 4, 6), m.city); const cs = new THREE.PlaneGeometry(260, 16, 26, 2).rotateX(-Math.PI / 2).translate(-5, -0.004, 0); { const u = cs.attributes.uv, p = cs.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } this.mesh(tile, cs, this.surface({ color: 0x9d9ea0 }, 'asphalt', 1.35)); tile.children.at(-1).layers.set(GROUND);
    const seg = (x0, x1, y, uv) => [1, -1].map((s) => strip(x0, x1, H - 14, y, uv).translate(0, 0, s * (14 + (H - 14) / 2))), w = [], y = []; for (const x of [-1.65, -8.25]) for (const s of [1, -1]) for (let z = 15; z < H; z += 6) w.push(strip(x - 0.06, x + 0.06, z > 15 && z < 36 ? 6 : 2.4, 0.012, 1, 3).translate(0, 0, s * (z + 1.5))); w.push(...seg(1.6, 1.72, 0.012, 1), ...seg(-11.62, -11.5, 0.012, 1)); y.push(...seg(-5.12, -5.0, 0.012, 1), ...seg(-4.9, -4.78, 0.012, 1));
    for (const s of [1, -1]) for (let x = -13.4; x < 4; x += 0.95) w.push(strip(x, x + 0.45, 4, 0.012, 1, 4).translate(0, 0, s * 11)); for (const s of [1, -1]) for (let z = -6.8; z < 7; z += 0.95) w.push(new THREE.PlaneGeometry(4, 0.45).rotateX(-Math.PI / 2).translate(-5 + s * 12.2, 0.012, z)); w.push(strip(-4.8, 1.6, 0.35, 0.012, 1, 1).translate(0, 0, 14.6), strip(-11.5, -5.1, 0.35, 0.012, 1, 1).translate(0, 0, -14.6)); for (let z = 17; z < H - 4; z += 6.4) for (const s of [1, -1]) w.push(new THREE.PlaneGeometry(2.35, 0.1).rotateX(-Math.PI / 2).translate(2.9, 0.012, s * z), new THREE.PlaneGeometry(2.35, 0.1).rotateX(-Math.PI / 2).translate(-12.8, 0.012, s * z)); this.mesh(tile, mergeG(w), m.white); this.mesh(tile, mergeG(y), m.yellow);
    const hc = []; for (let i = 0; i < 8; i++) hc.push(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 28).translate([0.9, -2.6, -7, 0.6][i % 4], 0.006, rr(-H, H))); this.small(this.mesh(tile, mergeG(hc), m.dark));
    const cb = [], pv = []; for (const s of [1, -1]) { const len = H - 12, z = s * (12 + len / 2); cb.push(new THREE.BoxGeometry(0.16, 0.16, len, 1, 1, 24).translate(4.16, 0.08, z), new THREE.BoxGeometry(0.16, 0.16, len, 1, 1, 24).translate(-14.06, 0.08, z)); pv.push(strip(4.2, 11.5, len, 0.15, 2).translate(0, 0, z), strip(-21.4, -14.1, len, 0.15, 2).translate(0, 0, z), strip(4.1, 11.5, 4, 0.12, 2, 4).translate(0, 0, s * 10), strip(-21.4, -14, 4, 0.12, 2, 4).translate(0, 0, s * 10)); for (const [a, b] of [[11.5, 125], [-135, -21.4]]) pv.push(strip(a, b, 6, 0.12, 2, 3).translate(0, 0, s * 11)); } for (const g of cb) { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i) / 1.6, (p.getX(i) + p.getY(i)) / 1.6); } this.mesh(tile, mergeG(cb), m.curb); m.stuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }); this.small(this.mesh(tile, pavement(P), m.stuff, true)); m.tact ??= A2({ map: tactile(), roughness: 0.9 }); { const l = []; for (const s of [1, -1]) for (const x of [8.1, -18.0]) l.push(strip(x - 0.3, x + 0.3, H - 16, 0.158, 0.6).translate(0, 0, s * (14 + (H - 16) / 2))); this.mesh(tile, mergeG(l), m.tact); }
    m.arrow ??= [0, 1].map((k) => A2({ map: laneArrow(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.6 })); { const l = [[], []], put = (k, x, z, back) => l[k].push(new THREE.PlaneGeometry(0.9, 4.6).rotateX(-Math.PI / 2).rotateY(back ? Math.PI : 0).translate(x, 0.013, z)); for (const z of [22, 40]) { put(1, 0, z); put(0, -3.3, z); put(1, -9.9, -z, 1); put(0, -6.6, -z, 1); } l.forEach((q, k) => this.mesh(tile, mergeG(q), m.arrow[k])); } this.mesh(tile, mergeG(pv), m.pave); this.mesh(tile, strip(-140, 130, P, -0.06, 4), m.pave);
    // buildings: detailed fronts, shops at street level, parapets, water tanks and stair heads on the roof
    const PAINT = [[1, 0.99, 0.96], [1, 0.93, 0.8], [0.93, 0.95, 0.98], [1, 0.87, 0.78], [0.82, 0.86, 0.9], [1, 0.96, 0.86], [0.8, 0.78, 0.74], [0.97, 0.9, 0.86]]; const GLASS = [[1, 1, 1], [0.9, 0.97, 1.05], [1.05, 1.02, 0.95], [0.86, 0.95, 0.95]]; let last = -1;
    const MIX = [0, 1, 2, 3, 4, 4, 5, 5]; // which kinds of house, how often
    const by = this.fac.map(() => []), sh = [], cap = [], tank = [], aw = [];
    const block = (x, z, w0, d, floors, f, deep = 0) => { const old = [by[f], sh, cap, tank].map((l) => [l, l.length]), h = floors * 3, s0 = 4, g = new THREE.BoxGeometry(w0, h, d).translate(x, s0 + h / 2, z), n = g.attributes.normal, q = g.attributes.uv, du = Math.floor(T.rand() * 4) / 4, dv = Math.floor(T.rand() * 4) / 4; for (let i = 0; i < q.count; i++) { const bays = Math.max(1, Math.round((Math.abs(n.getX(i)) > 0.5 ? d : w0) / 3.6)); q.setXY(i, (q.getX(i) * bays) / 4 + du, (q.getY(i) * floors) / 4 + dv); } const hue = T.choose(f === 3 ? GLASS : PAINT), on = Math.round(rr(0.25, 1) * 64) / 64; by[f].push(this.paint(g, hue, on));
      if (deep) for (const [len, out, ry] of [[d, w0 / 2, (-Math.sign(x + 5) * Math.PI) / 2], [w0, d / 2, z > 0 ? Math.PI : 0], [w0, d / 2, z > 0 ? 0 : Math.PI]]) for (const q of relief(FRONTS[f], { x, z, len, ry, out, du, dv, floors, s0 })) by[f].push(this.paint(q, hue, on));
      for (const [wd, off, ry] of [[d, w0 / 2 + 0.1, Math.PI / 2], [d, w0 / 2 + 0.1, -Math.PI / 2], [w0, d / 2 + 0.1, 0], [w0, d / 2 + 0.1, Math.PI]]) { const n = Math.max(1, Math.round((wd + 0.2) / 5)), b = (wd + 0.2) / n; for (let i = 0; i < n; i++) { let c = Math.floor(T.rand() * 16); if (c === last || (c > 13 && T.rand() < 0.4)) c = (c + 5) % 16; last = c; const p = new THREE.PlaneGeometry(b, s0).translate(-wd / 2 - 0.1 + (i + 0.5) * b, s0 / 2, off).rotateY(ry).translate(x, 0, z), q = p.attributes.uv; for (let j = 0; j < 4; j++) q.setXY(j, ((c % 4) + 0.004 + 0.992 * q.getX(j)) / 4, (3 - (c >> 2) + 0.004 + 0.992 * q.getY(j)) / 4); const glow = T.rand() < 0.85 ? rr(0.7, 1) : 0.05; sh.push(this.paint(p, [1, 1, 1], glow)); if (deep && c < 14) { const at = -wd / 2 - 0.1 + (i + 0.5) * b; sh.push(this.paint(signBox({ x, z, at, w: b - 0.12, ry, out: off, cell: c }), [1, 1, 1], glow)); if (T.rand() < 0.2 && f !== 3) sh.push(this.paint(signBox({ x, z, at, w: b * rr(0.9, 1.5), ry, out: off + 0.95, cell: (c + 3) % 14, y: 4.35, h: 1.15, d: 0.18 }), [1, 1, 1], glow)); } } }
      const top = s0 + h; cap.push(box(w0 + 0.3, 0.12, d + 0.3, x, s0 + 0.05, z), box(w0 + 0.4, 0.2, d + 0.4, x, top + 0.05, z)); for (const [a, b, c, e] of [[w0 + 0.4, 0.2, 0, d / 2 + 0.1], [w0 + 0.4, 0.2, 0, -d / 2 - 0.1], [0.2, d + 0.4, w0 / 2 + 0.1, 0], [0.2, d + 0.4, -w0 / 2 - 0.1, 0]]) cap.push(box(a, 1.0, b, x + c, top + 0.6, z + e)); cap.push(box(4, 2.8, 5, x + rr(-3, 3), top + 1.5, z + rr(-4, 4))); for (let i = 0; i < 2; i++) tank.push(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 20).translate(x + rr(-5, 5), top + 1.2, z + rr(-7, 7))); for (const q of cap.slice(old[2][1])) real(q, 2.5); for (const [l, n] of old) for (const q of l.slice(n)) this.pin(q, x - (Math.sign(x) * w0) / 2, z, d / 2); };
    for (const [side, x0] of [[1, 11.5], [-1, -21.4]]) for (const s of [1, -1]) { let z = 15; while (z < H - 4) { const d = rr(18, 33), dd = H - z - d < 12 ? H - z : d; { const f = MIX[Math.floor(T.rand() * MIX.length)], back = f === 4 || f === 3 ? rr(0.6, 3) : rr(0, 0.8); block(x0 + side * (7.5 + back), s * (z + dd / 2), 15, dd - rr(0.6, 3.2), Math.round(f === 4 ? rr(11, 22) : f === 3 ? rr(7, 18) : rr(4, 8.4)), f, 1); } z += dd; } for (let i = 0; i < 4; i++) block(x0 + side * (30 + i * 24), s * (25 + rr(0, 4)), 19, 17, Math.round(rr(8, 26)), [0, 1, 4, 4, 3, 5][Math.floor(rr(0, 6))]); }
    for (const x of [118, -126]) block(x, 0, 14, 34, 11, x > 0 ? 1 : 2); // what closes the view down the side streets
    by.forEach((l, i) => l.length && this.mesh(tile, mergeG(l), this.fac[i], true)); this.mesh(tile, mergeG(sh), this.shop[0]); this.mesh(tile, mergeG(cap), (m.cap ??= this.pale(0.62)), true); this.small(this.mesh(tile, mergeG(tank), m.rail));
    const t = [], pit = []; for (const s of [1, -1]) for (let z = 24; z < H - 2; z += 9) { t.push([5.6, s * z, rr(6.4, 8.4), rr(0, 6), 0.1], [-15.5, s * z, rr(6.4, 8.4), rr(0, 6), 0.1]); pit.push(box(1.2, 0.02, 1.2, 5.6, 0.155, s * z), box(1.2, 0.02, 1.2, -15.5, 0.155, s * z)); } this.plant(tile, env, 'ash', t.filter((_, i) => i % 5 < 3)); this.plant(tile, env, 'oak', t.filter((_, i) => i % 5 > 2)); this.small(this.mesh(tile, mergeG(pit), m.dirt));
    const lp = [], lh = [], pools = [], bin = []; for (const s of [1, -1]) for (const z of [15, 45, 75, 105]) for (const [x, d] of [[4.9, -1], [-14.8, 1]]) { lp.push(new THREE.CylinderGeometry(0.06, 0.11, 8.5, 14).translate(x, 4.2, s * z), new THREE.CylinderGeometry(0.16, 0.18, 0.7, 14).translate(x, 0.45, s * z), new THREE.CylinderGeometry(0.035, 0.05, 2.4, 10).rotateZ(Math.PI / 2 - d * 0.12).translate(x + d * 1.15, 8.55, s * z)); lh.push(box(0.75, 0.08, 0.26, x + d * 2.4, 8.62, s * z)); pools.push(new THREE.PlaneGeometry(19, 25).rotateX(-Math.PI / 2).translate(x + d * 3, 0.03, s * z)); } for (const s of [1, -1]) for (const z of [31, 72]) bin.push(rb(0.5, 0.95, 0.42, 0.05).translate(6.8, 0.62, s * z), rb(0.5, 0.95, 0.42, 0.05).translate(-16.6, 0.62, s * z)); this.mesh(tile, mergeG(lp), m.dark, true); this.mesh(tile, mergeG(lh), m.lamp); { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(lh.flatMap((g) => { g.computeBoundingBox(); const b = g.boundingBox; return [(b.min.x + b.max.x) / 2, b.min.y - 0.05, (b.min.z + b.max.z) / 2]; }), 3)); const q = new THREE.Points(h, m.halo); q.frustumCulled = false; q.renderOrder = 5; tile.add(q); } this.mesh(tile, mergeG(pools), m.pool, false, false); this.small(this.mesh(tile, mergeG(bin), m.dark, true));
    const sg = [], bx = [], gr = [], of = []; for (const s of [-1, 1]) { const px = s < 0 ? 4.9 : -14.8, d = s < 0 ? -1 : 1, z = s * 13.4; sg.push(new THREE.CylinderGeometry(0.09, 0.14, 6.6, 16).translate(px, 3.3, z), new THREE.CylinderGeometry(0.05, 0.08, 6.4, 12).rotateZ(Math.PI / 2).translate(px + d * 3.2, 6.2, z)); for (const k of [3, 5.8]) { const x = px + d * k; bx.push(rb(1.35, 0.46, 0.2, 0.06).translate(x, 6.2, z)); for (let i = 0; i < 3; i++) (i === 2 ? gr : of).push(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 24).rotateX(Math.PI / 2).translate(x - s * (i - 1) * 0.42, 6.2, z - s * 0.12)); } } this.mesh(tile, mergeG(sg), m.dark, true); this.mesh(tile, mergeG(bx), m.off, true); this.mesh(tile, mergeG(gr), m.green); this.mesh(tile, mergeG(of), m.off);
  }
  // ---- the car around the driver
  buildCar() {
    const c = (this.carG = new THREE.Group()); this.scene.add(c); this.hood = egoHood(0x20262b); this.hood.position.y = -0.085; c.add(this.hood); this.hood.material.envMap = this.scene.environment; // its own strength: seen through a tinted windscreen
    const k = (this.cabin = buildCabin(c)); this.wheel = k.wheel; this.posts = k.posts; for (const q of k.lit) q.emissive.set(0x2a3038);
    this.buildMirrors(c, k.soft);
    this.body = this.loose(build({ id: 0, kind: 'sedan', color: 0x20262b })); this.body.visible = false; this.scene.add(this.body); // the player's own car as the door mirrors see it
  }
  buildMirrors(c, soft) {
    // outline of the glass: a squarish oval, on the doors a little lower towards the car
    const outline = (w, h, n, slant) => { const l = []; for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / n), y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / n); l.push(new THREE.Vector2(x * w / 2, y * (1 + slant * x) * h / 2)); } return new THREE.Shape(l); };
    const vs = 'uniform vec2 half_; varying vec2 p; void main(){ p=position.xy/half_; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fs = `varying vec2 p; uniform sampler2D map; uniform float sd,rain,inner; uniform vec3 cabin; uniform vec2 half_;
      float hh(vec2 q){ q=fract(q*vec2(123.34,345.45)); q+=dot(q,q+34.345); return fract(q.x*q.y); }
      void main(){ vec2 u=vec2(.5-.5*p.x*sd,.5+.5*p.y); // a mirror swaps left and right
        if(rain*(1.-inner)>.01){ vec2 g=p*half_*170.,c=floor(g); float h=hh(c); vec2 q=fract(g)-.5-(vec2(hh(c+7.),hh(c+13.))-.5)*.5; float r=.14+.22*h, d=length(q); if(h<.2*rain&&d<r) u+=q/r*vec2(-.05,.07); }
        vec3 col=texture2D(map,clamp(u,.002,.998)).rgb*vec3(.86,.885,.9);
        if(inner>.5){ // the rear window frames the view: pillars either side, headrests of the back seat along the bottom
          float y=p.y*.5+.5, d=max(abs(p.x)-mix(.97,.86,y),abs(p.y-.05)-.86); float x=abs(p.x)-.46; d=max(d,(.17-length(vec2(max(abs(x)-.05,0.),max(p.y+.86,0.)*.55)))*1.3); col=mix(col*.94,cabin,smoothstep(-.012,.03,d)); }
        vec2 e=abs(p); col*=1.-.35*smoothstep(.93,1.,max(e.x,e.y)); gl_FragColor=vec4(col,0.); }`;
    this.mir.forEach((m) => {
      const g = (m.g = new THREE.Group()), inn = m.side === 0, rim = inn ? 0.007 : 0.011, n = inn ? 9 : 5, k = inn ? 0 : m.side * 0.07, hull = (w, h, d, bv) => new THREE.ExtrudeGeometry(outline(w - 2 * bv, h - 2 * bv, n, k), { depth: d - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 4 }).translate(0, 0, -d + bv);
      m.mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { map: { value: m.rt.texture }, sd: { value: 1 }, rain: { value: 0 }, inner: { value: inn ? 1 : 0 }, cabin: { value: col(0) }, half_: { value: new THREE.Vector2(m.w / 2, m.h / 2) } } });
      m.glass = part(new THREE.ShapeGeometry(outline(m.w, m.h, n, k)), m.mat, 0, 0, 0.0015, false); g.add(m.glass, part(hull(m.w + rim * 2, m.h + rim * 2, inn ? 0.03 : 0.035, inn ? 0.006 : 0.004), soft, 0, 0, 0, false));
      if (inn) g.add(part(bar(V3(0, 0, -0.02), V3(0, 0.07, -0.1), 0.022, 0.022), soft, 0, 0, 0, false)); else { // painted shell and the foot that carries it
        const z = m.side < 0 ? 1 : 1.3; g.add(part(hull(m.w + rim * 2.6, m.h + rim * 2.6, 0.085 * z, 0.026), this.hood.material, 0, 0, -0.018, false)); g.add(m.side < 0 ? part(bar(V3(m.w * 0.3, -m.h * 0.36, -0.045), V3(0.15, -0.12, -0.03), 0.075, 0.035), soft, 0, 0, 0, false) : part(bar(V3(-0.13, -0.36, -0.05), V3(-m.w * 0.2, -m.h * 0.3, -0.08), 0.19, 0.06, 0.42), this.hood.material, 0, 0, 0, false)); }
      g.rotation.order = 'YXZ'; const dx = EYE[0] - m.at[0], dz = EYE[2] - m.at[2]; g.rotation.set(inn ? 0.1 : -0.06, Math.atan2(dx, dz) / 2, inn ? -0.055 : m.side < 0 ? -0.03 : 0.015); c.add(g); // half-way between the driver's eye and straight back
    });
  }
  // instruments: needles follow with a little inertia, the figures change five times a second as in a real car
  dash(S, dt) {
    const e = S.ego, u = this.cabin.U, k = this.fresh ? 1 : Math.min(1, dt * 14), n = Math.abs(e.v); u.v.value += (n - u.v.value) * k; u.rpm.value += ((e.rpm ?? 800 + n * 55) - u.rpm.value) * k; u.s.value = (e.s * 0.6) % 9200;
    if (this.fresh || this.time - (this.dashT ?? -1) > 0.2 || this.time < this.dashT) { this.dashT = this.time; const v = Math.round(n * 3.6); u.dg.value.set(v > 99 ? Math.floor(v / 100) : -1, v > 9 ? Math.floor(v / 10) % 10 : -1, v % 10); }
    const on = (this.time * 1.45) % 1 < 0.52, i = (e.ind || 0) * this.sd; u.ind.value.set(on && (i < 0 || e.hazard) ? 1 : 0, on && (i > 0 || e.hazard) ? 1 : 0); u.abs.value = e.abs && (this.time * 3) % 1 < 0.6 ? 1 : 0; // the arrows and the lamp blink like the real ones
    u.sun.value.copy(this.sunNow).transformDirection(this.carInv.copy(this.carG.matrixWorld).invert()); this.cabin.veil.visible = !this.lite;
  }
  // ---- rain: world-fixed falling drops drawn as motion streaks, plus splashes on the road
  buildRain() {
    const n = 2600, base = new Float32Array(n * 3), corner = new Float32Array(n * 6 * 2), pos = new Float32Array(n * 6 * 3), C = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (let i = 0; i < n; i++) { const b = [T.rand() * 34, T.rand() * 13, T.rand() * 46]; for (let j = 0; j < 6; j++) { pos.set(b, (i * 6 + j) * 3); corner.set(C[j], (i * 6 + j) * 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('corner', new THREE.BufferAttribute(corner, 2)); this.rainU = { t: { value: 0 }, v: { value: V3() }, k: { value: 0 }, c: { value: col(0xffffff) } };
    const mk = (vs, fs) => { const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: fs })); o.frustumCulled = false; o.renderOrder = 8; this.scene.add(o); return o; };
    this.rain = mk(`attribute vec2 corner; uniform float t,k; uniform vec3 v; varying vec2 uvv; varying float a; void main(){ vec3 p=position; p.y=mod(p.y-t*(8.4+fract(p.x*7.7)*1.6),13.)-1.; p.x=cameraPosition.x-17.+mod(p.x-cameraPosition.x,34.); p.z=cameraPosition.z-44.+mod(p.z-cameraPosition.z+t*1.2,46.); vec3 vel=vec3(0.,-9.2,0.)-v; vec3 tail=p-vel*.016; vec3 q=mix(p,tail,corner.y); vec3 vd=normalize(cameraPosition-q); float d=length(cameraPosition-q); vec3 s=normalize(cross(normalize(vel),vd)); q+=s*corner.x*(.0011+d*.00042); uvv=corner; a=smoothstep(.7,2.2,d)*smoothstep(44.,14.,d)*k*(.35+.65*fract(p.x*13.3)); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, 'varying vec2 uvv; varying float a; uniform vec3 c; void main(){ float e=1.-abs(uvv.x); gl_FragColor=vec4(c,a*.5*e*smoothstep(0.,.25,uvv.y)*smoothstep(1.,.5,uvv.y)); }');
    { // spray thrown up by wheels: soft puffs that grow and thin out behind each car, up to 90 at once
      const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 u; varying float a, r; void main(){ vec3 c=instanceMatrix[3].xyz; a=instanceMatrix[1][1]; r=instanceMatrix[2][2]; u=position.xy; vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*instanceMatrix[0][0]*vec2(1.25,1.); a*=smoothstep(2.,9.,-v.z); gl_Position=projectionMatrix*v; }',
        fragmentShader: 'varying vec2 u; varying float a, r; uniform vec3 c; void main(){ float l=length(u), n=sin(u.x*4.+r*9.)*sin(u.y*5.-r*7.)*.5+sin(u.x*9.-r*5.)*sin(u.y*8.+r*3.)*.3; float m=smoothstep(1.,.1,l+n*.28); gl_FragColor=vec4(c*.92,a*m*m); }' }), 90); q.count = 0; q.frustumCulled = false; q.renderOrder = 7; this.scene.add(q); this.mist = q; }
    { // the light other cars throw on the road in front of them: a flat fan each
      const q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.5), new THREE.ShaderMaterial({ uniforms: { map: { value: this.tx.asphalt } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        vertexShader: 'varying vec2 u, g; varying float a; void main(){ u=vec2(position.x*2.,-position.z); a=instanceMatrix[1][0]; mat4 m=instanceMatrix; m[1]=vec4(0.,1.,0.,0.); vec4 at=m*vec4(position,1.); g=at.xz; gl_Position=projectionMatrix*viewMatrix*at; }',
        fragmentShader: 'varying vec2 u, g; varying float a; uniform sampler2D map; void main(){ float v=u.y*26., x=u.x*8., w=.75+v*.2, l=exp(-pow((x+.62)/w,2.))+exp(-pow((x-.62)/w,2.)); float k=smoothstep(.2,7.,v)*exp(-v/6.)*texture2D(map,g*vec2(.74)).g*9.*smoothstep(1.,.6,u.y)*smoothstep(1.,.7,abs(u.x)); gl_FragColor=vec4(vec3(1.,.93,.82)*l*k*a,1.); }' }), 24); q.count = 0; q.frustumCulled = false; q.renderOrder = 4; this.scene.add(q); this.fans = q; }
    this.splash = mk(`attribute vec2 corner; uniform float t,k; varying vec2 uvv; varying float a; void main(){ float ph=t*3.6+fract(position.y*17.)*9.; float id=floor(ph),f=fract(ph); vec3 p=position; p.x=mod(p.x+id*7.31,22.)-11.+cameraPosition.x; p.z=cameraPosition.z-2.-pow(fract(position.z*.0217+id*.618),1.5)*32.; p.y=.015; vec2 q=corner*vec2(1.,2.)-vec2(0.,.0); float s=.018+.05*f; vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); p+=r*q.x*s; p.y+=q.y*s*.7*(1.-f*.4); uvv=corner; a=k*(1.-f)*(1.-f); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, 'varying vec2 uvv; varying float a; uniform vec3 c; void main(){ vec2 p=vec2(uvv.x,uvv.y*1.2); float r=length(p); float l=smoothstep(.18,.0,abs(r-.72))*step(0.,p.y)+smoothstep(.2,0.,r)*.6; gl_FragColor=vec4(c,a*l*.5); }');
  }
  // ---- final image: water on the windscreen, wiper, glow around lights, film response
  buildPost() {
    this.rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.postU = { src: { value: this.rt.texture }, rain: { value: 0 }, t: { value: 0 }, w: { value: 0 }, asp: { value: 1.7 }, bloom: { value: 0.1 }, vel: { value: 0 }, dip: { value: 0 }, film: { value: 0 }, sd: { value: 1 }, turn: { value: 0 } };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.postU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 uvv; void main(){ uvv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 uvv; uniform sampler2D src; uniform float rain,t,w,asp,bloom,vel,dip,sd,turn,aoK,film; uniform sampler2D ao; uniform vec2 aoPx;
      float open(vec2 u){ vec2 g=u/aoPx-.5,b=floor(g); float z=0.,s=0.,k=0.; z=texelFetch(ao,ivec2(g+.5),0).g; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 c=texelFetch(ao,clamp(ivec2(b)+ivec2(x,y),ivec2(0),textureSize(ao,0)-1),0).rg; float w=1./(.02+abs(c.g-z)/z*14.); s+=c.r*w; k+=w; } return s/k; }
      vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      // seconds since the blade last passed this point
      float age(vec2 p,out float blade){ vec2 c=vec2(-.12*asp,-1.05); vec2 d=p-c; float r=length(d),a=atan(d.y,d.x); const float A0=2.72,A1=.34; float f=clamp((A0-a)/(A0-A1),0.,1.); float cyc=fract(w)*2.; float pos=cyc<1.?smoothstep(0.,1.,cyc):1.-smoothstep(0.,1.,cyc-1.); float ab=mix(A0,A1,pos); float inr=step(.55,r)*step(r,1.98); blade=inr*smoothstep(.016,.007,abs(a-ab)*r); float u=acos(1.-2.*f)/3.14159; float t1=u,t2=2.-u; float g1=cyc-t1; if(g1<0.)g1+=2.; float g2=cyc-t2; if(g2<0.)g2+=2.; float g=min(g1,g2); return inr>.5&&a<A0&&a>A1?g*.72:9.; }
      vec3 drops(vec2 p,float s,float ag,float dens){ vec2 g=p*s,id=floor(g); vec3 o=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); vec3 h=h3(c+s); float born=h.z*1.9; float life=ag>8.?1.:smoothstep(born,born+.05,ag); if(h.x*1.0>dens) continue; vec2 q=g-c-(h.xy*.7+.15); q.y*=.86+.2*h.z; float r=.10+.24*h.y*h.y; r*=life; float d=length(q); if(d<r){ float z=sqrt(max(0.,1.-d*d/(r*r))); o=vec3(q/r*(1.-z*.35),1.); } } return o; }
      void main(){ vec2 uv0=uvv,p=(uvv*2.-1.)*vec2(asp,1.); vec2 of=vec2(0.); float bl=0.,cov=0.;
        // Water sits on the glass: the cabin and the mirrors (alpha 0) stay clear. Turning the head leaves the wiped screen behind; the side window has a few drops of its own and no wiper.
        float glass=smoothstep(.3,.8,textureLod(src,uvv,0.).a), front=1.-smoothstep(.08,.4,turn), wet=rain*glass*max(front,smoothstep(.65,1.,turn)*.4); if(wet>.01){ float ag=age(vec2(p.x*sd,p.y),bl); if(front<.5) ag=9.; bl*=front; vec3 a=drops(p,21.,ag,.20*wet),b=drops(p+3.7,40.,ag,.42*wet); vec2 rp=p; rp.y+=t*.22+sin(p.x*19.+t)*.012; vec3 c=drops(vec2(rp.x,rp.y),9.,ag,.045*wet); of=a.xy*a.z*.045+b.xy*b.z*.022+c.xy*c.z*.06; cov=max(max(a.z,b.z),c.z); float film=(ag>8.?1.:smoothstep(0.,1.4,ag))*wet; uv0+=vec2(sin(p.y*42.+t*3.)*.0007,cos(p.x*37.-t*4.)*.0009)*film; }
        vec2 q=clamp(uv0-of*vec2(1./asp,1.)*3.2,.001,.999); vec3 c=cov>.5?textureLod(src,q,1.6).rgb*1.04:textureLod(src,q,0.).rgb;
        float cab=smoothstep(.3,.8,textureLod(src,uvv,0.).a); if(aoK>0.){ float o=open(uvv); c*=mix(1.,mix(o,1.,.12*(1.-o)),aoK*mix(.35,1.,cab)); }
        vec3 g=vec3(0.); g+=max(textureLod(src,uv0,3.).rgb-1.,0.)*.5; g+=max(textureLod(src,uv0,4.5).rgb-.8,0.)*.8; g+=max(textureLod(src,uv0,6.).rgb-.6,0.); c+=min(g,vec3(6.))*bloom*(1.+rain*1.2);
        c=mix(c,vec3(.006),bl*wet*.96); vec2 vv=uvv-.5; c*=1.-dot(vv,vv)*.42; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.93); c.g-=max(0.,c.g-max(c.r,c.b))*.55*rain; c*=1.-dip; // green goes dull in the rain
        gl_FragColor=vec4(c,1.);
        // Daylight goes through a softer film than evening and night: bright things pale out instead of clipping, shade keeps its drawing. The cabin stays in its own shade.
        if(film>0.){ vec3 a=AgXToneMapping(c*2.15*mix(.5,1.,cab)); float y=dot(a,vec3(.2126,.7152,.0722)); a=max(mix(vec3(y),a,1.22),0.); a=pow(a,vec3(1.13))*1.04; gl_FragColor.rgb=mix(toneMapping(c),a,film); } else gl_FragColor.rgb=toneMapping(c);
        gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h3(gl_FragCoord.xy+fract(t)*61.).x-.5)*.012; }` })); this.quad.frustumCulled = false; this.rt.depthTexture = new THREE.DepthTexture(16, 16, THREE.UnsignedIntType); this.buildShade(); this.pscene = new THREE.Scene(); this.pscene.add(this.quad); this.pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // The soft dark where things meet: under cars, at kerbs, in corners, inside hedges. Worked out from the depth of the finished
  // picture at half its size; the final image smooths it, minding edges. Red: how open a spot is, green: its distance.
  buildShade() {
    this.ao = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.aoU = { dep: { value: this.rt.depthTexture }, inv: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, far: { value: 6000 }, near: { value: 0.1 } }; this.postU.ao = { value: this.ao.texture }; this.postU.aoK = { value: 0 }; this.postU.aoPx = { value: this.aoU.px.value };
    const q = new THREE.Mesh(this.quad.geometry, new THREE.ShaderMaterial({ uniforms: this.aoU, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 uu; void main(){ uu=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 uu; uniform highp sampler2D dep; uniform vec4 inv; uniform vec2 px; uniform float far,near;
      vec2 mid(vec2 p){ vec2 s=vec2(textureSize(dep,0)); return (floor(p*s)+.5)/s; } // exact middle of a dot, or flat ground gets stripes
      float Z(vec2 p){ float d=texelFetch(dep,ivec2(p*vec2(textureSize(dep,0))),0).r; return near*far/(far-d*(far-near)); }
      vec3 P(vec2 p,float z){ return vec3((p*2.-1.)*inv.xy*z,z); }
      void main(){ vec2 u=mid(uu+.25/vec2(textureSize(dep,0))); float z=Z(u); if(z>62.){ gl_FragColor=vec4(1.,z,0.,1.); return; } vec3 p=P(u,z); // nothing far off: trees there are two crossed pictures and would show a dark crease
        vec2 e=2./vec2(textureSize(dep,0)); vec3 r=P(u+vec2(e.x,0.),Z(u+vec2(e.x,0.)))-p, l=p-P(u-vec2(e.x,0.),Z(u-vec2(e.x,0.))), t=P(u+vec2(0.,e.y),Z(u+vec2(0.,e.y)))-p, b=p-P(u-vec2(0.,e.y),Z(u-vec2(0.,e.y))); // the nearer neighbour on each side, so edges do not bend the surface
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); if(dot(n,p)>0.) n=-n;
        float R=clamp(z*.05,.45,2.6), s=R/(z*inv.y)*.5, a=6.28318*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), o=0.; s=min(s,.16);
        for(int i=0;i<11;i++){ float k=(float(i)+.5)/11.; float g=a+float(i)*2.39996; vec2 q=mid(clamp(u+vec2(cos(g)*inv.y/inv.x,sin(g))*s*k,.001,.999)); vec3 v=P(q,Z(q))-p; float d2=dot(v,v); o+=max(0.,dot(n,v)-.012*z*.12-.01)/(d2+.02*R)*smoothstep(R*1.6,R*.5,sqrt(d2)); }
        gl_FragColor=vec4(mix(clamp(1.-o*R*.21,0.,1.),1.,smoothstep(20.,58.,z)),z,0.,1.); }` })); q.frustumCulled = false; this.aoScene = new THREE.Scene(); this.aoScene.add(q);
  }
  shade(on) { const u = this.aoU, e = this.cam.projectionMatrix.elements; this.postU.aoK.value = on ? 1 : 0; if (!on) return; u.inv.value.set(1 / e[0], 1 / e[5], 0, 0); u.near.value = this.cam.near; u.far.value = this.cam.far; const r = this.r, w = Math.ceil(this.rt.width / 2), h = Math.ceil(this.rt.height / 2); if (this.ao.width !== w || this.ao.height !== h) { this.ao.setSize(w, h); u.px.value.set(1 / w, 1 / h); } r.setRenderTarget(this.ao); r.render(this.aoScene, this.pcam); }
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
    const old = this.abroad[mine]; if (old?.ok) { old.mod.free(this); delete this.abroad[mine]; } this.root = null; this.country = c; this.mod = this.abroad[c]?.mod; CARS.setPlates?.(c);
  }
  look1(look) { return params({ ...LOOK[look], ...this.mod?.LOOK?.[look] }); } // a country may bring its own sky and light
  // side: 'R' or 'L', which side of the road people drive on. The simulation always thinks in right-hand traffic.
  setScene(env, look, side = 'R', country = 'cn') {
    if (ABROAD[country] && !this.abroad[country]?.ok) { console.warn(country + ' is not loaded: await loadCountry() first'); country = 'cn'; }
    if (country === 'ph') side = 'R'; this.setCountry(country); const key = (this.grove = country === 'cn' ? env : env + '@' + country); if (this.root) this.root.visible = false; this.env = env; if (!this.envs[key]) { const g = (this.envs[key] = this.mod ? this.mod.build(env, this) : this.buildEnv(env)); if (this.mod) g.userData.twin ??= 2; this.scene.add(g); } this.root = this.envs[key]; this.root.visible = true; this.setSide(side); this.far = []; this.root.traverse((q) => q.userData.far && this.far.push(q)); this.calmDown(); this.fresh = true; this.look = look; this.P = this.look1(look); this.from = this.to = null; this.applyLook(true); for (const [, g] of this.models) this.scene.remove(g); this.models.clear(); this.setOpposite();
  }
  drift(look, secs) { if (look === this.look) return; this.from = this.look1(this.look); for (const k of NUM) this.from[k] = this.P[k]; for (const k of COL) this.from[k].copy(this.P[k]); this.from.sun.copy(this.P.sun); this.from.pa = this.P.mix > 0.5 ? this.P.pb : this.P.pa; this.to = this.look1(look); this.next = look; this.k = 0; this.secs = secs; }
  applyLook(swap) {
    const p = this.P, m = this.m; this.skyParams(p); this.scene.fog.color.copy(p.hor); this.scene.fog.density = p.fog * (this.env === 'city' && this.look !== 'fog' && !p.rain ? 1.5 : 1); this.r.toneMappingExposure = p.exp; this.sun.color.copy(p.sunC); this.sun.intensity = p.sunI; { const low = p.sun.y < 0.25 && p.sunI > 1; for (const q of this.far || []) q.castShadow = low; } // an evening sun throws the shadows of distant trees across the road
     this.scene.environmentIntensity = p.amb; this.hood.material.envMapIntensity = p.amb * 0.62; this.fx.uWet.value = p.wet; const glow = p.night + Math.max(0, p.lamps - p.night) * 0.18, own = this.env === 'city' && this.country === 'cn'; STREET.x = own ? glow : 0; STREET.w = this.env === 'city' ? glow * .2 : 0; STREET.z = own ? p.night * 0.5 + Math.max(0, p.lamps - p.night) * 0.1 : 0;
    this.town.intensity = this.env === 'city' ? p.night * (own ? 0.11 : 0.17) : 0; this.fx.uTown.value = p.night * 0.12 + (p.lamps - p.night) * 0.02;
    for (const q of this.root?.userData.text ?? []) if (q.material?.emissiveMap && q.material.emissiveMap === q.material.map) q.material.emissiveIntensity = 0.05 + p.night * 0.3; for (const q of this.root?.userData.bends?.mats ?? []) q.emissiveIntensity = 0.04 + p.night * 0.3; // signs throw the headlamps back
    m.lamp.emissiveIntensity = p.night * 9 + (p.lamps - p.night) * 3; m.pool.opacity = own ? 0 : p.night * 0.26 + Math.max(0, p.lamps - p.night) * 0.05; this.fac.forEach((f, i) => (f.emissiveIntensity = p.night * 2.4 + Math.max(0, p.lamps - p.night) * 0.6)); this.cabin.lit.forEach((q) => (q.emissiveIntensity = p.night * 0.2)); { const u = this.cabin.U; u.lum.value = (0.78 - 0.5 * p.lamps) / p.exp; u.night.value = p.night; u.veil.value.copy(p.hor).lerp(p.zen, 0.5).multiplyScalar(0.05 * p.amb * (1 - p.night * 0.6) * (1 - 0.8 * p.film)); u.veilSun.value.copy(p.sunC).multiplyScalar(p.sunI * 0.018 * (1 - 0.7 * p.film)); this.cabin.wiper.visible = p.rain < 0.02; } this.shop.forEach((s) => (s.emissiveIntensity = p.night * 0.5 + Math.max(0, p.lamps - p.night) * 0.3)); { const haze = Math.min(1, Math.max(p.rain, p.fog > 0.006 ? 1 : 0)); this.m.halo.opacity = Math.min(1, p.lamps * 1.1) * (0.3 + 0.7 * p.night) * (0.45 + 0.55 * haze); this.m.halo.size = 1.9 + 1.7 * haze; } /* clear air hardly glows, rain and fog do */ if (this.env === 'city' && p.night > 0.05) { this.skyU.hor.value.lerp(col(0x3b3540), p.night * 0.6); this.skyU.zen.value.lerp(col(0x0a1428), p.night * 0.8); this.scene.fog.color.copy(this.skyU.hor.value); } /* a town lights its own haze */ m.white.roughness = m.yellow.roughness = 0.55 - p.wet * 0.3; this.townM && this.townM.color.copy(this.scene.fog.color).lerp(col(0x6d7f8c).lerp(col(0x04060a), p.night), Math.max(0, 0.55 - p.fog * 60)); this.hillM && this.hillM.color.copy(p.hor).lerp(col(0x5b7280).lerp(col(0x05080c), p.night), Math.max(0, 0.38 - p.fog * 60) + p.night * 0.3); for (const s of this.heads) s.intensity = p.night * 78 + Math.max(0, p.lamps - p.night) * 14; this.rainU.k.value = p.rain; this.rain.visible = this.splash.visible = p.rain > 0.02; this.rainU.c.value.copy(p.hor).lerp(col(0xffffff), 0.35); this.postU.rain.value = p.rain; this.postU.film.value = p.film; { const k = 1.55 - 0.55 * p.film; for (const q in this.trees) { const t = this.trees[q], l = t.inst[1].material; l.color.copy((l.userData.own ??= l.color.clone())).multiplyScalar(k); t.im.color.setScalar(k); } } /* the film of dull and dark hours swallows greens */ this.postU.bloom.value = 0.05 + p.lamps * 0.1;
  }
  setOpposite() { for (const o of this.opp) this.scene.remove(o.g); this.opp = []; if (this.env !== 'hwy') return; for (let i = 0; i < 9; i++) { const kind = ['sedan', 'truck', 'suv', 'hatch', 'sedan', 'truck', 'mpv', 'suv', 'sedan'][i], g = this.loose(build({ id: i, kind, color: T.choose([0xe9eaeb, 0x1a1c20, 0x8d9297, 0x7a1518, 0x1f3a63]) })); g.rotation.y = Math.PI; const x = kind === 'truck' ? -21.2 : T.choose([-13.7, -17.5]); this.scene.add(g); this.opp.push({ g, x, z: i * 95 - 190 + T.rr(0, 50), v: kind === 'truck' ? 24 : x > -15 ? 33 : 29 }); } }
  resize(w, h) {
    this.w = w; this.h = h; const dpr = Math.min(window.devicePixelRatio || 1, 1.75) * this.quality; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.rt.setSize(W, H); const a = w / h; this.postU.asp.value = a; this.cam.aspect = a; this.fov = a > 1 ? 58 - Math.max(0, Math.min(11, (a - 1.78) * 10)) : 66; this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
    // Mirrors stay at their true place on a wide screen and are pulled in just far enough to be seen on a narrower one.
    const t = Math.tan((this.fov * Math.PI) / 360), s = a > 1.15 ? 1 : 0.62, up = globalThis.matchMedia?.('(pointer:coarse)').matches ? 1 : 0; // touch pads fill the lower corners
    this.mir.forEach((m) => {
      const d = EYE[2] - m.at[2], hx = (m.w / 2) * s * 1.1, hy = (m.h / 2) * s * 1.1, X = t * a * d * 0.985 - hx, x0 = m.at[0] - EYE[0], x = Math.sign(x0) * Math.min(Math.abs(x0), m.side ? X : X * 0.92), y = Math.min(m.at[1] - EYE[1] + (m.side ? up * 0.11 : 0), t * d * 0.93 - hy); m.g.position.set(EYE[0] + x, EYE[1] + y, m.at[2]); m.g.scale.setScalar(s);
      if (m.side) this.posts[(m.side + 1) / 2].position.x = a > 1.15 ? x - x0 : 0; const px = Math.min(1024, Math.max(m.side ? 224 : 288, ((m.w * s * H) / (2 * t * d)) * (m.side ? 1.45 : 1.15) * (this.lite ? 0.8 : 1))); { const pw = Math.round(px), ph = Math.round((px * m.h) / m.w); if (pw !== m.rt.width || ph !== m.rt.height) { m.rt.setSize(pw, ph); m.blank = true; } } // a new size empties the picture
    });
  }
  // ---- the road's course
  line(s) { // take s as the picture's origin
    const { env, country, sd } = this, D = env === 'hwy' ? 24 : 14, n0 = Math.floor(s / D) - 26, R = ROAD.reach(env, country), n = ROAD.WRAP / ROAD.REACH, o = (this.from0 = ROAD.point(env, country, s)), c = Math.cos(o.h), k = Math.sin(o.h);
    LINE0.x = s; LINE0.y = n0 * D; LINE0.z = 1 / D; LINE0.w = env === 'city' ? 0 : 3; this.lineN = (this.lineN || 0) + 1; this.course = o.h * sd;
    for (let i = 0; i < NODES; i++) { const q = (n0 + i) * D, p = ROAD.point(env, country, q), f = p.f - o.f, r = p.r - o.r, j = ((Math.round(q / ROAD.REACH) % n) + n) % n, a = R[sd > 0 ? 0 : 1][j], b = R[sd > 0 ? 1 : 0][j]; LINE[i * 4] = (r * c - f * k) * sd; LINE[i * 4 + 1] = -(f * c + r * k); LINE[i * 4 + 2] = (p.h - o.h) * sd; LINE[i * 4 + 3] = Math.floor(Math.min(1000, b)) + Math.min(1000, a) / 1024; }
  }
  // Where the simulation's s, x, y is in the picture: { x, y, z, h }, h = the road's direction there (an object facing psi gets rotation.y = -(h + psi)).
  // Side and bends are already in it. Holds for the player's place of the last sync().
  at(s, x = 0, y = 0) {
    const o = this.from0, sd = this.sd, p = ROAD.point(this.env, this.country, s), c = Math.cos(o.h), k = Math.sin(o.h), f = p.f - o.f, r = p.r - o.r, h = (p.h - o.h) * sd; let X = x * sd;
    if (Math.abs(X) > 12) { const n = ROAD.WRAP / ROAD.REACH, L = ROAD.reach(this.env, this.country)[x > 0 ? 0 : 1][((Math.round(s / ROAD.REACH) % n) + n) % n], q = L * 0.45, a = Math.abs(X) - q; if (a > 0 && L <= LAND) X = Math.sign(X) * (q + a / (1 + a * (1 / (L - q) - 1 / (LAND - q)))); }
    const a = s / 222.817, b = LINE0.x / 222.817; return { x: (r * c - f * k) * sd + Math.cos(h) * X, y: y + LINE0.w * (Math.sin(a) - Math.sin(b) - Math.cos(b) * (a - b)), z: -LINE0.x - (f * c + r * k) + Math.sin(h) * X, h };
  }
  loose(g) { g.traverse((q) => (q.frustumCulled = false)); return g; } // three.js would look for it at its lifted place
  put(g, s, x, y, turn) { const q = this.at(s, x, y); g.position.set(q.x, q.y + LIFT, q.z); g.rotation.y = -(q.h + turn * this.sd); return q; } // traffic: placed as a stiff whole, see LIFT
  spots(g, s0, s1, xs) { if (g.userData.spotN === this.lineN && g.userData.spotS === s0) return g.userData.spot; const l = [], n = Math.max(1, Math.ceil((s1 - s0) / 34)); for (let i = 0; i <= n; i++) for (const x of xs) { const q = this.at(s0 + ((s1 - s0) * i) / n, x); l.push(q.x, q.z); } g.userData.spotN = this.lineN; g.userData.spotS = s0; return (g.userData.spot = l); }
  // ---- per frame
  calmDown() { for (const k in this.sway) this.sway[k].x = this.sway[k].v = 0; this.head.x = this.head.v = 0; } // a new scene starts at rest
  // body on its springs: hz how stiff, z how well damped. Small fixed steps so a slow frame cannot make it ring.
  spring(o, to, hz, z, dt) { const w = hz * 6.283; for (let t = Math.min(dt, 0.6); t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; }
  sync(S, dt, time) {
    if (this.to) { this.k = Math.min(1, this.k + dt / this.secs); const k = this.k * this.k * (3 - 2 * this.k), a = this.from, b = this.to; for (const q of NUM) this.P[q] = a[q] + (b[q] - a[q]) * k; for (const q of COL) this.P[q].copy(a[q]).lerp(b[q], k); this.P.sun.copy(a.sun).lerp(b.sun, k).normalize(); this.P.pa = a.pa; this.P.pb = b.pa; this.P.mix = k; const sw = k > 0.5 && this.look !== this.next; if (sw) this.look = this.next; this.applyLook(sw); if (this.k >= 1) this.to = null; }
    if (S.side && S.side !== this.side) this.setSide(S.side); const sd = this.sd, e = S.ego; this.line(e.s); this.lightAt(-e.s); const z = -e.s, ex = e.x * sd, yaw = (e.psi + (e.beta || 0)) * sd, P = this.P, C = this.cam, b = (f, p) => Math.sin(time * f + p); this.time = time;
    // Weight transfer of a well-damped saloon: the nose dips when braking (and rocks back once as the car stops), squats
    // when pulling away, leans out of a lane change. Only a faint slow float otherwise, no buzz.
    const soft = this.calm ? 0.35 : 1, rough = this.env === 'rural' ? 1.5 : 1, hy = this.calm ? 0 : (b(7.3, 0) + b(11.9, 1) * 0.5) * Math.min(1, e.v / 30) * 0.0009 * rough, pitch = (this.pitch = this.spring(this.sway.pitch, e.a * (e.a < 0 ? 0.0046 : 0.0044) * soft, 1.5, 0.62, dt)), roll = (this.roll = this.spring(this.sway.roll, e.ay * 0.0062 * soft, 1.7, 0.7, dt));
    const buzz = this.calm ? 0 : Math.min(1, e.abs || 0) * Math.min(1, e.v / 3) * Math.sin(time * 94); // ABS: 15 pulses a second through floor and wheel, only while it works
    let sx = 0, sy = 0; if (S.hit && !this.calm) { const k = Math.exp(-(S.t - S.hit.t) * 5) * Math.min(1, S.hit.speed / 14); sx = (Math.random() - 0.5) * 0.06 * k; sy = (Math.random() - 0.5) * 0.06 * k; }
    const age = S.bump ? S.t - S.bump.t : 9, bump = !this.calm && age < 0.6 ? S.bump.k * 0.038 * Math.sin(age * 35) * Math.exp(-age * 7) : 0; // a pothole or a hard edge
    this.carG.position.set(ex, bump + hy * 0.7 + buzz * 0.0012, z); this.carG.rotation.set(pitch + buzz * 0.0007, -yaw, roll * sd, 'YXZ'); this.carG.updateMatrixWorld(); this.headG.position.copy(this.carG.position); this.headG.rotation.copy(this.carG.rotation); this.wheel.rotation.z = this.cabin.U.spin.value = e.dl === undefined ? -e.st * (0.35 + 1.1 / (1 + e.v * 0.16)) : Math.max(-8, Math.min(8, -e.dl * 15)); /* dl: angle of the front wheels, 15: steering ratio */ this.dash(S, dt);
    // Head: a critically damped glance, about 0.2 s each way. The eyes sit in front of the neck, so they travel a little too, and the view widens as peripheral vision takes over.
    { const H = this.head, to = Math.max(-1.9, Math.min(1.9, this.headTarget || 0)), w = Math.abs(to) < Math.abs(H.x) ? 31 : 27, d = H.x - to, q = (H.v + w * d) * dt, k = Math.exp(-w * dt); H.x = to + (d + q) * k; H.v = (H.v - w * q) * k; }
    const hd = this.head.x, turn = Math.min(1, Math.abs(hd) / 1.1), ts = turn * turn * (3 - 2 * turn), c = Math.cos(hd), n = Math.sin(hd), fov = this.fov + (C.aspect > 1 ? 8 * ts : 0); this.postU.turn.value = turn; if (Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); }
    C.position.set(EYE[0] + n * 0.1 - (roll / 0.0062) * 0.003, EYE[1], EYE[2] + 0.1 - c * 0.1 - ts * 0.05 + (pitch / 0.0045) * 0.0025); this.cabin.U.eye.value.copy(C.position); C.position.applyMatrix4(this.carG.matrixWorld);
    // the neck levels out part of the car's movement; what is left is split over the way the head is facing
    const p = pitch * 0.6 + buzz * 0.0011, r = roll * 0.5; C.rotation.set(0.036 - 0.075 * ts + p * c + r * n + sy, -yaw - (hd + e.st * 0.014) * sd + sx, (r * c - p * n) * sd);
    const f = this.root.userData, first = Math.round(e.s / f.P); if (f.place) f.place(e.s); else f.tiles.forEach((t, i) => (t.position.z = -(first + i - f.back) * f.P)); if (f.hills) { f.hills.position.set(0, 0, z); f.hills.rotation.y = this.course; } for (const k of f.marks) k.g.position.z = -((Math.floor((e.s - k.off - 280) / k.every) + 1) * k.every + k.off); if (f.bends) this.placeSigns(f.bends, e.s); this.here = e.s; this.S = S; this.growNear(this.grove, f.P * (f.twin || 1), z); f.sync?.(this, S, z); // a sign moves on once it is 280 m behind, out of the mirrors
    this.sky.position.copy(C.position); this.spray(S, time, z); this.fan(S, z); this.rainU.t.value = this.fx.uTime.value = this.postU.t.value = time % 600; this.rainU.v.value.set(e.v * Math.sin(yaw), 0, -e.v * Math.cos(yaw)); this.postU.w.value = (time / 1.45) % 1;
    const blink = (time * 1.45) % 1 < 0.52, seen = new Set(), lo = { night: P.lamps > 0.25 ? P.lamps : 0, wet: P.wet > 0.3 ? P.wet : 0, blink, time }, dens = this.scene.fog.density * 0.5, dim = (dz) => Math.exp(-((dens * dz) ** 2)); this.things.length = 0; // lamps carry about twice as far through fog as bodywork
    for (const a of S.actors) {
      let g = this.models.get(a.id); if (!g) { g = this.loose(build(a)); this.models.set(a.id, g); this.scene.add(g); if (a.kind === 'door' || g.userData.flip) g.scale.x = sd; } seen.add(a.id); const dz = a.s - e.s; g.visible = !a.hidden && dz > -330 && dz < 620 && !(a.role === 'walker' && Math.abs(dz) > 110); if (!g.visible) continue;
      this.put(g, a.s, a.x, a.y + (this.env === 'city' && (a.x > 4.2 || a.x < -14) ? 0.15 : 0), a.h + a.sway); const u = g.userData, ch = Math.cos(a.h) * (dz < -1 ? -1 : 1); if (u.lod) u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55, dz); if (u.lights) u.lights({ ...lo, brake: a.brake, ind: a.ind * sd, hazard: a.hazard, v: a.u, flash: a.flash, front: ch < 0.5, back: ch > -0.5, drl: dz < 0 && dz > -200 && a.role !== 'parked', dim: dim(dz) }); // front, back: which end the player can see
      if (u.pose) u.pose(dt, a.u, a.scared); if (u.roll) { if (a.kind === 'box') u.roll.rotation.set(-a.spin * 1.4, a.spin * 0.3, 0); else u.roll.rotation.x -= (a.u / 0.12) * dt; } if (u.hinge) { u.hinge.rotation.y = a.open * 1.15; this.put(g, a.s + 0.05, a.hx, 0, a.h + a.sway); }
      this.things.push({ g, r: (a.l || 5) / 2 + 0.6, small: !u.lights });
    }
    for (const [id, g] of this.models) if (!seen.has(id)) { this.scene.remove(g); this.models.delete(id); } for (const o of this.opp) { o.z -= (o.v + e.v) * dt; if (o.z < -240) o.z += 855; this.put(o.g, e.s + o.z, o.x, 0, Math.PI); o.g.userData.lod(o.z > 80 || o.z < -10, false, o.z); o.g.userData.lights({ ...lo, v: o.v, front: o.z > -1, back: o.z < 1, dim: dim(o.z) }); this.things.push({ g: o.g, r: 5.5 }); }
  }
  fan(S, z) {
    const q = this.fans, p = this.P, k = p.night * 0.055 + Math.max(0, p.lamps - p.night) * 0.01, m = (this.mm ??= new THREE.Matrix4()); let n = 0; q.visible = k > 0.004; if (!q.visible) return;
    const put = (s0, x, turn, half) => { if (n >= 24) return; const p = this.at(s0, x), h = p.h + turn * this.sd, s = Math.sin(h), c = Math.cos(h), Z0 = p.z - c * half, x0 = p.x + s * half; m.set(c * 16, 0, -s * 26, x0, 0, 0, 0, 0.035 + p.y, s * 16, 0, c * 26, Z0, 0, 0, 0, 1); m.elements[4] = k; q.setMatrixAt(n++, m); };
    for (const a of S.actors) if (!a.hidden && a.role !== 'parked' && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 220) put(a.s, a.x, a.h, a.l / 2); for (const o of this.opp) if (o.z > -30 && o.z < 200) put(o.z - z, o.x, Math.PI, 2.3);
    q.count = n; q.instanceMatrix.needsUpdate = true;
  }
  // Spray behind everything that rolls fast on a wet road.
  spray(S, time, z) {
    const q = this.mist, wet = this.P.rain, m = (this.mm ??= new THREE.Matrix4()); let n = 0; q.visible = wet > 0.02; if (!q.visible) return;
    const trail = (x, back, v, big, dir, id) => { const k = Math.min(1, Math.max(0, v - 7) / 18) * wet; if (k <= 0) return; for (let j = 0; j < 6 && n < 90; j++) { const f = (j + ((time * v) / 2.2 + id * 0.37) % 1) / 6, d = 0.2 + f * (big ? 17 : 11), s = (big ? 0.75 : 0.5) + f * (big ? 2.1 : 1.35), q0 = this.at(back - dir * d, x + (j % 2 ? 0.55 : -0.55)); m.elements.fill(0); m.elements[0] = s; m.elements[5] = k * (big ? 0.3 : 0.22) * Math.min(1, f * 9) * (1 - f) ** 1.3; m.elements[10] = (id * 1.7 + j * 2.3 + Math.floor((time * v) / 2.2 + id * 0.37)) % 6.28; m.elements[12] = q0.x; m.elements[13] = s * 0.62 + q0.y; m.elements[14] = q0.z; m.elements[15] = 1; q.setMatrixAt(n++, m); } };
    const near = S.actors.filter((a) => !a.hidden && a.u > 7 && a.l > 2.5 && a.s - S.ego.s > -90 && a.s - S.ego.s < 170).sort((a, b) => Math.abs(a.s - S.ego.s) - Math.abs(b.s - S.ego.s)); for (const a of near.slice(0, 9)) { const c = Math.cos(a.h) < 0 ? -1 : 1; trail(a.x, a.s - (c * a.l) / 2, a.u, a.l > 6.5, c, (a.id * 7) % 11); }
    for (const [i, o] of this.opp.entries()) if (o.z > -20 && o.z < 170) trail(o.x, o.z - z + 2.4, o.v, false, -1, i);
    q.count = n; q.instanceMatrix.needsUpdate = true;
  }
  // One picture. kind: 0 the driver's eyes, 1 the wet-road reflection, 2 a mirror. Objects are not culled by three.js because
  // the road is bent in the vertex shader, so everything this camera cannot see is left out here.
  draw(cam, rt, kind, face = 0) {
    cam.updateMatrixWorld(); const r = this.r, m = cam.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1, flat = kind === 3 && (face === 2 || face === 3), fx = -m[8] / l, fz = -m[10] / l, X = m[12], Z = m[14], th = flat ? 9 : Math.abs(1 / cam.projectionMatrix.elements[0]), slim = kind === 2 && this.lite, inView = (l, q) => { for (let i = 0; i < l.length; i += 2) { const dx = l[i] - X, dz = l[i + 1] - Z, f = dx * fx + dz * fz; if (f > -q && Math.abs(dz * fx - dx * fz) < Math.max(f, 0) * th + q * 1.5) return true; } return false; };
    for (const o of this.things) { // widened for the shadow it may throw into view
      const dx = o.g.position.x - X, dz = o.g.position.z - Z, f = dx * fx + dz * fz, s = Math.abs(dz * fx - dx * fz), q = o.r + (kind ? 0 : 3); o.g.visible = kind !== 3 && f > -q && s < Math.max(f, 0) * th + q * 1.5 && !(kind === 2 && (o.small ? f > 60 : slim && f > 170)) && !(kind === 1 && f > 82);
    }
    const u = this.root.userData; for (const t of u.tiles) { const z0 = t.position.z - u.P / 2 - Z, z1 = z0 + u.P; t.visible = z0 < (kind && !slim ? 700 : 170) && (flat || (z0 < 6 && z1 > -6) || inView(this.spots(t, -t.position.z - u.P / 2, -t.position.z + u.P / 2, WIDE), 24)); if (!kind) { const near = z1 > -90 && z0 < 30; if (t.userData.lit !== near) { t.userData.lit = near; for (const q of t.userData.cast) q.castShadow = near; } } }
    for (const k of u.marks) { k.g.visible = flat || inView(this.spots(k.g, -k.g.position.z, -k.g.position.z, WIDE), 24); }
    u.draw?.(this, cam, kind); const left = kind === 1 ? this.spare(Z) : null; const eye = kind === 0, shot = kind === 3; this.carG.visible = eye && this.cab; this.body.visible = false; for (const k in this.trees) for (const q of this.trees[k].inst) q.visible = (eye || shot) && q.count > 0; this.rain.visible = this.splash.visible = eye && this.P.rain > 0.02;
    r.shadowMap.autoUpdate = eye; const on = this.fx.uReflOn.value; if (!eye) this.fx.uReflOn.value = 0; if (kind === 2 && cam.userData.door) { this.body.visible = true; this.body.position.copy(this.carG.position); this.body.position.y += LIFT; this.body.rotation.copy(this.carG.rotation); }
    if (!shot) r.setRenderTarget(rt); r.render(this.scene, cam); this.fx.uReflOn.value = on; if (left) for (const q of left) q.visible = true;
  }
  // What a wet road cannot show: flat things seen from below, plates and thin trim, cabins further off, tiles deep in the haze.
  spare(Z) {
    const out = [], hide = (q) => { if (q.visible) { q.visible = false; out.push(q); } }, box = (q) => { const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
    for (const o of this.things) if (o.g.visible) { const far = Math.hypot(Z - o.g.position.z, o.g.position.x) > 30, l = (o.g.userData.spare ??= (() => { const l = [[], []]; o.g.traverse((q) => { if (!q.isMesh || q.isSkinnedMesh) return; const b = box(q), n = (q.geometry.index || q.geometry.attributes.position).count / 3, h = b.max.y - b.min.y; if (h < 0.1 || (n <= 2 && h < 0.3)) l[0].push(q); else if (/interior/i.test(q.material.name)) l[1].push(q); }); return l; })()); l[0].forEach(hide); if (far) l[1].forEach(hide); }
    const u = this.root.userData; for (const t of u.tiles) { if (!t.visible) continue; if (t.position.z + u.P / 2 - Z < -200) { hide(t); continue; } (t.userData.spare ??= t.children.filter((q) => { if (!q.isMesh || q.isInstancedMesh) return false; const b = box(q); return b.max.y + q.position.y < 0.2 || (b.max.x - b.min.x < 0.03 && b.max.y < 1); })).forEach(hide); }
    return out;
  }
  bend(camZ, z) { return this.at(-z).x; } // old way of asking, use at()
  hall() { const [r, l, h] = this.root.userData.hall || { hwy: [14, 30, 8], rural: [9, 13, 8], city: [8.5, 18.4, 11] }[this.env]; return this.sd > 0 ? [r, l, h] : [l, r, h]; } // how far off the fronts stand that slide by in reflections
  // Is this mirror inside the picture? Those behind the driver's head are not worth drawing.
  mirrorSeen(m) { const v = (this.tv ??= V3()); m.g.getWorldPosition(v).project(this.cam); return v.z < 1 && Math.abs(v.x) < 1.25 && Math.abs(v.y) < 1.3; }
  render() {
    const r = this.r, C = this.cam; this.frame++; r.info.reset(); C.updateMatrixWorld(); this.cab = this.carG.visible; // test pages hide the cabin
    // On slow computers the cars reflect the sky only; coming back from that, the road is photographed afresh.
    if (this.lite) { if (this.fresh || this.skyLook !== this.look) this.around.fill(this.skyFor(this.look)); this.skyLook = this.look; }
    else if (this.fresh || this.skyLook) { this.skyLook = null; this.fresh = true; this.around.fill(this.skyFor(this.look)); this.shoot(true); } else if (this.to || this.settle > 0) { this.settle = this.to ? 18 : this.settle - 1; this.shoot(false); }
    if (!this.lite && (this.fresh || this.frame % 2)) this.around.slide(this.here, this.hall(), (s) => ROAD.heading(this.env, this.country, s) * this.sd);
    const wet = this.P.wet > 0.05 && !this.lite; this.fx.uReflOn.value = wet ? 1 : 0;
    const mirrorTurn = !wet || this.frame % 3 || this.fresh; // in the wet every third frame draws the reflection instead of a mirror, so no frame has to do both
    if (wet && (this.frame % 3 === 0 || this.fresh)) { const q = this.rcam; q.projectionMatrix.copy(C.projectionMatrix); q.projectionMatrixInverse.copy(C.projectionMatrixInverse); q.position.set(C.position.x, -C.position.y, C.position.z); q.rotation.set(-C.rotation.x, C.rotation.y, -C.rotation.z); q.updateMatrixWorld(); this.fx.uRMat.value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); this.draw(q, this.rrt, 1); }
    // one mirror per frame, in turn, so each is refreshed 20 times a second at 60 frames; all of them on the first frame of a scene
    const on = this.mirrorOn, list = on ? this.mir.filter((m) => this.mirrorSeen(m)) : []; for (const m of this.mir) m.g.visible = on;
    if (list.length && (mirrorTurn || list.some((m) => m.blank))) { const next = list[this.mirN++ % list.length], todo = this.fresh ? list : list.filter((m) => m.blank || (m === next && mirrorTurn)); const tip = -this.carG.rotation.x, lean = -this.carG.rotation.z; // only a hint of the car's pitch, or a hard stop would tip the car behind out of the glass just when it matters
      for (const m of todo) { m.blank = false; const c = m.cam, sd = m.side * this.sd; c.position.set(...m.from).applyMatrix4(this.carG.matrixWorld); c.rotation.set(-m.down + tip * 0.2, Math.PI + sd * m.out + this.carG.rotation.y, lean * 0.3); c.userData.door = m.side; m.mat.uniforms.rain.value = this.P.rain; m.mat.uniforms.cabin.value.copy(this.P.hor).multiplyScalar(0.012 * this.P.amb); this.sky.position.copy(c.position); this.draw(c, m.rt, 2); } this.sky.position.copy(C.position); }
    this.draw(C, this.rt, 0); this.shade(!this.lite); this.fresh = false; this.carG.visible = this.cab; r.setRenderTarget(null); r.render(this.pscene, this.pcam);
  }
}
