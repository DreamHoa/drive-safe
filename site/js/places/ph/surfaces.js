// Road surface, painted walls, cables and kerbs of this country.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../../models/kit/tex.js';
import { surface } from '../kit/surfaces.js';
import { TX } from './stock.js';

// ---- materials
const worn = (n, a, b) => { const f = T.tileNoise(n, a), g = T.tileNoise(n, b); return (i) => f[i] * 0.55 + g[i] * 0.45; };
export function kerbTex(c1, c2) { const n = 256, f = worn(n, 7, 60), g = T.tileNoise(n, 24); return T.canvasTex(n, n, (q) => { const d = q.createImageData(n, n); for (let i = 0; i < n * n; i++) { const x = i % n, a = x < n / 2 ? c1 : c2, w = Math.min(1, Math.max(0, (f(i) - 0.5) * 7)), k = 0.82 + 0.3 * g[i], con = [132, 128, 120]; for (let j = 0; j < 3; j++) d.data[i * 4 + j] = (a[j] * (1 - w) + con[j] * w) * k; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); }, { repeat: true }); }
// baked pictures: alpha 0.5..1 = how much of the surface takes the instance colour. Rain darkens and polishes them; dark window glass always shines.
export function baked(w, n) {
  const m = new THREE.MeshStandardMaterial({ defines: { STANDARD: '', ROAD_FX: 1 }, map: TX[n], vertexColors: true, roughness: 0.92, ...(TX[n + '_e'] ? { emissiveMap: TX[n + '_e'], emissive: 0xffffff, emissiveIntensity: 0 } : {}) });
  m.onBeforeCompile = (s) => { s.uniforms.uWet = w.fx.uWet; s.uniforms.uDark = w.phM.dark; s.uniforms.uGlow = w.phM.glow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; uniform float uWet, uDark, uGlow;')
    .replace('#include <emissivemap_fragment>', `vec3 lampK=totalEmissiveRadiance;\n#include <emissivemap_fragment>\n { vec3 c=floor(vec3(vRaw.x*.5,(vRaw.y+.3)/3.1,vRaw.z/2.7)); float a=fract(sin(dot(c,vec3(12.9,78.2,37.7)))*437.5), b=fract(a*57.3); totalEmissiveRadiance*=mix(vec3(1.,.70,.40),vec3(.82,.93,1.),step(.62,a))*mix(.16,.85,b*b)*(vRaw.y<3.4?1.9:1.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.52)*uGlow*exp(-max(0.,vRaw.y-2.5)*.16)*(.6+.4*cos(vRaw.z*.2)); if(tx.a<.3){ float own=fract(dot(floor(vRaw.zz/vec2(11.,17.)),vec2(.37,.61))); totalEmissiveRadiance=lampK*tx.rgb*mix(vec3(1.,.84,.62),vec3(.86,.95,1.),step(.5,fract(own*7.3)))*(own<.72?.30:.04); } /* lamps inside the shops */ }`)
    .replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); float pm=clamp(tx.a*2.-1.,0.,1.), glz=(1.-pm)*smoothstep(.030,.012,dot(tx.rgb,vec3(.33))); diffuseColor.rgb*=tx.rgb;')
    .replace('#include <color_fragment>', '#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)\n diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,pm);\n#endif\n diffuseColor.rgb*=mix(1.,.72,uWet)*mix(1.,mix(.10,1.,smoothstep(17.,3.,vRaw.y)),uDark); /* street light does not reach up there */')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,uWet),.16,glz);'); }; m.customProgramCacheKey = () => 'phbaked'; return m;
}
export function signMat(n) { return new THREE.MeshStandardMaterial({ map: TX[n], emissiveMap: TX[n], emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55 }); }
// Cables: a ribbon always turned to the eye. Far away it keeps a minimum width and fades instead, so it does not flicker.
export function wireMat() {
  const m = new THREE.MeshBasicMaterial({ color: 0x0b0c0d, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 along; varying float vThin;').replace('#include <begin_vertex>', 'vec3 w0=(modelMatrix*vec4(position,1.)).xyz, wp=roadPlace(w0), vd=cameraPosition-wp; vec2 rh=roadTurn(w0); float dd=length(vd), hw=max(abs(along.w),dd*.00062); vThin=min(1.,abs(along.w)/hw+.12); vec3 transformed=position+roadSpin(normalize(cross(vd,roadSpin(along.xyz,rh)))*hw*sign(along.w),vec2(-rh.x,rh.y));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <color_fragment>', 'diffuseColor.a*=vThin;'); }; m.customProgramCacheKey = () => 'phwire'; return m;
}
// Road surface. Based on World.roadFx (tyre tracks, stains, water film), with what is typical here: concrete slabs with tarred
// joints, slabs replaced by asphalt, utility trenches, alligator cracks, an asphalt overlay that ends in a ragged edge.
export function roadMat(w, tex, o) {
  const m = surface(w, { color: o.color }, tex, o.uv ?? 1.35, o.bump ?? 0.9), f = (x) => Number(x).toFixed(3), W = o.w, key = 'phroad' + JSON.stringify(o); m.defines = { ...(m.defines || {}), ROAD_FX: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, w.fx); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet,uTime,uReflOn; uniform sampler2D uRefl; uniform mat4 uRMat; float gPud=0.;
      float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      float cells(vec2 p){ vec2 n=floor(p),f=fract(p),g,r,mr; float d=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ g=vec2(i,j); r=g+vec2(hh(n+g),hh(n+g+57.))-f; if(dot(r,r)<d){ d=dot(r,r); mr=r; } } d=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ g=vec2(i,j); r=g+vec2(hh(n+g),hh(n+g+57.))-f; if(dot(mr-r,mr-r)>.0001) d=min(d,dot(.5*(mr+r),normalize(r-mr))); } return d; } // distance to the nearest edge of a crazed pattern
      float ln(float d,float r){ float a=fwidth(d)*.75+1e-4; return smoothstep(r+a,r-a,d)*min(1.,r/a*1.2); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 rp=vec2(vRaw.x,mod(-vRaw.z,${f(o.zmod)})); float far=smoothstep(160.,40.,length(vRaw-cameraPosition)); float big=vn(rp*vec2(.31,.07))*.6+vn(rp*vec2(1.1,.23)+7.)*.4; diffuseColor.rgb*=.80+.40*big;${o.slab ? ' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.04,1.,.93),.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.262,.255,.238),.5)*1.18;' : ''}
      float lx=abs(fract((vRaw.x-(${f(o.x0)}))/${f(W)}+.5)-.5)*${f(W)}; float tr=exp(-pow((lx-.8)/.32,2.));
      ${o.slab ? `
      float jw=.03*(vn(rp*vec2(.9,7.))-.5), row=floor((vRaw.x-(${f(o.x0 + W / 2)}))/${f(W)}); vec2 id=vec2(row+20.,floor(rp.y/${f(o.slab)})); float jz=abs(fract(rp.y/${f(o.slab)}+.5)-.5)*${f(o.slab)}, jx=${f(W / 2)}-lx, r1=hh(id*1.7+3.), r2=hh(id*2.3+11.);
      diffuseColor.rgb*=.86+.26*r1; diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,1.,.93),r2);
      diffuseColor.rgb*=1.-.13*tr-.20*exp(-lx*lx*5.)*(.6+.5*vn(rp*vec2(.8,.12)));
      float e=min(jz,jx); diffuseColor.rgb*=1.-.22*smoothstep(.5,.0,e)*vn(rp*2.3+4.); // edges of the slabs wear first
      float ck=cells(rp*vec2(.34,.27)+id*3.7+.16*vn(rp*2.7)+.05*vn(rp*12.)); float crk=ln(ck*3.,.016)*step(.55,r2)*far; crk=max(crk,.7*ln(cells(rp*vec2(3.4,2.9)+.4*vn(rp*4.)),.03)*step(.9,r1)*far); diffuseColor.rgb*=1.-.55*crk;
      float ed=.10*(vn(rp*3.7)-.5)+.05*(vn(rp*11.)-.5), pat=step(.905,hh(id*3.1+5.))*smoothstep(0.,.05,min(jz,jx)-.03+ed); float tx0=rp.x-(${f(o.trench ?? 99)}); pat=max(pat,smoothstep(.62,.56,abs(tx0)+ed*.8)*step(.3,vn(vec2(rp.y*.021,3.))));
      vec3 asph=vec3(.050,.051,.053)*(.75+.6*texture2D(map,vMapUv*2.3).g)*(.8+.5*vn(rp*vec2(.7,.3)+2.)); diffuseColor.rgb=mix(diffuseColor.rgb,asph,pat*.93);
      float jt=max(ln(abs(jz+jw*.4),.016+.02*r2),ln(abs(jx+jw*.3),.012)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),jt*.85*(1.-pat));` : `
      diffuseColor.rgb*=1.-.16*tr-.13*exp(-lx*lx*8.);
      float seam=ln(abs(lx-${f(W / 2)}+.12+.03*vn(rp*vec2(0.,.6))),.012); diffuseColor.rgb*=1.-.35*seam;
      float al=smoothstep(.60,.76,vn(rp*vec2(.16,.045)+31.))*smoothstep(1.2,.5,abs(lx-.8))*far; if(al>.02) diffuseColor.rgb*=(1.-.12*al)*(1.-.5*al*ln(cells(rp*vec2(7.6,6.2)+.5*vn(rp*6.)),.045)); // alligator cracks in the wheel tracks
      float cr=cells(rp*vec2(.46,.13)+.22*vn(rp*vec2(3.1,1.7))+.05*vn(rp*13.)); diffuseColor.rgb*=1.-.5*ln(cr*3.,.017)*${f(o.crack ?? 1)}*smoothstep(.42,.5,vn(rp*vec2(.3,.09)+9.))*far;
      vec2 pc=floor(vec2(rp.x/2.4,rp.y/6.)), pf=fract(vec2(rp.x/2.4,rp.y/6.))-.5; float ph=hh(pc+17.); vec2 ps=vec2(.22+.24*hh(pc+3.),.14+.32*hh(pc+8.)); float pe=max((abs(pf.x)-ps.x)*2.4,(abs(pf.y)-ps.y)*6.)+.05*(vn(rp*6.)-.5); float pat=step(${f(1 - (o.patch ?? 0.06))},ph)*smoothstep(.02,-.02,pe); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(hh(pc+2.)>.5?.62:1.28),pat); diffuseColor.rgb*=1.-.5*step(${f(1 - (o.patch ?? 0.06))},ph)*ln(abs(pe),.018);
      ${o.shoulder ? `float sx=max(rp.x-(${f(o.shoulder[1])}),(${f(o.shoulder[0])})-rp.x)+.16*(vn(rp*vec2(0.,1.3))-.5)+.06*(vn(rp*5.)-.5); float sh=smoothstep(-.015,.03,sx); vec3 con=vec3(.285,.275,.255)*(.62+.75*texture2D(map,vMapUv*.7).g)*(.78+.42*vn(rp*vec2(.9,.2)+40.)); float sj=abs(fract(rp.y/3.+.5)-.5)*3.; con*=1.-.6*ln(sj+.02*vn(rp*3.),.012); con*=1.-.5*ln(cr*2.,.012)*step(.45,vn(rp*vec2(.4,.13)+61.)); con=mix(con,vec3(.21,.175,.125),smoothstep(.5,.8,vn(rp*vec2(.55,.10)+80.)+max(0.,sx-1.2)*.35)*.7); diffuseColor.rgb=mix(diffuseColor.rgb,con,sh); tr*=1.-sh;` : ''}`}
      gPud=uWet*smoothstep(.42,.74,vn(rp*vec2(.5,.13)+21.)*.62+vn(rp*vec2(2.1,.6))*.2+tr*.24); diffuseColor.rgb*=mix(1.,${o.slab ? '.62' : '.5'},uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor-.12*tr, mix(.42,.07,gPud), min(1.,uWet*1.2));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal, nonPerturbedNormal, clamp(gPud*1.1+uWet*.35,0.,.97)));')
      .replace('#include <opaque_fragment>', `if(uWet*uReflOn>.02){ vec4 rc=uRMat*vec4(vBent,1.); vec2 ru=rc.xy/rc.w*.5+.5; vec2 jig=(normal.xy)*.02*(1.-gPud)+ (vn(rp*9.+vec2(0.,uTime*7.))-.5)*.006*gPud; vec3 vd=normalize(cameraPosition-vBent); float fr=.03+.97*pow(1.-clamp(vd.y,0.,1.),5.); vec3 rf=vec3(0.); float lod=mix(4.2,1.2,gPud); for(int i=-2;i<=2;i++) rf+=textureLod(uRefl,clamp(ru+jig+vec2(0.,float(i)*.011*(1.6-gPud)),.002,.998),lod).rgb*(.2); outgoingLight=mix(outgoingLight,rf,clamp(fr*uWet*(.42+.58*gPud),0.,.92)); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => key; return m;
}
// large soft stains on plain ground so the small repeated picture does not show
export function macro(m, k, uWet, gray = 0, gain = 1, bare = 0, rows = 0) { // bare: [middle of the road, distance where grass begins]; rows: metres between planted rows of rice
  m.defines = { ...(m.defines || {}), ROAD_FX: 1 }; m.onBeforeCompile = (s) => { s.uniforms.uWet = uWet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; varying vec3 vBent;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRaw; varying vec3 vBent; uniform float uWet; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>\n vec2 rp=vec2(vRaw.x,mod(-vRaw.z,2400.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),${gray.toFixed(2)})*${gain.toFixed(2)}; float mq=vn(rp*.13)*.45+vn(rp*.55+9.)*.35+vn(rp*2.1+4.)*.2; diffuseColor.rgb*=mix(1.,.45+1.1*mq,${k.toFixed(2)})*mix(1.,.72,uWet); ${bare ? `float bd=abs(rp.x-(${bare[0].toFixed(2)}))-${bare[1].toFixed(2)}, br=max(smoothstep(.35,-.35,bd+1.3*(vn(rp*vec2(1.1,.45)+5.)-.5)+.7*(vn(rp*3.7)-.5)), .75*smoothstep(.60,.74,vn(rp*vec2(.5,.33)+70.)+.12*(vn(rp*5.)-.5))*smoothstep(9.,3.,bd)); float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.215,.180,.132)*(.55+2.2*lm+.35*vn(rp*vec2(.6,.2)+3.)),br);` : ''}${rows ? `{ vec2 rq=rp/${rows.toFixed(2)}, wq=fwidth(rq); vec2 fq=abs(fract(rq+.12*(vn(rp*3.)-.5))-.5)*2., on=smoothstep(1.2,.4,wq); float clump=mix(.55,smoothstep(.95,.2,fq.x),on.x)*mix(.62,smoothstep(1.05,.25,fq.y),on.y); diffuseColor.rgb*=.55+1.25*clump; float wind=vn(rp*vec2(.11,.23)+31.); diffuseColor.rgb*=mix(vec3(.86,.92,.8),vec3(1.22,1.10,1.02),smoothstep(.25,.8,wind)); diffuseColor.rgb*=.86+.28*vn(rp*vec2(.9,.35)+13.); }` : ''}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor*=mix(1.,.6,uWet);'); }; m.customProgramCacheKey = () => 'phmacro' + k + gray + gain + bare + rows; return m;
}
export function dull(m) { const own = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s) => { own(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.94);'); }; m.customProgramCacheKey = () => 'dull' + key.call(m); return m; } // real leaves are dusty: less pure green
