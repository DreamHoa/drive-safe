// The player's car: pedals, engine and gearbox, tyres, stability control.
// Metres, seconds, radians. x and headings are positive to the right. s runs along the road and psi is measured from its
// direction, so on a bend the road turns away under a car that goes straight on.
import { curve } from './road.js';
export const G = 9.81;
export const KMH = 1 / 3.6;
export const VMAX = 180 * KMH;
export const EGO = { l: 4.7, w: 1.84 };

const MASS = 1550, IZ = 2650, LF = 1.2, LR = 1.5, WB = LF + LR, HCG = 0.54;
const BF = 9, BR = 12.8, CT = 1.3; // tyre curve: stiffness front / rear, shape
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sat = (B, alpha) => Math.sin(CT * Math.atan(B * alpha)); // share of the available grip a tyre uses at this slip angle

export const newEgo = (v) => ({
  s: 0, x: 0, v, psi: 0, vy: 0, r: 0, beta: 0, // where it is and how it moves
  st: 0, p: 0, th: 0, bt: 0, tt: 0, ht: 0, // steering wheel, brake, throttle, and how long each key has been held
  a: 0, ay: 0, gear: 4, rpm: 2000, shift: 0, abs: 0, slip: 0, skid: 0,
});

// ---- engine and automatic gearbox ---------------------------------------
const TOP = [0, 50, 88, 131, 178, 232, 300].map((k) => k * KMH); // speed of each gear at 6000 rpm
const REV = (6000 * 2 * Math.PI) / 60;
const torque = (rpm) => 330 * (rpm < 1600 ? 0.55 + 0.45 * (rpm / 1600) : rpm < 4400 ? 1 : 1 - 0.32 * ((rpm - 4400) / 1600));
export const drag = (v) => 0.12 + 0.00025 * v * v;
const rpmIn = (g, v) => Math.max(850, (v / TOP[g]) * 6000);
// Full-throttle acceleration the car could give right now in its best gear, before air drag.
export function thrust(v) {
  let best = 0; for (let g = 1; g < 7; g++) { const n = rpmIn(g, v); if (n <= 6050) best = Math.max(best, (torque(n) * REV * 0.88) / TOP[g] / MASS); }
  return Math.min(best, 4.9);
}
function gearbox(e, dt) {
  e.shift = Math.max(0, e.shift - dt); const n = rpmIn(e.gear, e.v), up = 2100 + 3750 * e.th ** 2, down = 1250 + 2300 * e.th ** 2;
  if (!e.shift) {
    let g = e.gear; if (n > up && g < 6) g++; else while (g > 1 && rpmIn(g, e.v) < down && rpmIn(g - 1, e.v) < up * 0.97) g--;
    if (g !== e.gear) { e.shift = g < e.gear ? 0.34 : 0.22; e.gear = g; } // a kick-down takes a moment, as in a real automatic
  }
  e.rpm += (rpmIn(e.gear, e.v) - e.rpm) * Math.min(1, dt * 9);
  const F = (torque(rpmIn(e.gear, e.v)) * REV * 0.88) / TOP[e.gear] / MASS;
  return Math.min(4.9, F) * (e.shift ? 0.3 : 1);
}

// ---- pedals and steering wheel ------------------------------------------
// Keys are only on or off, so holding one presses the pedal further: a tap is a light touch,
// a hold is firm, `hard` (space bar or a double tap) is an emergency stop. Pads give the exact position.
function controls(S, inp, dt) {
  const e = S.ego, k = !inp.analog;
  e.bt = inp.brk > 0 ? e.bt + dt : 0; e.tt = inp.thr > 0 ? e.tt + dt : 0; e.ht = Math.abs(inp.steer) > 0.05 ? (Math.sign(inp.steer) === Math.sign(e.ls || 0) ? e.ht + dt : 0) : 0; e.ls = inp.steer;
  const brk = !inp.brk ? 0 : !k || inp.hard ? inp.brk : inp.brk * clamp(0.3 + (e.bt - 0.1) * 1.9, 0.3, 1);
  const thr = !inp.thr || inp.brk > 0.02 ? 0 : k ? inp.thr * clamp(0.35 + e.tt * 0.9, 0.35, 1) : inp.thr;
  e.p += clamp(brk - e.p, -dt / 0.1, dt / 0.13); e.th += clamp(thr - e.th, -dt / 0.12, dt / 0.25);
  if (Math.abs(e.p) < 1e-4) e.p = 0; if (Math.abs(e.th) < 1e-4) e.th = 0;
}
// Lateral acceleration the driver asks for: gentle at first, harder the longer the key is held.
function wanted(S, inp, turn) { // turn: how fast the road itself is turning, rad/s
  const e = S.ego, on = Math.abs(inp.steer) > 0.05;
  if (S.hit) return 0;
  if (on) return inp.steer * (inp.analog ? 1.2 + 6.8 * Math.abs(inp.steer) : clamp(2.7 + (e.ht - 0.3) * 6, 2.7, 11));
  return clamp(-(e.psi - e.beta) * e.v * 2.1 - (e.r - turn) * e.v * 0.25, -4.2, 4.2); // hands ease the car straight along the lane again
}

// On a bend the hands follow the road most of the way by themselves; the rest is the player's: without steering the car
// drifts slowly outwards. They never pull harder than a calm driver would, so a bend taken too fast runs wide.
const HANDS = 0.9, CALM = 0.42;
// bend: a comfortable speed here, with room to slow down for what is coming; cruise control keeps to it
export function forward(S, inp, dt, bend) {
  const e = S.ego, mu = S.mu, mg = mu * G; controls(S, inp, dt);
  // --- forward
  const drive = gearbox(e, dt); let a;
  if (e.p > 0.01) { a = -e.p * mg * 1.02 - drag(e.v); S.set = null; }
  else if (e.th > 0.02) { a = drive * e.th - drag(e.v); if (S.set !== null) S.set = Math.max(S.set, e.v); }
  else if (S.set !== null) a = clamp((Math.min(S.set, bend) - e.v) * 1.2, bend < S.set ? -2 : -1.2, Math.min(1.6, thrust(e.v)));
  else a = e.v > 1.5 ? -(drag(e.v) + 0.16 + 0.00006 * e.rpm) : -0.6; // engine braking
  if (S.hit) a = S.hit.push ?? -14;
  a = clamp(a, -mg, mg * 0.62); // the driven wheels carry about 60% of the weight
  e.abs = e.p > 0.88 && e.v > 2 ? 1 : 0;

  return a;
}

export function stepEgo(S, inp, env, dt, bend = 99) {
  const e = S.ego, mu = S.mu, mg = mu * G;
  const a = Math.min(forward(S, inp, dt, bend), S.turnLimit ?? Infinity);
  // --- sideways: single-track model with tyres that let go, in small steps
  const k0 = curve(S.env, S.country, e.s), pull = S.hit ? 0 : clamp(k0 * e.v * e.v * HANDS, -mg * CALM, mg * CALM) / (1 + Math.max(0, 0.95 - mu) * 0.0255 * e.v), want = wanted(S, inp, k0 * e.v) + pull, v2 = Math.max(e.v * e.v, 9), full = 0.52; const slide = e.v > 5 ? Math.atan(e.vy / e.v) : 0, over = Math.sign(slide) * Math.max(0, Math.abs(slide) - 0.03);
  const goal = clamp(want * (WB / v2 + 0.0026) + over * 0.8, -full, full); // in a slide the hands turn into it by themselves
  const rate = (0.35 + 9 / Math.max(e.v, 6)) * 1.25; e.dl = (e.dl || 0) + clamp(goal - (e.dl || 0), -rate * dt, rate * dt);
  e.st += (clamp(want / 7, -1, 1) - e.st) * Math.min(1, dt * 9);
  const rear = clamp(0.86 + (mu - 0.6) * 0.3, 0.86, 0.97); // the back lets go first on a wet road
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; let ay = 0, used = 0; const v0 = e.v;
  for (let i = 0; i < n; i++) {
    e.v = clamp(e.v + a * h, 0, VMAX); const vx = Math.max(e.v, 0.01);
    if (vx < 5) { // walking pace: wheels simply roll where they point
      e.r = (vx * Math.tan(e.dl)) / WB; e.vy *= 1 - Math.min(1, h * 12); ay = e.r * vx;
    } else {
      const zf = MASS * G * (LR / WB) - (MASS * a * HCG) / WB, zr = MASS * G * (LF / WB) + (MASS * a * HCG) / WB; // weight moves forward under braking
      const lon = Math.min(1, Math.abs(a) / mg), side = Math.sqrt(Math.max(0.3, 1 - lon * lon)); // ABS always leaves some grip for steering
      const af = e.dl - Math.atan((e.vy + LF * e.r) / vx), ar = -Math.atan((e.vy - LR * e.r) / vx);
      const ff = mu * zf * side * sat(BF / mu * 0.95, af), fr = mu * rear * zr * side * sat((BR * rear) / mu * 0.95, ar);
      const ref = clamp((e.dl * vx) / (WB + 0.0026 * vx * vx), -mg / vx, mg / vx), esc = clamp((ref - e.r) * 16000, -4200 * mu, 4200 * mu); // stability control
      e.vy += ((ff + fr) / MASS - e.r * vx) * h; e.r += ((LF * ff - LR * fr + esc) / IZ) * h; ay = (ff + fr) / MASS; used = Math.max(used, Math.abs(af), Math.abs(ar));
    }
    const ds = (e.v * Math.cos(e.psi) - e.vy * Math.sin(e.psi)) / Math.max(0.3, 1 - k0 * e.x); // the inside of a bend is shorter
    e.psi = clamp(e.psi + (e.r - k0 * ds) * h, -1.2, 1.2); e.s += ds * h; e.x += (e.v * Math.sin(e.psi) + e.vy * Math.cos(e.psi)) * h; S.dist += e.v * h;
  }
  if (used > 0.09 && e.v > 6) e.v = Math.max(0, e.v - (used - 0.09) * 9 * dt); // sliding tyres scrub off speed
  e.beta = e.v > 3 ? -Math.atan(e.vy / e.v) : 0; e.slip = used; e.skid = Math.max(clamp((used - 0.075) * 14, 0, 1), e.abs * 0.6);
  const real = (e.v - v0) / dt; e.a += (real - e.a) * Math.min(1, dt / 0.04); e.ay += (ay - e.ay) * Math.min(1, dt / 0.04); if (e.v === 0) e.a *= Math.exp(-dt * 6);

  // --- brushing the barrier or kerb at a shallow angle scrapes; hitting it hard is a crash
  const r = e.x + EGO.w / 2 - env.maxX, l = env.minX - (e.x - EGO.w / 2); S.scrape = Math.max(0, S.scrape - dt * 3);
  if ((r > 0 || l > 0) && S.hit) { e.x = r > 0 ? env.maxX - EGO.w / 2 : env.minX + EGO.w / 2; e.vy = e.r = 0; e.psi *= 1 - Math.min(1, dt * 6); } // after a crash the barrier still holds
  else if (r > 0 || l > 0) {
    const vl = Math.abs(e.v * Math.sin(e.psi) + e.vy);
    if (vl > 3.2) S.hit = { t: S.t, kind: 'edge', v: e.v, speed: vl };
    else { e.x = r > 0 ? env.maxX - EGO.w / 2 : env.minX + EGO.w / 2; e.psi *= -0.15; e.vy = e.r = 0; e.v = Math.max(0, e.v - (1.5 + e.v * 1.2) * dt); S.scrape = 1; }
  }
}
