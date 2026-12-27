// Who is on the road: fills it far ahead and behind, out of sight.
import { KINDS } from '../core/fleet.js';
import { ahead, add } from './around.js';
import { KMH } from './ego.js';
import { rnd, range, pick } from './random.js';
import { CROSS } from './road.js';
import { kindOf, carKind, CARS, PASS, ENVS, BACK, hurry, fastKind, FAR, LANES } from './rules.js';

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
  const e = S.ego, P = PASS[S.env]; S.passAt ??= S.t + range(S, 2, 6); if (S.t < S.passAt || (S.hold && S.hold.all)) return; S.passAt = S.t + range(S, ...P.every); if (e.v < (S.env === 'hwy' ? 17 : 7) || S.actors.filter((a) => a.role === 'traffic').length > PASS[S.env].most) return; // nobody piles into a hold-up
  const lanes = ENVS[S.env].lanes, quick = (S.passQ ??= rnd(S) < (P.fast || 0)), s = e.s - (S.env === 'hwy' ? (quick ? 230 : 200) : BACK[S.env]), wet = S.look === 'fog' ? 0.75 : S.look === 'rain' ? 0.88 : 1;
  // whoever is in a hurry takes the emptiest lane
  const load = (x) => S.actors.filter((a) => Math.abs(a.x - x) < 2 && a.s > s - 20 && a.s < e.s + 60).length + (Math.abs(x - e.x) < 2 ? 1.5 : 0) + (x > 1 ? 0.8 : 0), x = quick ? lanes.reduce((p, q) => (load(q) < load(p) ? q : p)) : S.env === 'hwy' && rnd(S) < 0.8 ? pick(S, lanes.filter((l) => Math.abs(l - e.x) > 2 && Math.abs(l - e.x) < 5)) ?? lanes[1] : pick(S, lanes);
  const fit = (q) => !S.actors.some((a) => (Math.abs(a.x - x) < 2 || (a.lat && Math.abs(a.lat.x1 - x) < 2)) && a.s < q + (quick ? 45 : 30) && a.s > q - 25 && a.role === 'traffic'), far = S.env === 'hwy' ? [0, 15, 30, 45, 60, 75].map((d) => s - d).find(fit) : fit(s) ? s : undefined;
  if (far === undefined) { S.passAt = S.t + 0.7; return; } S.passQ = null; const v = Math.min(P.cap * KMH * wet, quick ? Math.max(range(S, ...hurry()) * KMH * wet, e.v + 4) : e.v + range(S, ...P.dv)); if (v < e.v + 1) return;
  // some of them settle in alongside for a while, right where the mirrors do not reach
  add(S, { kind: quick ? fastKind(S) : carKind(S), x, lane: x, s: far, u: calm(S, x, far, 1, v), v0: v, T: quick ? 0.6 : range(S, 0.7, 1.3), quick, close: rnd(S) < 0.35, pace: quick ? 0 : rnd(S) < 0.9 ? range(S, 6, 14) : undefined, role: 'traffic', think: range(S, 0, 2) });
}
// Where on the pavement somebody walks who goes that way (h: 0 with the traffic, π against it): the side away from the road or the one next to it.
export const walkAt = (S, h) => { const [a, b] = ENVS[S.env].walk, m = Math.max(0, Math.min(0.25, (b - a - 0.5) / 2)), c = (a + b) / 2; return Math.cos(h) > 0 ? range(S, c + m, b) : range(S, a, c - m); };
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
    const K = ENVS.city.park;
    const end = e.s + F; S.pk ??= e.s + 25;
    while (S.pk < end) {
      const c = Math.abs(S.pk - Math.round(S.pk / CROSS) * CROSS), r = rnd(S);
      if (K.zone) { if (c > 18 && r < K.share && Math.sin(S.pk / 19) + Math.sin(S.pk / 47) > -0.2 && !S.actors.some((a) => a.kerb && Math.abs(a.kerb.at - S.pk) < 9)) { const tri = rnd(S) < 0.3 && kindOf(S, 'trike'); add(S, { kind: tri || carKind(S), x: K.x + (tri ? range(S, -0.25, 0.3) : range(S, -0.04, 0.06)), s: S.pk, role: 'parked' }); } } // on and off, with tricycles among them
      else if (c > 40 && r < 0.13) { add(S, { kind: kindOf(S, 'bus') || carKind(S), x: K.x + 0.03, s: S.pk + 5, role: 'parked', ind: 1 }); S.pk += 15; }
      else if (c > 26 && r < K.share) add(S, { kind: carKind(S), x: K.x, s: S.pk, role: 'parked' });
      S.pk += range(S, 6.2, 11);
    }
    if (S.actors.filter((a) => a.role === 'walker').length < 9) { // people on foot keep to the right of each other, and nobody turns up right beside somebody else
      const h = rnd(S) < 0.5 ? 0 : Math.PI, x = walkAt(S, h), s = first ? e.s + range(S, 0, F) : end; if (!S.actors.some((a) => a.role === 'walker' && Math.abs(a.s - s) < 4 && Math.abs(a.x - x) < 0.6)) add(S, { kind: 'person', x, s, u: 1.3, h, role: 'walker', solid: false }); }
    if (S.actors.filter((a) => a.rider).length < 2 && S.t > (S.nextRider || 0)) { S.nextRider = S.t + range(S, 6, 14); add(S, { kind: kindOf(S, 'bike') || 'scooter', x: ENVS.city.rider, lane: 99, s: first ? e.s + 140 : end, u: range(S, 5.2, 7.2), role: 'rider', rider: 1 }); }
  }
}
