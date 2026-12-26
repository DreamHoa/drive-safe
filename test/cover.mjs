// Endless drive: does a long trip meet every kind of hazard, in both levels?
import { EVENTS, createDrive, step, leader, G } from '../site/js/sim.js';
const LOOK = ['day', 'rain', 'night', 'fog', 'dusk'];
for (const level of ['max', 'hell']) for (const env of ['hwy', 'city', 'rural']) {
  const used = {}, pool = EVENTS.filter((d) => d.env.includes(env)); let t = 0, crash = 0, n = 0, all = null, k = 0; while (t < 1500) { const S = createDrive({ env, level, look: LOOK[k % 5], seed: 17 * ++k + 3, used }); let lk = 0;
    while (S.state !== 'done' && S.t < 300 && t + S.t < 1500) { const f = leader(S), e = S.ego, V = { hwy: 36, city: 15, rural: 20 }[env], E = S.ev; let i = { thr: e.v < V ? 1 : 0, brk: 0, steer: 0 }; if (S.t > lk + 80) { lk = S.t; S.look = LOOK[(k + (S.t / 80 | 0)) % 5]; }
      if (f) { const s = f.gap - Math.max(0, f.rel) ** 2 / (2 * S.mu * G * 0.55); if (s < e.v * 0.75 + 1.5) i = { thr: 0, brk: s < e.v * 0.45 ? 0.6 : 0.1, steer: 0 }; } const lane = env === 'hwy' ? [0, 3.75, 0, -3.75][(S.t / 25 | 0) % 4] : 0; if (Math.abs(e.x - lane) > 0.35) i.steer = Math.sign(lane - e.x) * 0.45; if (E && E.onset !== null && S.t - E.onset > 0.45) i = { thr: 0, brk: 1, steer: 0 };
      if (e.v < 1 && f && f.gap < 14 && f.a.role !== 'traffic') { S.stuck = (S.stuck || 0) + 1 / 60; if (S.stuck > 4) { S.actors = S.actors.filter((a) => a !== f.a); S.stuck = 0; } } step(S, i, 1 / 60); if (!all && pool.every((d) => used[d.id])) all = t + S.t; }
    t += S.t; n += S.done.length; if (S.hit) crash++; }
  console.log(level, env, `all ${pool.length} kinds after`, all ? (all / 60).toFixed(1) + ' min' : 'NO: missing ' + pool.filter((d) => !used[d.id]).map((d) => d.id), `| one every ${(t / n).toFixed(0)} s, ${crash} crashes in 25 min |`, JSON.stringify(used));
}
