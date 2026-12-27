// The course of the road: bends, sight, where the land ends.
import { COUNTRIES } from './countries/index.js';

export const WRAP = 16800;
export const CROSS = 240; // junctions in town stand at every multiple of this and lie on straight road
const RAD = Math.PI / 180;

// What each road is made of. r: radius in metres, t: how far it turns in degrees, w: how often (weight), gap: straight before it.
// max: the road never points further than this from its general direction, so it cannot run into itself.
const PLAN = {}, WALLS = {}, wallsOf = {}, OPEN = {}; // OPEN: how far from the middle of a junction its corner houses begin
for (const c of Object.values(COUNTRIES)) for (const e in c.plan) { const k = e + '/' + c.id; PLAN[k] = c.plan[e]; WALLS[k] = c.walls[e]; if (c.view?.[e]) wallsOf[k] = c.view[e]; if (c.corner?.[e]) OPEN[k] = c.corner[e]; }
// Where a hedge grows on the inner side of sharp bends (countries/*.js: hedge) nobody sees round them.
export const hedges = (env, country) => { const h = COUNTRIES[country || 'cn']?.hedge; return h?.env === env ? bends(env, country).filter((b) => b.r < h.below).map((b) => ({ from: b.s - h.reach, to: b.end + h.reach, side: b.dir })) : []; };
for (const c of Object.values(COUNTRIES)) if (c.hedge) { const { env, right, left } = c.hedge, k = env + '/' + c.id; let list = null; wallsOf[k] = (s) => { list ??= hedges(env, c.id); for (const h of list) if (s > h.from && s < h.to) return h.side > 0 ? right : left; return WALLS[k]; }; }
// A closer look at how far one sees to each side: f(s) -> [right, left], s in 0..WRAP.
export function setWalls(env, country, f) { wallsOf[env + '/' + country] = f; }

const mod = (s) => { const q = s % WRAP; return q < 0 ? q + WRAP : q; };
const made = {};
export const keyOf = (env, country) => { const k = env + '/' + (country || 'cn'); return PLAN[k] ? k : env + '/cn'; };

function build(key) {
  const p = PLAN[key]; let q = p.seed * 7919; const rnd = () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = ([a, b]) => a + (b - a) * rnd(), pick = (l, w) => { let r = rnd() * l.reduce((a, o) => a + w(o), 0); for (const o of l) if ((r -= w(o)) < 0) return o; return l[0]; };
  const bends = []; let th = 0;
  // A bend: the curvature eases in over e metres, holds, and eases out. length = turn * radius + e
  const ease = (r) => (p.town ? Math.max(12, Math.min(28, r * 0.28)) : Math.max(20, Math.min(170, r * p.ease)));
  const size = (r, t) => { let e = ease(r); const arc = t * RAD * r; if (arc < e * 1.05) e = arc / 1.05; return [e, arc + e]; };
  const dir = (t) => { let d = rnd() < 0.5 - (th / p.max) * 0.42 ? 1 : -1; const last = bends[bends.length - 1]; if (last && last.dir === d && rnd() < 0.35) d = -d; if (Math.abs(th + d * t) > p.max) d = th > 0 ? -1 : 1; return d; };
  const put = (s, r, t, d) => { t = Math.min(t, p.max - d * th); const [e, len] = size(r, t); bends.push({ s, end: s + len, r, turn: t * d, dir: d, ease: e }); th += t * d; return len; };
  if (p.town) {
    const n = WRAP / CROSS, room = CROSS - 62; // 31 m clear on both sides of a junction
    for (let b = 0, idle = 0; b < n - 5; b++) {
      const corner = p.corners.includes(b); if (!corner && b && ((idle < 2 && rnd() > p.every) || p.corners.includes(b + 1))) { idle++; continue; } idle = 0;
      const k = corner ? { r: [41, 50], t: [80, 90] } : pick(p.kinds, (o) => o.w); let r = rr(k.r), t = rr(k.t), d = dir(t);
      if (corner) { d = th > 0 ? -1 : 1; if (Math.abs(th + d * t) > p.max) t = p.max - d * th; }
      while (size(r, t)[1] > room) r *= 0.95; const len = size(r, t)[1]; put(b * CROSS + 31 + rnd() * (room - len), r, t, d);
    }
    for (let b = n - 5; b < n - 1 && Math.abs(th) > 0.01; b++) { let t = Math.abs(th); if (t > 40) t = 38; else if (t < 6) t = Math.abs(th); let r = 120; while (size(r, t)[1] > room) r *= 0.95; put(b * CROSS + 31 + (room - size(r, t)[1]) / 2, r, t, th > 0 ? -1 : 1); }
  } else {
    let s = 120; const hwy = key.startsWith('hwy'), tail = hwy ? 1700 : 620;
    for (;;) { s += rr(pick(p.gap, (o) => o[0]).slice(1)); if (s > WRAP - tail) break; const k = pick(p.kinds, (o) => o.w), r = rr(k.r), t = rr(k.t); s += put(s, r, t, dir(t)); }
    // bring the road back to its general direction before it repeats
    const n = Math.max(1, Math.ceil(Math.abs(th) / (hwy ? 26 : 40))), t = Math.abs(th) / n, d = th > 0 ? -1 : 1, r = hwy ? 950 : 150, len = size(r, t)[1]; s = bends[bends.length - 1].end + 40; const gap = (WRAP - 60 - s - n * len) / n;
    if (Math.abs(th) > 0.01) for (let i = 0; i < n; i++) { put(s, r, t, d); s += len + gap; }
  }
  // tables at every metre: curvature, heading, place (forward, right)
  const K = new Float64Array(WRAP + 1), H = new Float64Array(WRAP + 1), F = new Float64Array(WRAP + 1), R = new Float64Array(WRAP + 1), st = (t) => t * t * (3 - 2 * t);
  for (const b of bends) { let sum = 0; const i0 = Math.ceil(b.s), i1 = Math.floor(b.end), k = (i) => Math.min(1, st(Math.min(1, Math.max(0, (i - b.s) / b.ease))), st(Math.min(1, Math.max(0, (b.end - i) / b.ease)))); for (let i = i0; i <= i1; i++) sum += k(i); b.r = sum / (Math.abs(b.turn) * RAD); for (let i = i0; i <= i1; i++) K[i] += (b.dir * k(i)) / b.r; }
  for (let i = 0; i < WRAP; i++) { const h = H[i], h1 = (H[i + 1] = h + (K[i] + K[i + 1]) / 2), m = (h + h1) / 2; F[i + 1] = F[i] + Math.cos(m); R[i + 1] = R[i] + Math.sin(m); }
  return { key, bends, K, H, F, R };
}
export const road = (env, country) => { const k = keyOf(env, country); return (made[k] ??= build(k)); };
const read = (T, s) => { const i = Math.floor(s), f = s - i; return T[i] * (1 - f) + T[i + 1] * f; };

// Curvature of the line x = 0, in 1/m; right-hand bends are positive.
export function curve(env, country, s) { return read(road(env, country).K, mod(s)); }
// Which way the road points at s.
export function heading(env, country, s) { return read(road(env, country).H, mod(s)); }
// Where s, x lies on the map: { f: metres forward, r: metres to the right, h: heading }. Goes on without a break past WRAP.
export function point(env, country, s, x = 0) {
  const q = road(env, country), m = mod(s), n = Math.round((s - m) / WRAP), i = Math.min(WRAP - 1, Math.floor(m)), d = m - i, h = read(q.H, m), a = (q.H[i] + h) / 2;
  return { f: q.F[i] + Math.cos(a) * d + n * q.F[WRAP] - Math.sin(h) * x, r: q.R[i] + Math.sin(a) * d + n * q.R[WRAP] + Math.cos(h) * x, h };
}
// Place s, x as seen from the road at s0: { f, r, h } with f along the road there.
export function from(env, country, s0, s, x = 0) { const a = point(env, country, s0), b = point(env, country, s, x), c = Math.cos(a.h), n = Math.sin(a.h), f = b.f - a.f, r = b.r - a.r; return { f: f * c + r * n, r: r * c - f * n, h: b.h - a.h }; }
// The bends of a road, in order: { s, end, r: radius, turn: degrees (+ right), dir: 1 right or -1 left, ease }.
export function bends(env, country) { return road(env, country).bends; }
// The next bend whose end lies ahead of s, with the metres to where it begins (0 when already in it).
export function nextBend(env, country, s) { const l = bends(env, country), m = mod(s); for (const b of l) if (b.end > m) return { ...b, to: Math.max(0, b.s - m) }; return { ...l[0], to: l[0].s + WRAP - m }; }
// Sharpest curvature between s and s + d (without its sign).
export function sharpest(env, country, s, d) { let k = 0; const T = road(env, country).K; for (let i = 0; i <= d; i += 4) k = Math.max(k, Math.abs(read(T, mod(s + i)))); return k; }
// How fast one may be at s to take what lies ahead with sideways force ay, braking gently at a.
export function bendSpeed(env, country, s, ay = 2.2, a = 1.5, far = 160) { let v2 = 1e6; const T = road(env, country).K; for (let i = 0; i <= far; i += 5) { const k = Math.abs(read(T, mod(s + i))); if (k > 1e-5) v2 = Math.min(v2, ay / k + 2 * a * i); } return Math.sqrt(v2); }

export const walls = (env, country, s) => { const k = keyOf(env, country); return wallsOf[k]?.(mod(s)) || WALLS[k]; };
// Can the driver of S see the point s, x along the road? Houses, trees and banks stand at walls() on both sides and hide what
// is round the corner. Other traffic and weather are not counted here.
export function sight(S, s, x = 0) {
  const { env, country } = S, s0 = S.ego.s, d = s - s0; if (Math.abs(d) < 8) return true; const q = from(env, country, s0, s, x), ex = S.ego.x || 0, dir = Math.sign(d);
  const hid = (i) => { // the line of sight crosses the road's own cross-section at every step in between
    const p = from(env, country, s0, s0 + dir * i), nf = -Math.sin(p.h), nr = Math.cos(p.h), vf = q.f, vr = q.r - ex, den = nf * vr - nr * vf; if (Math.abs(den) < 1e-6) return true;
    const lat = (p.r - ex) * vf / den - (p.f * vr) / den, w = walls(env, country, s0 + dir * i); return lat > w[0] || lat < -w[1];
  };
  for (let i = 4; i < Math.abs(d) - 2; i += i < 60 ? 4 : 8) if (hid(i)) return false;
  const o = OPEN[keyOf(env, country)] + 0.01; if (o) for (const k of [-o, o]) for (let c = Math.ceil((Math.min(s0, s) - k) / CROSS) * CROSS + k; c < Math.max(s0, s); c += CROSS) if (hid(Math.abs(c - s0))) return false; // the corner houses themselves, which the steps may pass over
  return true;
}
// How far along the road a thing at offset x comes into view, looking no further than far.
export function sightLine(S, x = 0, far = 400) { let d = 10; while (d < far && sight(S, S.ego.s + d, x)) d += 5; return d; }

// How far to each side the land still belongs to this stretch of road: beyond, on the inside of a bend, it would run into the
// land of the next stretch. For the picture. Metres to the right and to the left, one entry every REACH metres.
export const REACH = 10;
export function reach(env, country) {
  const q = road(env, country); if (q.reach) return q.reach; const n = WRAP / REACH, out = [new Float32Array(n), new Float32Array(n)], raw = [new Float32Array(n), new Float32Array(n)], far = 70;
  const P = []; for (let i = -far; i < n + far; i++) P.push(point(env, country, i * REACH));
  for (let i = 0; i < n; i++) { const a = P[i + far], nf = -Math.sin(a.h), nr = Math.cos(a.h); let r = 900, l = 900; for (let j = i; j <= i + 2 * far; j++) { if (j === i + far) continue; const b = P[j], f = b.f - a.f, s = b.r - a.r, d = f * nf + s * nr, c = (f * f + s * s) / (2 * d); if (d > 1e-6) r = Math.min(r, c); else if (d < -1e-6) l = Math.min(l, -c); } raw[0][i] = r; raw[1][i] = l; }
  for (const k of [0, 1]) for (let i = 0; i < n; i++) out[k][i] = Math.min(raw[k][i], raw[k][(i + 1) % n], raw[k][(i + n - 1) % n]);
  return (q.reach = out);
}
