// Jeepneys stop wherever somebody wants to get in or out; those behind wait or go round.
import { dirOf, add, byID, ahead } from './around.js';
import { EGO } from './ego.js';
import { range, rnd } from './random.js';
import { CROSS, sight } from './road.js';
import { ENVS, walkAt } from './rules.js';

// ---- jeepneys: they stop wherever somebody wants to get in or out -----------
// Indicator, a gentle stop at the kerb where the strip is free, else at the edge of the lane; people get out and in; then the driver
// looks, indicates and moves off once nobody is coming. a.kerb: { at: s, x, on: 0 coming in, 1 standing, 2 moving off, till, lane }
export function transit(S, a) { // every quarter of a second
  if (S.env === 'hwy') return; const R = ENVS[S.env], d = dirOf(a), K = a.kerb;
  if (a.script || a.force !== undefined) { a.hail = S.t + 10; if (K && !K.out) { K.on = 2; K.go = S.t; K.out = 1; if (K.in) a.lat = { x0: a.x, x1: K.lane, t: 0, d: 3 }; } return; } // has a part in a danger
  if (!K) {
    a.hail ??= S.t + range(S, 3, 30); if (S.t < a.hail || S.ev || a.lat || a.u < 3) return; a.hail = S.t + 1.5;
    const at = a.s + d * (6 + (a.u * a.u) / 2.4), lane = a.lane, busy = (x) => S.actors.some((b) => b !== a && b.solid && !b.hidden && Math.abs(b.x - x) < (b.w + a.w) / 2 + 0.1 && (b.s - at) * d > -20 && (b.s - at) * d < 13);
    if (S.env === 'city' && Math.abs(at - Math.round(at / CROSS) * CROSS) < 24 || at > S.pk - 12) return; // not at a junction, nor where the parked cars are not there yet
    const kerb = d > 0 ? (S.env === 'city' ? R.maxX - a.w / 2 - 0.12 : R.shoulder) : S.env === 'city' ? R.minX + a.w / 2 + 0.12 : R.opp[0] - R.shoulder, edge = d > 0 ? R.edges[1] - a.w / 2 - 0.15 : R.edges[0] + a.w / 2 + 0.15;
    const x = !busy(kerb) ? kerb : S.env === 'city' && (a.seek = (a.seek || 0) + 1) > 6 && rnd(S) < 0.3 ? edge : null; if (x === null) return; // looks for a gap between the parked cars for a hundred metres first
    if (!sight({ env: S.env, country: S.country, ego: { s: at - d * 50, x: lane } }, at, x)) return; // nor where a bend hides it from whoever comes behind
    a.kerb = { at, x, on: 0, till: 0, lane, wait: 0 }; a.ind = 1; a.seek = 0; return;
  }
  const left = (K.at - a.s) * d;
  if (K.on === 0) {
    a.ind = 1; if (!K.in && left < Math.max(11, a.u * 2.6)) { K.in = 1; a.lat = { x0: a.x, x1: K.x, t: 0, d: 2.4 }; }
    if (a.u < 0.3 && left < 1.6) { K.on = 1; K.till = S.t + range(S, 5, 12); alight(S, a, d); } else if (a.u < 0.3 && (K.wait += 0.25) > 3) { K.on = 2; K.go = S.t; K.out = K.in ? 0 : 1; } // held up before it got there: forget it
  } else if (K.on === 1) { if (S.t > K.till - 1.5) a.ind = -1; if (S.t > K.till) { K.on = 2; K.go = S.t; } }
  else if (!K.out) { // looks: nobody beside it or coming up in the lane, the player included, and room in front
    a.ind = -1; const clear = Math.abs(K.x - K.lane) < 1 || ![...S.actors, { s: S.ego.s, x: S.ego.x, l: EGO.l, w: EGO.w, u: S.ego.v, solid: true, h: 0 }].some((b) => { if (b === a || !b.solid || b.hidden || b.role === 'walker' || b.role === 'parked' || Math.abs(b.x - K.lane) > 1.8) return false; const f = (b.s - a.s) * d, v = b.u * Math.cos(b.h) * d; return f > 0 ? f < (b.l + a.l) / 2 + 5 : -f < (v < 0.3 && S.t - K.go > 4 ? (b.role === 'rider' ? a.l / 2 - 0.5 : (b.l + a.l) / 2 + 0.6) : (b.l + a.l) / 2 + 5) /* standing behind it all this time: waiting for it to go */ + Math.max(0, v - a.u) * (S.t - K.go > 12 ? 2.3 : S.t - K.go > 6 ? 2.9 : 3.6); });
    if (clear && S.t >= K.go && !S.actors.some((b) => b.round === a.id)) { K.out = 1; a.lat = { x0: a.x, x1: K.lane, t: 0, d: 3 }; }
  } else if (!a.lat) { if (Math.abs(a.x - K.lane) > 0.15) a.lat = { x0: a.x, x1: K.lane, t: 0, d: 2 }; else { a.lane = K.lane; a.ind = 0; a.kerb = undefined; a.hail = S.t + (S.env === 'city' ? range(S, 14, 40) : range(S, 20, 50)); } }
}
function alight(S, a, d) { // out at the open back and onto the pavement or verge; whoever is walking there already gets in
  const R = ENVS[S.env], n = rnd(S) < 0.3 ? 0 : rnd(S) < 0.65 ? 1 : 2;
  for (let i = 0; i < n; i++) { const way = rnd(S) < 0.5 ? 0 : Math.PI, to = R.walk ? (d > 0 ? walkAt(S, way) : R.minX + R.maxX - walkAt(S, way)) : d > 0 ? R.verge + 0.5 : R.mid * 2 - R.verge - 0.5; /* the pavement on the left is as far from its kerb as the one on the right */
    add(S, { kind: 'person', role: 'walker', solid: false, s: a.s - d * (a.l / 2 + 0.45 + i * 0.7), x: a.x, u: 1.15 - i * 0.1, h: (d * Math.PI) / 2, foot: to, way }); }
}
// Past the one it squeezed by: back into its lane.
export function squeezed(S, a) { const o = byID(S, a.squeeze); if (a.lat || (o && a.s + a.l / 2 > o.s - o.l / 2 - 0.5)) return; a.squeeze = 0; a.blind = undefined; if (Math.abs(a.x - a.lane) > 0.1) a.lat = { x0: a.x, x1: a.lane, t: 0, d: 2.2 }; }
// Whoever waits behind one that stands in the lane goes round it when the other side is clear for long enough; many just wait.
export function round(S, a) {
  if (a.tuck && Math.abs(a.x - a.lane) < 0.3) a.tuck = 0; else if (a.tuck && !a.lat) a.lat = { x0: a.x, x1: a.lane, t: 0, d: 2 };
  const o = a.round && byID(S, a.round); if (a.round) { if (!o || a.s - a.l / 2 > o.s + o.l / 2 + 2.5) { a.round = 0; a.tuck = 1; a.ind = 1; a.lat = { x0: a.x, x1: a.lane, t: 0, d: 2.2 }; }
    else if (a.u > 0.3) a.jam = 0; else if ((a.jam = (a.jam || 0) + 0.25) > 2.5) { // face to face with somebody who came anyway: they squeeze past along the kerb
      const b = S.actors.find((q) => q.role === 'traffic' && dirOf(q) < 0 && !q.lat && !q.squeeze && q.u < 0.3 && q.force === undefined && q.s > a.s && q.s - a.s < (q.l + a.l) / 2 + 9 && Math.abs(q.x - a.x) < (q.w + a.w) / 2 + 0.1); if (b) { a.jam = 0; b.squeeze = b.blind = a.id; b.lat = { x0: b.x, x1: a.x - (a.w + b.w) / 2 - 0.12, t: 0, d: 1.8 }; } }
    return; }
  const f = !a.lat && a.u < 1.5 && ahead(S, a, a.s, a.x, 1), K = f && f.a && f.a.kerb; if (!K || K.on !== 1 || K.till - S.t < 3 || a.big || f.g - a.l / 2 > 9) { a.held = 0; return; }
  a.nerve ??= rnd(S) < 0.5 ? range(S, 1.5, 4) : 99; a.held = (a.held || 0) + 0.25; if (a.held < a.nerve) return; const x = f.a.x - f.a.w / 2 - a.w / 2 - 0.45, e = S.ego;
  if (S.actors.some((b) => b !== a && b !== f.a && b.solid && !b.hidden && b.role !== 'parked' && Math.abs(b.x - x) < 1.4 && b.s > a.s - 12 && b.s - a.s < 22 + b.u * 3.8) || (Math.abs(e.x - x) < 1.4 && e.s > a.s - 14 - e.v * 3 && e.s - a.s < 50)) return;
  a.round = f.a.id; a.ind = -1; a.lat = { x0: a.x, x1: x, t: 0, d: 2 };
}
