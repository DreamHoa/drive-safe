// Bends: what can be seen from where, and places where one sees late.
import { KMH, G } from '../../sim/ego.js';
import { rnd, pick } from '../../sim/random.js';
import { sight, bendSpeed, bends, point } from '../../sim/road.js';
import { ENVS } from '../../sim/rules.js';

// ---- bends: what can be seen from where -------------------------------------
// From how far back along the road the point s, x stays in view all the way (houses, trees and banks in the way, not weather).
// Leaves, stalls and fences reach further towards the road than the walls that sight() reckons with. Measured in the picture
// (vis in test/props.html): only this many metres clear of the wall does half a car or a person really show.
const LEAVES = { cn: { rural: 1.1, city: 0.6 }, ph: { rural: 1.1, city: 1.7 } };
const clear = (P, s, x) => { const m = LEAVES[P.country || 'cn']?.[P.env] || 0, q = { env: P.env, country: P.country, ego: { s: P.ego.s, x: 0 } }; for (const d of m ? [-m, m] : [0]) { q.ego.x = P.ego.x + d; if (!sight(q, s, x + d)) return false; } return true; };
const known = {};
export function reveal(S, s, x = 0, far = 200) {
  const m = Math.round((((s % 16800) + 16800) % 16800) / 4) * 4, k = `${S.env}${S.country}${m}/${Math.round(x)}/${far}`; if (known[k]) return known[k];
  const P = { env: S.env, country: S.country, ego: { s: 0, x: 0 } }; let d = 8; while (d < far) { P.ego.s = m - d - 6; if (!clear(P, m, x)) break; d += 6; } return (known[k] = d);
}
// Metres ahead, `d` or a little more, where something lying or waiting there shows from at least `need` metres (default: enough to stop from the speed limit).
export function inView(S, d, need = 0, x = 0) { const v = ENVS[S.env].limit * KMH, n = need || ((v * 1.4 + (v * v) / (1.9 * G) + 3) * 1.35 + 4); for (let k = 0; k < 14; k++) if (reveal(S, S.ego.s + d + k * 10, x) >= n) return d + k * 10; return d; }
export const inSight = (S, a) => clear(S, a.s - (a.l / 2) * Math.sign(a.s - S.ego.s), a.x) && !behind(S, a);
// Parked and moving vehicles hide what is behind them, in a bend above all. True while more than a third of a is still covered.
const TALL = ['truck', 'flatbed', 'bus', 'jeepney', 'ambulance'];
export function behind(S, a) {
  const at = (s, x) => { const p = point(S.env, S.country, s); return [p.f - x * Math.sin(p.h), p.r + x * Math.cos(p.h)]; }, e = S.ego, eye = at(e.s, e.x - 0.37), n = Math.sin(a.h), side = Math.abs(n) > 0.5, near = a.s - (side ? a.w : a.l) / 2;
  const see = (side && a.l > 1 ? [0, 0.45, 0.9] : [-0.4, 0, 0.4]).map((k) => (side && a.l > 1 ? at(near, a.x + Math.sign(n) * (a.l / 2 - k)) : at(near, a.x + k * a.w)));
  const cut = (p, q, c, d) => { const z = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return z(p, q, c) * z(p, q, d) < 0 && z(c, d, p) * z(c, d, q) < 0; };
  const hid = new Set(); for (const b of S.actors) {
    if (b === a || b.hidden || b.l < 2.2 || b.w < 1 || b.y > 1 || ['works', 'debris'].includes(b.role) || b.kind === 'cow' || b.s < e.s + 2 || b.s - b.l / 2 > near || (TALL.includes(a.kind) && !TALL.includes(b.kind))) continue;
    const l = b.l / 2 - 0.2, w = b.w / 2 - 0.12, c = [[-l, -w], [-l, w], [l, w], [l, -w]].map(([i, j]) => at(b.s + i, b.x + j)); see.forEach((q, i) => { if (!hid.has(i) && (cut(eye, q, c[0], c[2]) || cut(eye, q, c[1], c[3]))) hid.add(i); });
  }
  return hid.size > 1;
}
// The speed for the bend in front of someone at s, and the metres that driver needs to come to a stop from it.
const right = (S, s) => Math.min(bendSpeed(S.env, S.country, s), ENVS[S.env].limit * KMH) * (S.mu < 0.7 ? 0.9 : 1), halt = (S, v) => v * 1.45 + (v * v) / (2 * Math.min(0.7 * S.mu * G, 6)) + 5;
// A place in or just after a sharp bend that comes into view late: in time for the proper speed, too late for a much higher one.
export function blind(S, x, from, to, most, win = 26) {
  const best = []; for (const b of bends(S.env, S.country)) { if (b.r > 380) continue; const d0 = ((b.s - S.ego.s) % 16800 + 16800) % 16800, d1 = d0 + b.end - b.s + 45; if (d0 > to || d1 < from) continue;
    for (let d = Math.max(from, d0 + 15); d < Math.min(to, d1); d += 8) { const D = Math.min(reveal(S, S.ego.s + d, x), most), need = halt(S, right(S, S.ego.s + d - D)); if (D >= need + 2 && D < need + win) best.push([D - need, d]); } }
  if (!best.length) return; best.sort((a, b) => a[0] - b[0]); if (win < 30 && best[0][0] > (S.country === 'ph' ? 12 : 22) && rnd(S) < 0.96) return; // wait a few seconds for a place where the bend really hides something
  return pick(S, best.filter((q, i) => i < 2 && q[0] < best[0][0] + 8))[1];
}
export const shows = (S, lit) => ({ night: lit ? 110 : 50, fog: lit ? 75 : 58, rain: 115 }[S.look] ?? 170); // how far off a vehicle, or a person, can be made out at all
export { right };
