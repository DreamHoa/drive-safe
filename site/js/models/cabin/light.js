// Light inside the car: how much sun gets in, leather, seams.
import * as THREE from '../../../lib/three.module.js';
import { V3 } from '../kit/shape.js';
import * as T from '../kit/tex.js';

export const DX = -0.36; // the driver's middle
// ---- light inside the car
export const U = { sun: { value: V3(0, 1, 0) }, sd: { value: 1 }, lum: { value: 1 }, night: { value: 0 }, v: { value: 0 }, rpm: { value: 0 }, dg: { value: V3(-1, -1, 0) }, ind: { value: new THREE.Vector2() }, abs: { value: 0 }, spin: { value: 0 }, eye: { value: V3() }, s: { value: 0 }, map: { value: null }, veil: { value: new THREE.Color() }, veilSun: { value: new THREE.Color() } };
// How much sun reaches a point: it comes in through the glass, past the roof, the pillars and the window ledges.
export const SUN = `uniform vec3 uSun; varying vec3 vCar;
  float rayGap(vec3 p,vec3 d,vec3 a,vec3 b){ vec3 u=b-a,w=p-a; float uu=dot(u,u),ud=dot(u,d),k=clamp((dot(u,w)-ud*dot(d,w))/max(uu-ud*ud,1e-4),0.,1.); vec3 c=a+u*k-p; float t=dot(c,d); return t<0.?9.:length(c-d*t); }
  float sunIn(vec3 p){ vec3 d=uSun; float l=1.; float t=(1.5-p.y)/max(d.y,.02); vec3 q=p+d*t; l*=1.-smoothstep(.6,.68,q.z)*(1.-smoothstep(.68,.74,abs(q.x)))*step(q.z,2.1);
    float s=((d.x<0.?-.9:.9)-p.x)/(abs(d.x)<.01?.01:d.x); vec3 e=p+d*s; if(abs(p.x)<.86) l*=max(smoothstep(.915,.945,e.y),step(e.z,-.1)*step(.8,e.y));
    for(int i=0;i<2;i++){ float m=i==0?-1.:1.; l*=smoothstep(.022,.05,rayGap(p,d,vec3(m*.97,.7,-.083),vec3(m*.68,1.5,.66))); } return l; }`;
const FIX = {
  // Cabin materials write alpha 0, which tells the final image pass that no rain-covered glass lies in front of them.
  end: '#include <dithering_fragment>\n gl_FragColor.a = 0.;',
  sun: THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sunIn(vCar);'),
  // The dashboard top: defroster slots along the glass, a stitched seam before the front edge. Below its edge it gets dark towards the feet.
  dash: `#include <color_fragment>
    float deep=1.; { vec3 p=vCar; deep=mix(1.,.16,smoothstep(.80,.60,p.y)*step(-.2,p.z)*step(p.z,.75)); diffuseColor.rgb*=deep;
      if(p.y>.79&&p.y<.86&&p.z<.06&&abs(p.x)<.86){ float u=p.x/.93, w=max(fwidth(p.z),1e-4), z1=p.z-(-.012-.05*u*u), z2=p.z-(-.415+.1*u*u);
        float g=1.-smoothstep(.0012,.0012+w,abs(z1)); diffuseColor.rgb*=1.-.75*g; float wx=max(fwidth(p.x),1e-4), st=smoothstep(.5+wx/.008,.5-wx/.008,abs(fract(p.x/.008)-.5)*2.-.12);
        float th=(1.-smoothstep(.0007,.0007+w,abs(abs(z1)-.0055)))*mix(st,.55,clamp(wx/.004,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.155,.145),th*.7);
        float sl=(1.-smoothstep(.013,.013+w,abs(z2)))*(1.-smoothstep(.60,.605,abs(p.x))), rib=smoothstep(.25,.4,abs(fract(p.x/.014)-.5)); diffuseColor.rgb*=1.-sl*mix(.9,.55,mix(rib,.5,clamp(wx/.007,0.,1.)));
        float jo=1.-smoothstep(.0008,.0008+wx,abs(abs(p.x)-.66)); diffuseColor.rgb*=1.-.6*jo*step(z1,-.02); } }`,
};
// at: '' fixed in the car, 'D' the dashboard with its seams, 'W' on the steering wheel (own coordinates, turned with it)
export const inside = (m, at = '') => {
  m.onBeforeCompile = (s) => { s.uniforms.uSun = U.sun; s.uniforms.uSpin = U.spin; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; uniform float uSpin;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCar=position;' + (at === 'W' ? ` { float c=cos(uSpin),s=sin(uSpin); vec2 r=vec2(c*position.x-s*position.y,s*position.x+c*position.y); vCar=vec3(${DX},.829,.56)+vec3(r.x,r.y*.913,-r.y*.408); }` : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SUN).replace('#include <lights_fragment_begin>', FIX.sun).replace('#include <dithering_fragment>', FIX.end); if (at === 'D') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', FIX.dash); };
  m.customProgramCacheKey = () => 'inside' + at; return m;
};

// leather grain: rounded pebbles with creases between them, as a normal map
export const grain = () => { const n = 256, c = 26, pt = []; for (let i = 0; i < c * c; i++) pt.push([T.rand(), T.rand()]); const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = x / n * c, gy = y / n * c, ix = Math.floor(gx), iy = Math.floor(gy); let a = 9, b = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pt[((iy + j + c) % c) * c + ((ix + i + c) % c)], d = Math.hypot(ix + i + q[0] - gx, iy + j + q[1] - gy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * n + x] = Math.min(1, (b - a) * 2.6); }
  return T.canvasTex(n, n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], l = Math.hypot(dx, dy, 1.1); im.data[o] = 128 - 127 * dx / l; im.data[o + 1] = 128 + 127 * dy / l; im.data[o + 2] = 128 + 127 * 1.1 / l; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }, { srgb: false, repeat: true }); };
