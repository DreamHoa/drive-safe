// Changes three.js itself: bends, headlights, street lamps, haze.
import * as THREE from '../../lib/three.module.js';
import { NODES, LAND, LIFT, LINE, LINE0, STREET, OPEN } from './course.js';

const BEND = `
uniform vec4 uRoad[${NODES}]; uniform vec4 uRoad0; attribute vec3 pin;
#ifdef USE_INSTANCING // plants and signs keep their shape: each turns about its own foot, or the crowns on the outside of a bend would be drawn out wide
#define ROAD_PIN vec3(instanceMatrix[3].x, instanceMatrix[3].z, .01)
#else
#define ROAD_PIN pin
#endif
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
  if (uRoad0.z == 0. || modelMatrix[3].y > ${LIFT / 2}.) return vec2(0., 1.); vec2 c, h, lim; vec3 pn = ROAD_PIN; roadLine(pn.z > 0. ? -(modelMatrix * vec4(0., 0., pn.y, 1.)).z : -p.z, c, h, lim); return h;
}
vec3 roadSpin(vec3 v, vec2 h){ return vec3(h.y * v.x - h.x * v.z, v.y, h.x * v.x + h.y * v.z); }
// the true place of a point of the straight world
vec3 roadPlace(vec3 p){
  #ifdef NOBEND
    return p;
  #endif
  if (modelMatrix[3].y > ${LIFT / 2}.) return p - vec3(0., ${LIFT}., 0.);
  vec3 pn = ROAD_PIN; if (pn.z > 0. && uRoad0.z > 0.) {
    vec3 q = (modelMatrix * vec4(pn.x, 0., pn.y, 1.)).xyz; vec2 c, h, lim, c1, h1, l1; roadLine(-q.z, c, h, lim); float x = roadSide(q.x, lim);
    if (pn.z > .5) { roadLine(-q.z + 6., c1, h1, l1); float k = (h1.x * h.y - h1.y * h.x) / 6.; if (pn.z < 8. && k * x > .4) return vec3(0., -900., 0.); x += sign(x) * max(0., k * sign(x)) * pn.z * pn.z * .5; } // where a bend is so tight that small houses on its inside would run into each other they are left out; inside a bend a long front stands back, or its ends would reach over the kerb
    vec3 v = roadSpin(p - vec3(q.x, 0., q.z), h); return vec3(c.x + h.y * x + v.x, v.y + roadRise(-q.z), c.y + h.x * x - uRoad0.x + v.z);
  }
  return roadBend(p);
}
// for street lamps on traffic: back from the true place to the straight road
vec4 roadBack(vec3 p){ vec2 q = vec2(p.x, p.z + uRoad0.x), c, h, l; float s = uRoad0.x - q.y; for (int i = 0; i < 4; i++) { roadLine(s, c, h, l); s += clamp(dot(q - c, vec2(h.x, -h.y)), -40., 40.); } roadLine(s, c, h, l); return vec4(dot(q - c, vec2(h.y, h.x)), -s, h); }
`;
// Changes the shaders of three.js itself, so that every material knows the bends, the street lamps and the haze. world.js calls
// this once, after all modules are there and before the first picture.
export function patchShaders() {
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
    if (uOpen.x > 0.) { // the replay looks from above: crowns over the road open up along the line of sight, with a soft rim
      float rim = min(max((abs(vViewPosition.x) - 4.2) / 1.6, (vViewPosition.z - 30.) / 8.), (length(vViewPosition) - 5.) / 3.); if (rim < fract(52.983 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard; }
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.85, .8, .6) * uStreet.w; // what street and house fronts throw back lights the whole crown
  #endif
  if (uStreet.x > 0.) { // street lamps every 30 m on both kerbs, and the light that falls out of the shops: x lamps, y side of the road, z shops
    vec3 at = vec3(vRoad.x, cameraPosition.y + dot(geometryPosition, viewMatrix[1].xyz), vRoad.y); IncidentLight lamp; lamp.visible = true; float dz = (fract(at.z / 30.) - .5) * 30.;
    for (int i = 0; i < 2; i++) { vec3 l = vec3((i == 0 ? 2.5 : -12.4) * uStreet.y - at.x, 8.5 - at.y, -dz); float d = length(l), fade = 1. - abs(dz * dz * dz) / 3375.; l /= d;
      lamp.color = vec3(1., .67, .37) * uStreet.x * smoothstep(-.15, .3, l.y) * (.25 + .75 * max(l.y, 0.) * max(l.y, 0.)) * 270. / (d * d + 14.) * fade; lamp.direction = normalize((viewMatrix * vec4(vRoad.w * l.x - vRoad.z * l.z, l.y, vRoad.z * l.x + vRoad.w * l.z, 0.)).xyz);
      #ifdef LEAF
        lamp.color *= vec3(.62, .74, .9);
      #endif
      RE_Direct( lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
    float x = at.x * uStreet.y, gap = x > -4.95 ? 11.4 - x : x + 21.3; if (gap > .15 && at.y < 3.) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .9, .76) * uStreet.z * exp(-gap / 3.2) * (.55 + .45 * sin(at.z * .83) * sin(at.z * .31)) * max(.2, dot(geometryNormal, viewMatrix[1].xyz));
  }
  #endif`;
for (const k of ['standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, { uStreet: { value: STREET }, uOpen: { value: OPEN } }); // one object for all materials
THREE.ShaderChunk.lights_pars_begin = '#ifdef STANDARD\nuniform vec4 uStreet; uniform vec2 uOpen; varying vec4 vRoad;\n#endif\n' + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.opaque_fragment = '#ifdef STANDARD\noutgoingLight = min(outgoingLight, vec3(9.));\n#endif\n' + THREE.ShaderChunk.opaque_fragment; // no single glint may flood the picture
// Haze glows towards a low sun.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('#ifdef USE_FOG', `#ifdef USE_FOG
  vec3 fogTint = fogColor;
  #if defined(STANDARD) && NUM_DIR_LIGHTS > 0
    fogTint += directionalLights[0].color * .1 * pow(max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.), 9.);
  #endif
  #define fogColor fogTint`);
}
