// The whole simulation without graphics, in about a minute: node test/sim.test.mjs [part]
// Parts run side by side: regression (cars that once overlapped or got stuck), car (the player's car), behind (what braking does to whoever follows), blind and looked (changing lane without looking, and after),
// rush (fast cars from behind), traffic (long drives stay sane), kinds (every danger arms, shows and ends),
// country (traffic speeds in the Philippines), bends (the player's car and everybody else on every bend of every road),
// jeepney (in the Philippines they stop at the kerb, let people out, look and move off; others go round).
import { fork } from 'node:child_process';
import { EVENTS, ENVS, createDrive, step, leader, laneFree, laneOf, freeSide, me, latestBrake, overlap, gapBehind, easySpeed, KMH, EGO, WRAP } from '../site/js/drive/index.js';
import { add, rnd, shift, populate, FAR, stepActors } from '../site/js/sim/index.js';
import { MORE } from '../site/js/dangers/index.js';
import { cancel } from '../site/js/dangers/kit/live.js';
import { curve, bends, sight } from '../site/js/sim/road.js';
import { drive } from './driver.mjs';
const dt = 1 / 60; let bad = 0;
const check = (ok, name, val = '') => { if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${name}${val === '' ? '' : ': ' + val}`); };
const pct = (a, b) => `${a}/${b} (${Math.round((a / Math.max(b, 1)) * 100)}%)`;
const blank = (look, kmh, env = 'hwy', seed = 3) => { const S = createDrive({ env, look, seed }); S.actors = []; S.frozen = 1; S.next = 1e9; S.ego.v = kmh * KMH; S.ego.x = laneOf(S, 0); return S; };
const cruise = (S, v, on = {}) => step(S, { thr: S.ego.v < v ? Math.min(1, (v - S.ego.v) * 2 + 0.15) : 0, brk: 0, steer: 0, analog: true, ...on }, dt);
// steering of an ordinary driver towards x: about three seconds for a lane
const steer = (S, x) => Math.max(-1, Math.min(1, ((x - S.ego.x) * 0.9 - S.ego.v * Math.sin(S.ego.psi) * 1.5) * 0.22));

// changing lane in real traffic, no dangers about: without looking, and when the lane is free
const change = (look, n) => {
  let c = 0, k = 0, rear = 0, side = 0; for (let i = 0; k < n && i < n * 3; i++) {
    const S = createDrive({ env: 'hwy', look: 'day', seed: i * 41 + 9 }), V = (110 + (i % 5) * 5) * KMH, wait = 12 + (i % 7) * 2; S.next = 1e9; let x1 = 0, at = null;
    while (S.t < 45 && !S.hit) {
      const f = leader(S), slow = f && f.gap < S.ego.v * 1.2 + Math.max(0, f.rel) * 3; if (at === null && S.t > wait) { const o = [-3.75, 3.75], q = look ? o.find((x) => laneFree(S, me(S), x)) : o[i % 2]; if (q !== undefined) { x1 = q; at = S.t; k++; } }
      step(S, { thr: slow || S.ego.v > V ? 0 : 0.6, brk: slow ? Math.min(0.5, Math.max(0, f.rel) * 0.06 + (f.gap < S.ego.v * 0.7 ? 0.12 : 0)) : 0, steer: steer(S, x1), analog: true }, dt); if (at !== null && S.t > at + 5) break;
    }
    if (S.hit && at !== null) { c++; if (S.hit.rear) rear++; if (S.hit.lane) side++; }
  } return [c, k, rear, side];
};

const parts = {
  regression() {
    const S = blank('day', 100);
    const car = (s, x) => add(S, { s, x, lane: x, kind: 'sedan', u: 0, v0: 27, role: 'traffic', T: 1.3, think: 10 });
    const changing = car(S.ego.s + FAR.hwy, 0);
    shift(changing, -3.75, 2.4);
    let near = 1e9, next; // drive on until the next car turns up in that lane
    for (let i = 0; i < 60 && !next; i++) { S.ego.s += 5; populate(S, false); next = S.actors.find(a => a !== changing && a.x === 0 && a.s > S.ego.s); if (next) near = Math.abs(next.s - changing.s); }
    check(next && near > 10, 'a new car clears a vehicle still leaving its lane', near.toFixed(0) + ' m');

    S.actors = [];
    const stopped = car(S.ego.s + 35, 0);
    add(S, { s: stopped.s + stopped.l / 2 + 2.7, x: 0, kind: 'block', role: 'works' });
    shift(stopped, 3.75, 2.4);
    for (let i = 0; i < 300; i++) stepActors(S, dt);
    check(stopped.x > 3.6 && stopped.u > 1, 'a stopped car can merge around roadworks');

    { // called off before anybody saw it: everything that lay on the road goes, or the lane is blocked for good
      let n = 0, left = 0; for (let i = 1; i <= 4; i++) { const S = createDrive({ env: 'rural', seed: i * 5, only: 'debris' }); while (S.t < 30 && !S.ev) cruise(S, 60 * KMH); if (!S.ev) continue; n++; S.next = 1e9; cancel(S); S.next = 1e9; for (let k = 0; k < 120; k++) cruise(S, 60 * KMH); left += S.actors.filter((a) => a.role === 'debris' && a.solid && !a.hidden).length; }
      check(n > 0 && left === 0, 'debris called off leaves nothing behind', `${left} pieces left, ${n} drives`);
    }
  },

  car() {
    const S = blank('day', 0); let t = 0, t100, t180; while (t < 60 && !t180) { step(S, { thr: 1, brk: 0, steer: 0 }, dt); t += dt; if (!t100 && S.ego.v >= 100 * KMH) t100 = t; if (S.ego.v >= 179 * KMH) t180 = t; }
    check(t100 > 6.8 && t100 < 8.3, '0-100 km/h', t100?.toFixed(1) + ' s'); check(t180 < 35, '0-180 km/h', t180?.toFixed(1) + ' s'); check(S.ego.gear >= 4 && S.ego.rpm > 1500, 'gears change', `gear ${S.ego.gear}, ${S.ego.rpm.toFixed(0)} rpm`);
    const stop = (look, v, inp = {}) => { const B = blank(look, v), d = B.dist; let n = 0; while (B.ego.v > 0 && n++ < 1800) step(B, { thr: 0, brk: 1, steer: 0, hard: true, ...inp }, dt); return B.dist - d; };
    const dry = stop('day', 100), wet = stop('rain', 100), fast = stop('day', 180); check(dry > 39 && dry < 46, '100-0 dry', dry.toFixed(1) + ' m'); check(wet > 58 && wet < 72, '100-0 rain', wet.toFixed(1) + ' m'); check(fast > 125 && fast < 150, '180-0 dry', fast.toFixed(0) + ' m');
    { const B = blank('day', 100); for (let i = 0; i < 9; i++) step(B, { thr: 0, brk: 1, steer: 0 }, dt); check(B.ego.p < 0.45, 'a tap on the brake key is a light touch', B.ego.p.toFixed(2)); }
    for (const [v, look] of [[50, 'day'], [110, 'day'], [130, 'day'], [100, 'rain']]) { // keys: hold, let go, the car straightens
      let hold = 2, B, done; for (let h = 0.2; h < 2; h += 0.05) { B = blank(look, v); done = null; for (let q = 0; q < 480; q++) { cruise(B, v * KMH, { steer: q * dt < h ? -1 : 0, analog: false }); if (done === null && B.ego.x < -3.2) done = q * dt; } if (B.ego.x < -3.4) { hold = h; break; } }
      check(done > 1.6 && done < 4 && Math.abs(B.ego.psi) < 0.01 && !B.hit, `lane change ${v} km/h ${look}`, `${done?.toFixed(1)} s, key held ${hold.toFixed(2)} s, ends at ${B.ego.x.toFixed(1)} m`);
    }
    const slide = (look) => { const B = blank(look, 90); let m = 0, s = 0; for (let i = 0; i < 240 && !B.hit; i++) { step(B, { thr: 0, brk: 1, steer: i < 70 ? -1 : i < 150 ? 1 : 0, hard: true }, dt); m = Math.max(m, Math.abs(B.ego.beta)); s = Math.max(s, B.ego.skid); } return [m * 57.3, s, B]; }, w = slide('rain'), d = slide('day');
    check(w[0] > 3 && w[1] > 0.5 && w[0] > d[0], 'braking and swerving slides more in the wet', `${w[0].toFixed(0)}° wet, ${d[0].toFixed(0)}° dry`); check(Math.abs(w[2].ego.psi) < 0.6, 'the slide can be caught', `heading ${(w[2].ego.psi * 57.3).toFixed(0)}°`);
    { const B = blank('day', 90); let far = 0; for (let i = 0; i < 300; i++) { step(B, { thr: 0, brk: 0, steer: 0.35, analog: true }, dt); far = Math.max(far, B.ego.x); } check((B.hit?.kind === 'edge' || B.scrape > 0) && far < 9, 'the barrier stops the car', `${B.hit?.kind ?? 'scrape'}, x ${far.toFixed(1)}`); }
  },

  behind() {
    // one car follows at a steady distance, then the player brakes
    const run = (head, seed, brk, o = {}) => {
      const S = blank(o.look || 'day', 0, 'hwy', seed), v = (85 + rnd(S) * 40) * KMH, close = head < 0.5; S.ego.v = v; const a = add(S, { kind: 'sedan', x: 0, lane: 0, s: 0, u: v, v0: v + 4, T: head, close, role: 'traffic' }); a.s = S.ego.s - (EGO.l + a.l) / 2 - 2.2 - v * (close ? 0.42 : head);
      for (let i = 0; i < 240; i++) { a.think = 99; cruise(S, v); } const h = gapBehind(S, a) / a.u;
      for (let i = 0; i < 480 && !S.hit; i++) { a.think = 99; step(S, { thr: 0, brk, steer: 0, analog: true, hard: brk === 1 }, dt); }
      return { hit: !!S.hit?.rear, h, v: S.hit?.speed || 0 };
    };
    const many = (head, brk, o, n = 60) => { const r = Array.from({ length: n }, (_, i) => run(head, i * 17 + 1, brk, o)), k = r.filter((q) => q.hit).length; return [k, n, r.reduce((a, q) => a + q.h, 0) / n, r.reduce((a, q) => a + q.v, 0) / Math.max(1, k)]; };
    let r = many(0.4, 1); check(r[0] / r[1] > 0.6, `full brake with a car ${r[2].toFixed(1)} s behind: hit from behind`, `${pct(r[0], r[1])}, at ${(r[3] * 3.6).toFixed(0)} km/h`);
    r = many(1.7, 1); check(r[0] === 0, `full brake with a car ${r[2].toFixed(1)} s behind`, pct(r[0], r[1])); r = many(1.9, 1, { look: 'rain' }); check(r[0] / r[1] < 0.03, `the same in rain, ${r[2].toFixed(1)} s`, pct(r[0], r[1]));
    r = many(0.4, 0.35 / 0.95); check(r[0] / r[1] < 0.03, `gentle braking (0.35 g) with a car ${r[2].toFixed(1)} s behind`, pct(r[0], r[1]));
  },

  blind() {
    const r = change(false, 160); check(r[0] / r[1] > 0.3 && r[0] / r[1] < 0.6, 'blind lane change at 110-130 km/h: crash', `${pct(r[0], r[1])}, beside ${r[3]}, from behind ${r[2]}`);
  },
  looked() {
    const r = change(true, 160); check(r[0] / r[1] < 0.02, 'lane change after looking: crash', pct(r[0], r[1]));
  },

  rush() {
    // how often someone comes up at 150-180 km/h without any danger being staged, and that both answers are safe
    let t = 0, n = 0; const seen = new Set(); for (let i = 1; i <= 8; i++) drive({ env: 'hwy', seed: i * 7, speed: 108, head: 2, r: 1.2, looks: true, wander: 6, time: 90, each: (S) => { S.next = 1e9; t += dt; for (const a of S.actors) if (a.u > 145 * KMH && a.s < S.ego.s && gapBehind(S, a) < 120 && !seen.has(i + '-' + a.id)) { seen.add(i + '-' + a.id); n++; } } });
    check(n / (t / 60) >= 1.5, 'cars doing 145+ km/h coming up from behind', `${(n / (t / 60)).toFixed(1)} a minute`);
    const run = (seed, mode, look) => { // aside: over when the lane is free; hold: steady speed, both sides taken
      const S = createDrive({ env: 'hwy', look, seed, only: 'rush' }), V = (look === 'rain' ? 88 : 105) * KMH; let x = 0, n = 0;
      while (S.t < 70 && !S.hit && S.done.length === 0) {
        const E = S.ev, f = leader(S), a = E && S.actors.find((q) => q.id === E.a), on = E && E.onset !== null; if (on) n = 1;
        if (mode === 'hold' && on) for (const l of [-3.75, 3.75]) for (const ds of [-9, 7]) { const id = `${l}${ds}`; S.wall ??= {}; let w = S.actors.find((q) => q.id === S.wall[id]); if (!w && !S.actors.some((q) => Math.abs(q.x - l) < 2.2 && Math.abs(q.s - S.ego.s - ds) < 9)) { w = add(S, { kind: 'sedan', x: l, lane: l, s: S.ego.s + ds, u: S.ego.v, v0: S.ego.v, role: 'traffic', script: 1, force: 0 }); S.wall[id] = w.id; } if (w) w.u = S.ego.v; }
        if (mode === 'aside' && on && S.t - E.onset > 1.2 && a && Math.abs(a.x - x) < 1 && Math.abs(S.ego.x - x) < 0.3) { const y = freeSide(S, me(S), 6, 6); if (y !== undefined) x = y; }
        const slow = f && f.gap < S.ego.v * 1.5 + Math.max(0, f.rel) * 4; step(S, { thr: slow ? 0 : S.ego.v < V ? 0.5 : 0.1, brk: slow ? Math.min(0.45, Math.max(0, f.rel) * 0.05 + (f.gap < S.ego.v * 0.8 ? 0.1 : 0)) : 0, steer: steer(S, x), analog: true }, dt);
      } return { n, hit: !!S.hit };
    };
    for (const [mode, name] of [['aside', 'moving aside'], ['hold', 'holding a steady speed, no free lane']]) for (const look of ['day', 'rain']) { let c = 0, k = 0; for (let i = 0; i < 24; i++) { const r = run(i * 29 + 3, mode, look); k += r.n; if (r.hit) c++; } check(k >= 18 && c / k < 0.05, `150-180 km/h from behind, ${name}, ${look}: crash`, pct(c, k)); }
  },

  traffic() {
    const box = (a) => { const C = Math.cos(a.h), N = Math.sin(a.h); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [a.s + (i * a.l * C - j * a.w * N) / 2.1, a.x + (i * a.l * N + j * a.w * C) / 2.1]); };
    // One drive's average differs from the next by 12 km/h on the motorway, so five of them say little (74 or 89 by luck); 40 give 80.
    // Lowest averages: as before the bends, but 44 instead of 47 in the country, whose bends allow 63 instead of 68 km/h.
    for (const [env, speed, min, drives] of [['hwy', 116, 78, 14], ['city', 54, 35, 8], ['rural', 68, 44, 8]]) {
      let T = 0, D = 0, n = 0, fr = 0, clash = 0, nan = 0, pop = 0, worst = 0; for (let i = 1; i <= drives; i++) {
        const seen = new Set(), still = {}; let first = true, k = 0;
        const { S } = drive({ env, seed: i * 19 + 4, speed, head: 2, r: 1.1, looks: true, wander: 5, time: 170, each: (S) => {
          if (k++ % 15) return; const e = S.ego; if (![e.s, e.x, e.v, e.psi, e.rpm, ...S.actors.flatMap((a) => [a.s, a.x, a.u, a.h, a.a])].every(Number.isFinite)) nan++;
          const v = S.actors.filter((a) => a.role === 'traffic' && a.solid && !a.hidden); fr++; for (let p = 0; p < v.length; p++) for (let q = p + 1; q < v.length; q++) if (Math.abs(v[p].s - v[q].s) < 12 && Math.abs(v[p].x - v[q].x) < 3 && overlap(box(v[p]), box(v[q]))) clash++;
          for (const a of v) { if (a.u < 0.3) { still[a.id] ??= S.t; worst = Math.max(worst, S.t - still[a.id]); } else delete still[a.id]; if (!seen.has(a.id) && !first && a.s > e.s && a.s - e.s < 120 && sight(S, a.s - a.l / 2, a.x)) pop++; } for (const a of S.actors) seen.add(a.id); first = false;
        } }); T += S.t; D += S.dist; n += S.done.filter((d) => d.id).length;
      }
      check(nan === 0, `${env}: numbers stay finite`); check((D / T) * 3.6 > min, `${env}: average speed`, `${((D / T) * 3.6).toFixed(0)} km/h`); check(T / n > 10 && T / n < 25, `${env}: a danger every`, `${(T / n).toFixed(0)} s`); check(clash / fr < 0.01, `${env}: cars inside each other`, `${((clash / fr) * 100).toFixed(2)}% of the time`); check(worst < 45, `${env}: longest standstill of any car`, `${worst.toFixed(0)} s`); check(pop === 0, `${env}: cars appearing in plain view close ahead`, pop);
    }
    { const S = createDrive({ env: 'hwy', seed: 5 }); S.next = 1e9; const d = WRAP + 590 - S.ego.s; S.ego.s += d; for (const a of S.actors) a.s += d; let wrapped = false, jump = 0; while (S.t < 4) { const was = new Map(S.actors.map((a) => [a.id, a.s - S.ego.s])), s0 = S.ego.s; cruise(S, 100 * KMH); if (S.ego.s < s0) wrapped = true; for (const a of S.actors) if (was.has(a.id)) jump = Math.max(jump, Math.abs(a.s - S.ego.s - was.get(a.id))); } check(wrapped && jump < 2, 'the road wraps round unnoticed', `biggest jump ${jump.toFixed(2)} m`); }
    { let snap = null; drive({ env: 'hwy', seed: 12, speed: 105, head: 1.6, r: 9, looks: false, time: 60, only: 'debris', each: (S) => { if (!snap && S.ev && S.ev.onset !== null) snap = structuredClone(S); } }); const l = snap && latestBrake(snap, 5); check(snap && l !== null && l > 1 && l < 5, 'latest moment to brake', l === null ? 'none' : l?.toFixed(1) + ' s'); }
  },

  bends() {
    const go = (country, env, look, f, hands) => { // every bend by itself, entered at f times the comfortable speed; hands: keeps to the lane as people do, or does not steer at all
      const l = bends(env, country).filter((b) => env !== 'hwy' || f < 1.1), o = { n: 0, out: 0, max: 0, off: 0 }; for (const b of l) {
        const S = createDrive({ env, look, country, seed: 2 }), at = env === 'city' ? WRAP : 0, v = Math.min(Math.sqrt(2.2 * b.r) * (look === 'rain' ? 0.95 : 1) * f, 125 * KMH * f); S.actors = []; S.frozen = 1; S.ego.s = b.s - 25 - at; S.ego.v = v; let m = 0;
        while (S.ego.s < b.end + 5 - at && S.t < 40 && !S.hit) { S.next = 1e9; const w = steer(S, 0); step(S, { thr: S.ego.v < v - 0.3 ? 1 : 0, brk: 0, steer: hands && Math.abs(w) > 0.04 ? w : 0, analog: true }, dt); m = Math.max(m, Math.abs(S.ego.x)); }
        o.n++; o.max = Math.max(o.max, m); if (m > ENVS[env].width / 2 - EGO.w / 2 + 0.35 || S.hit) o.out++;
      } return o; };
    for (const country of ['cn', 'ph']) for (const env of ['hwy', 'city', 'rural']) {
      for (const look of ['day', 'rain']) { const a = go(country, env, look, 1, true); check(a.out <= a.n * 0.05, `${country} ${env} ${look}: every bend at normal speed`, `${pct(a.out, a.n)} out of lane, at most ${a.max.toFixed(1)} m off`); }
      if (env === 'hwy') continue; const h = go(country, env, 'day', 1, false); check(h.max > 0.5 && h.max < 2.5, `${country} ${env}: not steering drifts outwards slowly`, `${h.max.toFixed(1)} m at most`); const w = go(country, env, 'day', 1.6, true); check(w.out > w.n * 0.8, `${country} ${env}: 60% too fast runs wide`, pct(w.out, w.n));
    }
    { // cruise control and the other cars slow down by themselves
      let over = 0, n = 0, worst = 0, side = 0; for (const [country, env] of [['cn', 'rural'], ['ph', 'rural'], ['ph', 'city']]) drive({ env, country, seed: 9, speed: 60, head: 2, r: 1, looks: true, time: 150, each: (S) => { S.next = 1e9; for (const a of S.actors) if (a.role === 'traffic' && a.u > 3 && !a.lat) { n++; const g = a.u * a.u * Math.abs(curve(env, country, a.s)); worst = Math.max(worst, g); if (g > 3.6) over++; if (Math.abs(a.x - a.lane) > 0.7) side++; } } });
      check(over / n < 0.01, 'traffic slows down for bends', `${((over / n) * 100).toFixed(2)}% above 3.6 m/s², at most ${worst.toFixed(1)}`); check(side / n < 0.01, 'and stays in its lane', `${((side / n) * 100).toFixed(2)}%`);
      const S = createDrive({ env: 'rural', seed: 4 }); S.actors = []; S.frozen = 1; S.set = 80 * KMH; S.ego.v = Math.min(S.set, easySpeed(S, S.ego.s)); let g = 0, m = 0; while (S.t < 90 && !S.hit) { S.next = 1e9; const w = steer(S, 0); step(S, { thr: 0, brk: 0, steer: Math.abs(w) > 0.04 ? w : 0, analog: true }, dt); g = Math.max(g, S.ego.v ** 2 * Math.abs(curve('rural', 'cn', S.ego.s))); m = Math.max(m, Math.abs(S.ego.x)); } check(!S.hit && g < 3.2 && m < 1.6, 'cruise control takes bends at a sensible speed', `${g.toFixed(1)} m/s², ${m.toFixed(1)} m off`);
    }
  },

  country() { // the Philippines drive slower; coming back to China changes nothing
    const look = (country, env) => { const v = {}; let fast = 0, D = 0, T = 0, tri = 0, n = 0; for (let i = 1; i <= 3; i++) { const { S } = drive({ env, country, seed: i * 23 + 2, speed: { hwy: 95, city: 45, rural: 58 }[env], head: 2, r: 1.1, looks: true, wander: 5, time: 120, each: (S) => { S.next = 1e9; for (const a of S.actors) if (a.role === 'traffic') { (v[a.lane] ??= new Map()).set(i + '-' + a.id, a.v0 * 3.6); fast = Math.max(fast, a.u * 3.6); } } }); D += S.dist; T += S.t; } const mean = Object.fromEntries(Object.entries(v).map(([x, m]) => { const l = [...m.values()]; tri += l.filter((q) => q < 42).length; n += l.length; return [x, l.reduce((a, b) => a + b, 0) / l.length]; })); return { mean, fast, own: (D / T) * 3.6, slow: tri / n }; };
    const h = look('ph', 'hwy'), c = look('ph', 'city'), r = look('ph', 'rural'), k = Object.values(h.mean).map((q) => q.toFixed(0)).join('/');
    check(Object.values(h.mean).every((q) => q > 64 && q < 122) && h.fast < 153, 'ph expressway: lanes, fastest car', `${k}, ${h.fast.toFixed(0)} km/h`); check(Object.values(c.mean).every((q) => q > 24 && q < 47) && c.fast < 66, 'ph city', `${Object.values(c.mean).map((q) => q.toFixed(0)).join('/')}, ${c.fast.toFixed(0)} km/h`); check(Object.values(r.mean).every((q) => q > 40 && q < 64) && r.slow > 0.08, 'ph provincial road, share of slow vehicles', `${Object.values(r.mean).map((q) => q.toFixed(0)).join('/')} km/h, ${(r.slow * 100).toFixed(0)}%`); check(h.own > 65 && c.own > 22 && r.own > 35, 'ph: the player gets along', [h.own, c.own, r.own].map((q) => q.toFixed(0)).join('/') + ' km/h');
    const run = () => { const S = createDrive({ env: 'hwy', seed: 7 }); while (S.t < 40 && S.state !== 'done') cruise(S, 100 * KMH); return JSON.stringify([S.ego, S.actors.map((a) => [a.s, a.x, a.u])]); }, one = run(); createDrive({ env: 'city', country: 'ph', seed: 3 }); check(ENVS.hwy.limit === 100, 'ph limit in force'); check(run() === one && ENVS.hwy.limit === 120, 'China is the same before and after');
  },

  jeepney() {
    const box = (a, k = 2.05) => { const C = Math.cos(a.h + a.sway), N = Math.sin(a.h + a.sway); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [a.s + (i * a.l * C - j * a.w * N) / k, a.x + (i * a.l * N + j * a.w * C) / k]); };
    for (const [env, speed, least] of [['city', 32, 25], ['rural', 54, 2]]) {
      let T = 0, stops = 0, kerb = 0, out = 0, touch = 0, crash = 0, sharp = 0, longest = 0, far = 0; for (let i = 1; i <= 9; i++) {
        const known = new Set(), still = {}, { S } = drive({ env, country: 'ph', seed: i * 37 + 3, speed, head: 2, r: 1.1, looks: true, wander: 5, time: 170, each: (S) => {
          S.next = 1e9; const tick = Math.round(S.t * 60) % 6 === 0; for (const a of S.actors) { const K = a.kerb; if (!K) continue; const id = a.id + '/' + K.at; if (K.on === 1 && !known.has(id)) { known.add(id); stops++; if (Math.abs(K.x - K.lane) > 1) kerb++; far = Math.max(far, Math.abs(a.s - K.at)); }
            if (a.u < 0.3) longest = Math.max(longest, S.t - (still[a.id] ??= S.t)); else delete still[a.id]; if (!tick) continue; for (const b of S.actors) { if (b === a || !b.solid || b.hidden || Math.abs(a.s - b.s) > 10) continue; if (overlap(box(a), box(b))) touch++; if (K.out && b.a < -4 && Math.cos(b.h) * Math.cos(a.h) > 0 && (a.s - b.s) * Math.cos(a.h) > 0) sharp++; } }
          if (tick) out = Math.max(out, S.actors.filter((a) => a.foot !== undefined).length); } }); T += S.t; if (S.hit) crash++;
      }
      check(stops >= least && far < 1.7, `${env}: jeepneys stop`, `${stops} times in ${(T / 60).toFixed(0)} minutes, ${kerb} beside the lane`); check(out > 0 || env === 'rural', `${env}: people get out`); check(touch < stops * 0.5, `${env}: none of them touches anything`, `${touch} tenths of a second`); check(!crash && sharp < 5, `${env}: moving off makes nobody brake hard, the player never crashes`, `${sharp}, ${crash}`); check(longest < 40, `${env}: longest stop`, `${longest.toFixed(0)} s`);
    }
    let round = 0, bad = 0, wait = 0; for (let q = 0; q < 24; q++) { // one stands at the edge of the lane, a car comes up behind: with the other side clear, and with somebody coming
      const S = createDrive({ env: 'city', country: 'ph', seed: q * 7 + 1 }), busy = q % 2; S.actors = []; S.frozen = 1; S.next = 1e9; S.ego.v = 0; const s = S.ego.s + 90, j = add(S, { kind: 'jeepney', role: 'traffic', x: 0.45, lane: 0, s, v0: 9, T: 1.2, think: 0, big: true }); j.kerb = { at: s, x: 0.45, on: 1, till: S.t + 11, lane: 0, wait: 0, in: 1 };
      const b = add(S, { kind: ['sedan', 'suv', 'evsuv'][q % 3], role: 'traffic', x: 0, lane: 0, s: s - 35, u: 8, v0: 9, T: 1.2, think: 0, nerve: 1.5 }); if (busy) for (let i = 0; i < 4; i++) add(S, { kind: 'sedan', role: 'traffic', x: -3, lane: -3, h: Math.PI, s: s + 40 + i * 22, u: 5, v0: 5, T: 1.2 });
      let r = 0; while (S.t < 24) { step(S, { thr: 0, brk: 1, steer: 0 }, dt); if (b.round && S.t < 11) r = 1; if (S.actors.some((a) => a !== b && overlap(box(b, 2.02), box(a, 2.02)))) bad++; } if (busy) wait += 1 - r; else round += r;
    }
    check(round === 12 && !bad, 'the car behind goes round when the other side is clear', `${round}/12, touched something ${bad} times`); check(wait === 12, 'and waits when somebody is coming', `${wait}/12`);
  },

  kinds() { // each danger on its own, in every road it belongs to
    for (const d of EVENTS.filter((q) => !MORE.includes(q))) for (const env of d.env) {
      const SP = { hwy: 108, city: 50, rural: 62 }[env], look = d.looks ? 'night' : 'day'; let on = 0, end = 0, first = 0, t = 0, n = 0; for (let i = 1; i <= 3; i++) {
        let seen = false; const { S } = drive({ env, only: d.id, look, seed: i * 53 + 1, speed: SP * (look === 'night' ? 0.85 : 1), head: 2, r: 1.2, looks: true, wander: 6, time: 55, each: (S) => { if (!seen && S.ev && S.ev.onset !== null) { seen = true; first += S.t; } } }); if (seen) on++; else first += 55; if (S.done.some((q) => q.id === d.id)) end++; t += S.t; n += S.done.filter((q) => q.id).length;
      }
      check(on >= 2 && end >= on - 1, `${env} ${d.id}`, `seen in ${on}/3 drives, first after ${(first / 3).toFixed(0)} s, then every ${(t / Math.max(n, 1)).toFixed(0)} s`);
    }
  },
};
const part = process.argv[2];
if (part) { parts[part](); process.exit(bad ? 1 : 0); }
const t0 = Date.now(), all = await Promise.all(Object.keys(parts).map((p) => new Promise((ok) => { const c = fork(process.argv[1], [p], { silent: true }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', (code) => ok([p, code, o])); })));
for (const [p, , o] of all) console.log(`\n== ${p}\n${o.trim()}`); const f = all.filter((a) => a[1]).map((a) => a[0]);
console.log(`\n${f.length ? 'FAILED: ' + f.join(', ') : 'ALL OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(f.length ? 1 : 0);
