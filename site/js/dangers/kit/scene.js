// Tools for dangers that bring things of their own: holding the car in front, an open lane, going round something.
// Many dangers use these: change a number here only if it is meant for all of them, otherwise in the danger's own file.
import { gapTo, leader, dirOf, chaser, shift, freeSide, ahead } from '../../sim/around.js';
import { KMH, G, EGO } from '../../sim/ego.js';
import { range, clamp } from '../../sim/random.js';
import { CROSS } from '../../sim/road.js';
import { ENVS, seen } from '../../sim/rules.js';
import { findLeader } from './basic.js';
import { clash } from './cross.js';
import { later } from './put.js';
import { inSight } from './sight.js';

// ---- small helpers, the first few as in basic.js -----------------------
export const room = (S, E, k = 1) => { const v = ENVS[S.env].limit * KMH; E.vary ??= range(S, 0.96, 1.35); return (v * 1.4 + (v * v) / (2 * 0.95 * G) + 3) * k * E.vary; };
export const slack = (S, a, dec = 1) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b * dec) - (v * v) / (2 * b)) / v; };
export const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; a.pace = 0; return a; };
export const follow = (S, max, min = 0.9) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 || f.a.u < 6 || f.head > max) return null; return slack(S, f.a) > min || (f.rel < 2 && f.gap > 3) ? f : null; };
export const drop = (S, x, from, to = 1e9) => { S.actors = S.actors.filter((a) => !(a.role === 'traffic' && !a.script && Math.abs(a.x - x) < 2 && a.s > S.ego.s + from && a.s < S.ego.s + to)); };
export const mine = (S, a, k = 1.9) => Math.abs(S.ego.x - a.x) < k;
export const plain = (a) => a.role === 'traffic' && !a.script && !a.lat && dirOf(a) > 0;
export const way = (S) => ENVS[S.env], last = (S) => way(S).lanes.at(-1); // positions across this country's road; last: the lane furthest right
export const near = { day: 1, overcast: 1, dusk: 0.9, rain: 0.8, night: 0.6, fog: 0.52 }; // how far off something flat on the road is noticed
// Not over before the player is past it or down to walking pace.
export const until = (S, E, a) => { if (E.onset !== null && gapTo(S, a) > -2 && S.ego.v > 6) E.calm = 0; };
// Gap a driver needs when a slower vehicle moves in ahead: time to react to the closing speed, slowing to its speed, a bit over.
export const berth = (S, a, t = 2.3) => { const cl = Math.max(0, S.ego.v - a.u); return 3 + cl * t + (cl * cl) / (2 * S.mu * G * 0.75); };
// Setting the scene between dangers (stage in drive/director.js): a car drives a little faster or slower for a moment.
export const coax = (S, a, v, T) => { if (a.ease || (a.todo && a.vk === undefined)) return; a.vk ??= a.v0; a.Tk ??= a.T; a.v0 = Math.max(6 * Math.min(1, ENVS[S.env].limit / 60), v); if (T) a.T = Math.min(a.Tk, T); later(S, a, [1.5, { v0: a.vk, vk: undefined, T: a.Tk, Tk: undefined }]); };
export const press = (S) => { const c = chaser(S); if (c && c.gap < 150 && plain(c.a) && !c.a.big) coax(S, c.a, S.ego.v + (c.gap > 14 ? 7 : 1.5), 0.75); }; // the car behind comes up close
export const wantLeader = (S) => { findLeader(S); const f = leader(S), v = 8 * Math.min(1, ENVS[S.env].limit / 60); if (f && f.head > 2.4 && plain(f.a) && S.ego.v > v) coax(S, f.a, Math.max(S.ego.v * 0.72, v)); };
// While a scene is being set the car in front keeps the player's pace, two seconds ahead at most; whoever tailgates stays that close.
export const steady = (S) => { const f = leader(S); if (f && plain(f.a) && f.gap < 170) coax(S, f.a, S.ego.v + clamp((S.ego.v * 1.9 + 4 - f.gap) * 0.12, -4, 0)); };
// Narrow roads with one lane each way are full of slow traffic, so the player is nearly always behind somebody. Before a danger that
// needs a free view the cars in front move on a little faster (Philippines only; in China the road is empty often enough).
export const moveOn = (S) => { if (S.country !== 'ph') return; const e = S.ego, top = ENVS[S.env].limit * KMH * 1.2; for (const a of S.actors) if (plain(a) && Math.abs(a.x - e.x) < 1.6 && a.s > e.s && a.s < e.s + 170) coax(S, a, Math.max(a.vk ?? a.v0, Math.min(e.v + 4.5, top))); };
// Cars ahead in the player's lane from `from` metres on: those out of view go; true if none is left that can be seen.
export const emptied = (S, from) => { const l = S.actors.filter((a) => a.role === 'traffic' && !a.script && Math.abs(a.x) < 2 && a.s > S.ego.s + from), out = new Set(l.filter((a) => gapTo(S, a) > seen(S) || !inSight(S, a))); S.actors = S.actors.filter((a) => !out.has(a)); return out.size === l.length; };
// Whoever is ahead of the player drives round the thing standing in the lane, as people do, when nobody is coming.
export const roundIt = (S, b) => { for (const a of S.actors) { const d = b.s - a.s; if (!plain(a) || a.fx || a.s < S.ego.s || d < 0 || Math.abs(a.x - b.x) > 1.6 || d > 14 + a.u * 2.4 || (a.s - S.ego.s < 30 && Math.abs(S.ego.x - a.x) > 1) || S.actors.some((c) => c.role === 'traffic' && dirOf(c) < 0 && c.s > a.s && c.s < b.s + 35 + (c.u * (d + 14)) / Math.max(a.u, 3))) continue; if (a.vk !== undefined) Object.assign(a, { v0: a.vk, T: a.Tk, vk: undefined, Tk: undefined }); a.script = 1; a.ind = -1; a.blind = a.by = b.id; a.todo = undefined; a.fx = 'round'; shift(a, b.x - (b.w + a.w) / 2 - 0.5, Math.max(1.6, 8 / Math.max(a.u, 3))); } }; // the rest: moves/round.js
// Nobody ahead in this lane for `clear` metres: the car in front pulls over if it can, else the danger waits.
export function openLane(S, x, clear) {
  const f = leader(S); if (f && f.gap < clear) { if (!plain(f.a) || f.gap < 12) return false; const y = freeSide(S, f.a, 10, 6); if (y === undefined) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (n && n.a && n.a.s - S.ego.s < clear) return false; f.a.plan = undefined; f.a.ind = Math.sign(y - f.a.x); shift(f.a, y, 2.5); }
  drop(S, x, clear); return true;
}
// Something slow that is meant to be met behind a bend stays put, out of sight, until the player is about to see it.
export const wake = (S, E, a) => { if (!E.nap || (gapTo(S, a) > E.nap + 12 && !inSight(S, a))) return; E.nap = 0; Object.assign(a, { role: 'traffic', u: a.v0 }); };

// Some dangers need a second lane our way; others belong to an ordinary street with one lane each way and cars parked along it.
export const wide = (R) => R.lanes.length > 1, street = (R) => R.lanes.length === 1 && !!R.park, midblock = (s) => Math.abs(s - Math.round(s / CROSS) * CROSS);
// The gap between parked cars, dogs, tricycles: the first parked vehicle `from`..`to` metres ahead that suits.
export const parkedAt = (S, from, to, ok) => S.actors.filter((a) => a.role === 'parked' && gapTo(S, a) > from && gapTo(S, a) < to && (!ok || ok(a))).sort((p, q) => p.s - q.s)[0];
// Someone who ran or walked into the road stands still, staring, until the car has stopped or gone by.
// Does somebody drive past the spot s between so many seconds from now? own, opp: [from, to] for traffic our way (ahead of the player) and for oncoming traffic.
// Nobody steps, runs or turns out in front of such a car; the danger is for the player, and nothing may pass through anything else.
export const busy = (S, s, own, opp) => S.actors.some((a) => { if (a.role !== 'traffic' || a.hidden) return false; const f = dirOf(a) > 0, w = f ? own : opp; if (!w || (f && a.s < S.ego.s)) return false; const d = f ? s - a.s : a.s - s, r = a.l / 2 + 1.2; if (a.u < 0.8) return Math.abs(d) < r + 1.5; return (d + r) / a.u > w[0] && (d - r) / a.u < w[1]; });
export const freeze = (S, E, a, x, u) => { if (!E.froze && a.x < x) { E.froze = S.t; a.u = 0; a.scared = true; } const k = S.t - E.froze; if (E.froze && a.scared && k > 1.3 && (S.ego.v < 3 || gapTo(S, a) < -EGO.l - 3) && (k > 9 || !clash(S, a.s, a.x, u))) { a.u = u; a.scared = false; } };
