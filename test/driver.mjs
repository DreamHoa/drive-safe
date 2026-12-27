// A scripted driver used by the tests. o: speed (km/h), head (s behind the car in front),
// r (reaction time, s), looks (checks mirrors and side lanes), wander (changes lane every so many seconds),
// straight (only ever brakes for a danger, never steers round it).
import { createDrive, step, leader, chaser, laneFree, laneOf, halfW, freeSide, me, easySpeed, byId, ENVS, KMH, G, gapTo, gapBehind } from '../site/js/drive/index.js';
export function drive(o) {
  const S = createDrive({ env: o.env, look: o.look || 'day', level: o.level || 'max', seed: o.seed, only: o.only || null, used: o.used || {}, side: 'R', country: o.country, at: o.at ?? null }), dt = 1 / 60, M = { lane: laneOf(S, 0), moveT: 0, clash: 0, n: 0 };
  const V0 = o.speed * KMH; let V = V0; const ls = ENVS[o.env].lanes, shoulder = o.env === 'rural' ? ENVS.rural.shoulder : undefined; S.ego.v = Math.min(S.ego.v, V);
  // looks over the shoulder: room in that lane now, and nobody arriving there within five seconds
  const letIn = (x) => S.ego.v < 4 && S.actors.some((a) => a.yield === 'ego' && Math.abs(a.x - x) < 1.9 && a.u < 7 && gapBehind(S, a) > 7) && !S.actors.some((a) => a.solid && !['walker', 'parked'].includes(a.role) && (Math.abs(a.x - x) < 1.9 || (a.lat && Math.abs(a.lat.x1 - x) < 1.9)) && gapBehind(S, a) < 7 && gapTo(S, a) < 4); // standing still, and someone has slowed down to let us in
  const clear = (x, front, back) => letIn(x) || laneFree(S, me(S), x, front, back) && !S.actors.some((a) => { if (!a.solid || a.role === 'walker' || a.role === 'parked' || Math.abs(a.x - x) > 1.9) return false; const u = a.u * Math.cos(a.h), b = a.s < S.ego.s, c = b ? u - S.ego.v : S.ego.v - u; return c > 0.5 && (b ? gapBehind(S, a) : gapTo(S, a)) / c < 5; });
  const side = (front, back) => { const i = ls.indexOf(laneOf(S, S.ego.x)); return [ls[i - 1], ls[i + 1]].find((x) => x !== undefined && clear(x, front, back)); };
  const turn = (x) => { if (x !== undefined && x !== M.lane) { M.lane = x; M.n++; M.moveT = S.t + 3; } };
  while (S.t < o.time && S.state !== 'done') {
    V = Math.min(V0, easySpeed(S, S.ego.s) * (o.bend ?? (o.looks ? 1 : 1.25))); // slows down for bends
    const e = S.ego, E = S.ev, on = E && E.onset !== null, seen = on && S.t - E.onset >= o.r, f1 = leader(S), unseen = f1 && E && !seen && (f1.a.role === 'traffic' ? (E.ids || []).includes(f1.a.id) : [E.a, E.b, ...E.haz].includes(f1.a.id)), f0 = unseen ? null : f1, // whatever lies or stands in the way counts only once it has been noticed
      out = f0 && ['static', 'works', 'debris'].includes(f0.a.role) && ls.length > 1 && ls.includes(M.lane) && f0.gap < 14 && (f0.gap > 4 || f0.a.kind === 'block') && e.v < 6 && Math.abs(M.lane - e.x) > 0.5, back = f0 && e.v < 3 && f0.gap > 4 && Math.abs(M.lane - e.x) > 0.5 && Math.abs(f0.a.x - M.lane) > (f0.a.w + 1.84) / 2 + 0.1, // stopped half in the way: back into the lane, past whoever stands beside it
      f = out || back ? null : f0, g = S.mu * G, settled = Math.abs(M.lane - e.x) < (ls.length < 2 && o.env === 'city' ? 0.8 : 0.5); let need = 0, thr = e.v < V - 0.3 ? Math.min(1, (V - e.v) * 0.5) : 0, soft = V < V0 && e.v > V + 0.4 ? Math.min(3.5, (e.v - V) * 1.3) : 0;
    if (out) thr = e.v < 3 ? 0.4 : 0; // stopped short of it: now pull out round it at walking pace
    if (f && f.gap < 160) { // ordinary following
      const stand = ls.length > 1 && ['static', 'works'].includes(f.a.role) ? 9 : 3, want = e.v * o.head + stand, close = Math.max(0, f.rel); if (f.gap < want + close * 2) thr = 0; if (f.gap < want * 0.8 && f.rel > -1.5) soft = 0.6 + (want * 0.8 - f.gap) * 0.1;
      const n = Math.max(close ** 2 / (2 * Math.max(f.gap - stand, 0.4)), f.a.a < -2 && close > 0 ? e.v ** 2 / (2 * Math.max(f.gap - 2.5 + f.a.u ** 2 / (2 * -f.a.a), 0.5)) - 2 : 0); // its brake lights count as well as its speed
      if (n > 1.2 || f.gap < 5) soft = Math.max(soft, n * 1.2, f.gap < 4 && e.v > 0.5 ? 3 : 0);
    }
    if (on && !seen) { if (!f || !['static', 'debris', 'works'].includes(f.a.role)) soft = Math.min(soft, 0.5); thr = 0; } // has not taken it in yet, but goes on braking for what already lay there
    let still = null;
    if (seen) for (const id of E.haz) {
      const a = S.actors.find((q) => q.id === id); if (!a || a.hidden || E.rear) continue; const d = gapTo(S, a); if (d < -1) continue;
      const dx = a.x - e.x, vx = a.u * Math.sin(a.h), away = Math.abs(dx) > Math.max(a.w / 2, a.u < 1 && a.l < 6 ? halfW(a) : 0) + 0.92 + 0.35 && !(a.lat && Math.abs(a.lat.x1 - e.x) < 2) && (Math.abs(vx) < 0.3 || Math.sign(vx) === Math.sign(dx)) && !a.scared; if (away) continue; if (d < 4 && a.u < 1) need = Math.max(need, 3); // stay put in front of it
      if (!still && a.u < 1 && ['static', 'debris', 'traffic'].includes(a.role)) still = a;
      const stop = shoulder && a.role === 'debris' ? 7 : ls.length > 1 && a.u < 0.5 && ['static', 'works'].includes(a.role) ? 8 : 2.5, // leaves room to pull out round it
        cl = e.v - a.u * Math.cos(a.h) * (a.a < -2 ? 0 : 1); if (cl > 0) need = Math.max(need, a.a < -2 ? (e.v ** 2) / (2 * Math.max(d - 2.5 + (a.u ** 2) / (2 * -a.a), 0.5)) : cl ** 2 / (2 * Math.max(d - stop, 0.5)));
    }
    for (const a of S.actors) if (a.role === 'crosser' && a.solid && !a.hidden && !(E && !seen && [E.a, E.b, E.p, ...E.haz].includes(a.id)) && Math.abs(a.x - e.x) < halfW(a) + 1.17 && gapTo(S, a) > -0.5 && gapTo(S, a) < 70 && !(e.v < 2 && gapTo(S, a) > (Math.abs(a.x - e.x) > halfW(a) + 0.95 ? 0.2 : 1.5) && Math.abs(M.lane - e.x) > 1 && Math.abs(a.x - M.lane) > halfW(a) + 1.17)) need = Math.max(need, gapTo(S, a) < 4 ? 3 : e.v ** 2 / (2 * (gapTo(S, a) - 2.5))); // anyone still standing in the way, unless a stopped car is about to pull out past them
    if (f && f.a.role !== 'traffic' && f.gap < 60) still ??= f.a;
    if (o.looks && ls.includes(M.lane) && M.lane !== laneOf(S, e.x) && Math.abs(e.x - laneOf(S, e.x)) < 0.9 && !clear(M.lane, 4, 3)) { M.lane = laneOf(S, e.x); M.moveT = S.t + 1; } // keeps looking until the car is really on its way over
    if (o.looks && settled && S.t > M.moveT && (!on || seen)) {
      if (seen && E.rear) { const a = S.actors.find((q) => q.id === E.a); if (a && Math.abs(a.x - e.x) < 1.9 && gapBehind(S, a) > 0) turn(side(4, 4)); } // let the fast one through
      else if (seen && E.id === 'overtaker') turn(2);
      else if (seen && E.id === 'wrong_way') turn(side(6, 4));
      else if (still && !o.straight && (need > g * 0.25 || e.v < 6)) { // something that will not move: round it, over the shoulder on a country road
        const mess = S.actors.filter((a) => a.solid && !a.hidden && a.u < 1 && ['static', 'debris'].includes(a.role) && a.s > e.s && a.s < still.s + 12); // everything lying there, not just the first piece
        if (shoulder && mess.some((a) => a.x + a.w / 2 > shoulder - 1.45)) { // no room on the right: out over the middle line, once nobody is coming
          if (e.v < 6 && gapTo(S, still) > 3 && !S.actors.some((a) => a.solid && !a.hidden && a !== still && a.x < still.x - 0.5 && a.x > -5 && a.s > e.s - 6 && a.s - e.s < 45 + a.u * 9 && a.role !== 'parked')) turn(Math.min(...mess.map((a) => a.x - a.w / 2)) - 1.37);
        } else if (shoulder) { if (e.v < 11 && !S.actors.some((a) => a.solid && !a.hidden && a.role !== 'walker' && Math.abs(a.x - shoulder) < 1.9 && a.s > e.s - 8 - a.u && a.s < e.s + 12) && gapTo(S, still) > Math.max(5, e.v * 2)) turn(shoulder); } else if (gapTo(S, still) > 2.5) turn(side(12, 5));
      } else if (seen && !o.straight && need > g * 0.8) turn(side(6, 4));
    }
    if (!on && S.t > M.moveT) { // ordinary driving: past slow cars when there is room, back off the shoulder afterwards
      const i = ls.indexOf(laneOf(S, e.x)), slow = f && f.gap < e.v * o.head * 1.6 && f.a.u < V - 2;
      if (!ls.includes(M.lane) && !S.actors.some((a) => a.solid && a.role !== 'walker' && a.s > e.s - (M.lane < 0 ? 12 : 6) && a.s < e.s + (M.lane < 0 ? 60 : 25) && Math.abs(a.x - ls[0]) < 1.9 && !(M.lane < 0 && a.role === 'traffic' && a.u > e.v + 1)) && (M.lane < 0 || laneFree(S, me(S), ls[0], 8, 12))) M.lane = laneOf(S, e.x);
      else if (ls.length > 1 && o.wander && slow) { const x = o.looks ? side(12, 9) : ls[i - 1] ?? ls[i + 1]; if (x !== undefined) { M.lane = x; M.n++; } M.moveT = S.t + o.wander; }
    }
    if (seen && !settled && Math.abs(M.lane - e.x) > 1 && E.id === 'wrong_way') need = Math.min(need, g * 0.4); // moving out of its way matters more than stopping
    if (still && M.lane === shoulder && !settled && gapTo(S, still) > e.v * 1.7) need = 0; // slow enough to steer past it
    if (!ls.includes(M.lane) && f && Math.abs(f.a.x - M.lane) > (f.a.w + 1.84) / 2 + 0.1 && (settled || f.a.role !== 'traffic' || f.a.u < 0.3 || f.gap > 3 + Math.max(0, f.rel) * 2)) { soft = Math.min(soft, 0); thr = e.v < (settled ? 9 : 2.5) ? 0.4 : 0; if (seen && f.a.u < 1) need = 0; } // creeping past it
    const brk = Math.min(1, Math.max(need > 1 ? need * 1.15 : 0, soft) / g), edge = ls.length < 2 && o.env === 'city' && M.lane === ls[0] && !S.actors.some((a) => a.role === 'rider' && a.x < e.x - 0.5 && a.s < e.s + 6 && a.s > e.s - 45) ? Math.min(9, ...S.actors.filter((a) => a.solid && !a.hidden && ['rider', 'traffic'].includes(a.role) && Math.cos(a.h) > 0 && a.x > 0.7 && a.u < e.v + 2 && a.s > e.s - 5 && a.s < e.s + 12 + e.v * 2.2).map((a) => a.x - halfW(a))) : 9, /* a narrow street: passes scooters and cars stopped at the edge with a bit of room, still on its own side */ err = Math.max(-0.7, Math.min(M.lane, edge - 1.27)) - (M.lane < -0.7 ? -0.7 - M.lane : 0) - e.x, urgent = on && seen, want = Math.max(-1, Math.min(1, (err * (urgent ? 1.6 : 0.9) - e.v * Math.sin(e.psi) * 1.5) * 0.22));
    step(S, { thr: brk ? 0 : thr, brk: brk > 0.02 ? brk : 0, steer: Math.abs(want) < 0.06 ? 0 : want, analog: true }, dt); if (o.each) o.each(S, M);
  }
  return { S, M };
}
