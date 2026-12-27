// The inside of the player's car: dashboard, instruments, centre screen, steering wheel, doors, seats, and what the
// dashboard throws back off the windscreen. A generic modern saloon, no maker's marks.
// Metres from the middle of the car on the ground: x right, y up, z backwards; left-hand drive. For left-hand traffic
// World reflects the whole car (scale.x = -1); only the displays have to be turned back, which `sd` does.
import * as THREE from '../lib/three.module.js';
import * as T from './tex.js';
import { rb, mesh as part } from './models.js';

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), V3 = (...a) => new THREE.Vector3(...a), DX = -0.36; // DX: the driver's middle
export function mergeG(list) { const P = [], N = [], U = [], C = [], paint = !!list[0]?.attributes.color; // colours are kept if the first piece has them, then all must
  for (let g of list) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); U.push(g.attributes.uv.array); if (paint) C.push(g.attributes.color.array); } const cat = (l) => { const o = new Float32Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; }; const g = new THREE.BufferGeometry(); if (list.some((q) => q.attributes.pin)) g.setAttribute('pin', new THREE.BufferAttribute(cat(list.map((q, i) => (q.attributes.pin ? (q.index ? q.toNonIndexed() : q).attributes.pin.array : new Float32Array(P[i].length)))), 3)); // see World.pin()
  if (paint) g.setAttribute('color', new THREE.BufferAttribute(cat(C), list[0].attributes.color.itemSize)); g.setAttribute('position', new THREE.BufferAttribute(cat(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cat(U), 2)); return g; }
// a smooth sheet from f(u, v) -> [x, y, z], u and v running 0..1
export const sheet = (nu, nv, f) => { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); P.push(...q); U.push(q[0] * 3 + q[1] * 2, q[2] * 3); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
// upholstery: a box with all edges softly rounded, smooth to look at
export const pad = (w, h, d, n = 4) => { const e = (v) => Math.sign(v) * Math.abs(v) ** (2 / n); return sheet(28, 18, (i, j) => { const a = i * 6.2832, b = (j - 0.5) * 3.1416; return [e(Math.cos(b)) * e(Math.cos(a)) * w / 2, e(Math.sin(b)) * h / 2, e(Math.cos(b)) * e(Math.sin(a)) * d / 2]; }); };
export const bar = (a, b, w, d, top = 1) => { const v = b.clone().sub(a), g = new THREE.CylinderGeometry(0.5 * top, 0.5, v.length(), 18, 1), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * (w + d) * 4.5, t.getY(i) * v.length() * 3); g.scale(w, 1, d); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }; // oval post between two points
// a smooth line through points, so profiles can be written as a few corners
const curve = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([z, y]) => V3(0, y, z)), false, 'centripetal'); return (t) => c.getPoint(t); };

// ---- light inside the car
const U = { sun: { value: V3(0, 1, 0) }, sd: { value: 1 }, lum: { value: 1 }, night: { value: 0 }, v: { value: 0 }, rpm: { value: 0 }, dg: { value: V3(-1, -1, 0) }, ind: { value: new THREE.Vector2() }, abs: { value: 0 }, spin: { value: 0 }, eye: { value: V3() }, s: { value: 0 }, map: { value: null }, veil: { value: new THREE.Color() }, veilSun: { value: new THREE.Color() } };
// How much sun reaches a point: it comes in through the glass, past the roof, the pillars and the window ledges.
const SUN = `uniform vec3 uSun; varying vec3 vCar;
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
const inside = (m, at = '') => {
  m.onBeforeCompile = (s) => { s.uniforms.uSun = U.sun; s.uniforms.uSpin = U.spin; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar; uniform float uSpin;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCar=position;' + (at === 'W' ? ` { float c=cos(uSpin),s=sin(uSpin); vec2 r=vec2(c*position.x-s*position.y,s*position.x+c*position.y); vCar=vec3(${DX},.829,.56)+vec3(r.x,r.y*.913,-r.y*.408); }` : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SUN).replace('#include <lights_fragment_begin>', FIX.sun).replace('#include <dithering_fragment>', FIX.end); if (at === 'D') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', FIX.dash); };
  m.customProgramCacheKey = () => 'inside' + at; return m;
};

// leather grain: rounded pebbles with creases between them, as a normal map
const grain = () => { const n = 256, c = 26, pt = []; for (let i = 0; i < c * c; i++) pt.push([T.rand(), T.rand()]); const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = x / n * c, gy = y / n * c, ix = Math.floor(gx), iy = Math.floor(gy); let a = 9, b = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pt[((iy + j + c) % c) * c + ((ix + i + c) % c)], d = Math.hypot(ix + i + q[0] - gx, iy + j + q[1] - gy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * n + x] = Math.min(1, (b - a) * 2.6); }
  return T.canvasTex(n, n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], l = Math.hypot(dx, dy, 1.1); im.data[o] = 128 - 127 * dx / l; im.data[o + 1] = 128 + 127 * dy / l; im.data[o + 2] = 128 + 127 * 1.1 / l; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }, { srgb: false, repeat: true }); };

// ---- instruments: the fixed print is one picture, everything that moves is drawn by the shader
const FACE = [1024, 368], SCREEN = [640, 384]; // sizes in the picture: cluster on top, a row of digits, the centre screen
const dial = (v, max) => (225 - 270 * v / max) * Math.PI / 180;
function print() {
  return T.canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = (px, w = 500) => `${w} ${px}px "Helvetica Neue",Arial,sans-serif`;
    const ring = (cx, cy, max, step, big, lab, unit) => { g.lineCap = 'butt'; for (let v = 0; v <= max + 1e-6; v += step) { const a = dial(v, max), b = Math.abs(v / big - Math.round(v / big)) < 1e-6, r0 = b ? 128 : 139, c = Math.cos(a), s = -Math.sin(a), red = lab && v >= 6.5; g.strokeStyle = red ? '#ff3a2c' : b ? '#eef3f6' : '#8d979d'; g.lineWidth = b ? 6 : 3; g.beginPath(); g.moveTo(cx + c * r0, cy + s * r0); g.lineTo(cx + c * 154, cy + s * 154); g.stroke(); if (b) { g.fillStyle = red ? '#ff5a4a' : '#e6ecef'; g.font = F(lab ? 34 : 29); g.fillText(v, cx + c * 102, cy + s * 102 + 2); } } g.fillStyle = '#8d979d'; g.font = F(20); g.fillText(unit, cx, cy + 74); };
    ring(178, 186, 220, 10, 40, 0, 'km/h'); ring(846, 186, 8, 0.5, 1, 1, '×1000 r/min');
    g.fillStyle = '#aab4b9'; g.font = F(34); g.fillText('km/h', 512, 262); g.fillStyle = '#dfe6ea'; g.font = F(34, 600); g.fillText('D', 512, 322); g.fillStyle = '#59636a'; g.fillText('P  R  N', 418, 322);
    g.fillStyle = '#fff'; g.font = F(142, 500); for (let i = 0; i < 10; i++) g.fillText(i, i * 92 + 46, 440 + 8); // digits: 92 x 144 each from y = 368
    const x0 = 0, y0 = 520; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, ...SCREEN); g.clip(); // the centre screen; the map on its left is drawn by the shader
    g.fillStyle = '#11171c'; g.fillRect(392, 0, 248, 384); g.fillStyle = '#1b242b'; g.beginPath(); g.roundRect(408, 52, 216, 176, 12); g.roundRect(408, 242, 216, 126, 12); g.fill();
    const q = g.createLinearGradient(424, 68, 510, 150); q.addColorStop(0, '#e08a4e'); q.addColorStop(1, '#6a3f7d'); g.fillStyle = q; g.fillRect(424, 68, 84, 84); g.fillStyle = '#cfd8dd'; g.fillRect(522, 82, 84, 11); g.fillStyle = '#75828a'; g.fillRect(522, 106, 58, 9); g.fillRect(424, 168, 184, 5); g.fillStyle = '#4aa3e0'; g.fillRect(424, 168, 76, 5);
    g.fillStyle = '#dbe3e7'; for (const [x, k] of [[456, -1], [576, 1]]) { g.beginPath(); g.moveTo(x - 9 * k, 190); g.lineTo(x + 7 * k, 201); g.lineTo(x - 9 * k, 212); g.fill(); } g.fillRect(508, 190, 5, 22); g.fillRect(519, 190, 5, 22);
    g.font = F(46, 400); g.fillText('22.5°', 516, 292); g.fillStyle = '#75828a'; for (let i = 0; i < 6; i++) { g.fillStyle = i < 3 ? '#4aa3e0' : '#3a464e'; g.fillRect(452 + i * 23, 336, 16, 9); }
    g.fillStyle = '#c3ccd1'; g.font = F(24); g.fillText('10:24', 440, 28); g.fillRect(588, 20, 26, 14); g.restore();
  });
}
const SHOW = { // both displays are one mesh; `at` = position in the picture in pixels, `mid` = middle of its own face
  vertexShader: 'attribute vec2 at; attribute float mid; uniform float sd; varying vec2 q; void main(){ q=vec2(mid+(at.x-mid)*sd,at.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 q; uniform sampler2D map; uniform float lum,night,v,rpm,abs_,s; uniform vec3 dg; uniform vec2 ind;
    vec3 pic(vec2 p){ return texture2D(map,vec2(p.x/1024.,1.-p.y/1024.)).rgb; }
    float hh(float n){ return fract(sin(n*91.7)*4375.5); }
    float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){ vec2 u=b-a; float h=clamp(dot(p-a,u)/dot(u,u),0.,1.); return length(p-a-u*h)-mix(r0,r1,h); }
    void gauge(inout vec3 c,vec2 p,vec2 o,float f,vec3 tint,float w){ vec2 d=p-o; float r=length(d), a=atan(-d.y,d.x), k=(3.92699-(a<-1.5708?a+6.2832:a))/4.71239;
      float band=smoothstep(161.-w,161.,r)*smoothstep(170.+w,170.,r); c=max(c,vec3(.05,.06,.065)*band*step(0.,k)*step(k,1.)); c=mix(c,tint*(.5+.5*k/max(f,.01)),band*step(0.,k)*step(k,f)*.9);
      c+=tint*.10*smoothstep(95.,160.,r)*step(r,161.)*step(0.,k)*step(k,f);
      float t=3.92699-4.71239*f; vec2 n=vec2(cos(t),-sin(t)); float nd=cap(p,o+n*52.,o+n*150.,5.,2.); c=mix(c,vec3(1.,.30,.16),smoothstep(w,-w*.3,nd)); }
    void main(){ vec3 c=vec3(0.); float w=max(length(fwidth(q))*.8,.8);
      if(q.y<${FACE[1]}.){ c=pic(q); gauge(c,q,vec2(178.,186.),clamp(v*3.6/220.,0.,1.),vec3(.16,.52,.82),w); gauge(c,q,vec2(846.,186.),clamp(rpm/8000.,0.,1.),rpm>6500.?vec3(.9,.16,.1):vec3(.16,.52,.82),w);
        float n=dg.x>=0.?3.:dg.y>=0.?2.:1.; vec2 p=vec2(q.x-512.+n*43.,q.y-92.); float i=floor(p.x/86.); if(p.y>1.&&p.y<143.&&i>=0.&&i<n){ float d=n>2.5?(i<.5?dg.x:i<1.5?dg.y:dg.z):n>1.5?(i<.5?dg.y:dg.z):dg.z; c+=pic(vec2(d*92.+3.+p.x-i*86.,368.+p.y)); }
        for(int j=0;j<2;j++){ float m=j==0?-1.:1.; vec2 a=vec2((q.x-512.-m*96.)*m,q.y-46.); float e=max(abs(a.y)-(28.-(a.x+2.)*1.),-a.x-2.); e=min(e,max(abs(a.y)-11.,max(a.x+2.,-a.x-26.))); float on=j==0?ind.x:ind.y; c=mix(c,mix(vec3(.035,.045,.045),vec3(.10,1.,.28),on),smoothstep(w,-w*.4,e)); }
        vec2 a=q-vec2(512.,46.); if(abs_>.01){ float r=length(a), e=min(abs(r-22.)-2.6,max(abs(r-33.)-2.6,8.-abs(a.x)-0.)); vec2 g=abs(a); float l=smoothstep(w,-w*.4,e); l=max(l,smoothstep(w,-w,max(abs(a.x)-2.6,abs(a.y+4.)-9.))); l=max(l,smoothstep(w,-w,length(a-vec2(0.,12.))-3.)); c+=vec3(1.,.55,.05)*l*abs_; }
      } else { vec2 p=q-vec2(0.,520.); c=pic(q);
        if(p.x<392.){ // a map sliding by: the main road up the middle, side roads and blocks as they come
          float y=p.y-s*1.1, id=floor(y/92.), f=(fract(y/92.)-.5)*92.; c=mix(vec3(.028,.043,.050),vec3(.020,.050,.036),step(.72,hh(id*3.1+step(196.,p.x)*7.)));
          float sr=abs(f-(hh(id)-.5)*34.-(p.x-196.)*(hh(id+5.)-.5)*.35); float side=p.x<196.?hh(id+9.):hh(id+13.); c=mix(c,vec3(.10,.12,.135),smoothstep(5.+w,5.,sr)*step(.32,side)); float cx=196.+0.*p.y, r=abs(p.x-cx); c=mix(c,vec3(.17,.19,.205),smoothstep(14.+w,14.,r)); float gr=min(abs(p.x-70.),abs(p.x-318.)); c=mix(c,vec3(.075,.09,.10),smoothstep(4.+w,4.,gr)); c=mix(c,vec3(.10,.42,.95),smoothstep(7.+w,7.,r)*step(p.y,262.));
          vec2 a=p-vec2(196.,262.); float tri=max(abs(a.x)-(a.y+26.)*.56,a.y-20.+abs(a.x)*-.45-0.); c=mix(c,vec3(.02,.03,.04),smoothstep(36.+w,36.,length(a))*.55); c=mix(c,vec3(.95),smoothstep(w,-w*.4,tri)); if(p.y<44.) c=mix(c,vec3(.03,.045,.055),.92); if(p.y<44.) c=max(c,vec3(.10,.42,.95)*smoothstep(w,-w,max(abs(p.x-34.)-9.,abs(p.y-22.)-9.))+vec3(.6)*smoothstep(w,-w,max(abs(p.x-110.)-46.,abs(p.y-22.)-5.))); } }
      gl_FragColor=vec4(c*lum+vec3(.0035)*(1.-night),0.); }`,
};
// a display: rectangle w x h tilted back, showing the part of the picture that starts at (px, py) and is pw x ph large
const show = (w, h, tilt, x, y, z, px, py, pw, ph) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, a = new Float32Array(8), m = new Float32Array(4).fill(px + pw / 2); for (let i = 0; i < 4; i++) { a[i * 2] = px + u.getX(i) * pw; a[i * 2 + 1] = py + (1 - u.getY(i)) * ph; } g.setAttribute('at', new THREE.BufferAttribute(a, 2)); g.setAttribute('mid', new THREE.BufferAttribute(m, 1)); return g.rotateX(-tilt).translate(x, y, z); };

export function buildCabin(c) {
  const nt = Object.assign(grain(), { anisotropy: 8 }), std = (o, k = 0.35, at = '') => inside(new THREE.MeshStandardMaterial({ normalMap: nt, normalScale: new THREE.Vector2(k, k), envMapIntensity: 0.6, side: THREE.DoubleSide, ...o }), at), add = (geo, mat, x = 0, y = 0, z = 0) => { const o = part(geo, mat, x, y, z, false); c.add(o); return o; };
  nt.repeat.setScalar(3.6); // pebbles of about 3 mm
  const soft = std({ color: 0x222326, roughness: 0.74 }, 0.55, 'D'), cloth = std({ color: 0x26282b, roughness: 0.97 }, 0.9), liner = std({ color: 0x77746d, roughness: 0.95, envMapIntensity: 1.3 }, 0.2), gl = (at) => inside(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.22, envMapIntensity: 0.4, side: THREE.DoubleSide }), at), sa = (at) => inside(new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: 0.85, roughness: 0.38, envMapIntensity: 0.7 }), at), gloss = gl(''), satin = sa(''), lea = std({ color: 0x19191b, roughness: 0.55, side: THREE.FrontSide }, 0.35, 'W');

  // ---- dashboard: padded top rolling over a satin strip, then the vents, then the lower half down to the floor
  const top = curve([[-0.5, 0.822], [-0.3, 0.826], [-0.1, 0.828], [0, 0.824], [0.035, 0.815], [0.052, 0.8], [0.05, 0.786], [0.02, 0.78]]), low = curve([[0.03, 0.712], [0.075, 0.708], [0.105, 0.68], [0.115, 0.6], [0.09, 0.5], [0.04, 0.34]]), sweep = (u) => 0.05 * u * u;
  const pad1 = sheet(40, 26, (i, j) => { const u = i * 2 - 1, p = top(j), k = Math.max(0, Math.min(1, (p.z + 0.5) / 0.55)); return [u * 0.93, p.y - 0.012 * u * u, p.z + (1 - k) * 0.12 * u * u - k * sweep(u)]; }), pad2 = sheet(40, 14, (i, j) => { const u = i * 2 - 1, p = low(j); return [u * 0.93, p.y - 0.008 * u * u, p.z - sweep(u)]; });
  const across = (z, y, r, ry = r, half = 0.92) => sheet(40, 8, (i, j) => { const u = (i * 2 - 1) * half / 0.93, a = j * 6.2832; return [u * 0.93, y - 0.011 * u * u + ry * Math.sin(a), z - sweep(u) - r * Math.cos(a)]; }); // a thin rod following the dashboard
  // vents: a dark slot the whole width with slats, upright dividers and small satin thumb wheels
  const back = sheet(40, 1, (i, j) => { const u = i * 2 - 1; return [u * 0.93, 0.785 - 0.08 * j, 0.005 - sweep(u)]; }), slats = [0.762, 0.738].map((y) => across(0.034, y, 0.017, 0.002)), posts = [-0.9, -0.66, -0.06, 0.12, 0.3, 0.6, 0.9].map((x) => rb(0.012, 0.07, 0.04, 0.003).translate(x, 0.746, 0.03 - sweep(x / 0.93)));
  // ---- instrument hood: a shell over the display, open towards the driver
  const W = 0.172, shell = (grow, z0, z1, n) => sheet(44, n, (i, j) => { const a = Math.PI * i, e = (q) => Math.sign(q) * Math.abs(q) ** 0.5, z = z0 + (z1 - z0) * j, k = Math.sin(Math.min(1, j * 1.02) * 1.5708) ** 0.7; return [DX - e(Math.cos(a)) * (W + grow) * (0.82 + 0.18 * k), 0.81 + e(Math.sin(a)) * (0.136 + grow) * k + 0.008 * k, z]; });
  const lip = (() => { const p = []; for (let i = 0; i <= 44; i++) { const a = Math.PI * i / 44, e = (q) => Math.sign(q) * Math.abs(q) ** 0.5; p.push(V3(DX - e(Math.cos(a)) * (W - 0.004), 0.818 + e(Math.sin(a)) * 0.132, 0.1)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 88, 0.0055, 8); })();
  const recess = sheet(44, 1, (i, j) => { const a = Math.PI * i, e = (q) => Math.sign(q) * Math.abs(q) ** 0.5; return [DX - e(Math.cos(a)) * (W - 0.008), 0.814 + e(Math.sin(a)) * 0.13, 0.015 + 0.083 * j]; }), rear = box(0.3, 0.1, 0.004, DX, 0.875, 0.018), chin = pad(0.33, 0.05, 0.12, 5).translate(DX, 0.803, 0.06), column = pad(0.13, 0.13, 0.42, 3).rotateX(0.42).translate(DX, 0.74, 0.27);
  const door = (s) => { // window ledge, trim, armrest. The ledge is the line you look over at the lane next to you.
    const prof = [[0.03, -0.12], [0.012, -0.02], [0, 0], [-0.03, 0.008], [-0.07, 0.002], [-0.09, -0.025], [-0.1, -0.09], [-0.1, -0.2], [-0.125, -0.225], [-0.16, -0.23], [-0.165, -0.26], [-0.12, -0.29], [-0.11, -0.45], [-0.12, -0.7]], zs = [-0.36, 0.05, 0.4, 0.9, 1.28, 1.8, 2.25], wy = [0.77, 0.892, 0.92, 0.935, 0.942, 0.952, 0.965]; const g = sheet(prof.length - 1, zs.length - 1, (i, j) => { const [dx, dy] = prof[Math.round(i * (prof.length - 1))], k = Math.round(j * (zs.length - 1)); return [s * (0.885 + dx), wy[k] + dy, zs[k]]; }); const t = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < t.count; i++) t.setXY(i, (p.getX(i) * s - p.getY(i)) * 3, p.getZ(i) * 3); return g; };
  const A = (s) => [V3(s * 0.97, 0.7, -0.083), V3(s * 0.68, 1.5, 0.66)], B = (s) => [V3(s * 0.86, 0.9, 1.26), V3(s * 0.695, 1.52, 1.28)], C = (s) => [V3(s * 0.85, 0.94, 2.25), V3(s * 0.66, 1.5, 1.95)];
  // under the rear edge of the bonnet (same curve as egoHood), so the road does not show through the slot
  const cowl = sheet(32, 1, (i, j) => { const u = i * 2 - 1; return [u * 0.9, j ? 0.5 : 0.808 - 0.055 * Math.abs(u) ** 5 + 0.022 * Math.exp(-(((Math.abs(u) - 0.6) / 0.09) ** 2)), -0.56]; });
  add(mergeG([pad1, pad2, shell(0, -0.13, 0.1, 14), lip, column, cowl, door(-1), door(1), sheet(2, 2, (i, j) => [i * 1.9 - 0.95, 0.34, 0.35 + j * 2]), ...[-1, 1].flatMap((s) => [bar(...B(s), 0.055, 0.1), bar(...C(s), 0.06, 0.2)])]), soft);
  const front = [-1, 1].map((s) => add(bar(...A(s), 0.034, 0.055), soft)); // front pillars, apart so a narrow screen can pull them in
  // ---- centre screen on a foot, the panel with the switches below, trim on the doors
  const SX = 0.045, SY = 0.886, SZ = 0.085, slab = rb(0.246, 0.154, 0.012, 0.008).rotateX(-0.2).translate(SX, SY, SZ - 0.0085), keys = []; for (let i = 0; i < 6; i++) keys.push(rb(0.03, 0.013, 0.008, 0.003).translate(SX - 0.09 + i * 0.036, 0.668, 0.122));
  add(mergeG([back, ...slats, ...posts, recess, rear, chin, slab, pad(0.1, 0.1, 0.05, 4).translate(SX, 0.83, 0.05), rb(0.26, 0.055, 0.02, 0.006).translate(SX, 0.668, 0.108), rb(0.2, 0.02, 0.5, 0.008).translate(0, 0.652, 0.72)]), gloss);
  const thumbs = [-0.78, 0.03, 0.21, 0.75].map((x) => rb(0.02, 0.008, 0.01, 0.002).translate(x, 0.748, 0.054 - sweep(x / 0.93))), handle = (s) => bar(V3(s * 0.782, 0.8, 0.62), V3(s * 0.782, 0.81, 0.8), 0.014, 0.02);
  add(mergeG([across(0.047, 0.781, 0.0045, 0.0035), across(0.052, 0.7125, 0.004, 0.003), ...thumbs, ...keys, handle(-1), handle(1), rb(0.03, 0.09, 0.03, 0.012).rotateX(-0.3).translate(0, 0.7, 0.62)]), satin);
  add(mergeG([sheet(8, 6, (i, j) => { const u = i * 2 - 1; return [u * 0.72, 1.525 - 0.02 * u ** 4 + 0.02 * (1 - u * u), 0.62 + j * 1.7]; }), bar(V3(-0.7, 1.51, 0.64), V3(0.7, 1.51, 0.64), 0.06, 0.09), ...[-1, 1].map((s) => bar(V3(s * 0.695, 1.5, 0.62), V3(s * 0.67, 1.5, 2.1), 0.05, 0.05))]), liner); // roof lining and its edge above the side windows
  const seat = (x) => [pad(0.5, 0.64, 0.17).rotateX(-0.3).translate(x, 0.81, 1.36), pad(0.25, 0.17, 0.11, 3).rotateX(-0.2).translate(x, 1.195, 1.48), pad(0.5, 0.17, 0.54).translate(x, 0.5, 0.98), new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8).translate(x - 0.06, 1.1, 1.46), new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8).translate(x + 0.06, 1.1, 1.46)];
  add(mergeG([...seat(0.37), ...seat(-0.37), rb(0.2, 0.3, 0.9, 0.05).translate(0, 0.5, 0.9), pad(1.3, 0.55, 0.18).rotateX(-0.35).translate(0, 0.82, 2.2)]), cloth);

  // ---- steering wheel: thick leather rim with a seam and thumb rests, three spokes, switches, airbag cover
  const w = new THREE.Group(), R = 0.186, rim = sheet(160, 18, (i, j) => { const a = i * 6.2832, b = j * 6.2832, grip = Math.exp(-(((Math.abs(((a - 1.5708 + 9.4248) % 6.2832) - 3.1416) - 0.92) / 0.13) ** 2)), r = 0.0162 + 0.003 * grip - 0.0011 * Math.exp(-(((b - 3.1416) / 0.13) ** 2)); return [Math.cos(a) * (R + r * Math.cos(b)), Math.sin(a) * (R + r * Math.cos(b)), r * 1.12 * Math.sin(b)]; });
  { const p = rim.attributes.position, u = rim.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.atan2(p.getY(i), p.getX(i)) * 1.2732 * 0.5, (i % 1) + Math.floor(i / 161) / 18 * 0.33); }
  w.add(part(mergeG([rim, pad(0.17, 0.125, 0.055, 4).translate(0, -0.012, -0.012)]), lea, 0, 0, 0, false));
  const stitch = []; for (let i = 0; i < 132; i++) { const a = i / 132 * 6.2832; for (const k of [-1, 1]) stitch.push(new THREE.BoxGeometry(0.0012, 0.0052, 0.0012).translate(R - 0.0155, 0, 0.0052 + k * 0.0022).rotateZ(a)); }
  const spoke = (s) => rb(0.09, 0.036, 0.016, 0.007).translate(s * 0.125, 0.004, -0.008), ringAt = (a) => new THREE.TorusGeometry(0.0176, 0.0016, 8, 28).scale(1, 1.12, 1).rotateX(Math.PI / 2).translate(R, 0, 0).rotateZ(a);
  w.add(part(mergeG([rb(0.045, 0.11, 0.014, 0.006).translate(0, -0.115, -0.01), spoke(-1), spoke(1)]), gl('W'), 0, 0, 0, false), part(mergeG([...stitch, ringAt(-0.42), ringAt(3.56), rb(0.05, 0.003, 0.004, 0.001).translate(-0.122, 0.004, 0.002), rb(0.05, 0.003, 0.004, 0.001).translate(0.122, 0.004, 0.002)]), sa('W'), 0, 0, 0, false));
  const tilt = new THREE.Group(); tilt.position.set(DX, 0.829, 0.56); tilt.rotation.x = -0.42; tilt.add(w); c.add(tilt);

  // ---- displays
  U.map.value ??= Object.assign(print(), { anisotropy: 8 }); const g1 = show(0.285, 0.285 * FACE[1] / FACE[0], 0.34, DX, 0.878, 0.058, 0, 0, ...FACE), g2 = show(0.24, 0.144, 0.2, SX, SY, SZ, 0, 520, ...SCREEN), both = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['at', 2], ['mid', 1]]) { const a = new Float32Array(8 * n); a.set(g1.attributes[k].array); a.set(g2.attributes[k].array, 4 * n); both.setAttribute(k, new THREE.BufferAttribute(a, n)); } both.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  add(both, new THREE.ShaderMaterial({ ...SHOW, side: THREE.DoubleSide, uniforms: { map: U.map, sd: U.sd, lum: U.lum, night: U.night, v: U.v, rpm: U.rpm, dg: U.dg, ind: U.ind, abs_: U.abs, s: U.s } }));

  // ---- the dashboard mirrored faintly in the windscreen: every point of the glass looks down onto the dashboard top
  const glass = sheet(1, 1, (i, j) => { const u = i * 2 - 1; return [u * (1.25 - 0.57 * j), 0.8 + 0.7 * j, -0.5 + 1.16 * j]; }), veil = add(glass, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // alpha stays: it marks where the rain sits
    uniforms: { uSun: U.sun, eye: U.eye, veil: U.veil, veilSun: U.veilSun, map: { value: nt } }, vertexShader: 'varying vec3 vCar; void main(){ vCar=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: SUN + `uniform vec3 eye,veil,veilSun; uniform sampler2D map;
      void main(){ vec3 d=normalize(vCar-eye), n=vec3(0.,.8562,-.5167); float c=dot(d,n); vec3 r=d-2.*c*n; if(r.y>-.01||c<.02) discard; float t=(.824-vCar.y)/r.y; vec3 p=vCar+r*t; float u=p.x/.93;
        float in_=smoothstep(.93,.5,abs(p.x))*smoothstep(-.5+.12*u*u,-.36+.12*u*u,p.z)*smoothstep(.05-.05*u*u,.02-.05*u*u,p.z); float f=.04+.96*pow(1.-c,5.); f=2.*f/(1.+f);
        float slot=(1.-smoothstep(.010,.018,abs(p.z+.415-.1*u*u)))*(1.-smoothstep(.6,.61,abs(p.x))), seam=1.-smoothstep(.002,.005,abs(p.z+.012+.05*u*u)); float a=(1.-.75*slot)*(1.-.4*seam)*(.92+.16*texture2D(map,p.xz*2.).r);
        vec2 h=vec2((p.x+.36)/.17,(p.z-.02)/.16); a*=mix(.35,1.,smoothstep(.8,1.15,length(h))); gl_FragColor=vec4((veil+veilSun*sunIn(p))*a*f*in_,0.); }` })); veil.renderOrder = 9;

  // ---- wipers at rest along the bottom of the windscreen, outside the glass
  const blade = (x0, x1) => { const f = (x) => V3(x, 0.8395 - 0.012 * (x / 0.93) ** 2, -0.462 + 0.11 * (x / 0.93) ** 2), a = f(x0), b = f(x1), m = f((x0 + x1) / 2); return [bar(a, m, 0.007, 0.012), bar(m, b, 0.007, 0.012), bar(V3(x0 + 0.08, 0.822, -0.5), m.clone().add(V3(0, 0.006, 0)), 0.011, 0.014, 0.7)]; };
  const wiper = add(mergeG([...blade(-0.74, -0.1), ...blade(0.0, 0.5)]), new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.6, envMapIntensity: 0.5 }));
  return { wheel: w, posts: front, soft, lit: [soft, cloth, liner], veil, wiper, U };
}
