// Vehicles and people on the road (S.actors): put one there, and who is where around whom.
import { KINDS, colorsOf } from '../core/fleet.js';
import { EGO } from './ego.js';
import { range, pick } from './random.js';
import { SIZE, CARS, MIX, ENVS } from './rules.js';

export function add(S, o) {
  if (!SIZE[o.kind]) o = { ...o, kind: CARS[0] }; // taken out of fleet.json, but a danger still asks for it
  const [l, w] = SIZE[o.kind], paint = () => pick(S, colorsOf(o.kind)); let color = paint();
  // no two identical cars close to each other
  if (MIX[S.env].car[o.kind] && !KINDS[o.kind].livery) for (let i = 0; i < 6 && S.actors.some((b) => b.kind === o.kind && b.color === color && Math.abs(b.s - o.s) < 120); i++) color = paint();
  // rt: this driver's reaction time to what the player does
  const a = { id: S.nextId++, s: 0, x: 0, y: 0, u: 0, h: 0, a: 0, yaw: 0, l, w, vy: 0, brake: false, ind: 0, hazard: false, flash: false, role: 'prop', solid: true, color, lat: null, sway: 0, off: 0, wob: 0, rt: range(S, 0.6, 1.1), ...o };
  S.actors.push(a); return a;
}
export const byID = (S, id) => S.actors.find((a) => a.id === id);
export const gapTo = (S, a) => a.s - a.l / 2 - (S.ego.s + EGO.l / 2);
export const gapBehind = (S, a) => S.ego.s - EGO.l / 2 - (a.s + a.l / 2);
export function shift(a, x1, dur) { a.lat = { x0: a.x, x1, t: 0, d: dur }; a.lane = x1; }
export const halfW = (a) => (Math.abs(Math.sin(a.h + a.sway)) * a.l + Math.abs(Math.cos(a.h + a.sway)) * a.w) / 2; // how far it reaches to each side, turned as it is
export const laneOf = (S, x) => ENVS[S.env].lanes.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p));
export const dirOf = (a) => (Math.cos(a.h) < 0 ? -1 : 1);

// What the player's car was doing `ago` seconds back: other drivers always act on old news.
export function past(S, ago) {
  const h = S.hist, e = S.ego; if (!h.length) return e; const t = S.t - ago;
  for (let i = h.length - 1; i >= 0; i--) if (h[i].t <= t) return h[i]; return h[0];
}

// Nearest solid thing ahead of point (s, x) in the direction dir; the player counts too.
export function ahead(S, me, s, x, dir, skipEgo) {
  let best = null, bg = 1e9;
  for (const b of S.actors) {
    if (b === me || !b.solid || b.role === 'walker' || b.role === 'parked' || b.hidden || (me && me.blind !== undefined && (me.blind === b.id || me.blind === b.pal))) continue;
    const xs = b.lat ? [b.x, b.lat.x1] : [b.x]; if (b.ghost && b.lat && (x - b.x) * (x - b.lat.x1) < 0) xs.push(x); /* it is on the way right across */ const w = (me && b.role === 'crosser' && b.l > 3) || (b.lat && b.u < 0.5) ? halfW(b) : b.w / 2; if (!xs.some((q) => Math.abs(q - x) < w + 0.85)) continue; // a car across the road, or stopped at an angle, counts as wide as it stands
    const g = (b.s - s) * dir - b.l / 2; if ((b.s - s) * dir > 0 && g < bg) { bg = g; best = { a: b, g, v: b.u * Math.cos(b.h) * dir }; }
  }
  if (!skipEgo) {
    const e = S.ego, rt = me ? me.rt * (me.wary > S.t ? 0.7 : 1) : 0, was = me ? past(S, rt) : e, wx = me ? past(S, rt * 0.75).x : e.x, px = me ? past(S, rt * 0.75 + 0.3).x : wx, g = (e.s - s) * dir - EGO.l / 2;
    const side = me && e.v < 3 ? Math.max(1.75, (Math.abs(Math.cos(e.psi)) * EGO.w + Math.abs(Math.sin(e.psi)) * EGO.l + me.w) / 2 + 0.2) : 1.75; // standing half in the way, perhaps at an angle: nobody drives into that
    if ((Math.abs(wx - x) < side || Math.abs(wx + (wx - px) * 2 - x) < 1.4) && // already in the lane, or clearly on the way into it
      (e.s - s) * dir > 0 && g < bg) best = { a: null, g, v: was.v * dir, dec: was.a < -2.5 };
  }
  return best;
}
// The vehicle the player is following: { a, gap, head (seconds), rel (closing speed) }
export function leader(S) {
  const f = ahead(S, null, S.ego.s, S.ego.x, 1, true); if (!f) return null;
  const gap = f.g - EGO.l / 2; return { a: f.a, gap, head: gap / Math.max(S.ego.v, 0.1), rel: S.ego.v - f.v };
}
// The vehicle following the player: { a, gap, head, rel (how fast it is catching up) }
export function chaser(S, x = S.ego.x) {
  let best = null; for (const b of S.actors) { if (b.role !== 'traffic' || dirOf(b) < 0 || Math.abs(b.x - x) > 1.9) continue; const g = gapBehind(S, b); if (g > -EGO.l && (!best || g < best.gap)) best = { a: b, gap: g, head: g / Math.max(b.u, 0.1), rel: b.u - S.ego.v }; }
  return best;
}
export function laneFree(S, a, x, front = 10, back = 6) {
  const u = a.u;
  for (const b of [...S.actors, { s: S.ego.s, x: S.ego.x, l: EGO.l, w: EGO.w, u: S.ego.v, solid: true, h: 0, ego: 1 }]) {
    if (b === a || (a.ego && b.ego) || !b.solid || b.role === 'walker' || b.role === 'parked') continue;
    if (Math.abs(b.x - x) > 1.9 && !(b.lat && Math.abs(b.lat.x1 - x) < 1.9)) continue;
    const g = Math.abs(b.s - a.s) - (b.l + a.l) / 2, bu = b.u * Math.cos(b.h), f = b.s > a.s; if (!f && b.yield !== undefined && b.yield === (a.ego ? 'ego' : a.id) && b.u < 7 && g > 6) continue; // has slowed down to let this one in
    if (g < (f ? front + Math.max(0, u - bu) * 2.6 : back + Math.max(0, bu - u) * 3.2)) return false;
  }
  return true;
}
export const me = (S) => ({ s: S.ego.s, x: S.ego.x, u: S.ego.v, l: EGO.l, w: EGO.w, ego: 1 });
export const freeSide = (S, a, front = 6, back = 3) => { const l = ENVS[S.env].lanes, i = l.indexOf(laneOf(S, a.x)); const o = [l[i - 1], l[i + 1]].filter((x) => x !== undefined && laneFree(S, a, x, front, back)); return o.length ? pick(S, o) : undefined; };
