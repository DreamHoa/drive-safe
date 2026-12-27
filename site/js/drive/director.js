// Which danger comes next, and following it until it is over.
import { EVENTS, byId } from '../dangers/index.js';
import { cancel } from '../dangers/kit/live.js';
import { byID, halfW, gapTo, gapBehind, leader } from '../sim/around.js';
import { EGO, KMH } from '../sim/ego.js';
import { rnd, range } from '../sim/random.js';
import { sight } from '../sim/road.js';
import { ENVS, LEVELS } from '../sim/rules.js';

// ---- which danger comes next --------------------------------------------
function watch(S, E, dt) { // follow a danger that is under way until it is over
  const tt = S.t - E.onset, e = S.ego; let risk = false;
  for (const id of E.haz) {
    const a = byID(S, id); if (!a || a.hidden) continue; const dx = a.x - e.x, near = Math.abs(dx) < Math.max(a.w / 2, a.u < 1 && a.l < 6 ? halfW(a) : 0) + EGO.w / 2 + 0.35;
    if (E.rear) { const g = gapBehind(S, a), cl = a.u - e.v; if (near && g > -1 && g < E.minGap) { E.minGap = Math.max(0, g); E.minKind = a.kind; } if (g > -EGO.l - a.l && (near || g < 1) && (cl > 0.5 || g < 0)) risk = true; if (g > 0 && cl > 1 && g / cl < 5) risk = true; continue; }
    const g = gapTo(S, a), side = a.u * Math.sin(a.h); if (g < -EGO.l - a.l - 1) continue; const cl = e.v - a.u * Math.cos(a.h);
    if (near && g > -1) { if (g < E.minGap) { E.minGap = Math.max(0, g); E.minKind = a.kind; } if (cl > 0.5) E.minTTC = Math.min(E.minTTC, g / cl); }
    if ((near || Math.sign(side) === -Math.sign(dx) || (a.lat && Math.abs(a.lat.x1 - e.x) < 2)) && cl > 0.6 && g / cl < 4.5) risk = true; if (g < 1 && g > -EGO.l - a.l && Math.abs(dx) < 3.2) risk = true;
  }
  E.calm = risk ? 0 : E.calm + dt; if ((E.calm > 1.1 && tt > 1.6) || tt > (E.rear ? 16 : 11)) resolve(S, 'avoid');
}
const pool = (S) => EVENTS.filter((d) => d.env.includes(S.env) && (!d.looks || d.looks.includes(S.look)) && (!d.fits || d.fits(ENVS[S.env])) && (!S.only || d.id === S.only));
const seenBy = (S) => (d) => (S.used[d.id] || 0) + (S.tries[d.id] || 0) * 0.4;
// Between dangers the traffic quietly moves towards the scenes that have come up least: a lorry turns up
// further on, a car merges in front. All of it is ordinary driving and none of it is a danger by itself.
export function stage(S, dt) {
  S.cruise = Math.max(S.ego.v, ENVS[S.env].limit * KMH * 0.75, (S.cruise || 0) - dt * 0.1); // the speed the player has been driving at lately
  S.stT = (S.stT || 0) + dt; if (S.stT < 0.4 || S.ev || S.next > S.t + 30 || (S.env === 'hwy' && S.ego.v < 17)) return; // let a hold-up dissolve first
  S.stT = 0; const n = seenBy(S);
  const L = pool(S).filter((d) => d.stage).sort((a, b) => n(a) - n(b)); for (const d of L.slice(0, 2)) if (n(d) <= n(L[0]) + 1) d.stage(S);
}
export function director(S, dt) {
  if (S.ev) {
    const E = S.ev; byId[E.id].tick(S, E, S.t - E.t0); if (S.ev !== E) return;
    if (E.onset === null) { if (S.t - E.t0 > (byId[E.id].patience ?? 50) || (byId[E.id].patience && S.ego.v < 4)) cancel(S); } // the moment has passed
    else watch(S, E, dt); return;
  }
  if (S.t < S.next) return; S.tick += dt; if (S.tick < 0.1) return; S.tick = 0;
  const all = pool(S); if (!all.length) return;
  // Read the situation first: dangers that need what the player is doing right now (following,
  // overtaking a lorry, reaching a junction) get a head start; whatever has come up least goes first,
  // so a long drive meets every kind.
  if (S.waitT === null) S.waitT = S.t; const waited = S.t - S.waitT, seen = seenBy(S), f = leader(S), open = !f || f.gap > 90, least = Math.min(...all.map(seen)), W = LEVELS[S.level].wait;
  const list = all.filter((d) => S.only || seen(d) <= least + (waited > 20 ? 99 : waited > W ? 1.5 : 0.5) + (d.sit && waited > W * 0.5 ? 1 : 0)).map((d) => [d, seen(d) + rnd(S) * 0.6 - (d.sit ? 0.9 : 0) - (d.clear && open ? 0.7 : 0)]).sort((a, b) => a[1] - b[1]);
  for (const [d] of list) { const E = { id: d.id, t0: S.t, onset: null, haz: [], minGap: 1e9, minTTC: 1e9, calm: 0, brake: null, steer: null, lift: null }; S.ev = E; const had = S.nextId; if (d.arm(S, E) !== false) {
    if (S.actors.some((a) => a.id >= had && a.role === 'traffic' && a.s > S.ego.s && a.s - S.ego.s < 120 && sight(S, a.s - a.l / 2, a.x))) { S.actors = S.actors.filter((a) => a.id < had); S.hold = null; S.ev = null; continue; } // no vehicle may turn up out of nowhere in plain view: not this time
    // whoever follows the player usually has their eyes on the road as well and drops back a little
    if (!d.rear) for (const a of S.actors) if (a.role === 'traffic' && Math.abs(a.x - S.ego.x) < 2 && gapBehind(S, a) > -2 && gapBehind(S, a) < 70 && rnd(S) < 0.75) a.wary = S.t + 14;
    S.tries[d.id] = (S.tries[d.id] || 0) + 1; return; } S.ev = null; }
}
export function resolve(S, how) {
  const E = S.ev, acts = [E.brake, E.steer].filter((v) => v !== null), first = acts.length ? Math.min(...acts) : null, early = E.preBrk || (first !== null && first < 0.12); S.tries[E.id] = 0;
  S.done.push({ id: E.id, name: byId[E.id].name, how, rear: !!E.rear, react: early ? null : first, early, brake: E.brake, steer: E.steer, lift: E.lift, v0: E.v0, gap0: E.gap0, rel0: E.rel0, minGap: E.minGap < 1e8 ? E.minGap : null, minKind: E.minKind, brakeM: E.brakeM ?? null, dist: S.dist - E.dist0, t: S.t });
  for (const a of S.actors) if ([E.a, E.b].includes(a.id) && a.role === 'traffic') { if (a.force !== undefined && a.force < 0) a.release = S.t + 0.8; else { a.force = undefined; a.script = 0; } a.blind = undefined; a.flash = a.horn = false; a.rush = 0; }
  if (E.ids) for (const a of S.actors) if (E.ids.includes(a.id)) a.release = S.t + 1; // the queue starts moving again
  for (const a of S.actors) if (a.role === 'static' || a.role === 'debris') a.leave ??= S.t + (a.role === 'debris' ? 4 : 5); // broken-down cars get going again, debris is cleared
  if (how === 'avoid') for (const a of S.actors) if ((a.role === 'crosser' || (a.role === 'rider' && a.scared)) && (E.haz.includes(a.id) || a.id === E.p) && a.fx !== 'left') a.go = S.t + 0.9; // whoever froze now clears the road
  const R = LEVELS[S.level], r = R.rest; S.ev = null; S.hold = null; S.waitT = null; S.next = S.t + (rnd(S) < R.chain ? range(S, 0.4, 1) : range(S, r[0], r[1]));
}
