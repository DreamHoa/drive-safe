// The inside of the player's car: dashboard, instruments, centre screen, steering wheel, doors, seats, and what the
// dashboard throws back off the windscreen. A generic modern saloon, no maker's marks.
// Metres from the middle of the car on the ground: x right, y up, z backwards; left-hand drive. For left-hand traffic
// the whole car is reflected (scale.x = -1); only the displays have to be turned back, which `sd` does.
import * as THREE from '../../../lib/three.module.js';
import { V3, sheet, box, pad, mergeG, rb, bar, mesh } from '../kit/shape.js';
import { printed, show, FACE, SCREEN, SHOW } from './displays.js';
import { grain, U, SUN, inside } from './light.js';

export const DX = -0.36; // DX: the driver's middle
// a smooth line through points, so profiles can be written as a few corners
const curve = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([z, y]) => V3(0, y, z)), false, 'centripetal'); return (t) => c.getPoint(t); };

export function buildCabin(c) {
  const nt = Object.assign(grain(), { anisotropy: 8 }), std = (o, k = 0.35, at = '') => inside(new THREE.MeshStandardMaterial({ normalMap: nt, normalScale: new THREE.Vector2(k, k), envMapIntensity: 0.6, side: THREE.DoubleSide, ...o }), at), add = (geo, mat, x = 0, y = 0, z = 0) => { const o = mesh(geo, mat, x, y, z, false); c.add(o); return o; };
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
  w.add(mesh(mergeG([rim, pad(0.17, 0.125, 0.055, 4).translate(0, -0.012, -0.012)]), lea, 0, 0, 0, false));
  const stitch = []; for (let i = 0; i < 132; i++) { const a = i / 132 * 6.2832; for (const k of [-1, 1]) stitch.push(new THREE.BoxGeometry(0.0012, 0.0052, 0.0012).translate(R - 0.0155, 0, 0.0052 + k * 0.0022).rotateZ(a)); }
  const spoke = (s) => rb(0.09, 0.036, 0.016, 0.007).translate(s * 0.125, 0.004, -0.008), ringAt = (a) => new THREE.TorusGeometry(0.0176, 0.0016, 8, 28).scale(1, 1.12, 1).rotateX(Math.PI / 2).translate(R, 0, 0).rotateZ(a);
  w.add(mesh(mergeG([rb(0.045, 0.11, 0.014, 0.006).translate(0, -0.115, -0.01), spoke(-1), spoke(1)]), gl('W'), 0, 0, 0, false), mesh(mergeG([...stitch, ringAt(-0.42), ringAt(3.56), rb(0.05, 0.003, 0.004, 0.001).translate(-0.122, 0.004, 0.002), rb(0.05, 0.003, 0.004, 0.001).translate(0.122, 0.004, 0.002)]), sa('W'), 0, 0, 0, false));
  const tilt = new THREE.Group(); tilt.position.set(DX, 0.829, 0.56); tilt.rotation.x = -0.42; tilt.add(w); c.add(tilt);

  // ---- displays
  U.map.value ??= Object.assign(printed(), { anisotropy: 8 }); const g1 = show(0.285, 0.285 * FACE[1] / FACE[0], 0.34, DX, 0.878, 0.058, 0, 0, ...FACE), g2 = show(0.24, 0.144, 0.2, SX, SY, SZ, 0, 520, ...SCREEN), both = new THREE.BufferGeometry();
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
