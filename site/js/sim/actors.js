// Moves everything on the road by one step.
import { laneOf, ahead, shift, dirOf } from './around.js';
import { think, drive } from './drivers.js';
import { G } from './ego.js';
import { clamp, rnd } from './random.js';
import { curve } from './road.js';
import { ENVS } from './rules.js';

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
      if (a.script && !S.ev && a.idle > 6 && !a.release) { a.script = 0; a.force = undefined; a.blind = undefined; a.hazard = false; } if (a.lat && (a.lat.j = (a.lat.j || 0) + dt) > 2.5 && a.lat.t < a.lat.d * 0.35) { a.lat = null; a.lane = laneOf(S, a.x); a.idle = 0; } } else a.idle = 0;
    if (a.closing) a.open = Math.max(0, a.open - dt * 2);
    if (a.role === 'traffic') { if (th) think(S, a); drive(S, a, dt); }
    else if (a.ghost) { const inner = a.x <= -2; if (a.u < 9 && !a.lat && !a.off1 && !(inner && a.s > S.ego.s && a.s - S.ego.s < 11 && S.ego.v < 3) && !S.actors.some((b) => !inner && b !== a && b.role === 'traffic' && a.s - b.s < 14 + b.u * 0.6 + (b.u * b.u) / 12 && b.s - a.s < 14 && b.x > a.x + 1) && !(!inner && S.ego.x > a.x + 1 && S.ego.s - a.s < 12 && a.s - S.ego.s < 25 + S.ego.v * 6)) { a.off1 = 1; if (inner) shift(a, ENVS[S.env].minX + a.w / 2 - 0.05, 3); else shift(a, 7.6, a.x > 2 ? 2.5 : 4); } const f = ahead(S, a, a.s, a.x, -1); a.a = (f && f.g - a.l / 2 < 5 + (a.u * a.u) / 8) || (a.off1 && !a.lat && a.x < -4.5) ? -7 : clamp(((Math.abs(S.ego.x - a.x) < 2.2 && a.s > S.ego.s && a.s - S.ego.s < 95 ? 3 : 7.5) - a.u) * 2, -4, 1.5); a.hazard = true; } // going the wrong way and has noticed: creeps on, stops for what is in front, gets onto the shoulder when it can, or close to the barrier from the innermost lane
    else if (a.role === 'shoulder' && (a.u > 0.5 || a.roll)) { const f = ahead(S, a, a.s, a.x, dirOf(a)); if (f && f.v < a.u && f.g - a.l / 2 < 3 + a.u * 1.6) { a.roll ??= a.u; a.a = -3; } else if (a.roll) { a.a = clamp(a.roll - a.u, 0, 1); if (a.u > a.roll - 0.1) { a.a = 0; a.roll = undefined; } } } // a tractor trundling along the edge does not run into who stands there
    else if (a.role === 'rider' && !a.script) { const f = ahead(S, a, a.s, a.x, 1); a.a = f && f.g - 0.9 < 4 + a.u && f.v < a.u ? -clamp((a.u - f.v) ** 2 / (2 * Math.max(f.g - 2, 0.15)), 3, 7) : a.u < 6 ? 0.8 : 0; }
    else if (a.foot !== undefined && (a.x - a.foot) * Math.sin(a.h) >= 0) { a.x = a.foot; a.foot = undefined; a.h = rnd(S) < 0.5 ? 0 : Math.PI; } // stepped off a jeepney, now walks on along the road
    if (a.slide) { a.vy -= G * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; a.vy = a.vy < -1.2 ? -a.vy * 0.32 : 0; a.u = Math.max(0, a.u - a.slide * dt); a.vx *= 1 - 0.9 * dt; } if (a.u > 0) { a.x += a.vx * dt; a.spin += a.u * dt * 0.5; } }
    a.u += a.a * dt; if (a.u < 0) { a.u = 0; a.a = 0; }
    a.h += a.yaw * dt; a.s += (a.u * Math.cos(a.h) * dt) / Math.max(0.3, 1 - curve(S.env, S.country, a.s) * a.x); if (!a.slide) a.x += a.u * Math.sin(a.h) * dt; a.sway = 0;
    if (a.lat) { const L = a.lat; if (a.u > 0.5 || a.role !== 'traffic') L.t += dt; const k = clamp(L.t / L.d, 0, 1); a.x = L.x0 + (L.x1 - L.x0) * k * k * k * (k * (6 * k - 15) + 10); const dx = ((L.x1 - L.x0) * 30 * k * k * (k - 1) * (k - 1)) / L.d; a.sway = Math.atan2(dx, Math.max(a.u, 3)) * (Math.cos(a.h) < 0 ? -1 : 1); if (k >= 1) { a.lat = null; if (!a.script) a.ind = 0; } }
    else if (a.wob || a.off) { const o = a.off + ((a.wob || 0) * Math.sin(S.t * 2.1 + a.id) - a.off) * Math.min(1, dt * 2.5); a.x += o - a.off; a.sway = (o - a.off) / dt / Math.max(a.u, 5); a.off = Math.abs(o) < 0.004 && !a.wob ? 0 : o; } // wandering in the lane
  }
}
