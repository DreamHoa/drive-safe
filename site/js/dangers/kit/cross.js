// People, animals and vehicles crossing the road, and the other cars: nothing drives through anything.
import { dirOf, gapTo } from '../../sim/around.js';
import { KMH, G } from '../../sim/ego.js';
import { rnd } from '../../sim/random.js';
import { ENVS } from '../../sim/rules.js';
import { live, cancel } from './live.js';
import { coax } from './put.js';
import { inSight } from './sight.js';

const lane = (S, b) => Math.abs(b.x - S.ego.x) < 1.9 && b.s < S.ego.s; // behind the player in the same lane: the player is in between
// Would whoever sets off at s, x0 to the left with speed u get in front of a car that cannot stop any more? to: how far across.
export function clash(S, s, x0, u, to = -99) {
  return S.actors.some((b) => {
    if (b.role !== 'traffic' || b.hidden || lane(S, b)) return false; const near = b.x + b.w / 2 + 0.5, d = (s - b.s) * dirOf(b), r = b.l / 2 + 0.8; if (near < to || b.x - b.w / 2 - 0.5 > x0 || d < -r) return false;
    if (b.u < 0.8) return d < r + 1; if ((d + r) / b.u < (x0 - near) / u) return false; const far = b.x - b.w / 2 - 0.5; if (far > to + 0.6 && (d - r) / b.u > ((x0 - far) / u) * 1.05 + 0.25) return false; /* long gone from that lane by then */ return d - r < b.u * 0.6 + (b.u * b.u) / 12 + 2;
  });
}
// The moment for whoever is about to cross: 0 not yet (a car in the way), 1 now, -1 there was always a car in the way, not this time.
// g: metres to the player, R: where it happens this time, R0: where it may happen at the latest; ok(): the way is clear.
// Sometimes a little early, and early rather than not at all: more moments without a car in the way.
// A little late only for a player who drives slower than allowed: they still have the time to react and the room to stop that room() gives.
const halt = (v, mu) => v * 1.4 + (v * v) / (2 * mu * G) + 3, late = (S) => Math.max(0.65, Math.min(1, halt(S.ego.v * 1.1 + 0.5, S.mu * 0.95) / halt(ENVS[S.env].limit * KMH, 0.95)));
// Meanwhile the cars in front of the player move on a little faster, to be past the spot by then, and whoever drives in front of those as well.
export const moveUp = (S, s, ok) => { for (const a of S.actors) if (a.role === 'traffic' && !a.script && !a.lat && dirOf(a) > 0 && a.s > S.ego.s && a.s < s + 90 && ok(a)) coax(S, a, Math.max(a.vk ?? a.v0, Math.min(S.ego.v + 4.5, ENVS[S.env].limit * KMH * 1.2))); };
export function when(S, E, g, R, R0, ok) { if (S.env !== 'hwy') moveUp(S, S.ego.s + g + 2, (a) => Math.abs(a.x - S.ego.x) < 1.9); if (g >= R && (E.fake || g > R0 * 1.4 || rnd(S) > (g < R0 * 1.12 ? 0.03 : 0.005))) return 0; if (E.fake || ok()) return 1; return g < R0 * 0.96 * late(S) ? -1 : 0; }
// The same for whoever stands at the roadside, and only once the player can see this spot. R: room(S, E, …) of this danger.
export const ready = (S, E, a, R, u, to) => when(S, E, gapTo(S, a), R, R / E.vary, () => inSight(S, a) && !clash(S, a.s, a.x - a.l / 2, u, to));
// Whoever runs may set off while a car still hides them (E.go): it counts from when they can be seen, and they stop short if that is too late.
export const dash = (S, E, a, R, u, to) => { const h = inSight(S, a) ? 0 : S.ego.v * 0.8; return when(S, E, gapTo(S, a) - h, R, R / E.vary, () => !clash(S, a.s, a.x - a.l / 2, u, to)); };
export function shown(S, E, a) {
  const see = inSight(S, a); E.t0go ??= S.t; if (!see) E.t1see = undefined; else E.t1see ??= S.t; // for a quarter of a second: at 100 m the first pixels beside a lorry are nothing anybody notices
  if (see && (E.t1see === E.t0go || S.t - E.t1see > 0.25)) live(S, E, a); else if (near(S, a)) { a.u = 0; a.scared = true; a.go = S.t + 2; cancel(S); }
}
// About to step out in front of the player from behind a car in the next lane, unseen until then, and too near to stop for: whoever walks looks first and stays there.
const near = (S, a) => a.x < S.ego.x + 2.7 && gapTo(S, a) < halt(S.ego.v, S.mu * 0.95);
export const tooLate = (S, a) => near(S, a) && !inSight(S, a);
// Everybody else brakes for someone on the way into their lane, not only for who is in it already.
export function heed(S) {
  const l = S.actors.filter((a) => (a.role === 'crosser' || (a.role === 'rider' && a.script)) && a.solid && !a.hidden && Math.abs(Math.sin(a.h)) > 0.5 && a.kind !== 'door');
  for (const b of S.actors) { if (b.role !== 'traffic' || (b.script && !b.heed) || (b.force !== undefined && !b.heed)) continue; let need = 0;
    if (l.length && b.u > 0.3 && !lane(S, b)) for (const a of l) { const d = (a.s - b.s) * dirOf(b) - b.l / 2 - a.w / 2; if (d < 0.5 || d > 70) continue; const dx = (b.x - a.x) * Math.sign(Math.sin(a.h)), r = b.w / 2 + Math.max(0.6, a.l / 2 + 0.3); if (dx < -r || dx > (a.u > 0.3 ? Math.max(4.6, r) : r)) continue; need = Math.max(need, (b.u * b.u) / (2 * Math.max(d - 3.2, 0.4))); }
    if (need > 1.6) { b.heed = 1; b.force = -Math.min(7, need * 1.15); } else if (b.heed) { b.heed = 0; b.force = undefined; } }
}
