// The road, the other vehicles and how their drivers behave. No graphics.
// Metres and seconds: s = forward along the road, x = to the right of the default lane.
// Headings: 0 = forward, positive = right.
import { G, KMH, EGO } from './ego.js';
import { stopAt } from './street-sites.js';
import { assignDriver, pullAway } from './drivers.js';
import { curve } from './road.js';
import { KINDS, colorsOf, sizeOf, mix, hasty, plainList } from './fleet.js';

import { CROSS, WRAP, isCity, nearest, obeySignal, phase, stopLine } from './signals.js';
export { CROSS, WRAP };

// The road of the country in use (setCountry below fills this in; read it when needed, do not copy it). x of everything
// across the road, metres to the right of the default lane:
//   width            of one lane            lanes   middle of each lane going our way, left to right
//   opp              middle of the oncoming lanes, nearest first; [] behind a central barrier
//   mid              line between the two directions (null: barrier)
//   edges            [left, right] painted edge or end of the driving lanes, both directions together
//   shoulder         where a car stands that has pulled over (null: nowhere to go)
//   park             { x, share, zone }: parked cars, share of the places taken, zone: only in some stretches (null: none)
//   rider, walk      where scooters keep to the side; pavement [from, to] for people on foot (null: none)
//   verge            where a person or an animal waits at the roadside before stepping out
//   minX, maxX       kerb, barrier or trees: the player's car cannot go beyond
export const ENVS = { hwy: {}, city: {}, rural: {} };
// Free navigation is separate from the list of scripted exercise roads.
Object.defineProperty(ENVS, 'network', { value: { name: '连续路网', limit: 40, start: 32,
  lanes: [0], opp: [], width: 3.6, edge: '路沿或护栏' } });
// Peak tyre-road friction under full ABS braking.
export const LOOKS = {
  day: { name: '晴天', mu: 0.95 }, overcast: { name: '阴天', mu: 0.95 }, dusk: { name: '黄昏', mu: 0.95 },
  night: { name: '夜间', mu: 0.92 }, rain: { name: '雨天', mu: 0.62 }, fog: { name: '大雾', mu: 0.75 },
};
// How often something happens. The danger itself is the same in both: speeds, distances and
// other drivers' reactions are as in real life, only far more frequent.
export const LEVELS = {
  natural: { name: '自然', rest: [25, 48], wait: 6, busy: 1.15, chain: 0 },
  max: { name: '频繁', rest: [4, 9], wait: 3, busy: 1, chain: 0.1 },
  hell: { name: '密集', rest: [0.8, 3], wait: 1.5, busy: 0.6, chain: 0.4 },
};

// Length and width. Vehicles come from models/fleet.json: which there are, their size, colours and how common they are on each road
export const SIZE = {
  ...Object.fromEntries(Object.keys(KINDS).map((k) => [k, sizeOf(k)])),
  person: [0.45, 0.5], child: [0.4, 0.42], dog: [0.95, 0.35], cow: [2.2, 0.75],
  ball: [0.24, 0.24], box: [0.8, 0.8], tyre: [0.75, 0.9], plank: [0.5, 1.7], door: [0.14, 1.05],
};
// What drives in the country in use (fill() below): MIX road -> class -> weights; FAST those in a hurry; CARS plain list for a quick pick
const MIX = {}, FAST = {}; export const CARS = [];
const CLASSES = ['car', 'lorry', 'bus', 'trike', 'bike'];
export function weighted(S, table) { let r = rnd(S) * Object.values(table).reduce((a, b) => a + b, 0); for (const k in table) if ((r -= table[k]) < 0) return k; return Object.keys(table)[0]; }
export const carKind = (S) => weighted(S, MIX[S.env].car);
export const kindOf = (S, cls) => { const t = MIX[S.env][cls], n = Object.keys(t); return n.length > 1 ? weighted(S, t) : n[0]; }; // undefined: none in this country
export const fastKind = (S) => weighted(S, FAST);

export function rnd(S) {
  let t = (S.seed = (S.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (S, a, b) => a + (b - a) * rnd(S);
export const pick = (S, list) => list[Math.floor(rnd(S) * list.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function add(S, o) {
  if (!SIZE[o.kind]) o = { ...o, kind: CARS[0] }; // taken out of fleet.json, but a danger still asks for it
  const [l, w] = SIZE[o.kind], paint = () => pick(S, colorsOf(o.kind)); let color = paint();
  // no two identical cars close to each other
  if ((MIX[S.env] ?? MIX.city).car[o.kind] && !KINDS[o.kind].livery) for (let i = 0; i < 6 && S.actors.some((b) => b.kind === o.kind && b.color === color && Math.abs(b.s - o.s) < 120); i++) color = paint();
  // rt: this driver's reaction time to what the player does
  const a = { id: S.nextId++, s: 0, x: 0, y: 0, u: 0, h: 0, a: 0, yaw: 0, l, w, vy: 0, brake: false, ind: 0, hazard: false, flash: false, role: 'prop', solid: true, color, lat: null, sway: 0, off: 0, wob: 0, rt: range(S, 0.6, 1.1), ...o };
  if (S.level === 'natural' && !a.script && (a.role === 'traffic' || a.role === 'rider')) assignDriver(a);
  if (isCity(S) && a.driver && !a.script) {
    const c = nearest(a.s), d = (c - a.s) * dirOf(a) - stopLine(S) - a.l / 2;
    if (d >= 0 && phase(S, c).main !== 'green') a.u = Math.min(a.u, Math.sqrt(4 * Math.max(0, d - 1)));
  }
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
  const filtering = me?.filtering && S.country === 'ph';
  for (const b of S.actors) {
    if (b === me || !b.solid || b.role === 'walker' || b.role === 'parked' || b.hidden || (me && me.blind !== undefined && (me.blind === b.id || me.blind === b.pal))) continue;
    const xs = b.lat ? [b.x, b.lat.x1] : [b.x]; if (!xs.some((q) => Math.abs(q - x) < (b.w + (filtering ? me.w + 0.24 : 1.7)) / 2)) continue;
    const g = (b.s - s) * dir - b.l / 2; if ((b.s - s) * dir > 0 && g < bg) { bg = g; best = { a: b, g, v: b.u * Math.cos(b.h) * dir }; }
  }
  if (!skipEgo) {
    const e = S.ego, rt = me ? me.rt * (me.wary > S.t ? 0.7 : 1) : 0, was = me ? past(S, rt) : e, wx = me ? past(S, rt * 0.75).x : e.x, px = me ? past(S, rt * 0.75 + 0.3).x : wx, g = (e.s - s) * dir - EGO.l / 2;
    if ((Math.abs(wx - x) < (filtering ? 1.38 : 1.75) || Math.abs(wx + (wx - px) * 2 - x) < 1.4) && // already in the lane, or clearly on the way into it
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

// ---- who is on the road -------------------------------------------------
// How each country drives: speed limit and the speed a drive starts at, and per lane the desired speed range (km/h),
// mean spacing (m), share of lorries and, where they are common, of slow vehicles (tricycles, tired old cars).
const ROADS = {
  cn: {
    road: {
      hwy: { name: '高速公路', width: 3.75, lanes: [-3.75, 0, 3.75], opp: [], mid: null, edges: [-5.625, 5.625], shoulder: 7.6, park: null, rider: null, walk: null, verge: 8.4, minX: -6.7, maxX: 9.0, edge: '护栏' },
      city: { name: '城市道路', width: 3.3, lanes: [-3.3, 0], opp: [-6.6, -9.9], mid: -4.95, edges: [-11.55, 1.65], shoulder: null, park: { x: 2.95, share: 0.6, zone: false }, rider: 1.5, walk: [5.4, 7.6], verge: 4.5, minX: -13.95, maxX: 4.1, edge: '路沿' },
      rural: { name: '乡村公路', width: 3.5, lanes: [0], opp: [-3.5], mid: -1.75, edges: [-5.25, 1.75], shoulder: 3.1, park: null, rider: null, walk: null, verge: 4.3, minX: -7.6, maxX: 5.0, edge: '路外树木' },
    },
    limit: { hwy: 120, city: 60, rural: 70 }, start: { hwy: 100, city: 40, rural: 60 }, hurry: [148, 182], rush: [150, 182],
    hwy: [{ x: -3.75, v: [118, 136], gap: 90, trucks: 0 }, { x: 0, v: [102, 120], gap: 76, trucks: 0.1 }, { x: 3.75, v: [80, 98], gap: 74, trucks: 0.55 }],
    city: [{ x: -3.3, v: [46, 62], gap: 62, trucks: 0 }, { x: 0, v: [36, 54], gap: 70, trucks: 0, bus: 0.07 }, { x: -6.6, v: [40, 55], gap: 75, opp: 1, trucks: 0, bus: 0.07 }, { x: -9.9, v: [36, 50], gap: 70, opp: 1, trucks: 0, bus: 0.07 }],
    rural: [{ x: 0, v: [58, 76], gap: 125, trucks: 0.34 }, { x: -3.5, v: [58, 78], gap: 150, opp: 1, trucks: 0.2 }],
  },
  ph: { // expressway 100; an ordinary street, one narrow lane each way, moves at 20-40; the provincial road has plenty of slow traffic
    road: {
      hwy: { name: '高速公路', width: 3.75, lanes: [-3.75, 0, 3.75], opp: [], mid: null, edges: [-5.625, 5.625], shoulder: 7.6, park: null, rider: null, walk: null, verge: 8.4, minX: -6.7, maxX: 9.0, edge: '护栏' },
      city: { name: '市区街道', width: 3.0, lanes: [0], opp: [-3.0], mid: -1.5, edges: [-4.5, 1.5], shoulder: null, park: { x: 2.42, share: 0.75, zone: true }, rider: 1.0, walk: [3.8, 4.9], verge: 3.7, minX: -4.65, maxX: 3.4, edge: '路沿' },
      rural: { name: '省道', width: 3.05, lanes: [0], opp: [-3.05], mid: -1.525, edges: [-4.575, 1.525], shoulder: 2.7, park: null, rider: null, walk: null, verge: 3.3, minX: -7.0, maxX: 4.0, edge: '路边的墙和树' },
    },
    limit: { hwy: 100, city: 40, rural: 60 }, start: { hwy: 90, city: 30, rural: 50 }, hurry: [130, 150], rush: [130, 150],
    hwy: [{ x: -3.75, v: [95, 112], gap: 86, trucks: 0 }, { x: 0, v: [85, 100], gap: 74, trucks: 0.1 }, { x: 3.75, v: [65, 80], gap: 72, trucks: 0.5 }],
    city: [{ x: 0, v: [24, 40], gap: 48, trucks: 0, bus: 0.12, slow: 0.22 }, { x: -3.0, v: [24, 40], gap: 52, opp: 1, trucks: 0, bus: 0.12, slow: 0.22 }],
    rural: [{ x: 0, v: [45, 65], gap: 115, trucks: 0.28, bus: 0.05, slow: 0.2 }, { x: -3.05, v: [45, 65], gap: 135, opp: 1, trucks: 0.2, bus: 0.05, slow: 0.2 }],
  },
};
let here = 'cn', LANES = ROADS.cn, PASS;
// Everything that asks ENVS for the limit follows the country of the drive that is being stepped (sim.js calls this).
export function setCountry(c = 'cn') { if (c === here) return; here = ROADS[c] ? c : 'cn'; LANES = ROADS[here]; PASS = PASSING[here]; fill(); }
function fill() { for (const k in ENVS) Object.assign(ENVS[k], LANES.road[k], { limit: LANES.limit[k], start: LANES.start[k] }); for (const e in ENVS) MIX[e] = Object.fromEntries(CLASSES.map((c) => [c, mix(c, e, here)])); for (const k in FAST) delete FAST[k]; Object.assign(FAST, hasty(here)); CARS.splice(0, CARS.length, ...plainList(here)); }
const hurry = () => LANES.hurry; // km/h of those who come up from behind far too fast,
export const rushing = () => LANES.rush; // and of the one that is a danger (events.js)
export const FAR = { hwy: 520, city: 300, rural: 430 }, BACK = { hwy: 340, city: 170, rural: 230 };
// Beyond this distance a vehicle is only a dot: scenes may be set up there without anyone noticing.
export const seen = (S) => ({ hwy: 185, city: 125, rural: 165 })[S.env] * (S.look === 'fog' ? 0.6 : 1);
// Drivers who catch up from behind: how often, how much faster than the player (m/s), and their top speed (km/h).
const PASSING = {
  cn: { hwy: { every: [2.5, 5.5], dv: [6, 12], cap: 185, fast: 0.45, most: 38 }, city: { every: [6, 14], dv: [2, 7], cap: 88, most: 60 }, rural: { every: [14, 30], dv: [3, 8], cap: 110, most: 30 } },
  ph: { hwy: { every: [2.5, 5.5], dv: [5, 10], cap: 152, fast: 0.35, most: 38 }, city: { every: [8, 18], dv: [2, 4], cap: 48, most: 60 }, rural: { every: [12, 26], dv: [3, 8], cap: 90, most: 30 } },
};
PASS = PASSING.cn; fill();

// Speed at which someone can turn up here without running into whoever is ahead.
const calm = (S, x, s, dir, v) => { const f = ahead(S, null, s, x, dir); return f ? Math.min(v, Math.sqrt(f.v * Math.abs(f.v) + 7 * Math.max(0, f.g - 14) + 1) || 1) : v; };
function spawnIn(S, L, s, o = {}) {
  const dense = S.look === 'fog' || S.look === 'rain' ? 0.82 : 1, tr = rnd(S) < L.trucks;
  let kind = (tr && kindOf(S, 'lorry')) || carKind(S); if (KINDS[kind].slow && S.env === 'hwy' && L.x < -3) kind = CARS[0]; if (L.bus && rnd(S) < L.bus) kind = kindOf(S, 'bus') || kind;
  const slow = !tr && L.slow && rnd(S) < L.slow; if (slow && rnd(S) < 0.6) kind = kindOf(S, 'trike') || kind;
  const big = tr || KINDS[kind].class === 'bus', v0 = (slow ? range(S, ...(S.env === 'city' ? [16, 27] : [26, 40])) : big ? range(S, Math.min(L.v[0], 74), Math.min(L.v[1], 88)) : range(S, L.v[0], L.v[1]) * (KINDS[kind].slow ? 0.94 : 1)) * KMH * dense * (S.look === 'fog' ? 0.8 : 1);
  return add(S, { kind, x: L.x, lane: L.x, s, u: calm(S, L.x, s, L.opp ? -1 : 1, v0), v0, h: L.opp ? Math.PI : 0, T: range(S, 0.85, 1.7) + (S.mu < 0.7 ? 0.3 : 0), big, close: !big && rnd(S) < 0.22, rt: big ? range(S, 0.8, 1.3) : range(S, 0.6, 1.1), role: 'traffic', think: range(S, 0, 2), ...o });
}
function overtakers(S) {
  const e = S.ego, P = PASS[S.env]; S.passAt ??= S.t + range(S, 2, 6); if (S.t < S.passAt || (S.hold && S.hold.all)) return; S.passAt = S.t + range(S, ...P.every) * (S.level === 'natural' && S.env === 'hwy' ? 1.65 : 1); if (e.v < (S.env === 'hwy' ? 17 : 7) || S.actors.filter((a) => a.role === 'traffic').length > PASS[S.env].most) return; // nobody piles into a hold-up
  const lanes = ENVS[S.env].lanes, quick = (S.passQ ??= rnd(S) < (P.fast || 0) * (S.level === 'natural' ? 0.5 : 1)), s = e.s - (S.env === 'hwy' ? (quick ? 230 : 200) : BACK[S.env]), wet = S.look === 'fog' ? 0.75 : S.look === 'rain' ? 0.88 : 1;
  // whoever is in a hurry takes the emptiest lane
  const load = (x) => S.actors.filter((a) => Math.abs(a.x - x) < 2 && a.s > s - 20 && a.s < e.s + 60).length + (Math.abs(x - e.x) < 2 ? 1.5 : 0) + (x > 1 ? 0.8 : 0), x = quick ? lanes.reduce((p, q) => (load(q) < load(p) ? q : p)) : S.env === 'hwy' && rnd(S) < 0.8 ? pick(S, lanes.filter((l) => Math.abs(l - e.x) > 2 && Math.abs(l - e.x) < 5)) ?? lanes[1] : pick(S, lanes);
  const fit = (q) => !S.actors.some((a) => (Math.abs(a.x - x) < 2 || (a.lat && Math.abs(a.lat.x1 - x) < 2)) && a.s < q + (quick ? 45 : 30) && a.s > q - 25 && a.role === 'traffic'), far = S.env === 'hwy' ? [0, 15, 30, 45, 60, 75].map((d) => s - d).find(fit) : fit(s) ? s : undefined;
  if (far === undefined) { S.passAt = S.t + 0.7; return; } S.passQ = null; const v = Math.min(P.cap * KMH * wet, quick ? Math.max(range(S, ...hurry()) * KMH * wet, e.v + 4) : e.v + range(S, ...P.dv)); if (v < e.v + 1) return;
  // some of them settle in alongside for a while, right where the mirrors do not reach
  add(S, { kind: quick ? fastKind(S) : carKind(S), x, lane: x, s: far, u: calm(S, x, far, 1, v), v0: v, T: quick ? 0.6 : range(S, 0.7, 1.3), quick, close: rnd(S) < 0.35, pace: quick ? 0 : S.level === 'natural' ? undefined : rnd(S) < 0.9 ? range(S, 6, 14) : undefined, role: 'traffic', think: range(S, 0, 2) });
}
export function populate(S, first) {
  const e = S.ego, F = FAR[S.env], B = BACK[S.env];
  for (const L of LANES[S.env]) {
    const inLane = S.actors.filter((a) => a.role !== 'parked' && a.role !== 'walker' && (Math.abs((a.lane ?? a.x) - L.x) < 1.2 || (a.lat && Math.abs(a.x - L.x) < 2.2))).map((a) => a.s), k = `${L.x}`;
    const hold = (S.hold && S.hold.x === L.x) || (S.hold && S.hold.all);
    if (first) { for (let s = e.s - B * 0.8 + range(S, 0, 40); s < e.s + F; s += L.gap * range(S, 0.55, 1.5)) if (Math.abs(L.x - e.x) > 1 || s > e.s + 45 || s < e.s - 30) spawnIn(S, L, s); continue; }
    S.want[k] ??= L.gap; const hi = Math.max(-1e9, ...inLane), lo = Math.min(1e9, ...inLane);
    if (!hold && hi < e.s + F - S.want[k]) { spawnIn(S, L, e.s + F); S.want[k] = L.gap * range(S, 0.5, 1.6); }
    else if (!L.opp && lo > e.s - B + S.want[k] && !(S.env === 'hwy' && e.v < 14)) { const a = spawnIn(S, L, e.s - B); if (a.v0 < e.v - 1) S.actors.pop(); else a.u = Math.min(a.u, a.v0); S.want[k] = L.gap * range(S, 0.6, 1.6); }
  }
  if (!first) overtakers(S);
  if (S.env === 'city') {
    const K = ENVS.city.park, W = ENVS.city.walk;
    const end = e.s + F; S.pk ??= e.s + 25;
    while (S.pk < end) {
      const c = Math.abs(S.pk - Math.round(S.pk / CROSS) * CROSS), r = rnd(S);
      // Keep the signed stop open, even on a block without a waiting bus.
      if (S.level === 'natural') {
        const i = Math.round(S.pk / CROSS), stop = i * CROSS + stopAt(S.country, i);
        if (Math.abs(S.pk - stop) <= 11) {
          const bus = kindOf(S, 'bus');
          if (bus && r < (K.zone ? 0.48 : 0.36) && stop > e.s + 20) {
            add(S, { kind: bus, s: stop, x: K.x, role: 'parked', atStop: true, ind: 1 });
          }
          S.pk = stop + range(S, 12, 16);
          continue;
        }
      }
      if (K.zone) { if (c > 18 && r < K.share && Math.sin(S.pk / 19) + Math.sin(S.pk / 47) > -0.2) { const tri = rnd(S) < 0.3 && kindOf(S, 'trike'); add(S, { kind: tri || carKind(S), x: K.x + (tri ? range(S, -0.25, 0.3) : range(S, -0.04, 0.06)), s: S.pk, role: 'parked' }); } } // on and off, with tricycles among them
      else if (S.level !== 'natural' && c > 40 && r < 0.13) { add(S, { kind: kindOf(S, 'bus') || carKind(S), x: K.x + 0.03, s: S.pk + 5, role: 'parked', ind: 1 }); S.pk += 15; }
      else if (c > 26 && r < K.share) add(S, { kind: carKind(S), x: K.x, s: S.pk, role: 'parked' });
      S.pk += range(S, 6.2, 11);
    }
    if (S.actors.filter((a) => a.role === 'walker' && !a.local).length < 9) add(S, { kind: 'person', x: range(S, ...W), s: first ? e.s + range(S, 0, F) : end, u: 1.3, h: rnd(S) < 0.5 ? 0 : Math.PI, role: 'walker', solid: false });
    // A two-wheeler can come up between two queues, but never between
    // opposing lanes. Enter from the back of the scene, already on that line.
    if (S.level === 'natural' && ENVS.city.lanes.length > 1 && !S.ev && S.next > S.t + 12 &&
        e.v < 6 && S.t > (S.filterAfter ?? 4) && !S.actors.some((a) => a.filtering)) {
      S.filterAfter = S.t + range(S, 18, 32);
      const lanes = ENVS.city.lanes, x = (lanes[0] + lanes[1]) / 2;
      const s = e.s - B + 4;
      if (!S.actors.some((b) => b.solid && Math.abs(b.s - s) < 15 && Math.abs(b.x - x) < 2.5)) {
        add(S, { kind: kindOf(S, 'bike') || 'scooter', x, lane: 99, s, u: 7, role: 'rider', filtering: true });
      }
    }
    if (S.actors.filter((a) => a.rider).length < 2 && S.t > (S.nextRider || 0)) { S.nextRider = S.t + range(S, 6, 14); add(S, { kind: kindOf(S, 'bike') || 'scooter', x: S.level === 'natural' && S.country === 'ph' ? 0.55 : ENVS.city.rider, lane: 99, s: first ? e.s + 140 : end, u: range(S, 5.2, 7.2), role: 'rider', rider: 1 }); }
  }
}

// ---- bends ----------------------------------------------------------------
// The speed at which people take the road at s, going in direction dir: 0.22 g sideways, and slowing down in time.
// The same as bendSpeed() in road.js, but looked up in a table and for both directions.
const STEP = 5, SIDE = 2.2, EASE = 1.5, tables = {};
function bendTable(S) {
  const key = S.country + S.env; if (tables[key]) return tables[key]; const n = WRAP / STEP, v = Array.from({ length: n }, (_, i) => { const k = Math.abs(curve(S.env, S.country, i * STEP)); return k > 1e-5 ? Math.min(99, Math.sqrt(SIDE / k)) : 99; }), f = Float32Array.from(v), b = Float32Array.from(v);
  for (let i = 2 * n - 1; i >= 0; i--) { const p = i % n, q = (p + 1) % n; f[p] = Math.min(f[p], Math.sqrt(f[q] ** 2 + 2 * EASE * STEP)); } for (let i = 0; i < 2 * n; i++) { const p = i % n, q = (p + n - 1) % n; b[p] = Math.min(b[p], Math.sqrt(b[q] ** 2 + 2 * EASE * STEP)); }
  return (tables[key] = { f, b });
}
export function easySpeed(S, s, dir = 1) { const t = bendTable(S), n = WRAP / STEP, i = ((Math.floor(s / STEP) % n) + n) % n; return (dir > 0 ? t.f : t.b)[i] * (S.mu < 0.7 ? 0.9 : 1); }

// ---- how they drive -----------------------------------------------------
// Room in that lane, and no broken-down car standing further along it.
const open = (S, a, x, front, back) => laneFree(S, a, x, front, back) && !S.actors.some((b) => b.role === 'static' && Math.abs(b.x - x) < 2 && b.s > a.s && b.s - a.s < 60 + a.u * 7);
function think(S, a) { // lane choice of an ordinary driver
  if (a.service != null || a.lat || a.script || a.role !== 'traffic' || dirOf(a) < 0) return;
  if (isCity(S) && Math.abs(nearest(a.s) - a.s) < 38) {
    a.ind = 0; a.plan = a.beg = a.yield = undefined; return;
  }
  const lanes = ENVS[S.env].lanes, mid = laneOf(S, a.x); if (a.u > 3 && !a.wob && !a.off && Math.abs(a.x - mid) > 0.3) return shift(a, mid, 2.5); // ended up off centre after swerving: ease back
  if (lanes.length < 2) return;
  if (a.plan !== undefined) { if (S.t > a.planT) { if (a.driver?.name === 'learner' && !a.reconsidered) {
    a.reconsidered = true; a.ind = 0; a.plan = undefined; a.think = 2; return;
  }
  if (open(S, a, a.plan, a.u < 4 ? 5 : 10, a.u < 4 ? 3 : 6)) shift(a, a.plan, range(S, 2.2, 3.4) / (a.driver?.launch ?? 1)); else a.ind = 0; a.plan = undefined; } return; }
  if (S.env === 'hwy' && !a.quick && S.actors.some((b) => b.quick && Math.abs(b.x - a.x) < 1.5 && b.v0 > a.v0 + 4 && a.s > b.s && a.s - b.s < Math.max(0, b.u - a.u) * 10 + 85)) { // someone in a great hurry behind: most let them by
    const n = lanes.indexOf(mid), y = [lanes[n + 1], lanes[n - 1]].find((x) => x !== undefined && open(S, a, x, 8, 5)); if (a.pace > 0 && Math.abs(a.s - S.ego.s) < 30) a.pace = 0; if (y !== undefined) { a.plan = y; a.planT = S.t + range(S, 0.3, 0.8); a.ind = Math.sign(y - a.x); return; }
  }
  // someone standing in the next lane wants in: whoever can slow down comfortably leaves them a gap
  a.yield = undefined; const e = S.ego, L0 = e.v < 4 && S.t > 3 ? ahead(S, null, e.s, e.x, 1, true) : null; // the player too, when stuck behind something
  if (L0 && L0.v < 1 && L0.g < 30 && a.u > 5 && !a.big && Math.abs(a.x - e.x) > 2.4 && Math.abs(a.x - e.x) < 4.6 && e.s - a.s > 14 && e.s - a.s < 140 && (a.u * a.u - 16) / (2 * (e.s - a.s - 10)) < 2.4) a.yield = 'ego';
  else if (a.u > 5 && !a.big) for (const b of S.actors) if (b.beg !== undefined && Math.abs(b.beg - a.x) < 1 && b.s - a.s > 14 && (a.u * a.u - 16) / (2 * (b.s - a.s - 10)) < 2.4 && b.s - a.s < 140) { a.yield = b.id; break; }
  if (a.beg === undefined) a.ind = 0; a.think -= 0.25; if (a.think > 0) return; a.think = (a.quick ? 0.6 : range(S, 1.2, 3)) * LEVELS[S.level].busy;
  const f = ahead(S, a, a.s, a.x, 1), i = lanes.indexOf(laneOf(S, a.x)); let to;
  // something slow ahead: look for a way past, the earlier the slower it is; whoever is stuck takes a smaller gap
  const still = f && f.v < 3, stuck = a.u < 4;
  if (a.quick && !still) { const way = (x) => { const q = ahead(S, a, a.s, x, 1); return q ? Math.min(a.v0, q.v + Math.max(0, q.g - a.l / 2 - 15) / 6) : a.v0; }, now = way(a.x); // in a hurry: whichever lane moves best
    to = [lanes[i - 1], lanes[i + 1]].filter((x) => x !== undefined && way(x) > now + 2.5 && open(S, a, x, 8, 5)).sort((p, q) => way(q) - way(p))[0]; }
  else if (f && f.g - a.l / 2 < 16 + a.u * (still ? 4 : a.quick ? 3 : 1.6) && f.v < a.v0 - 2 && (!a.big || f.v < 5)) to = [lanes[i - 1], lanes[i + 1]].find((x) => x !== undefined && open(S, a, x, stuck ? 6 : 14, stuck ? 4 : 9));
  a.beg = undefined; if (still && stuck) { if (to !== undefined) return shift(a, to, 2.4); a.beg = lanes[i - 1] ?? lanes[i + 1]; if (rnd(S) < 0.5 && lanes[i + 1] !== undefined) a.beg = lanes[i + 1]; a.ind = Math.sign(a.beg - a.x); a.think = 0.5; return; }
  else if (S.env === 'hwy' && S.actors.some((b) => b.role === 'traffic' && Math.abs(b.x - a.x) < 1.5 && b.u > a.u + 5 && a.s - b.s > 0 && a.s - b.s < (b.u - a.u) * 7 + 15)) to = [lanes[i + 1], lanes[i - 1]].find((x) => x !== undefined && open(S, a, x, 10, 6)); // lets someone much faster by
  else if (S.env === 'hwy' && i === 0) { const d = a.s - S.ego.s; if (d > 0 && Math.abs(S.ego.x - a.x) < 1.5 && d / Math.max(S.ego.v, 1) < 1.8 && S.ego.v > a.u - 1 && rnd(S) < 0.3 && open(S, a, lanes[1], 14, 9)) to = lanes[1]; }
  if (to !== undefined) { a.plan = to; a.planT = S.t + (a.quick ? 0.4 : range(S, 0.7, 1.6)); a.ind = to > a.x ? 1 : -1; }
}
// Reconsider the comfortable speed a few times a second, using only nearby
// traffic. Leave the driver's normal speed and lane plan intact.
function readTraffic(S, a) {
  if (a.service != null || a.quick || a.u < 2 || a.lat || a.plan !== undefined || a.yield) return;
  const dir = dirOf(a), narrow = ENVS[S.env].width <= 3.1;
  const curb = S.env === 'city' && dir > 0 && Math.abs(a.x) < 0.5;
  const scan = Math.max(18, a.u * 3.5);
  let limit = a.v0, meeting = false, parked = false;
  for (const b of S.actors) {
    if (b === a || b.hidden || b.script) continue;
    const d = (b.s - a.s) * dir;
    if (d < -2 || d > scan) continue;
    if (curb && b.role === 'parked') {
      parked = true;
      if (b.ind < 0 || b.brake || b.hazard || b.kind === 'bus') limit = Math.min(limit, a.v0 * 0.82);
    }
    if (b.role !== 'traffic') continue;
    if (narrow && dirOf(b) !== dir && (a.big || b.big || S.env === 'city')) meeting = true;
    // Leave a gap for somebody signalling ahead of us.
    if (dir > 0 && b.plan !== undefined && b.plan === a.lane && b.ind && d > (a.l + b.l) / 2 + 5 &&
        b.u > a.u - 4 && b.u < a.u + 2 && (a.driver?.name === 'steady' || a.id % 4 !== 0)) {
      limit = Math.min(limit, Math.max(4, b.u - 1.6));
    }
  }
  if (narrow && dir < 0) {
    const gap = a.s - S.ego.s;
    if (gap > -2 && gap < scan && (a.big || S.env === 'city' || S.ego.x < -0.4)) meeting = true;
  }
  if (meeting) limit = Math.min(limit, a.v0 * (parked ? 0.72 : 0.87));
  return limit;
}

function drive(S, a, dt) { // intelligent-driver model: real closing speeds, real braking
  if (a.force === 0 && a.u > 3) { const q = ahead(S, a, a.s, a.x, dirOf(a), true); if (q && q.g - a.l / 2 < 3 + Math.max(0, a.u - q.v) * 1.2) { a.a = -6; a.brake = true; return; } }
  if (a.force !== undefined) { a.a = a.force; a.brake = a.force < -0.7; if (a.u <= 0 && a.force < 0) a.a = 0; return; }
  const d = dirOf(a); let f = ahead(S, a, a.s, a.x, d); if (f && f.a && f.a.kind === 'block' && a.lat && a.u < 6) f = ahead(S, a, a.s, a.lat.x1, d); // the marker of a closed lane: whoever is already pulling out rolls past it
  let g = f ? f.g - a.l / 2 : 400, v = f ? f.v : 99;
  if (a.lat) { const q = ahead(S, a, a.s, a.lat.x1, d); if (q && q.g - a.l / 2 < g) { g = q.g - a.l / 2; v = q.v; } }
  const mine = f && !f.a, wary = a.wary > S.t, T = wary ? Math.max(a.T, S.mu < 0.7 ? 1.9 : 1.4) : a.close && mine ? 0.42 : a.T; let v0 = a.v0; // some people sit on your bumper
  // people alongside often keep level with the player for a while, right where the mirrors do not reach
  if (S.env === 'hwy' && a.pace === undefined && !a.big) { const d = a.s - S.ego.s, side = Math.abs(a.x - S.ego.x); if (side > 2.4 && side < 4.6 && d > -30 && d < 9 && Math.abs(a.u - S.ego.v) < 12 && S.ego.v > 19) a.pace = rnd(S) < (S.level === 'natural' ? 0.24 : 0.95) && !S.actors.some((b) => b.pace > 0 && Math.abs(b.s - S.ego.s) < 12 && Math.abs(b.x - a.x) < 2) ? (S.level === 'natural' ? range(S, 2, 5) : range(S, 6, 14)) : 0; }
  else if (a.pace === 0 && Math.abs(a.s - S.ego.s) > 40) a.pace = undefined;
  if (a.pace > 0 && S.ego.v > 19) { const back = S.ego.s - a.s, side = Math.abs(a.x - S.ego.x); if (side > 2.4 && side < 4.6 && back > -5 && back < 28) { if (back < 9) a.pace = Math.max(0, a.pace - dt); v0 = Math.min(Math.max(4, S.ego.v + clamp((back - 1.8) * 0.4, -1.5, 7)), easySpeed(S, a.s) * 1.1); if ((a.u > v0 || g > a.u + 12) && g > a.u * 0.6 + Math.max(0, a.u - v) * 4) { a.a = clamp((v0 - a.u) * 1.5, -2.5, 1.8); a.brake = false; return; } } }
  if (a.driver?.name === 'learner' && !a.script) v0 *= 0.94 + 0.06 * Math.sin(S.t * 0.85 + a.id);
  v0 = Math.min(v0, easySpeed(S, a.s, d) * (a.big ? 0.82 : a.quick ? 1.18 : 0.93 + (a.id % 7) * 0.025)); // everybody slows down for a bend, lorries most
  const want = (f && f.a && f.v < 0.5 && f.a.role !== 'traffic' && ENVS[S.env].lanes.length > 1 ? 6 : 2.2) + a.u * T + Math.max(0, (a.u * (a.u - v)) / (2 * Math.sqrt((a.big ? 0.8 : 1.6) * (a.quick ? 9 : 3)))), A = (a.big ? 0.9 : a.quick ? 2.6 : 1.8) * (a.u < v0 * 0.65 ? 1.65 * (a.driver?.launch ?? 1) : 1); // people pull away briskly after a hold-up
  let acc = A * Math.min(1 - (a.u / v0) ** 4, g < 250 ? 1 - (want / Math.max(g, 0.4)) ** 2 : 1); // whichever holds them back more: the speed they like or the car in front
  if (f && g > 4 && !(f.a ? f.a.a < -2.5 : f.dec)) acc = Math.max(acc, -(1 + (Math.max(0, a.u - v) ** 2 / (2 * Math.max(g - 3, 1))) * 1.7 + Math.max(0, 0.5 - g / Math.max(a.u, 1)) * 5)); // someone merged in close but is not slowing: just ease off until the gap is back
  if (f && g < 120 && (f.a ? f.a.a < -2.5 : f.dec)) { const b = S.mu * G * 0.9, need = (a.u * a.u) / (2 * Math.max(g - 2 + (v * v) / (2 * b), 1)); if (need > 2.2) acc = Math.min(acc, -need * 1.15); } // brake lights and a dipping nose: brakes just as hard
  if (v < a.u && g < 140) { const need = (a.u - v) ** 2 / (2 * Math.max(g - 1.5, 0.3)); if (need > 2.6) acc = Math.min(acc, -need * 1.15); }
  const w = a.yield === 'ego' ? S.ego : a.yield && byID(S, a.yield); if (w && w.s > a.s + 8) acc = Math.min(acc, clamp((16 - a.u * a.u) / (2 * Math.max(w.s - a.s - 12, 2)), -2.5, 0.5));
  // Coasting is gentle. Following and emergency braking still take priority.
  if (a.courtesy < a.v0 && !S.ev && !a.script && !a.lat && !a.ease) {
    acc = Math.min(acc, Math.max(-1.15, (a.courtesy - a.u) * 0.85));
  }
  a.a = clamp(acc, -S.mu * G * 0.94, A); a.brake = a.a < -0.9 || a.u < 0.3;
  if (mine && a.role === 'traffic' && S.env !== 'city') { a.push = a.v0 > S.ego.v + 3 && g < 9 + a.u * 0.6 ? (a.push || 0) + dt : 0; a.flash = a.push > 2 && (a.push % 5) < 1.1; } else if (!a.rush) a.flash = false;
}

function ride(S, a) {
  const f = ahead(S, a, a.s, a.x, 1);
  if (S.level !== 'natural' || !a.filtering && (!a.rider || S.ev)) {
    a.a = f && f.g - 0.9 < 4 + a.u && f.v < a.u ? -3 : a.u < 6 ? 0.8 : 0;
    return;
  }
  // Look for a closing gap before riding past a bus or a signalling car.
  const curb = a.filtering && S.country === 'ph';
  let speed = curb ? 5.4 : a.filtering ? 8.2 : 5.8 + (a.id % 4) * 0.45;
  if (curb && !a.lat && a.s - nearest(a.s) > 3 && laneFree(S, a, 0, 4, 3)) {
    a.ind = -1; shift(a, 0.55, 1.7);
    a.filtering = false; a.rider = 1;
  }
  for (const b of S.actors) {
    if (a === b || b.hidden || !b.solid || b.x < a.x - 2.3 || b.x > a.x + 2.3) continue;
    const gap = b.s - a.s - (b.l + a.l) / 2;
    if (gap < -b.l || gap > 18) continue;
    if (curb && b.role === 'parked' && b.x > 1) {
      speed = Math.min(speed, Math.max(0, (gap - 1.5) * 0.62));
    }
    if (b.ind * (a.x - b.x) > 0 || b.big || b.kind === 'bus') speed = Math.min(speed, 4.5);
    if (gap > 0 && b.lat && Math.abs(b.lat.x1 - a.x) <= Math.abs(b.x - a.x)) speed = Math.min(speed, b.u);
  }
  if (f) speed = Math.min(speed, Math.max(0, f.v + (f.g - a.l / 2 - 2 - a.u) * 0.65));
  a.a = clamp((speed - a.u) * 1.6, -4, 1.1);
  a.brake = a.a < -0.7 || a.u < 0.2;
}

export function stepActors(S, dt) {
  S.thinkT = (S.thinkT || 0) + dt; const th = S.thinkT > 0.25; if (th) S.thinkT = 0;
  for (const a of S.actors) {
    if (a.ease && S.t > a.ease) { a.ease = 0; a.v0 = a.v1; } // was held up for a while to set a scene
    if (a.release && S.t > a.release) { a.release = 0; a.force = undefined; a.script = 0; }
    // whoever froze sets off again, though never right in front of a car
    if (a.go && S.t > a.go && !(S.ego.v > 3 && a.s > S.ego.s - 5 && a.s - S.ego.s < 8 + S.ego.v * 4.5)) { a.go = 0; a.scared = false; a.yaw = 0; if (a.kind === 'door') { a.solid = false; a.closing = 1; } else if (a.h !== Math.PI) { a.a = 0; a.u = { cow: 1.6, person: 2, child: 3, tricycle: 3, scooter: 3.5, dog: 6 }[a.kind] || 5; } }
    if (a.leave && S.t > a.leave && a.role === 'static' && Math.abs(a.s - S.ego.s) < 12) a.leave = S.t + 0.5; // not while the player is beside it
    if (a.leave && S.t > a.leave) { a.leave = 0; if (a.role === 'static') Object.assign(a, { role: 'traffic', v0: 27, T: 1.3, think: 2, hazard: false, h: 0, lane: laneOf(S, a.x) }); else { a.hidden = true; a.solid = false; } }
    if (a.role === 'traffic' && a.u < 0.3) { a.idle = (a.idle || 0) + dt; // standing about: nobody is left over from a danger that has ended, or stuck halfway into another lane
      if (a.script && !S.ev && a.idle > 6 && !a.release) { a.script = 0; a.force = undefined; a.blind = undefined; a.hazard = false; } if (a.lat && !a.lat.metres && (a.lat.j = (a.lat.j || 0) + dt) > 2.5 && a.lat.t < a.lat.d * 0.35) { a.lat = null; a.lane = laneOf(S, a.x); a.idle = 0; } } else a.idle = 0;
    if (a.closing) a.open = Math.max(0, a.open - dt * 2);
    if (a.role === 'traffic') {
      if (S.level === 'natural' && !a.driver && !a.script) assignDriver(a);
      if (th) {
        think(S, a);
        if (S.level === 'natural') {
          a.courtesy = !S.ev && !S.hit && !a.script && !a.ease && S.next > S.t + 6
            ? readTraffic(S, a) : undefined;
        }
      }
      drive(S, a, dt);
      if (a.service != null) {
        const d = a.service - a.s;
        const v = Math.min(Math.sqrt(2.6 * Math.max(0, d)), Math.sqrt(16 + 3.6 * Math.max(0, d - 12)));
        a.a = Math.min(a.a, Math.max(-3.2, (v - a.u) * 3));
        if (a.u * dt >= d) a.u = a.a = 0;
        if (a.a < -0.5) a.brake = true;
      }
    }
    else if (a.ghost) { if (a.u < 9 && !a.lat && !a.off1 && a.x > -2 && !S.actors.some((b) => b !== a && b.role === 'traffic' && a.s - b.s < 14 + b.u * 1.5 && b.s - a.s < 14 && b.x > a.x + 1) && !(S.ego.x > a.x + 1 && S.ego.s - a.s < 12 && a.s - S.ego.s < 25 + S.ego.v * 6)) { a.off1 = 1; shift(a, 7.6, a.x > 2 ? 2.5 : 4); } const f = ahead(S, a, a.s, a.x, -1); a.a = f && f.g - a.l / 2 < 5 + (a.u * a.u) / 9 ? -7 : clamp(((Math.abs(S.ego.x - a.x) < 2.2 && a.s > S.ego.s && a.s - S.ego.s < 95 ? 3 : 7.5) - a.u) * 2, -4, 1.5); a.hazard = true; } // going the wrong way and has noticed: creeps on, stops for what is in front, gets onto the shoulder when it can
    else if (a.role === 'rider' && !a.script) ride(S, a);
    if (!a.script && a.force === undefined && (a.role === 'traffic' || a.role === 'rider')) {
      const dir = dirOf(a);
      if (isCity(S)) obeySignal(S, a, dir, ahead(S, a, a.s, a.x, dir), dt);
      if (a.driver && a.role === 'traffic') pullAway(S, a);
    }
    if (a.slide) { a.vy -= G * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; a.vy = a.vy < -1.2 ? -a.vy * 0.32 : 0; a.u = Math.max(0, a.u - a.slide * dt); a.vx *= 1 - 0.9 * dt; } if (a.u > 0) { a.x += a.vx * dt; a.spin += a.u * dt * 0.5; } }
    a.u += a.a * dt; if (a.u < 0) { a.u = 0; a.a = 0; }
    if (a.role === 'cross' && (a.x - a.exitAt) * Math.sign(a.h) > 0) a.hidden = true;
    a.h += a.yaw * dt; a.s += (a.u * Math.cos(a.h) * dt) / Math.max(0.3, 1 - curve(S.env, S.country, a.s) * a.x); if (!a.slide) a.x += a.u * Math.sin(a.h) * dt; a.sway = 0;
    if (a.lat) { const L = a.lat; if (L.metres) L.t += a.u * dt; else if (a.u > 0.5 || a.role !== 'traffic') L.t += dt; const k = clamp(L.t / L.d, 0, 1); a.x = L.x0 + (L.x1 - L.x0) * k * k * k * (k * (6 * k - 15) + 10); const dx = ((L.x1 - L.x0) * 30 * k * k * (k - 1) * (k - 1)) / L.d; a.sway = Math.atan2(dx, L.metres ? 1 : Math.max(a.u, 3)) * (Math.cos(a.h) < 0 ? -1 : 1); if (k >= 1) { a.lat = null; if (!a.script) a.ind = 0; } }
    else if (a.wob || a.off) { const o = a.off + ((a.wob || 0) * Math.sin(S.t * 2.1 + a.id) - a.off) * Math.min(1, dt * 2.5); a.x += o - a.off; a.sway = (o - a.off) / dt / Math.max(a.u, 5); a.off = Math.abs(o) < 0.004 && !a.wob ? 0 : o; } // wandering in the lane
  }
}
