import { add, carKind, ENVS, range, rnd } from './traffic.js';
import { nearest, phase } from './signals.js';

// Keep one waiting vehicle on each side. It arrives along the side street,
// brakes before the crossing, then pulls away after the all-red interval.
function arrive(S, c, dir) {
  const ph = S.country === 'ph', mid = ENVS.city.mid;
  const kind = ph && rnd(S) < 0.4 ? (rnd(S) < 0.5 ? 'tricycle' : 'scooter') : carKind(S);
  const a = add(S, { kind, role: 'cross', lane: 99, pavement: 0,
    s: c - dir * (ph ? 1.58 : 2.15), x: mid - dir * (ph ? 29 : 38),
    u: range(S, 6.2, 8.4), h: dir * Math.PI / 2 });
  a.waitSide = true;
  a.stopX = mid - dir * ((ph ? 7 : 15) + a.l / 2);
  a.exitAt = mid + dir * 85;
  a.cruise = range(S, 7.5, 9.2);
}

export function crossTraffic(S) {
  const c = nearest(S.ego.s), ph = S.country === 'ph';
  if (S.ego.s > c + 20) return;
  const { t, side } = phase(S, c);
  const clear = side === 'green' && !S.turn && Math.abs(S.ego.s - c) >= (ph ? 5 : 10) &&
    !S.actors.some(a => a.solid && a.role !== 'cross' && a.role !== 'parked' &&
      Math.abs(a.s - c) < (ph ? 4 : 8) + a.l / 2 + a.u * 0.6);
  for (const dir of [-1, 1]) {
    let queued = false;
    for (const a of S.actors) {
      if (a.role !== 'cross' || a.hidden || Math.abs(a.s - c) > 4 || Math.sign(a.h) !== dir) continue;
      const gap = (a.stopX - a.x) * dir;
      if (a.waitSide) {
        queued = true;
        // Only enter if there is time to get the rear clear before main green.
        const metres = gap + (ph ? 15 : 30) + a.l;
        const travel = metres / a.cruise + (a.cruise - a.u) ** 2 / (5 * a.cruise);
        if (clear && 45 - t > travel + a.rt) {
          a.startAt ??= S.t + (a.u < 1 ? a.rt : 0);
          if (S.t >= a.startAt) a.waitSide = false;
        } else a.startAt = undefined;
      }
      if (a.waitSide) {
        a.a = -Math.min(5, a.u ** 2 / (2 * Math.max(0.05, gap)));
        if (gap < 0.08) a.u = a.a = 0;
        a.brake = true;
      } else {
        if (gap > -14) queued = true;
        a.a = Math.min(2.5, (a.cruise - a.u) * 2); a.brake = false;
      }
    }
    if (!queued && !S.turn && !S.ev) arrive(S, c, dir);
  }
}
