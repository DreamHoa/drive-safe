import { add, carKind, ENVS, range, rnd } from './traffic.js';
import { nearest, phase } from './signals.js';

// The two streams share a clearance interval with the main street. Don't
// dispatch a car into the side of someone still clearing the junction.
export function crossTraffic(S) {
  const c = nearest(S.ego.s), road = ENVS.city, ph = S.country === 'ph';
  const mid = road.mid, span = ph ? 7 : 15;
  const { t, side } = phase(S, c);
  if (side !== 'green' || t > 38 || S.t < (S.crossAfter ?? 0) || S.turn) return;
  if (S.actors.some(a => a.solid && a.role !== 'cross' && a.role !== 'parked' &&
      Math.abs(a.s - c) < (ph ? 4 : 8) + a.l / 2 + a.u * 0.6)) return;
  if (Math.abs(S.ego.s - c) < (ph ? 5 : 10)) return;
  S.crossAfter = S.t + range(S, 2.6, 3.3);
  const first = rnd(S) < 0.5 ? 1 : -1;
  for (const dir of [first, -first]) {
    if (dir !== first && rnd(S) < 0.38) continue;
    const kind = ph && rnd(S) < 0.4 ? (rnd(S) < 0.5 ? 'tricycle' : 'scooter') : carKind(S);
    const a = add(S, { kind, role: 'cross', lane: 99, pavement: 0,
      s: c - dir * (ph ? 1.58 : 2.15), x: mid - dir * (span + 5),
      u: range(S, 7.8, 9.6), h: dir * Math.PI / 2 });
    a.exitAt = mid + dir * 85;
  }
}
