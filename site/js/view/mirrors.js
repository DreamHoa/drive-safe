// The three mirrors: where they sit, their glass and shells, and when each is drawn.
import * as THREE from '../../lib/three.module.js';
import { col } from '../models/kit/colour.js';
import { mesh as part, bar, V3 } from '../models/kit/shape.js';
import { drawPicture } from './draw.js';
import { EYE } from './seat.js';

// at: middle of the glass; w, h: glass size; from: where the reflected view is taken; out: turned outwards (rad); fov: width of view (deg)
// Door mirrors see from 5 degrees inside the car's flank to 19.5 outside: a car whose nose is level with the
// rear door is in none of them, and comes into view again once it has dropped about 7.5 m behind.
export const MIRRORS = [
  { side: 0, at: [0, 1.502, 0.34], w: 0.3, h: 0.084, from: [0, 1.3, 0.6], out: 0, down: 0.012, fov: 30 },
  { side: -1, at: [-1.03, 1.028, 0.213], w: 0.208, h: 0.128, from: [-0.895, 1.04, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
  { side: 1, at: [1.08, 1.05, -0.72], w: 0.285, h: 0.175, from: [0.895, 1.04, 0.21], out: 0.1265, down: 0.045, fov: 24.5 },
];
export function buildMirrors(view, c, soft) {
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
  view.mir.forEach((m) => {
    const g = (m.g = new THREE.Group()), inn = m.side === 0, rim = inn ? 0.007 : 0.011, n = inn ? 9 : 5, k = inn ? 0 : m.side * 0.07, hull = (w, h, d, bv) => new THREE.ExtrudeGeometry(outline(w - 2 * bv, h - 2 * bv, n, k), { depth: d - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 4 }).translate(0, 0, -d + bv);
    m.mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { map: { value: m.rt.texture }, sd: { value: 1 }, rain: { value: 0 }, inner: { value: inn ? 1 : 0 }, cabin: { value: col(0) }, half_: { value: new THREE.Vector2(m.w / 2, m.h / 2) } } });
    m.glass = part(new THREE.ShapeGeometry(outline(m.w, m.h, n, k)), m.mat, 0, 0, 0.0015, false); g.add(m.glass, part(hull(m.w + rim * 2, m.h + rim * 2, inn ? 0.03 : 0.035, inn ? 0.006 : 0.004), soft, 0, 0, 0, false));
    if (inn) g.add(part(bar(V3(0, 0, -0.02), V3(0, 0.07, -0.1), 0.022, 0.022), soft, 0, 0, 0, false)); else { // painted shell and the foot that carries it
      const z = m.side < 0 ? 1 : 1.3; g.add(part(hull(m.w + rim * 2.6, m.h + rim * 2.6, 0.085 * z, 0.026), view.hood.material, 0, 0, -0.018, false)); g.add(m.side < 0 ? part(bar(V3(m.w * 0.3, -m.h * 0.36, -0.045), V3(0.15, -0.12, -0.03), 0.075, 0.035), soft, 0, 0, 0, false) : part(bar(V3(-0.13, -0.36, -0.05), V3(-m.w * 0.2, -m.h * 0.3, -0.08), 0.19, 0.06, 0.42), view.hood.material, 0, 0, 0, false)); }
    g.rotation.order = 'YXZ'; const dx = EYE[0] - m.at[0], dz = EYE[2] - m.at[2]; g.rotation.set(inn ? 0.1 : -0.06, Math.atan2(dx, dz) / 2, inn ? -0.055 : m.side < 0 ? -0.03 : 0.015); c.add(g); // half-way between the driver's eye and straight back
  });
}
// Is this mirror inside the picture? Those behind the driver's head are not worth drawing.
export function mirrorSeen(view, m) { const v = (view.tv ??= V3()); m.g.getWorldPosition(v).project(view.cam); return v.z < 1 && Math.abs(v.x) < 1.25 && Math.abs(v.y) < 1.3; }
export function placeMirrors(view, a, H) { // a: shape of the picture, H: its height in points
  // Mirrors stay at their true place on a wide screen and are pulled in just far enough to be seen on a narrower one.
  const t = Math.tan((view.fov * Math.PI) / 360), s = a > 1.15 ? 1 : 0.62, up = globalThis.matchMedia?.('(pointer:coarse)').matches ? 1 : 0; // touch pads fill the lower corners
  view.mir.forEach((m) => {
    const d = EYE[2] - m.at[2], hx = (m.w / 2) * s * 1.1, hy = (m.h / 2) * s * 1.1, X = t * a * d * 0.985 - hx, x0 = m.at[0] - EYE[0], x = Math.sign(x0) * Math.min(Math.abs(x0), m.side ? X : X * 0.92), y = Math.min(m.at[1] - EYE[1] + (m.side ? up * 0.11 : 0), t * d * 0.93 - hy); m.g.position.set(EYE[0] + x, EYE[1] + y, m.at[2]); m.g.scale.setScalar(s);
    if (m.side) view.posts[(m.side + 1) / 2].position.x = a > 1.15 ? x - x0 : 0; const px = Math.min(1024, Math.max(m.side ? 224 : 288, ((m.w * s * H) / (2 * t * d)) * (m.side ? 1.45 : 1.15) * (view.lite ? 0.8 : 1))); { const pw = Math.round(px), ph = Math.round((px * m.h) / m.w); if (pw !== m.rt.width || ph !== m.rt.height) { m.rt.setSize(pw, ph); m.blank = true; } } // a new size empties the picture
  });
}
export function drawMirrors(view, mirrorTurn) {
  const C = view.cam;
  // one mirror per frame, in turn, so each is refreshed 20 times a second at 60 frames; all of them on the first frame of a scene
  const on = view.mirrorOn, list = on ? view.mir.filter((m) => mirrorSeen(view, m)) : []; for (const m of view.mir) m.g.visible = on;
  if (list.length && (mirrorTurn || list.some((m) => m.blank))) { const next = list[view.mirN++ % list.length], todo = view.fresh ? list : list.filter((m) => m.blank || (m === next && mirrorTurn)); const tip = -view.carG.rotation.x, lean = -view.carG.rotation.z; // only a hint of the car's pitch, or a hard stop would tip the car behind out of the glass just when it matters
    for (const m of todo) { m.blank = false; const c = m.cam, sd = m.side * view.sd; c.position.set(...m.from).applyMatrix4(view.carG.matrixWorld); c.rotation.set(-m.down + tip * 0.2, Math.PI + sd * m.out + view.carG.rotation.y, lean * 0.3); c.userData.door = m.side; m.mat.uniforms.rain.value = view.P.rain; m.mat.uniforms.cabin.value.copy(view.P.hor).multiplyScalar(0.012 * view.P.amb); view.sky.position.copy(c.position); drawPicture(view, c, m.rt, 2); } view.sky.position.copy(C.position); }
}
