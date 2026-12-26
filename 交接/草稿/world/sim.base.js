// Free-drive simulation: vehicle physics, living traffic, and hazards that grow out of it.
// Pure data and maths, no graphics, so it can be tested on its own.
// Coordinates in real metres and seconds: s = forward along the road, x = to the right
// of the default lane. Headings: 0 = forward, positive = right.

export const G = 9.81;
export const KMH = 1 / 3.6;
export const VMAX = 180 * KMH;
export const WRAP = 16800; // the road repeats exactly after this distance
export const CROSS = 240; // city junction spacing

export const ENVS = {
  hwy: { name: '高速公路', limit: 120, start: 100, lanes: [-3.75, 0, 3.75], minX: -6.7, maxX: 9.0, edge: '护栏' },
  city: { name: '城市道路', limit: 60, start: 40, lanes: [-3.3, 0], minX: -13.95, maxX: 4.1, edge: '路沿' },
  rural: { name: '乡村公路', limit: 70, start: 60, lanes: [0], minX: -7.6, maxX: 5.0, edge: '路外树木' },
};
// Peak tyre-road friction under full ABS braking.
export const LOOKS = {
  day: { name: '晴天', mu: 0.95 }, overcast: { name: '阴天', mu: 0.95 }, dusk: { name: '黄昏', mu: 0.95 },
  night: { name: '夜间', mu: 0.92 }, rain: { name: '雨天', mu: 0.62 }, fog: { name: '大雾', mu: 0.75 },
};
// spare: reaction time (s) that still lets a full brake at the speed limit avoid the hazard.
// close: a car ahead only does something sudden once you follow within this many seconds.
export const LEVELS = {
  max: { name: '极限', spare: 0.62, close: 0.95, rest: [3, 7], wait: 8, busy: 1, chain: 0 },
  hell: { name: '地狱', spare: 0.42, close: 0.8, rest: [1.5, 3.5], wait: 3, busy: 0.55, chain: 0.45 }, // tighter, almost no rest, one thing after another
};
export const EGO = { l: 4.7, w: 1.84 };

const SIZE = {
  sedan: [4.7, 1.82], suv: [4.75, 1.9], hatch: [4.2, 1.78], mpv: [4.5, 1.83], taxi: [4.55, 1.8],
  truck: [9.6, 2.6], flatbed: [9.6, 2.6], bus: [11.5, 2.5], tricycle: [2.9, 1.2],
  scooter: [1.8, 0.7], person: [0.45, 0.5], child: [0.4, 0.42], dog: [0.95, 0.35], cow: [2.2, 0.75],
  ball: [0.24, 0.24], box: [0.8, 0.8], tyre: [0.75, 0.9], plank: [0.5, 1.7], door: [0.14, 1.05],
};
const COLORS = [0xe9eaeb, 0xe9eaeb, 0x1a1c20, 0x1a1c20, 0x8d9297, 0x5b6168, 0x7a1518, 0x1f3a63, 0xb9b3a5, 0x274038];
const CARS = ['sedan', 'suv', 'hatch', 'sedan', 'mpv'];

export function rnd(S) {
  let t = (S.seed = (S.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const range = (S, a, b) => a + (b - a) * rnd(S);
const pick = (S, list) => list[Math.floor(rnd(S) * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function add(S, o) {
  const [l, w] = SIZE[o.kind];
  const a = { id: S.nextId++, s: 0, x: 0, y: 0, u: 0, h: 0, a: 0, yaw: 0, l, w, vy: 0, brake: false, ind: 0, hazard: false, role: 'prop', solid: true, color: pick(S, COLORS), lat: null, sway: 0, ...o };
  S.actors.push(a); return a;
}
const byID = (S, id) => S.actors.find((a) => a.id === id);
const isVeh = (a) => a.role === 'traffic' || a.role === 'static';
export const gapTo = (S, a) => a.s - a.l / 2 - (S.ego.s + EGO.l / 2);
function shift(a, x1, dur) { a.lat = { x0: a.x, x1, t: 0, d: dur }; a.lane = x1; }
const laneOf = (S, x) => ENVS[S.env].lanes.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p));
const dirOf = (a) => (Math.cos(a.h) < 0 ? -1 : 1);

// Nearest solid thing ahead of point (s, x) in the direction dir; the player counts too.
function ahead(S, me, s, x, dir, skipEgo) {
  let best = null, bg = 1e9;
  for (const b of S.actors) {
    if (b === me || !b.solid || b.role === 'walker' || b.role === 'parked' || b.hidden || (me && me.blind === b.id)) continue;
    const xs = b.lat ? [b.x, b.lat.x1] : [b.x]; if (!xs.some((q) => Math.abs(q - x) < (b.w + 1.7) / 2)) continue;
    const g = (b.s - s) * dir - b.l / 2; if ((b.s - s) * dir > 0 && g < bg) { bg = g; best = { a: b, g, v: b.u * Math.cos(b.h) * dir }; }
  }
  if (!skipEgo) { const e = S.ego, g = (e.s - s) * dir - EGO.l / 2; if (Math.abs(e.x - x) < 1.75 && (e.s - s) * dir > 0 && g < bg) best = { a: null, g, v: e.v * dir }; }
  return best;
}
// The vehicle the player is following: { a, gap, head (seconds), rel (closing speed) }
export function leader(S) {
  const f = ahead(S, null, S.ego.s, S.ego.x, 1, true); if (!f) return null;
  const gap = f.g - EGO.l / 2; return { a: f.a, gap, head: gap / Math.max(S.ego.v, 0.1), rel: S.ego.v - f.v };
}
function laneFree(S, a, x, front = 10, back = 6) {
  const u = a.u;
  for (const b of [...S.actors, { s: S.ego.s, x: S.ego.x, l: EGO.l, w: EGO.w, u: S.ego.v, solid: true, h: 0, ego: 1 }]) {
    if (b === a || !b.solid || b.role === 'walker' || b.role === 'parked') continue;
    if (Math.abs(b.x - x) > 1.9 && !(b.lat && Math.abs(b.lat.x1 - x) < 1.9)) continue;
    const g = Math.abs(b.s - a.s) - (b.l + a.l) / 2, bu = b.u * Math.cos(b.h), f = b.s > a.s;
    if (g < (f ? front + Math.max(0, u - bu) * 2.2 : back + Math.max(0, bu - u) * 2.2)) return false;
  }
  return true;
}
// Distance at which a hazard shows itself. Uses the driver's speed up to the limit:
// go faster than the limit and the same surprise leaves you less room, as on a real road.
function sight(S) {
  const v = Math.min(S.ego.v, ENVS[S.env].limit * KMH); return v * LEVELS[S.level].spare + (v * v) / (2 * S.mu * G) + 2.5;
}
const target = (S) => ({ hwy: 80, city: 50, rural: 45 })[S.env] * KMH;

// ---- traffic ------------------------------------------------------------
const LANES = { // desired speed range km/h, mean spacing m, truck share
  hwy: [{ x: -3.75, v: [116, 134], gap: 95, trucks: 0 }, { x: 0, v: [98, 116], gap: 78, trucks: 0.1 }, { x: 3.75, v: [78, 96], gap: 72, trucks: 0.55 }],
  city: [{ x: -3.3, v: [46, 62], gap: 68, trucks: 0 }, { x: 0, v: [36, 54], gap: 74, trucks: 0 }, { x: -6.6, v: [40, 55], gap: 75, opp: 1, trucks: 0 }, { x: -9.9, v: [36, 50], gap: 70, opp: 1, trucks: 0 }],
  rural: [{ x: 0, v: [48, 68], gap: 125, trucks: 0.2 }, { x: -3.5, v: [55, 76], gap: 150, opp: 1, trucks: 0.2 }],
};
function spawnIn(S, L, s) {
  const dense = S.look === 'fog' || S.look === 'rain' ? 0.82 : 1, tr = rnd(S) < L.trucks;
  let kind = tr ? (rnd(S) < 0.4 ? 'flatbed' : 'truck') : pick(S, CARS); if (S.env === 'city') { const r = rnd(S); if (r < 0.2) kind = 'taxi'; else if (r > 0.93 && L.x !== -3.3) kind = 'bus'; }
  const big = tr || kind === 'bus', v0 = (big ? range(S, Math.min(L.v[0], 74), Math.min(L.v[1], 88)) : range(S, L.v[0], L.v[1])) * KMH * dense * (S.look === 'fog' ? 0.8 : 1);
  const near = ahead(S, null, s, L.x, L.opp ? -1 : 1);
  return add(S, { kind, x: L.x, lane: L.x, s, u: near ? Math.min(v0, Math.max(near.v, v0 * 0.6)) : v0, v0, h: L.opp ? Math.PI : 0, T: range(S, 0.85, 1.6) * (S.level === 'hell' ? 0.75 : 1), big, role: 'traffic', think: range(S, 0, 2) });
}
const FAR = { hwy: 520, city: 300, rural: 430 }, BACK = 170;
function populate(S, first) {
  const e = S.ego, F = FAR[S.env];
  for (const L of LANES[S.env]) {
    const inLane = S.actors.filter((a) => a.role !== 'parked' && a.role !== 'walker' && Math.abs((a.lane ?? a.x) - L.x) < 1.2).map((a) => a.s); L.k = `${L.x}`;
    const hold = (S.hold && S.hold.x === L.x) || (S.hold && S.hold.all);
    if (first) { for (let s = e.s - 130 + range(S, 0, 40); s < e.s + F; s += L.gap * range(S, 0.55, 1.5)) if (Math.abs(L.x - e.x) > 1 || s > e.s + 45 || s < e.s - 30) spawnIn(S, L, s); continue; }
    S.want[L.k] ??= L.gap; const hi = Math.max(-1e9, ...inLane), lo = Math.min(1e9, ...inLane);
    if (!hold && hi < e.s + F - S.want[L.k]) { spawnIn(S, L, e.s + F); S.want[L.k] = L.gap * range(S, 0.5, 1.6); }
    else if (!L.opp && lo > e.s - BACK + S.want[L.k]) { const a = spawnIn(S, L, e.s - BACK); if (a.v0 < e.v - 1) S.actors.pop(); else a.u = Math.min(a.u, a.v0); S.want[L.k] = L.gap * range(S, 0.6, 1.6); }
  }
  if (S.env === 'city') {
    const end = e.s + F; S.pk ??= e.s + 25;
    while (S.pk < end) {
      const c = Math.abs(S.pk - Math.round(S.pk / CROSS) * CROSS), r = rnd(S);
      if (c > 40 && r < 0.13) { add(S, { kind: 'bus', x: 2.98, s: S.pk + 5, role: 'parked', ind: 1 }); S.pk += 15; }
      else if (c > 26 && r < 0.6) add(S, { kind: pick(S, CARS), x: 2.95, s: S.pk, role: 'parked' });
      S.pk += range(S, 6.2, 11);
    }
    if (S.actors.filter((a) => a.role === 'walker').length < 9) add(S, { kind: 'person', x: range(S, 5.4, 7.6), s: first ? e.s + range(S, 0, F) : end, u: 1.3, h: rnd(S) < 0.5 ? 0 : Math.PI, role: 'walker', solid: false });
    if (S.actors.filter((a) => a.rider).length < 2 && S.t > (S.nextRider || 0)) { S.nextRider = S.t + range(S, 6, 14); add(S, { kind: 'scooter', x: 1.5, lane: 99, s: first ? e.s + 140 : end, u: range(S, 5.2, 7.2), role: 'rider', rider: 1 }); }
  }
}
function think(S, a) { // lane choice of an ordinary driver
  if (a.lat || a.script || S.env === 'rural' || a.role !== 'traffic' || dirOf(a) < 0) return;
  if (a.plan !== undefined) { if (S.t > a.planT) { if (laneFree(S, a, a.plan)) shift(a, a.plan, range(S, 2.2, 3.4)); else a.ind = 0; a.plan = undefined; } return; }
  a.ind = 0; a.think -= 0.25; if (a.think > 0) return; a.think = range(S, 1.2, 3) * LEVELS[S.level].busy;
  const f = ahead(S, a, a.s, a.x, 1), lanes = ENVS[S.env].lanes, i = lanes.indexOf(laneOf(S, a.x)); let to;
  if (f && f.a && f.g - a.l / 2 < 16 + a.u * 1.4 && f.v < a.v0 - 2 && (!a.big || f.v < 5)) to = [lanes[i - 1], lanes[i + 1]].find((x) => x !== undefined && laneFree(S, a, x, 14, 9));
  else if (S.env === 'hwy' && i === 0) { const d = a.s - S.ego.s; if (d > 0 && Math.abs(S.ego.x - a.x) < 1.5 && d / Math.max(S.ego.v, 1) < 1.8 && S.ego.v > a.u - 1 && rnd(S) < 0.3 && laneFree(S, a, lanes[1], 14, 9)) to = lanes[1]; }
  if (to !== undefined) { a.plan = to; a.planT = S.t + range(S, 0.7, 2); a.ind = to > a.x ? 1 : -1; }
}
function drive(S, a, dt) { // intelligent-driver model: real closing speeds, real braking
  if (a.force === 0 && a.u > 3) { const q = ahead(S, a, a.s, a.x, dirOf(a), true); if (q && q.g - a.l / 2 < 3 + Math.max(0, a.u - q.v) * 1.2) { a.a = -6; a.brake = true; return; } }
  if (a.force !== undefined) { a.a = a.force; a.brake = a.force < -0.7; if (a.u <= 0 && a.force < 0) a.a = 0; return; }
  const d = dirOf(a), f = ahead(S, a, a.s, a.x, d); let g = f ? f.g - a.l / 2 : 400, v = f ? f.v : 99;
  if (a.lat) { const q = ahead(S, a, a.s, a.lat.x1, d); if (q && q.g - a.l / 2 < g) { g = q.g - a.l / 2; v = q.v; } }
  const want = 2.2 + a.u * a.T + Math.max(0, (a.u * (a.u - v)) / (2 * Math.sqrt((a.big ? 0.8 : 1.6) * 3))), A = a.big ? 0.8 : 1.6;
  let acc = A * (1 - (a.u / a.v0) ** 4 - (g < 250 ? (want / Math.max(g, 0.4)) ** 2 : 0));
  if (v < a.u && g < 140) { const need = (a.u - v) ** 2 / (2 * Math.max(g - 1.5, 0.3)); if (need > 2.6) acc = Math.min(acc, -need * 1.15); }
  a.a = clamp(acc, -S.mu * G, A); a.brake = a.a < -0.9 || a.u < 0.3;
}

// ---- hazards ------------------------------------------------------------
// arm(S): try to start from the current traffic, return false if the situation is not there.
// tick(S, E, tt): tt counts from arming. live(S, E) marks the moment the danger becomes visible.
function live(S, E, ...as) {
  if (E.onset !== null) return; E.onset = S.t; E.haz.push(...as.filter(Boolean).map((a) => a.id));
  const f = as[0], g = f ? gapTo(S, f) : null; Object.assign(E, { v0: S.ego.v, gap0: g, rel0: f ? S.ego.v - f.u * Math.cos(f.h) : null, preBrk: S.inp.brk > 0.1, preSt: Math.sign(S.inp.steer), dist0: S.dist });
}
const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; return a; };
// Seconds the player has left before a full brake is no longer enough, if this vehicle brakes flat out now.
const slack = (S, a) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b) - (v * v) / (2 * b)) / v; };
// Following closely, or arriving fast enough that the room left amounts to the same thing.
const closeLead = (S, k = 1) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 || f.a.u < 6) return null; const q = slack(S, f.a), R = LEVELS[S.level]; return q < R.close * k && (q > R.spare * 0.6 || (f.rel < 2 && f.gap > 3)) ? f : null; };
const freeSide = (S, a, front = 6, back = 3) => { const l = ENVS[S.env].lanes, i = l.indexOf(laneOf(S, a.x)); const o = [l[i - 1], l[i + 1]].filter((x) => x !== undefined && laneFree(S, a, x, front, back)); return o.length ? pick(S, o) : undefined; };
const drop = (S, from) => { S.actors = S.actors.filter((a) => !(a.role === 'traffic' && !a.script && !a.lat && Math.abs(a.x - S.ego.x) < 2 && dirOf(a) > 0 && a.s > S.ego.s + from)); };
// Make sure nobody is in the way of a hazard placed ahead: a car in front pulls over first, or the event waits.
function openLane(S, clear) {
  const f = leader(S); if (f && f.gap < clear) { if (f.a.role !== 'traffic' || f.a.script || f.a.lat) return false; const x = freeSide(S, f.a, 12, 8); if (x === undefined || f.gap < 12) return false; const g = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (g && g.a.s - S.ego.s < clear) return false; f.a.plan = undefined; f.a.ind = Math.sign(x - f.a.x); shift(f.a, x, 2.4); }
  drop(S, clear); return true;
}
const onRoad = (S) => S.ego.v > 6;
const cross = (S, a, x0, cap) => { const T = (gapTo(S, a) + 1) / Math.max(S.ego.v, 1); a.u = clamp(Math.abs(x0 - S.ego.x) / Math.max(T, 0.3), 1, cap); };
const midblock = (s) => Math.abs(s - Math.round(s / CROSS) * CROSS) > 30;
function startle(S, E, a, x, speed) {
  const past = a.h < 0 ? a.x < x : a.x > x;
  if (!E.froze && past) { E.froze = S.t; a.u = 0; a.scared = true; }
  if (E.froze && S.t - E.froze > 1.8 && a.scared) { a.u = speed; a.scared = false; }
}

export const EVENTS = [
  {
    id: 'lead_brake', sit: 1, env: ['hwy', 'city', 'rural'], follow: 1, name: '跟车时前车突然急刹',
    tip: '刹车灯一亮就松油门、踩刹车。跟得越近，留给反应的时间越少：至少隔 3 秒的车程，雨天要再加长。',
    arm(S, E) { const f = closeLead(S); if (!f) return false; const a = scripted(f.a); E.a = a.id; a.force = -Math.min(9, S.mu * G * 0.96); E.full = rnd(S) < 0.6; live(S, E, a); },
    tick(S, E, tt) { const a = byID(S, E.a); if (a && (E.full ? tt > 5.5 : a.u < E.v0 * 0.35)) { a.force = undefined; a.script = 0; } },
  },
  {
    id: 'cutout_brake', sit: 1, env: ['hwy', 'city'], follow: 1, name: '前车突然变道，前前车正在急刹',
    tip: '前车突然变道，往往是它看到了你看不到的危险。看见它猛打方向，先刹车，不要等看清了再动。',
    arm(S, E) {
      const f = closeLead(S, 1.1); if (!f) return false; const n = ahead(S, f.a, f.a.s, f.a.x, 1, true); if (!n || n.a.role !== 'traffic' || n.a.script || n.g > 80 || slack(S, n.a) < LEVELS[S.level].spare * 0.8) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
      E.a = scripted(f.a).id; E.b = scripted(n.a).id; E.x = x; f.a.blind = n.a.id; n.a.force = -Math.min(9.3, S.mu * G);
    },
    tick(S, E) {
      const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S);
      if (E.onset === null) { const g = b.s - a.s - (a.l + b.l) / 2, c = a.u - b.u; a.force = 0; if (slack(S, b) < LEVELS[S.level].spare || g / Math.max(c, 0.1) < 0.85 || g < 7) { a.force = undefined; shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.0); a.sharp = 1; if (Math.abs(S.ego.x - a.x) < 1.9 && gapTo(S, a) < S.ego.v * 2.4) live(S, E, b); else { E.quiet = 1; cancel(S); } } }
    },
  },
  {
    id: 'cutout_static', sit: 1, env: ['hwy'], follow: 1, name: '前车突然变道，露出停着的故障车',
    tip: '跟车时前方是盲区。跟得近，露出故障车时已经来不及刹停，只能靠事先留出的车距。旁边确认没车，才能打方向绕开。',
    arm(S, E) {
      const f = closeLead(S, 1.2); if (!f || f.a.u < 18) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
      if (S.actors.some((a) => a !== f.a && a.role === 'traffic' && Math.abs(a.x - f.a.x) < 2 && a.s > f.a.s && a.s < S.ego.s + 150)) return false; scripted(f.a); drop(S, 145);
      const o = add(S, { kind: pick(S, ['sedan', 'hatch', 'suv']), x: f.a.x, lane: f.a.x, s: f.a.s + 330, hazard: true, role: 'static' }); f.a.blind = o.id; E.a = f.a.id; E.b = o.id; E.x = x; S.hold = { x: f.a.lane };
    },
    tick(S, E) {
      const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S); if (E.onset !== null) return;
      const g = b.s - a.s - (a.l + b.l) / 2, need = Math.max(sight(S) - gapTo(S, a) - a.l, a.u * 0.95); if (g < Math.min(need, a.u * 2.4)) { shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.0); a.blind = b.id; if (Math.abs(S.ego.x - b.x) < 1.9 && gapTo(S, a) < S.ego.v * 2.6) live(S, E, b); else cancel(S); }
    },
  },
  {
    id: 'cut_in', sit: 1, env: ['hwy', 'city'], name: '旁车突然加塞',
    tip: '你比旁边车道快很多时，它随时可能被前面的慢车逼过来。超车前先收油，看它的车头和轮子有没有往你这边偏。',
    arm(S, E) {
      if (!onRoad(S)) return false; const v = S.ego.v, R = LEVELS[S.level].spare;
      const c = S.actors.find((a) => { if (a.role !== 'traffic' || a.script || a.lat || dirOf(a) < 0 || a.u < 5) return false; const dx = Math.abs(a.x - S.ego.x); if (dx < 2.6 || dx > 4.4) return false; const g = gapTo(S, a), cl = v - a.u; if (g < 4) return false; return cl > 2.5 ? Math.abs(g - cl * (R + cl / (2 * S.mu * G)) - 2) < cl * 0.2 : g < 3 + v * 0.22 * R; });
      if (!c) return false; const f = leader(S); if (f && f.gap < gapTo(S, c) + c.l + 4) return false; scripted(c); shift(c, laneOf(S, S.ego.x), 1.05); E.a = c.id; live(S, E, c);
    },
    tick(S, E, tt) { const c = byID(S, E.a); if (c) c.force = tt < 1.8 ? (tt > 0.6 && S.ego.v - c.u < 4 ? -4 : 0) : undefined; if (c && tt > 1.8) c.script = 0; },
  },
  {
    id: 'truck_drift', sit: 1, env: ['hwy'], name: '超车时大货车压过来',
    tip: '货车侧面盲区很大，司机很可能看不到你。不要和货车并排行驶；它一偏过来就先减速退出。',
    arm(S, E) {
      if (!onRoad(S)) return false; const c = S.actors.find((a) => { if (!a.big || a.script || a.lat || a.role !== 'traffic') return false; const dx = a.x - S.ego.x, cl = S.ego.v - a.u, g = gapTo(S, a); return Math.abs(dx) > 2.6 && Math.abs(dx) < 4.4 && cl > 1 && g > 3 + cl * (0.5 + cl / (2 * S.mu * G)) && g < 4.5 + cl * (LEVELS[S.level].spare + cl / (2 * S.mu * G)); });
      if (!c) return false; scripted(c); E.a = c.id; E.x = c.x; const w = c.x; shift(c, S.ego.x + Math.sign(c.x - S.ego.x) * 0.9, 1.3); c.lane = w; c.force = 0; live(S, E, c);
    },
    tick(S, E, tt) { const c = byID(S, E.a); if (c && tt > 3.4 && !E.back) { E.back = 1; shift(c, E.x, 2.2); } if (c && tt > 5.7) { c.force = undefined; c.script = 0; } },
  },
  {
    id: 'cargo', sit: 1, env: ['hwy', 'rural'], name: '前方货车掉落货物',
    tip: '跟在装货的车后面，至少保持平时两倍的车距，能不跟就尽快超过去。遇到掉落物以直线重刹为主。',
    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const g = gapTo(S, a); return a.kind === 'flatbed' && dirOf(a) > 0 && a.role === 'traffic' && !a.script && Math.abs(a.x - S.ego.x) < 4.2 && g > 12 && g < Math.min(S.ego.v * 2.2, 70); }); if (!c) return false; E.a = scripted(c).id; const lane = laneOf(S, S.ego.x); E.to = lane; live(S, E); },
    tick(S, E, tt) {
      const t = byID(S, E.a); if (!t) return;
      for (let i = 0; i < 4; i++) if (tt > i * 0.2 && !E['b' + i]) { E['b' + i] = 1; const b = add(S, { kind: 'box', x: t.x + [0.1, -0.5, 0.5, -0.1][i], lane: 99, s: t.s - t.l / 2 - 0.5, y: 1.7, u: t.u - 1, slide: 5.5, spin: 1, role: 'debris', vx: (E.to - t.x) / 0.9 + [0.1, -0.5, 0.5, 0.2][i] }); E.haz.push(b.id); if (E.gap0 === null) E.gap0 = gapTo(S, b); }
      if (tt > 3) t.script = 0;
    },
  },
  {
    id: 'debris', clear: 1, env: ['hwy', 'rural'], name: '路面突然出现遗撒物',
    tip: '夜里近光灯只能照亮几十米，车速要降到“灯光照到的距离内刹得住”。发现异物先重刹，确认旁边没车再绕。',
    arm(S, E) { const d = Math.max(230, sight(S) + 60); if (!onRoad(S) || !openLane(S, 185)) return false; const x = laneOf(S, S.ego.x), a = add(S, { kind: 'tyre', x: x + 0.3, lane: x, s: S.ego.s + d, role: 'debris' }); add(S, { kind: 'plank', x: x - 0.4, lane: x, s: a.s + 1.6, role: 'debris' }); E.a = a.id; S.hold = { x }; },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null && gapTo(S, a) < Math.min(sight(S), S.look === 'night' ? 80 : 130)) { if (Math.abs(S.ego.x - a.x) < 1.9) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'stopped', clear: 1, env: ['hwy', 'rural'], looks: ['fog', 'night', 'rain'], name: '看不清的前方停着一辆车',
    tip: '能见度低于 100 米时，法规要求车速不超过 40 km/h、车距至少 50 米。看得见多远，就只能开多快。',
    arm(S, E) { const d = Math.max(240, sight(S) + 60); if (!onRoad(S) || !openLane(S, 185)) return false; const x = laneOf(S, S.ego.x), a = add(S, { kind: pick(S, CARS), x: x + 0.1, lane: x, s: S.ego.s + d, h: range(S, -0.25, 0.25), role: 'static', hazard: rnd(S) < 0.4 }); E.a = a.id; S.hold = { x }; },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null && gapTo(S, a) < Math.min(sight(S), S.look === 'fog' ? 72 : 95)) { if (Math.abs(S.ego.x - a.x) < 2) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'jam', clear: 1, env: ['hwy'], name: '前方突然堵死',
    tip: '高速上最危险的就是车流尾部。看到前面成片的刹车灯，马上减速并打开双闪，提醒后车。',
    arm(S, E) {
      if (S.ego.v < 15) return false; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && a.s > S.ego.s + 330)); S.hold = { all: 1 }; E.ids = [];
      for (const x of ENVS.hwy.lanes) { let s = S.ego.s + 455 + range(S, 0, 14); for (let i = 0; i < 3; i++) { const a = add(S, { kind: x > 0 && rnd(S) < 0.5 ? 'truck' : pick(S, CARS), x, lane: x, s, u: 1, v0: 29, T: 1.2, role: 'traffic', force: 0, brake: true, script: 1, hazard: i === 0 && rnd(S) < 0.5, think: 1 }); E.ids.push(a.id); s += a.l / 2 + range(S, 5, 9); } }
    },
    tick(S, E, tt) {
      const as = E.ids.map((i) => byID(S, i)).filter(Boolean), f = leader(S), mine = f && (as.includes(f.a) || f.a.a < -2.2) ? f.a : null; for (const a of as) if (a.force === 0) a.brake = true;
      if (E.onset === null) { if (mine && (gapTo(S, mine) < sight(S) * 1.12 || (!as.includes(mine) && mine.u < S.ego.v - 3))) live(S, E, mine); else if (tt > 45) go(); } else if (S.t - E.onset > 6) go();
      function go() { for (const a of as) { a.force = undefined; a.script = 0; a.hazard = false; } }
    },
  },
  {
    id: 'dog', env: ['hwy', 'rural'], name: '动物窜上公路',
    tip: '遇到小动物：握稳方向、直线减速，不要猛打方向。车速高时，躲避失控往往更危险。',
    arm(S, E) { if (!onRoad(S)) return false; const x = S.env === 'hwy' ? 10 : 6.5, d = add(S, { kind: 'dog', x, lane: 99, s: S.ego.s + EGO.l / 2 + sight(S) * 1.08, h: -Math.PI / 2, role: 'crosser' }); cross(S, d, x, 11); E.a = d.id; live(S, E, d); },
    tick() {},
  },
  {
    id: 'runner', env: ['hwy', 'rural'], name: '行人突然横穿公路',
    tip: '看到路边有人、有停着的车，就先收油。夜里穿深色衣服的人，往往几十米内才看得见。',
    arm(S, E) { if (!onRoad(S)) return false; const x = S.env === 'hwy' ? 9.6 : 6, T = Math.max(sight(S) * 1.1 / S.ego.v, Math.abs(x - S.ego.x) / 5); if (T > 3.4) return false; const d = add(S, { kind: 'person', x, lane: 99, s: S.ego.s + EGO.l / 2 + T * S.ego.v, h: -Math.PI / 2, dark: S.look === 'night' || rnd(S) < 0.4, role: 'crosser' }); cross(S, d, x, 5.2); E.x = S.ego.x; E.a = d.id; live(S, E, d); },
    tick(S, E) { const d = byID(S, E.a); if (d) startle(S, E, d, E.x + 0.3, 4); },
  },
  {
    id: 'wrong_way', clear: 1, env: ['hwy'], name: '有车逆行迎面冲来',
    tip: '迎面来车时光刹车不够，要边减速边让到旁边没车的车道。双方速度相加，120 对 80 就等于每秒接近 55 米。',
    arm(S, E) { if (S.ego.v < 15 || !openLane(S, 215)) return false; const x = laneOf(S, S.ego.x); const a = add(S, { kind: pick(S, ['sedan', 'suv']), x, lane: x, s: S.ego.s + 560, u: 23, h: Math.PI, role: 'crosser' }); E.a = a.id; S.hold = { x }; },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); const T = gapTo(S, a) / (S.ego.v + a.u); if (E.onset === null && T < 1.9 + LEVELS[S.level].spare) { if (Math.abs(S.ego.x - a.x) < 1.95) { live(S, E, a); const me = { s: S.ego.s, u: S.ego.v, l: EGO.l }, i = ENVS.hwy.lanes.indexOf(laneOf(S, S.ego.x)); if (![i - 1, i + 1].some((q) => ENVS.hwy.lanes[q] !== undefined && laneFree(S, me, ENVS.hwy.lanes[q], 4, 2))) shift(a, 7.6, 1.6); } else cancel(S); } if (E.onset !== null) a.a = a.u > 9 ? -3 : 0; },
  },
  // ---- city
  {
    id: 'ped_bus', sit: 1, env: ['city'], name: '公交车前突然有人冲出（鬼探头）',
    tip: '经过停着的公交车或大车时，先降到 30 km/h 左右，脚放在刹车上，并尽量离它远一点。',
    arm(S, E) { if (!onRoad(S)) return false; const b = S.actors.find((a) => a.role === 'parked' && a.kind === 'bus' && a.s > S.ego.s + 45 && a.s < S.ego.s + 190); if (!b) return false; const p = add(S, { kind: 'person', x: 3.75, lane: 99, s: b.s + b.l / 2 + 0.85, h: -Math.PI / 2, role: 'crosser' }); E.a = p.id; },
    tick(S, E) { const p = byID(S, E.a); if (!p) return cancel(S); const u = 2.7; if (!E.go) { if (gapTo(S, p) < sight(S) + (S.ego.v * 1.75) / u) { E.go = 1; p.u = u; E.x = S.ego.x; } if (gapTo(S, p) < 4) return cancel(S); } if (E.go && E.onset === null && p.x < 1.98) { live(S, E, p); cross(S, p, p.x, 5); p.u = Math.max(2.4, p.u); } if (E.onset !== null) startle(S, E, p, E.x + 0.25, 3); },
  },
  {
    id: 'child', env: ['city'], name: '皮球滚出，孩子从车缝里追出来',
    tip: '看到球滚到路上，就当后面一定有孩子。球出现的那一刻就该刹车，而不是看到孩子才刹。',
    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => a.role === 'parked' && a.kind !== 'bus' && a.s > S.ego.s + 60 && a.s < S.ego.s + 170 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s - b.l / 2 < a.s + a.l / 2 + 1.3)); if (!c) return false; const s = c.s + c.l / 2 + 0.7; E.b = add(S, { kind: 'ball', x: 4.5, lane: 99, s, h: -Math.PI / 2, role: 'crosser', solid: false }).id; E.a = add(S, { kind: 'child', x: 4.9, lane: 99, s: s + 0.15, h: -Math.PI / 2, role: 'crosser' }).id; },
    tick(S, E) { const b = byID(S, E.b), k = byID(S, E.a); if (!b || !k) return cancel(S); if (!E.go) { if (gapTo(S, k) < sight(S) + S.ego.v * 1.05) { E.go = S.t; b.u = 3.8; E.x = S.ego.x; } if (gapTo(S, k) < 4) return cancel(S); return; } const t = S.t - E.go; b.y = Math.abs(Math.sin(t * 7)) * 0.25 * Math.exp(-t * 0.7); if (b.x < 2.1) live(S, E, k); if (t > 0.75 && !E.froze) k.u = 3.9; startle(S, E, k, E.x + 0.2, 3); },
  },
  {
    id: 'scooter', sit: 1, env: ['city'], name: '电动车突然横穿',
    tip: '超越电动车前先减速，左右至少留 1 米以上。骑车人回头、减速或车身一歪，都是要拐弯的信号。',
    arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const cl = S.ego.v - a.u, g = gapTo(S, a); return a.rider && !a.script && cl > 2 && g > sight(S) - 3 && g < sight(S) + 2.5 && a.x > S.ego.x; }); if (!c) return false; c.script = 1; c.yaw = -2.8; E.a = c.id; E.x = S.ego.x; live(S, E, c); },
    tick(S, E) { const c = byID(S, E.a); if (c) { if (c.h < -1.15) c.yaw = 0; startle(S, E, c, E.x + 0.4, 4); } },
  },
  {
    id: 'door', env: ['city'], name: '路边车突然开门',
    tip: '路过停着的车，留出一个车门的宽度（约 1 米）。车里有人、刹车灯刚灭，都说明随时可能开门。',
    arm(S, E) { if (!onRoad(S) || S.ego.x < -1.2) return false; const D = sight(S), c = S.actors.find((a) => a.role === 'parked' && ['sedan', 'hatch', 'suv'].includes(a.kind) && gapTo(S, a) > D - 4 && gapTo(S, a) < D + 1); if (!c) return false; const d = add(S, { kind: 'door', x: c.x - 0.9, lane: 99, s: c.s + 0.95, w: 0.05, role: 'crosser', open: 0, hx: c.x - 0.9 }); E.a = d.id; E.p = add(S, { kind: 'person', x: c.x - 0.1, lane: 99, s: c.s + 0.2, h: -Math.PI / 2, role: 'crosser', solid: false, hidden: true }).id; live(S, E, d); },
    tick(S, E, tt) { const d = byID(S, E.a), p = byID(S, E.p); if (!d || !p) return; const k = clamp(tt / 0.4, 0, 1); d.open = k; d.w = 0.05 + 1.05 * k; d.x = d.hx - d.w / 2; if (tt > 0.5) { p.hidden = false; p.solid = true; p.x = Math.max(0.95, d.hx - 0.2 - (tt - 0.5) * 1.1); } },
  },
  {
    id: 'pull_out', env: ['city'], name: '路边车突然起步并线',
    tip: '留意路边车的转向灯、尾灯和转动的前轮。它没看到你的概率很高，先减速，必要时鸣笛。',
    arm(S, E) { if (!onRoad(S) || S.ego.x < -1.6) return false; const D = sight(S), c = S.actors.find((a) => a.role === 'parked' && a.kind !== 'bus' && gapTo(S, a) > D - 12 && gapTo(S, a) < D - 7 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s < a.s + 11)); if (!c) return false; Object.assign(c, { role: 'traffic', v0: 12, T: 1.2, u: 1.4, force: 2, ind: -1, script: 1, think: 3 }); shift(c, 0, 1.5); E.a = c.id; live(S, E, c); },
    tick(S, E, tt) { const c = byID(S, E.a); if (c && tt > 3) { c.force = undefined; c.script = 0; } },
  },
  {
    id: 'left_turn', sit: 1, env: ['city'], name: '对向车抢行左转',
    tip: '绿灯不等于安全。过路口前收油备刹，看对向左转车的车轮：轮子一动，就当它会冲过来。',
    arm(S, E) { const hs = Math.ceil((S.ego.s + 95) / CROSS) * CROSS, d = hs - S.ego.s; if (!onRoad(S) || d > 235 || S.actors.some((a) => a.x === -6.6 && Math.abs(a.s - hs - 14) < 16)) return false; E.d = d; E.a = add(S, { kind: pick(S, CARS), x: -6.6, lane: -6.6, s: hs + 9, h: Math.PI, ind: -1, role: 'crosser' }).id; },
    tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); const D = c.s - 8 - S.ego.s - EGO.l / 2; if (E.onset === null) { if (D < -2) return cancel(S); if (D < Math.max(sight(S), S.ego.v * 1.45)) { c.u = 2.2; c.a = 5; live(S, E, c); } return; } const t = S.t - E.onset; if (c.u > 8.5 && !E.st) c.a = 0; c.yaw = t > 0.15 && c.h > Math.PI / 2 ? -c.u / 6.4 : 0; if (c.x > S.ego.x - 2.7 && !E.st) { E.st = 1; c.a = -9; E.stT = S.t; } if (E.st && S.t - E.stT > 2.5) { c.a = c.u < 6 ? 2.5 : 0; } },
  },
  {
    id: 'red_runner', sit: 1, env: ['city'], name: '横向车辆闯红灯',
    tip: '绿灯过路口也要左右各扫一眼，尤其是视线被楼房或大车挡住时。看不清，就先降速。',
    arm(S, E) { const hs = Math.ceil((S.ego.s + 12) / CROSS) * CROSS, D = hs + 1.4 - S.ego.s - EGO.l / 2, w = Math.max(sight(S), S.ego.v * 1.25); if (!onRoad(S) || D > w || D < w - 5) return false; const T = D / S.ego.v, u = clamp((17 - S.ego.x) / T, 7, 16), a = add(S, { kind: pick(S, [...CARS, 'taxi']), x: S.ego.x + u * (T + 0.05), lane: 99, s: hs + 2.4, h: -Math.PI / 2, u, role: 'crosser' }); E.a = a.id; live(S, E, a); },
    tick() {},
  },
  // ---- country
  {
    id: 'overtaker', clear: 1, env: ['rural'], name: '对向车占你的车道超车',
    tip: '重刹的同时向右靠，把车道让出来，宁可压路肩也不要正面相撞。千万不要往左躲，对方很可能会回到那一侧。',
    arm(S, E) { if (!onRoad(S) || S.actors.some((a) => dirOf(a) < 0 && a.role === 'traffic' && a.s > S.ego.s + 235 && a.s < S.ego.s + 330)) return false; const f = leader(S); if (f && f.gap < 60) return false; S.actors = S.actors.filter((a) => !(dirOf(a) < 0 && a.s >= S.ego.s + 330)); S.hold = { x: -3.5 }; const s = S.ego.s + 380; E.b = add(S, { kind: 'truck', x: -3.5, lane: -3.5, s, u: 15, v0: 15, T: 1.4, big: 1, h: Math.PI, role: 'traffic', script: 1, think: 9 }).id; E.a = add(S, { kind: 'sedan', x: -3.5, lane: -3.5, s: s + 15, u: 15, h: Math.PI, role: 'crosser' }).id; },
    tick(S, E) { const c = byID(S, E.a), b = byID(S, E.b); if (!c || !b) return cancel(S); const T = gapTo(S, c) / (S.ego.v + c.u); if (E.onset === null && T < 2.1 + LEVELS[S.level].spare * 0.8) { c.a = 5; shift(c, -0.35, 0.9); live(S, E, c); } if (c.u > 24) c.a = 0; if (E.onset !== null && c.s < b.s - 13 && !E.back) { E.back = 1; shift(c, -3.5, 1.1); } },
  },
  {
    id: 'cow', env: ['rural'], name: '牛从路边走上公路',
    tip: '牲畜走得慢，但不会躲车，而且常常不止一头。提前停住等它过去，不要从它前面抢过。',
    arm(S, E) { if (!onRoad(S)) return false; const s = S.ego.s + 235; E.a = add(S, { kind: 'cow', x: 5.6, lane: 99, s, h: -Math.PI / 2, role: 'crosser' }).id; add(S, { kind: 'cow', x: 8.4, lane: 99, s: s + 3, h: -1.2, role: 'prop', solid: false }); },
    tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { if (gapTo(S, c) < sight(S) * 1.12) { cross(S, c, c.x, 3.4); live(S, E, c); } } else if (c.x < S.ego.x + 0.1 && !E.st) { E.st = S.t; c.u = 0.5; } if (E.st && S.t - E.st > 3) c.u = 1.6; },
  },
  {
    id: 'tricycle', env: ['rural'], name: '三轮车从岔路突然驶出',
    tip: '乡村路口常常没有信号灯。看到岔路、缺口或停着的农用车就提前收油，随时准备停下。',
    arm(S, E) { if (!onRoad(S)) return false; E.a = add(S, { kind: 'tricycle', x: 6.6, lane: 99, s: S.ego.s + 235, h: -Math.PI / 2, role: 'crosser' }).id; },
    tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { if (gapTo(S, c) < Math.max(sight(S), S.ego.v * 1.5)) { c.u = 1.5; c.a = 4; live(S, E, c); } } else { if (c.u > 4.6) c.a = 0; if (c.x < S.ego.x + 1.4 && !E.st) { E.st = S.t; c.a = -5; } if (E.st && S.t - E.st > 2.4) c.a = c.u < 3 ? 1.5 : 0; } },
  },
];
export const byId = Object.fromEntries(EVENTS.map((s) => [s.id, s]));

function cancel(S) { const E = S.ev; if (E) for (const a of S.actors) if ([E.a, E.b].includes(a.id) && a.role === 'traffic' && E.onset === null) { a.script = 0; a.force = undefined; } for (const a of S.actors) if ([E.a, E.b].includes(a.id) && (a.role === 'static' || a.role === 'debris')) a.leave = S.t + 0.5; S.ev = null; S.hold = null; S.next = Math.max(S.next, S.t + 2.5); }
function director(S, dt) {
  if (S.ev) {
    const E = S.ev; byId[E.id].tick(S, E, S.t - E.t0); if (S.ev !== E) return;
    if (E.onset === null) { if (S.t - E.t0 > 50) cancel(S); return; }
    const tt = S.t - E.onset, e = S.ego; let risk = false;
    for (const id of E.haz) { const a = byID(S, id); if (!a || a.hidden) continue; const g = gapTo(S, a), dx = a.x - e.x, side = a.u * Math.sin(a.h); if (g < -EGO.l - a.l - 1) continue; const cl = e.v - a.u * Math.cos(a.h), near = Math.abs(dx) < (a.w + EGO.w) / 2 + 0.35; if (near && g > -1) { if (g < E.minGap) { E.minGap = Math.max(0, g); E.minKind = a.kind; } if (cl > 0.5) E.minTTC = Math.min(E.minTTC, g / cl); } if ((near || Math.sign(side) === -Math.sign(dx) || (a.lat && Math.abs(a.lat.x1 - e.x) < 2)) && cl > 0.6 && g / cl < 4.5) risk = true; if (g < 1 && g > -EGO.l - a.l && Math.abs(dx) < 3.2) risk = true; }
    E.calm = risk ? 0 : E.calm + dt; if ((E.calm > 1.1 && tt > 1.6) || tt > 11) resolve(S, 'avoid'); return;
  }
  if (S.t < S.next) return; S.tick += dt; if (S.tick < 0.1) return; S.tick = 0;
  // Half of the time hold out for the player to close up on someone; otherwise take what fits.
  const pool = EVENTS.filter((d) => d.env.includes(S.env) && (!d.looks || d.looks.includes(S.look)) && (!S.only || d.id === S.only)); if (!pool.length) return;
  // Read the situation first: hazards that need what the player is doing right now (tailgating,
  // overtaking a lorry, reaching a junction) get a head start; whatever has come up least goes first,
  // so a long drive meets every kind.
  if (S.waitT === null) S.waitT = S.t; const waited = S.t - S.waitT, seen = (d) => S.used[d.id] || 0, f = leader(S), open = !f || f.gap > 90, least = Math.min(...pool.map(seen)), W = LEVELS[S.level].wait;
  const list = pool.filter((d) => S.only || seen(d) <= least + (waited > 28 ? 99 : waited > W ? 1 : 0) + (d.sit && waited > W * 0.5 ? 1 : 0)).map((d) => [d, seen(d) + rnd(S) * 0.6 - (d.sit ? 0.9 : 0) - (d.clear && open ? 0.7 : 0)]).sort((a, b) => a[1] - b[1]);
  for (const [d] of list) { const E = { id: d.id, t0: S.t, onset: null, haz: [], minGap: 1e9, minTTC: 1e9, calm: 0, brake: null, steer: null, lift: null }; S.ev = E; if (d.arm(S, E) !== false) { S.used[d.id] = (S.used[d.id] || 0) + 1; S.waitT = null; return; } S.ev = null; }
}
function resolve(S, how) {
  const E = S.ev, acts = [E.brake, E.steer].filter((v) => v !== null), first = acts.length ? Math.min(...acts) : null, early = E.preBrk || (first !== null && first < 0.12);
  S.done.push({ id: E.id, name: byId[E.id].name, how, react: early ? null : first, early, brake: E.brake, steer: E.steer, lift: E.lift, v0: E.v0, gap0: E.gap0, rel0: E.rel0, minGap: E.minGap < 1e8 ? E.minGap : null, minKind: E.minKind, brakeM: E.brakeM ?? null, dist: S.dist - E.dist0, t: S.t });
  for (const a of S.actors) if ([E.a, E.b].includes(a.id) && a.role === 'traffic') { if (a.force !== undefined && a.force < 0) a.release = S.t + 1.5; else { a.force = undefined; a.script = 0; } a.blind = undefined; }
  for (const a of S.actors) if (a.role === 'static' || a.role === 'debris') a.leave ??= S.t + 9; // broken-down cars get going again, debris is cleared
  if (how === 'avoid') for (const a of S.actors) if (a.role === 'crosser' && (E.haz.includes(a.id) || a.id === E.p)) a.go = S.t + 0.9; // whoever froze now clears the road
  const R = LEVELS[S.level], r = R.rest; S.ev = null; S.hold = null; S.waitT = null; S.next = S.t + (rnd(S) < R.chain ? range(S, 0.4, 1) : range(S, r[0], r[1]));
}

// ---- drive --------------------------------------------------------------
export function createDrive({ env, look = 'day', level = 'max', only = null, seed = 1, used = {} }) {
  const V = ENVS[env].start * KMH, S = { env, look, level, only, seed: seed | 0, t: 0, dist: 0, actors: [], nextId: 1, want: {}, used, done: [], ev: null, hold: null, next: 0, tick: 0, waitT: null, hit: null, scrape: 0, state: 'drive', inp: { thr: 0, brk: 0, steer: 0 }, mu: LOOKS[look].mu, set: null,
    ego: { s: 0, x: 0, v: V, psi: 0, st: 0, p: 0, a: 0, ay: 0, skid: 0 } };
  rnd(S); S.ego.s = env === 'city' ? -WRAP + 260 : 600 + Math.floor(rnd(S) * 20) * 420 * (env === 'hwy' ? 1 : 0); S.next = only ? 3 : range(S, 5, 9); populate(S, true); return S;
}
const MASS = 1550, POWER = 160000 * 0.86;
export function thrust(v) { return Math.min(5.2, POWER / (MASS * Math.max(v, 4))); }
export const drag = (v) => 0.12 + 0.00025 * v * v;
function stepEgo(S, inp, dt) {
  const e = S.ego, mg = S.mu * G;
  e.p += clamp(inp.brk - e.p, -dt / 0.06, dt / 0.09);
  let a;
  if (e.p > 0.02) { a = -e.p * mg; S.set = null; }
  else if (inp.thr > 0) { a = thrust(e.v) * inp.thr - drag(e.v); if (S.set !== null) S.set = Math.max(S.set, e.v); }
  else if (S.set !== null) a = clamp((S.set - e.v) * 1.5, -1.2, 1.6); // cruise control holds the chosen speed
  else a = e.v > 1.5 ? -(drag(e.v) + 0.32) : -0.6; // coasting in gear
  if (S.hit) a = -14;
  const target = S.hit ? 0 : inp.steer; e.st += clamp(target - e.st, -dt / 0.085, dt / 0.085);
  const latMax = Math.sqrt(Math.max(mg * mg - a * a, (0.6 * mg) ** 2));
  let ay = e.st * Math.min(0.9 * mg, (e.v * e.v) / 5.6);
  if (Math.abs(inp.steer) < 0.05) ay += clamp(-e.psi * 4.2 * e.v, -0.8 * mg, 0.8 * mg); // wheel self-centres
  e.skid = Math.max(Math.abs(ay) > latMax * 0.97 && e.v > 9 ? 1 : 0, e.p > 0.8 && e.v > 4 ? 0.75 : 0); ay = clamp(ay, -latMax, latMax);
  e.a += (a - e.a) * Math.min(1, dt / 0.03); e.ay += (ay - e.ay) * Math.min(1, dt / 0.04);
  const v0 = e.v; e.v = clamp(e.v + a * dt, 0, VMAX); if (e.v === 0) e.a *= Math.exp(-dt * 6); if (e.v === VMAX && a > 0) e.a *= 0.9;
  const lim = Math.min(0.62, 9 / Math.max(e.v, 1)); if (e.v > 0.4) e.psi = clamp(e.psi + (ay / Math.max(e.v, 3)) * dt, -lim, lim);
  const vm = (v0 + e.v) / 2; e.s += vm * Math.cos(e.psi) * dt; e.x += vm * Math.sin(e.psi) * dt; S.dist += vm * dt;
  // brushing the barrier or kerb at a shallow angle scrapes; hitting it hard is a crash
  const env = ENVS[S.env], r = e.x + EGO.w / 2 - env.maxX, l = env.minX - (e.x - EGO.w / 2); S.scrape = Math.max(0, S.scrape - dt * 3);
  if ((r > 0 || l > 0) && !S.hit) { const vl = Math.abs(e.v * Math.sin(e.psi)); if (vl > 3.2) S.hit = { t: S.t, kind: 'edge', v: e.v, speed: vl }; else { e.x = r > 0 ? env.maxX - EGO.w / 2 : env.minX + EGO.w / 2; e.psi *= -0.15; e.v = Math.max(0, e.v - (1.5 + e.v * 1.2) * dt); S.scrape = 1; } }
}
function stepActors(S, dt) {
  S.thinkT = (S.thinkT || 0) + dt; const th = S.thinkT > 0.25; if (th) S.thinkT = 0;
  for (const a of S.actors) {
    if (a.release && S.t > a.release) { a.release = 0; a.force = undefined; a.script = 0; }
    if (a.go && S.t > a.go) { a.go = 0; a.scared = false; a.yaw = 0; if (a.kind === 'door') { a.solid = false; a.closing = 1; } else if (a.h !== Math.PI) { a.a = 0; a.u = { cow: 1.6, person: 2, child: 3, tricycle: 3, scooter: 3.5, dog: 6 }[a.kind] || 5; } }
    if (a.leave && S.t > a.leave) { a.leave = 0; if (a.role === 'static') Object.assign(a, { role: 'traffic', v0: 27, T: 1.3, think: 2, hazard: false, h: 0, lane: laneOf(S, a.x) }); else { a.hidden = true; a.solid = false; } }
    if (a.closing) a.open = Math.max(0, a.open - dt * 2);
    if (a.role === 'traffic') { if (th) think(S, a); drive(S, a, dt); }
    else if (a.role === 'rider' && !a.script) { const f = ahead(S, a, a.s, a.x, 1); a.a = f && f.g - 0.9 < 4 + a.u && f.v < a.u ? -3 : a.u < 6 ? 0.8 : 0; }
    if (a.slide) { a.vy -= G * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; a.vy = a.vy < -1.2 ? -a.vy * 0.32 : 0; a.u = Math.max(0, a.u - a.slide * dt); a.vx *= 1 - 0.9 * dt; } if (a.u > 0) { a.x += a.vx * dt; a.spin += a.u * dt * 0.5; } }
    a.u += a.a * dt; if (a.u < 0) { a.u = 0; a.a = 0; }
    a.h += a.yaw * dt; a.s += a.u * Math.cos(a.h) * dt; if (!a.slide) a.x += a.u * Math.sin(a.h) * dt; a.sway = 0;
    if (a.lat) { const L = a.lat; if (a.u > 0.5 || a.role !== 'traffic') L.t += dt; const k = clamp(L.t / L.d, 0, 1); a.x = L.x0 + (L.x1 - L.x0) * k * k * k * (k * (6 * k - 15) + 10); const dx = ((L.x1 - L.x0) * 30 * k * k * (k - 1) * (k - 1)) / L.d; a.sway = Math.atan2(dx, Math.max(a.u, 3)) * (Math.cos(a.h) < 0 ? -1 : 1); if (k >= 1) { a.lat = null; if (!a.script) a.ind = 0; } }
  }
}
function corners(s, x, l, w, h) { const c = Math.cos(h), n = Math.sin(h), o = []; for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const f = (i * l) / 2, r = (j * w) / 2; o.push([s + f * c - r * n, x + f * n + r * c]); } return o; }
export function overlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const c of A) { const d = c[0] * nx + c[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const c of B) { const d = c[0] * nx + c[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a1 < b0 || b1 < a0) return false;
  } return true;
}
export function step(S, inp, dt) {
  if (S.state === 'done') return; const e = S.ego; S.t += dt; S.inp = inp; S.mu += (LOOKS[S.look].mu - S.mu) * Math.min(1, dt / 5);
  if (!S.hit) director(S, dt);
  stepEgo(S, inp, dt); stepActors(S, dt);
  const E = S.ev; if (E && E.onset !== null && !S.hit) { const tt = S.t - E.onset; if (E.lift === null && inp.thr <= 0) E.lift = tt; if (E.brake === null && inp.brk > 0.1 && !E.preBrk) { E.brake = tt; E.brakeM = S.dist - E.dist0; } if (E.steer === null && Math.abs(inp.steer) > 0.25 && Math.sign(inp.steer) !== E.preSt) E.steer = tt; }
  if (!S.hit) {
    const me = corners(e.s, e.x, EGO.l, EGO.w, e.psi);
    for (const a of S.actors) {
      if (!a.solid || a.hidden || a.y > 1.3 || Math.abs(a.s - e.s) > 13 || Math.abs(a.x - e.x) > 9) continue;
      if (overlap(me, corners(a.s, a.x, a.l, a.w, a.h + a.sway))) {
        const back = (e.s - a.s) > 2.5 && Math.abs(a.x - e.x) < 1.6 && dirOf(a) > 0; if (back && a.role === 'traffic') { a.u = Math.min(a.u, e.v); a.s = e.s - (EGO.l + a.l) / 2 - 0.3; continue; }
        const rs = e.v * Math.cos(e.psi) - a.u * Math.cos(a.h), rx = e.v * Math.sin(e.psi) - a.u * Math.sin(a.h); S.hit = { t: S.t, kind: a.kind, id: a.id, v: e.v, speed: Math.hypot(rs, rx * 0.6), side: Math.abs(a.s - e.s) < (EGO.l + a.l) / 2 - 0.8 }; a.a = 0; a.force = 0; break;
      }
    }
  }
  if (S.hit && !S.hit.logged) { S.hit.logged = 1; if (S.ev && S.ev.onset !== null) { resolve(S, 'crash'); S.hit.event = 1; } else S.done.push({ id: null, name: S.hit.kind === 'edge' ? '撞上路边' : '正常行驶中碰撞', how: 'crash', react: null, v0: e.v, t: S.t }); }
  if (S.hit && S.t - S.hit.t > 1.1) S.state = 'done';
  // recycle what is out of sight, keep the road populated
  S.pop = (S.pop || 0) + dt; if (S.pop > 0.2 && !S.frozen) { S.pop = 0; const F = FAR[S.env]; S.actors = S.actors.filter((a) => a.s > e.s - (BACK + 40) && a.s < e.s + F + 160); populate(S, false); }
  if (e.s > (S.env === 'city' ? -900 : WRAP + 600)) { const d = S.env === 'city' ? CROSS * 60 : WRAP; e.s -= d; for (const a of S.actors) a.s -= d; if (S.pk) S.pk -= d; }
}
// Replay from the moment the danger showed: how late could a full brake have started?
export function latestBrake(snap, max = 3) {
  const ok = (r) => { const S = structuredClone(snap); S.frozen = 1; const t0 = S.t; while (S.t - t0 < 7 && !S.hit && S.ego.v > 0.1) { const b = S.t - t0 >= r; S.set = b ? null : S.ego.v; step(S, { thr: 0, brk: b ? 1 : 0, steer: 0 }, 1 / 60); } return !S.hit; };
  let best = null; for (let r = 0; r <= max + 1e-6; r += 0.1) { if (ok(r)) best = r; else break; } return best;
}
