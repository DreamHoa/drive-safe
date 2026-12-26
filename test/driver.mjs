// A scripted driver used by the tests. o: speed (km/h), head (s behind the car in front),
// r (reaction time, s), looks (checks mirrors and side lanes), wander (changes lane every so many seconds).
import { createDrive, step, leader, chaser, laneFree, laneOf, freeSide, me, byId, ENVS, KMH, G, gapTo, gapBehind } from '../site/js/sim.js';
export function drive(o) {
  const S = createDrive({ env: o.env, look: o.look || 'day', level: o.level || 'max', seed: o.seed, only: o.only || null, used: o.used || {}, side: 'R' }), dt = 1 / 60, M = { lane: laneOf(S, 0), moveT: 0, clash: 0, n: 0 };
  S.ego.v = Math.min(S.ego.v, o.speed * KMH);
  while (S.t < o.time && S.state !== 'done') {
    const e = S.ego, E = S.ev, f = leader(S), g = S.mu * G, V = o.speed * KMH; let need = 0, thr = e.v < V - 0.3 ? Math.min(1, (V - e.v) * 0.5) : 0, soft = 0;
    if (f && f.gap < 160) { // ordinary following
      const want = e.v * o.head + 3, close = Math.max(0, f.rel); if (f.gap < want + close * 2) thr = 0; if (f.gap < want * 0.8) soft = 0.8 + (want * 0.8 - f.gap) * 0.12;
      const n = close ** 2 / (2 * Math.max(f.gap - 3, 0.4)); if (n > 1.2 || f.gap < 5) soft = Math.max(soft, n * 1.2, f.gap < 4 && e.v > 0.5 ? 3 : 0);
    }
    const seen = E && E.onset !== null && S.t - E.onset >= o.r, blind = E && E.onset !== null && !seen; if (blind) { soft = Math.min(soft, 0.5); thr = 0; }
    if (seen) for (const id of E.haz) {
      const a = S.actors.find((q) => q.id === id); if (!a || a.hidden || E.rear) continue; const d = gapTo(S, a); if (d < -1) continue;
      const dx = a.x - e.x, vx = a.u * Math.sin(a.h), away = Math.abs(dx) > 2.1 && !(a.lat && Math.abs(a.lat.x1 - e.x) < 2) && (vx === 0 || Math.sign(vx) === Math.sign(dx)) && !a.scared; if (away) continue;
      const cl = e.v - a.u * Math.cos(a.h) * (a.a < -2 ? 0 : 1); if (cl > 0) need = Math.max(need, a.a < -2 ? (e.v ** 2) / (2 * Math.max(d - 2.5 + (a.u ** 2) / (2 * -a.a), 0.5)) : cl ** 2 / (2 * Math.max(d - 2.5, 0.5)));
    }
    if (seen && E.rear && o.looks && Math.abs(M.lane - e.x) < 0.5) { const a = S.actors.find((q) => q.id === E.a); if (a && Math.abs(a.x - e.x) < 1.9 && gapBehind(S, a) > 0) { const x = freeSide(S, me(S), 4, 4); if (x !== undefined) M.lane = x; } }
    const early = E && ['wrong_way', 'overtaker'].includes(E.id); if (seen && o.looks && (need > g * 0.8 || early) && Math.abs(M.lane - e.x) < 0.4) { if (E.id === 'overtaker') M.lane = 2; else { const x = freeSide(S, me(S), 6, 4); if (x !== undefined && S.t > M.moveT) { M.lane = x; M.moveT = S.t + 3; } } }
    if ((!E || E.onset === null) && S.t > M.moveT) { const ls = ENVS[o.env].lanes, i = ls.indexOf(laneOf(S, e.x)), slow = f && f.gap < e.v * o.head * 1.6 && f.a.u < V - 2; if (M.lane === 2) M.lane = 0; if (ls.length > 1 && o.wander && slow) { const x = o.looks ? [ls[i - 1], ls[i + 1]].find((q) => q !== undefined && laneFree(S, me(S), q, 12, 9)) : ls[i - 1] ?? ls[i + 1]; if (x !== undefined) { M.lane = x; M.n++; } M.moveT = S.t + o.wander; } }
    const brk = Math.min(1, Math.max(need > 1 ? need * 1.15 : 0, soft) / g), err = M.lane - e.x, urgent = E && E.onset !== null && seen, want = Math.max(-1, Math.min(1, (err * (urgent ? 1.6 : 0.9) - e.v * Math.sin(e.psi) * 1.5) * 0.22));
    step(S, { thr: brk ? 0 : thr, brk: brk > 0.02 ? brk : 0, steer: Math.abs(want) < 0.06 ? 0 : want, analog: true }, dt); if (o.each) o.each(S);
  }
  return { S, M };
}
