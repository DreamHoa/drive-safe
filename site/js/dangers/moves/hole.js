// A hole: the car bangs into it, others swerve or bounce.
import { dirOf, shift } from '../../sim/around.js';
import { clamp } from '../../sim/random.js';
import { later, free } from '../kit/put.js';
import { jolt } from './jolt.js';

export function hole(S, a, dt, e) {
  for (const b of S.actors) { // others know it or see it late: they swerve round it or bounce through it
    if (b.role !== 'traffic' || b.hole === a.id || b.script || b.lat || Math.abs(b.x - a.x) > 1.7) continue; const d = (a.s - b.s) * dirOf(b) - b.l / 2;
    if (a.w > 0.7 && d > 0 && d < 4 + b.u * 0.55 && !b.big && (b.id * 7) % 10 < 7) { b.hole = a.id; const x = b.x, sd = Math.sign(b.x - a.x) || 1; b.script = 1; b.force = -2.2; shift(b, a.x + sd * 1.75 * (S.env === 'rural' ? 1 : 0.95), 0.75); later(S, b, [0.55, { force: undefined }], [1.1, null, [x, 1.3]], [2.5, free]); }
    else if (d < -1 && d > -4) { b.hole = a.id; b.hop = S.t; b.fx ??= 'hop'; }
  }
  const f = a.s - e.s; if (f > 1.6 || f < -1.8 || a.done) return; // front or rear axle over it, either wheel
  if (![1.2, -1.5].some((z) => Math.abs(f - z) < a.l / 2) || ![-0.78, 0.78].some((w) => Math.abs(e.x + w - a.x) < a.w / 2 + 0.06)) return;
  a.done = 1; const max = a.max || 17; if (e.v > max && a.w > 0.7 && S.ev && S.ev.haz.includes(a.id)) { S.bump = { t: S.t, k: 1.5 }; S.hit = { t: S.t, kind: 'pothole', id: a.id, v: e.v, speed: e.v * 0.5, side: false, rear: false, push: -5 }; return; }
  jolt(S, clamp(e.v / max, 0.15, 1) * Math.min(1, a.w)); e.v *= 0.97; e.r += (a.x > e.x ? 0.05 : -0.05) * Math.min(1, e.v / 12);
}
export function hop(S, a) { const k = S.t - a.hop; a.y = k < 0.7 ? Math.abs(Math.sin(k * 12)) * 0.09 * (1 - k / 0.7) : 0; if (k > 0.7) a.fx = undefined; }
