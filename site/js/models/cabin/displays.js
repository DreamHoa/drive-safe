// The instruments and the centre screen.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../kit/tex.js';

// ---- instruments: the fixed print is one picture, everything that moves is drawn by the shader
export const FACE = [1024, 368], SCREEN = [640, 384]; // sizes in the picture: cluster on top, a row of digits, the centre screen
const dial = (v, max) => (225 - 270 * v / max) * Math.PI / 180;
export function printed() {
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
export const SHOW = { // both displays are one mesh; `at` = position in the picture in pixels, `mid` = middle of its own face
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
export const show = (w, h, tilt, x, y, z, px, py, pw, ph) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, a = new Float32Array(8), m = new Float32Array(4).fill(px + pw / 2); for (let i = 0; i < 4; i++) { a[i * 2] = px + u.getX(i) * pw; a[i * 2 + 1] = py + (1 - u.getY(i)) * ph; } g.setAttribute('at', new THREE.BufferAttribute(a, 2)); g.setAttribute('mid', new THREE.BufferAttribute(m, 1)); return g.rotateX(-tilt).translate(x, y, z); };
