// Standing water that mirrors what is above it, and the spray when a wheel goes through.
import * as THREE from '../../../lib/three.module.js';
import { keep, flat, std, M } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { px } from '../kit/tex.js';
import { pondAlpha } from './pond.js';

const ripple = () => keep('ripple', () => { const n = 256, a = T.tileNoise(n, 16), b = T.tileNoise(n, 41), h = (i) => a[i] * 0.7 + b[i] * 0.3; return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const X = i % n, r = i - X + ((X + 1) % n), d = (i + n) % (n * n); return [128 + (h(i) - h(r)) * 260, 128 + (h(i) - h(d)) * 260, 255, 255]; }), { srgb: false, repeat: true }); });
export const pond = () => keep('pond', () => flat({ color: 0x15191b, roughness: 0.03, metalness: 0.35, envMapIntensity: 0.58, alphaMap: pondAlpha(), normalMap: ripple(), normalScale: new THREE.Vector2(0.22, 0.22), opacity: 0.9, polygonOffsetFactor: -4 }));
// Water standing in a dip. It is a mirror: seen from a car, low over it, the far part is as bright as the sky and shows trees and
// lamps upside down; close by one looks down into it, and it is dark and a little brown. No raised edge: it thins out into wet
// asphalt, further along the wheel ruts and on the low (kerb) side. Rain makes rings on it, wind small ripples. Whoever drives
// through throws up two sheets of water and leaves churned, paler tracks (a.sp, set by FX.water). World lends its picture of the
// scene upside down (scene.userData.fx, only in the wet); otherwise the surroundings kept for shiny cars are used.
const none = { uWet: { value: 0 }, uReflOn: { value: 0 }, uRefl: { value: null }, uRMat: { value: new THREE.Matrix4() }, uTime: { value: 0 } }, wash = { value: new THREE.Vector4(0, 0, 0, 0) };
const fxOf = Object.fromEntries(Object.keys(none).map((k) => [k, { value: none[k].value }])), borrow = (scene) => { const f = scene.userData.fx || none; for (const k in fxOf) fxOf[k].value = f[k].value; };
const puddle = () => keep('puddle', () => {
  const m = std({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.04, metalness: 0 }); m.defines = { ...m.defines, ROAD_FX: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fxOf, { uWash: wash }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent; varying vec2 vAt; varying vec2 vKey;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt=position.xz; vKey=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; varying vec2 vAt; varying vec2 vKey; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; uniform vec4 uWash; float gDeep=0., gFoam=0.; vec2 gTilt=vec2(0.);
      float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      vec2 rings(vec2 p, float off){ p+=off*vec2(3.7,5.3); vec2 c=floor(p), o=vec2(0.); float q=hh(c+off), t=uTime*1.35+q*7., n=floor(t); t-=n; vec2 at=c+.5+.24*(vec2(hh(c+n*1.7+off),hh(c.yx+n*2.3+off))-.5); vec2 d=p-at; float r=length(d)+1e-4, w=r-t*.36; return d/r*sin(w*58.)*exp(-w*w*900.)*(1.-t)*(1.-t); }`)
    .replace('#include <map_fragment>', `
      vec2 k=vKey.x*vec2(13.1,7.7); float X=vAt.x, Z=vAt.y, far=distance(vBent,cameraPosition);
      float rut=exp(-pow((abs(X+.2)-.8)/.36,2.)), side=clamp((X-.4)/(X>.4?2.15:2.35),-1.6,1.6), len=Z/(vKey.y*.5);
      float dp=1.-pow(abs(side),2.2)-len*len*1.05+rut*.3+(vn(vec2(X*.55,Z*.2)+k)-.5)*1.25+(vn(vec2(X*1.5,Z*.62)+k*2.)-.5)*.55+(vn(vec2(X*5.,Z*2.6)+k)-.5)*.12;
      dp*=smoothstep(1.32,1.12,abs(len)); if(dp<-.3) discard; gDeep=smoothstep(0.,.75,dp); float film=smoothstep(-.02,.07,dp), damp=smoothstep(-.3,-.05,dp);
      float grain=vn(vec2(X*2.3,Z*.8)+k+3.); diffuseColor.rgb=mix(vec3(.05,.046,.038),mix(vec3(.115,.094,.062),vec3(.17,.138,.09),grain),gDeep);
      { float bz=Z+uWash.y, a=abs(abs(X-uWash.x)-.78); gFoam=uWash.z*film*smoothstep(-.6,.4,bz)*exp(-max(0.,bz)*.13)*smoothstep(.42,.05,a-.02*bz)*smoothstep(.34,.72,vn(vec2(X*5.,(Z+uWash.w)*1.5)+k)*.65+vn(vec2(X*13.,(Z+uWash.w)*5.))*.35); }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.38),gFoam*.8); diffuseColor.a=mix(damp*.42*(1.-uWet*.7),mix(.5,.95,gDeep),film);
      gTilt=(vec2(vn(vRaw.xz*2.1+vec2(uTime*.7,uTime*.3)),vn(vRaw.xz*2.3+vec2(9.,-uTime*.6)))-.5)*.05+(vec2(vn(vRaw.xz*7.+uTime*1.6),vn(vRaw.xz*7.3-uTime*1.5))-.5)*.05*smoothstep(40.,6.,far);
      float rn=smoothstep(.6,.95,uWet)*smoothstep(26.,7.,far); if(rn>.01) gTilt+=(rings(vRaw.xz*2.4,0.)+rings(vRaw.xz*3.1,1.)+rings(vRaw.xz*2.7,2.)+rings(vRaw.xz*3.6,4.))*.34*rn; gTilt+=(vec2(vn(vRaw.xz*4.+uTime*3.),vn(vRaw.zx*4.-uTime*3.))-.5)*gFoam*.6;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(.42,mix(.05,.6,gFoam),film);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mat3(viewMatrix)*normalize(vec3(gTilt.x,1.,gTilt.y)));')
    .replace('#include <opaque_fragment>', `{ vec3 vd=normalize(cameraPosition-vBent), up=normalize(vec3(gTilt.x,1.,gTilt.y)); float fr=.02+.98*pow(1.-clamp(dot(vd,up)*.92+.012,0.,1.),5.); vec3 rf;
      #ifdef USE_ENVMAP
        rf=getIBLRadiance(geometryViewDir,normalize(mat3(viewMatrix)*vec3(gTilt.x*.5,1.,gTilt.y*.5)),.05);
      #else
        rf=reflectedLight.indirectSpecular/max(fr,.05);
      #endif
      if(uReflOn>.5){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5+vec2(gTilt.x*.10,gTilt.y*.16)*mix(1.,.45,smoothstep(6.,40.,far)); rf=vec3(0.); for(int i=-2;i<=2;i++) rf+=textureLod(uRefl,clamp(ru+vec2(0.,float(i)*.006),.002,.998),.8).rgb*.2; }
      vec3 body=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; fr*=film*(1.-.75*gFoam); float ba=diffuseColor.a, al=1.-(1.-ba)*(1.-fr); outgoingLight=(body*ba*(1.-fr)+rf*fr+reflectedLight.directSpecular*film)/max(al,.001); diffuseColor.a=al; }
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'puddle'; return m; });
export default function water(a) {
  const g = new THREE.Group(), L = a.l * 1.3, geo = new THREE.PlaneGeometry(5.4, L, 1, Math.max(2, Math.round(L / 5))).rotateX(-Math.PI / 2), u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ((a.id * 0.618) % 1) * 9 + 1, a.l); // the shape is worked out in metres from the middle
  const m = mesh(geo, puddle(), 0.15, 0.018, 0, false); m.receiveShadow = true; m.renderOrder = 2; m.layers.set(2); m.onBeforeRender = (r, scene) => borrow(scene); g.add(m); g.userData.flip = 1; // the low side is the kerb side
  const F = [-1, 1].flatMap((sd) => Array.from({ length: 14 }, (_, i) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.mist, color: 0xd5dadc, transparent: true, depthWrite: false, opacity: 0 })); q.visible = false; g.add(q); return { q, sd, i }; }));
  let k = 0, c = 0, glow = 1, was = { x: 0, ds: 0, w: 1.8, v: 0 }; g.userData.lights = (o) => { glow = 1 - 0.86 * Math.min(1, o.night || 0); };
  g.userData.pose = (dt) => { if (a.sp) was = a.sp; k = a.sp ? Math.min(1, k + dt * 8) : Math.max(0, k - dt * 1.1); c += dt * 2.6; const h = Math.min(1.5, was.v / 13), up = Math.min(1, k * 1.6); wash.value.set(was.x - 0.15, was.ds, k, c * 2);
    for (const { q, sd, i } of F) { q.visible = !!a.sp && k > 0.01 || k > 0.35; if (!q.visible) continue; const p = (c + i / 14) % 1, y = 0.12 + Math.sin(p * 2.8) * 0.85 * h; q.position.set(was.x + sd * (was.w / 2 - 0.1 + p * 2.1 * h), y, -was.ds + 0.6 + p * 3.4 - (i % 3) * 1.3); q.scale.setScalar((0.5 + p * 1.5) * h); q.material.rotation = i * 2.1 + p * sd; q.material.color.setRGB(0.78 * glow, 0.82 * glow, 0.84 * glow); q.material.opacity = 0.95 * up * (1 - p) * Math.min(1, p * 8 + 0.3); } };
  return g;
}
