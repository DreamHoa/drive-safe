// The sky and the light that comes from it. Photographs of four skies: site/img/sky_*.webp; how they are used: looks.js.
import * as THREE from '../../lib/three.module.js';
import { col } from '../models/kit/colour.js';
import { picture } from '../models/kit/files.js';
import { V3 } from '../models/kit/shape.js';
import { COL } from './looks.js';
import { Surround } from './reflect.js';

const PICS = ['day', 'overcast', 'rain', 'dusk'];
export const FILES = PICS.length;
export const loadSkies = (tx, tick) => PICS.map(async (k) => { const t = (tx['sky_' + k] = await picture('img/sky_' + k, { srgb: false, repeat: false, aniso: 1 })); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; tick(); });
export function buildSky(view) {
  view.skyU = { zen: { value: col(0) }, hor: { value: col(0) }, sun: { value: V3(0, 1, 0) }, sunC: { value: col(0xffffff) }, cc: { value: col(0xffffff) }, night: { value: 0 }, disc: { value: 1 }, ta: { value: null }, tb: { value: null }, va: { value: new THREE.Vector4() }, vb: { value: new THREE.Vector4() }, yaw: { value: new THREE.Vector2() }, mx: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: view.skyU, toneMapped: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sun,sunC,cc; uniform float night,disc,mx; uniform sampler2D ta,tb; uniform vec4 va,vb; uniform vec2 yaw;
    float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
    // the upper half of a real sky; the sun stands in the middle of the picture. Stored as the square root of brightness / 4.
    vec3 pic(sampler2D t,vec4 v,vec3 r,float w,vec3 plain){ if(v.w<.5) return plain; vec3 c=textureLod(t,vec2(.5+(atan(r.x,-r.z)-w)/6.28318,clamp(asin(r.y)/1.5708,.002,.998)),0.).rgb; return mix(hor,c*c*4.*v.rgb,smoothstep(-.005,.05,r.y)); }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(y,.46)); vec3 r=normalize(vec3(v.x,y,v.z)); c=mix(pic(ta,va,r,yaw.x,c),pic(tb,vb,r,yaw.y,c),mx);
      float s=max(dot(v,normalize(sun)),0.); c+=sunC*disc*(pow(s,90.)*.2+smoothstep(.99985,.99995,s)*24.);
      if(night>.3&&v.y>.05){ vec2 g=v.xz/v.y*160.; float st=step(.9992,h(floor(g)+.5)); vec2 gf=fract(g)-.5; c+=st*vec3(.1)*smoothstep(.45,.1,length(gf))*smoothstep(.1,.5,v.y)*night; }
      gl_FragColor=vec4(c,1.); }` });
  view.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), m); view.sky.frustumCulled = false; view.sky.renderOrder = -10; view.scene.add(view.sky); view.around = new Surround(view.r); view.scene.environment = view.around.out.texture;
}
export function lightAt(view, z) { const d = (view.sunNow ??= V3()), w = view.P.sun, c = Math.cos(view.course), k = Math.sin(view.course); d.set(c * w.x + k * w.z, w.y, c * w.z - k * w.x); view.sky.rotation.y = view.course; // sky, sun and hills keep their place while the road turns
  view.sun.target.position.set(0, 0, z - 32); view.sun.position.set(d.x * 190, d.y * 190, z - 32 + d.z * 190); }
export function skyParams(view, p) { const u = view.skyU; for (const k of COL) u[k].value.copy(p[k]); u.sun.value.copy(p.sun); u.night.value = p.night; u.disc.value = p.disc; const T0 = (q) => (q.t?.isTexture ? q.t : view.tx[q.t] || view.tx.sky_day); u.ta.value = T0(p.pa); u.tb.value = T0(p.pb); u.va.value.copy(p.pa.v); u.vb.value.copy(p.pb.v); u.yaw.value.set(p.pa.yaw, p.pb.yaw); u.mx.value = p.mix; }
export function buildLights(view) {
  view.sun = new THREE.DirectionalLight(0xffffff, 3); view.sun.castShadow = true; view.sun.shadow.mapSize.set(2048, 2048); const c = view.sun.shadow.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.near = 1; c.far = 340; view.sun.shadow.bias = -0.0004; view.sun.shadow.normalBias = 0.05; view.scene.add(view.sun, view.sun.target); view.town = new THREE.HemisphereLight(0xffd9ae, 0x8a7a68, 0); view.scene.add(view.town); view.scene.fog = new THREE.FogExp2(0xffffff, 0.001); view.scene.userData.fx = view.fx; /* props.js reads the wet-road reflection from here */
  view.heads = [-0.62, 0.62].map((x) => { const s = new THREE.SpotLight(0xfff0dc, 0, 170, 0.62, 0.9, 1.1); s.position.set(x, 0.72, -2.3); s.target.position.set(x * 1.4 + 0.5, -0.35, -36); return s; });
  view.headG = new THREE.Group(); for (const s of view.heads) view.headG.add(s, s.target); view.scene.add(view.headG); // apart from the car body: hiding a light would recompile every material
}
