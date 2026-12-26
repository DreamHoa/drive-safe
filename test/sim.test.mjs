import { EVENTS, ENVS, LOOKS, LEVELS, createDrive, step, leader, overlap, KMH, thrust, drag, G } from '../site/js/sim.js';
const LV = process.argv[3] || 'max'; let bad = 0; const check = (ok, m) => { if (!ok) { bad++; console.log('FAIL', m); } };
const blank = (look = 'day', v = 0) => { const S = createDrive({ env: 'hwy', look, seed: 3 }); S.actors = []; S.frozen = 1; S.next = 1e9; S.ego.v = v; return S; };
{ // straight-line performance
  const S = blank(); let t100, t180; while (S.t < 90) { step(S, { thr: 1, brk: 0, steer: 0 }, 1 / 120); if (!t100 && S.ego.v >= 100 * KMH) t100 = S.t; if (!t180 && S.ego.v >= 179.9 * KMH) { t180 = S.t; break; } }
  console.log('0-100', t100?.toFixed(1), 's  0-180', t180?.toFixed(1), 's'); check(t100 > 6 && t100 < 11 && t180, 'acceleration');
  for (let i = 0; i < 1200; i++) step(S, { thr: 1, brk: 0, steer: 0 }, 1 / 120); check(Math.abs(S.ego.v * 3.6 - 180) < 0.1, 'top speed');
  for (const [look, v] of [['day', 100], ['day', 120], ['day', 180], ['rain', 120]]) { const B = blank(look, v * KMH), d0 = B.dist; while (B.ego.v > 0) step(B, { thr: 0, brk: 1, steer: 0 }, 1 / 120); console.log(look, v + '->0', (B.dist - d0).toFixed(1), 'm'); }
  for (const v of [50, 120, 180]) { const B = blank('day', v * KMH); let t = 0, first = 0; while (Math.abs(B.ego.x) < 3 && t < 9) { step(B, { thr: 0, brk: 0, steer: -1 * (B.ego.x > -1.5 ? 1 : 0) }, 1 / 120); t += 1 / 120; if (!first && B.ego.x < -0.1) first = t; } console.log('lane change at', v, t.toFixed(2), 's; first 10 cm after', first.toFixed(2)); }
}
// long free drives with a scripted driver: follows at `head` seconds, brakes r seconds after a hazard shows
function run(env, look, level, seed, o) {
  const S = createDrive({ env, look, level, seed, only: o.only }); let clash = 0, pop = 0, seen = new Set(S.actors.map((a) => a.id)), lane = 0, steps = 0;
  while (S.t < o.time && S.state !== 'done') {
    const f = leader(S), e = S.ego; let inp = { thr: e.v < o.v * KMH ? 1 : 0, brk: 0, steer: 0 };
    if (f) { const safe = f.gap - (Math.max(0, f.rel) ** 2) / (2 * S.mu * G * 0.55); if (safe < e.v * o.head + 1.5) inp = { thr: 0, brk: safe < e.v * o.head * 0.6 + 1 ? (f.gap < 6 || safe < 1 ? 0.7 : 0.25) : 0, steer: 0 }; }
    const E = S.ev; if (E && E.onset !== null) { const on = S.t - E.onset >= o.r; inp = on ? { thr: 0, brk: 1, steer: 0 } : { thr: 0, brk: 0, steer: 0 }; if (on && o.steer && ['wrong_way', 'overtaker'].includes(E.id)) inp.steer = E.id === 'overtaker' ? (e.x < 1.5 ? 1 : 0) : e.x < 3.3 ? 1 : 0; S.set = on ? null : S.set ?? e.v; } else S.set = null;
    if (e.v < 1 && f && (f.gap < 14) && f.a.role !== 'traffic') { S.stuck = (S.stuck || 0) + 1 / 60; if (S.stuck > 4) { S.actors = S.actors.filter((a) => a !== f.a); S.stuck = 0; } }
    if (!E && Math.abs(e.x - lane) > 0.4) inp.steer = Math.sign(lane - e.x) * 0.5;
    step(S, inp, 1 / 60); steps++;
    if (steps % 12 === 0) { const c = (a) => { const h = a.h, C = Math.cos(h), N = Math.sin(h); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [a.s + (i * a.l * C - j * a.w * N) / 2.1, a.x + (i * a.l * N + j * a.w * C) / 2.1]); }; const v = S.actors.filter((a) => a.role === 'traffic'); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(v[i].s - v[j].s) < 12 && Math.abs(v[i].x - v[j].x) < 3 && overlap(c(v[i]), c(v[j]))) clash++; }
    for (const a of S.actors) if (!seen.has(a.id)) { seen.add(a.id); if (a.role === 'traffic' && a.s - e.s > 0 && a.s - e.s < 200) pop++; }
  }
  return { S, clash, pop, steps };
}
const part0 = process.argv[2]; console.log('\nfree drives, 3 min each, driver follows at 0.9 s and brakes after 0.7 s');
for (const env of Object.keys(ENVS).filter((_, i) => part0 === undefined || i % 2 === +part0)) for (const [look, v] of [['day', { hwy: 135, city: 60, rural: 75 }[env]], ['rain', { hwy: 105, city: 45, rural: 60 }[env]], ['night', { hwy: 115, city: 50, rural: 60 }[env]]]) {
  let ev = {}, n = 0, crash = 0, clash = 0, steps = 0, pop = 0, km = 0, hd = [], sec = 0; for (let k = 0; k < 4; k++) { const R = run(env, look, LV, k * 91 + 7, { time: 180, v, head: 0.9, r: 0.7, steer: 1 }); clash += R.clash; steps += R.steps; pop += R.pop; km += R.S.dist / 1000; sec += R.S.t; for (const d of R.S.done) { n++; ev[d.id] = (ev[d.id] || 0) + 1; if (d.how === 'crash') crash++; if (d.id === 'lead_brake') hd.push(d.gap0 / d.v0); } }
  console.log(env, look, `avg ${(km / sec * 3600).toFixed(0)} km/h, ${n} events in ${(sec / 60).toFixed(1)} min, ${crash} crashes, overlap frames ${(clash / steps * 1200).toFixed(1)}%, pop-ins ${pop}`, JSON.stringify(ev)); check(n / (sec / 60) > 1.7, env + look + ' too few events'); check(clash / steps * 12 < 0.004, env + look + ' cars overlap ' + clash);
}
console.log('\nper event: started / crash% with reaction 0.4 0.7 1.0 1.5 none (hard)');
const part = process.argv[2]; for (const d of EVENTS.filter((_, i) => part === undefined || i % 2 === +part)) { const env = d.env[0], v = { hwy: 125, city: 55, rural: 70 }[env], look = d.looks ? d.looks[0] : 'day', cols = []; let n0 = 0; for (const r of [0.4, 0.7, 1, 1.5, 99]) { let c = 0, n = 0; for (let k = 0; k < 6; k++) { const { S } = run(env, look, LV, k * 37 + 5, { time: 100, v: look === 'fog' ? 75 : v, head: 0.8, r, only: d.id, steer: r < 90 }); const f = S.done.find((q) => q.id === d.id); if (f) { n++; if (f.how === 'crash') c++; } } cols.push(n ? String(Math.round((c / n) * 100)).padStart(4) : '   -'); n0 = Math.max(n0, n); } console.log(d.id.padEnd(14), n0 + '/6', cols.join('')); check(n0 >= 2, d.id + ' rarely starts'); if (d.id === 'wrong_way') continue; // depends on looking for a free lane, which this driver does not do
 check(+cols[4] >= 45, d.id + ' harmless'); check(+cols[0] <= (LV === 'hell' ? 60 : 34), d.id + ' unavoidable at 0.4 s'); }
console.log(bad ? bad + ' failures' : 'ALL OK'); process.exit(bad ? 1 : 0);
