// More kinds of danger, same rules as events.js. Appended to EVENTS there.
// Positions are never kept in E (the road wraps round); things on the road are actors.
import { G, KMH, EGO } from './ego.js';
import { ENVS, LOOKS, CROSS, CARS, SIZE, add, byID, gapTo, gapBehind, shift, laneOf, dirOf, ahead, leader, chaser, laneFree, freeSide, me, past, rnd, range, pick, clamp } from './traffic.js';
import { live, cancel } from './events.js'; // circular: only use these inside functions

// Length and width in metres. What they look like is in props.js.
Object.assign(SIZE, {
  pothole: [1.6, 1.1], patch: [14, 2.9], water: [18, 3.3], mud: [46, 3], rock: [0.95, 0.9], rubble: [7, 4], cones: [120, 4], board: [3.4, 2.05], sign: [0.3, 0.9], smoke: [1, 1], rubber: [0.5, 0.35],
  tractor: [6.7, 2.0], bicycle: [1.75, 0.6], moto: [2.0, 0.72], ambulance: [5.5, 2.0], signal: [9, 12], slip: [290, 3.4], block: [1, 2.4],
});

// ---- small helpers, the first few as in events.js -----------------------
const room = (S, E, k = 1) => { const v = ENVS[S.env].limit * KMH; E.vary ??= range(S, 0.96, 1.35); return (v * 1.4 + (v * v) / (2 * 0.95 * G) + 3) * k * E.vary; };
const slack = (S, a, dec = 1) => { const b = S.mu * G * 0.96, v = Math.max(S.ego.v, 1); return (gapTo(S, a) + (a.u * a.u) / (2 * b * dec) - (v * v) / (2 * b)) / v; };
const scripted = (a) => { a.script = 1; a.plan = undefined; a.ind = 0; a.pace = 0; return a; };
const follow = (S, max, min = 0.9) => { const f = leader(S); if (!f || f.a.role !== 'traffic' || f.a.script || f.a.lat || S.ego.v < 7 || f.a.u < 6 || f.head > max) return null; return slack(S, f.a) > min || (f.rel < 2 && f.gap > 3) ? f : null; };
const drop = (S, x, from, to = 1e9) => { S.actors = S.actors.filter((a) => !(a.role === 'traffic' && !a.script && Math.abs(a.x - x) < 2 && a.s > S.ego.s + from && a.s < S.ego.s + to)); };
const mine = (S, a, k = 1.9) => Math.abs(S.ego.x - a.x) < k;
const plain = (a) => a.role === 'traffic' && !a.script && !a.lat && dirOf(a) > 0;
const near = { day: 1, overcast: 1, dusk: 0.9, rain: 0.8, night: 0.6, fog: 0.6 }; // how far off something flat on the road is noticed
// Gap a driver needs when a slower vehicle moves in ahead: time to react to the closing speed, slowing to its speed, a bit over.
const berth = (S, a, t = 2.3) => { const cl = Math.max(0, S.ego.v - a.u); return 3 + cl * t + (cl * cl) / (2 * S.mu * G * 0.75); };
const free = { script: 0, force: undefined, ind: 0, wob: 0 }; // hands a vehicle back to ordinary traffic
const put = (S, kind, x, s, o) => add(S, { kind, x, s, lane: 99, role: 'works', solid: false, ...o }); // scenery and road damage: stays until the road is recycled
const stopper = (S, x, s, o) => put(S, 'block', x, s, { solid: true, y: 2, ...o }); // other drivers stop here; the player cannot hit it
// Things a vehicle does later on, danger over or not: [seconds from now, values to set, [x, seconds] to move sideways]
const later = (S, a, ...l) => { a.todo = l.map(([t, set, to]) => ({ t: S.t + t, set, to })); };
const curve = (s) => -Math.sin(s / 445.634); // how sharply the open road bends at s (see roadBend in world.js): +1 = hardest to the right

// ---- things that work at any time ---------------------------------------
export function always(S, dt) {
  const e = S.ego;
  for (const a of S.actors) {
    if (a.todo) { while (a.todo.length && S.t >= a.todo[0].t) { const q = a.todo.shift(); if (q.set) Object.assign(a, q.set); if (q.to) shift(a, ...q.to); } if (!a.todo.length) a.todo = undefined; }
    if (a.fx) FX[a.fx](S, a, dt, e);
  }
}
function jolt(S, k) { S.bump = { t: S.t, k }; S.ego.a -= 5 * k; S.ego.ay += 6 * k; } // S.bump: thud and shake for sound and picture
const FX = {
  hole(S, a, dt, e) {
    for (const b of S.actors) { // others know it or see it late: they swerve round it or bounce through it
      if (b.role !== 'traffic' || b.hole === a.id || b.script || b.lat || Math.abs(b.x - a.x) > 1.7) continue; const d = (a.s - b.s) * dirOf(b) - b.l / 2;
      if (a.w > 0.7 && d > 0 && d < 4 + b.u * 0.55 && !b.big && (b.id * 7) % 10 < 7) { b.hole = a.id; const x = b.x, sd = Math.sign(b.x - a.x) || 1; b.script = 1; b.force = -2.2; shift(b, a.x + sd * 1.75 * (S.env === 'rural' ? 1 : 0.95), 0.75); later(S, b, [0.55, { force: undefined }], [1.1, null, [x, 1.3]], [2.5, free]); }
      else if (d < -1 && d > -4) { b.hole = a.id; b.hop = S.t; b.fx ??= 'hop'; }
    }
    const f = a.s - e.s; if (f > 1.6 || f < -1.8 || a.done) return; // front or rear axle over it, either wheel
    if (![1.2, -1.5].some((z) => Math.abs(f - z) < a.l / 2) || ![-0.78, 0.78].some((w) => Math.abs(e.x + w - a.x) < a.w / 2 + 0.06)) return;
    a.done = 1; const max = a.max || 17; if (e.v > max && a.w > 0.7) { S.bump = { t: S.t, k: 1.5 }; S.hit = { t: S.t, kind: 'pothole', id: a.id, v: e.v, speed: e.v * 0.5, side: false, rear: false, push: -5 }; return; }
    jolt(S, clamp(e.v / max, 0.15, 1) * Math.min(1, a.w)); e.v *= 0.97; e.r += (a.x > e.x ? 0.05 : -0.05) * Math.min(1, e.v / 12);
  },
  hop(S, a) { const k = S.t - a.hop; a.y = k < 0.7 ? Math.abs(Math.sin(k * 12)) * 0.09 * (1 - k / 0.7) : 0; if (k > 0.7) a.fx = undefined; },
  water(S, a, dt, e) { // too fast and the tyres float: hardly any steering or braking until the far side
    const on = Math.abs(a.s - e.s) < a.l / 2 && Math.abs(a.x - e.x) < a.w / 2 + 0.6;
    if (on) { a.in = 1; const k = clamp((e.v - 13) / 12, 0, 1); S.mu = LOOKS[S.look].mu * (1 - 0.8 * k); e.v = Math.max(0, e.v - (1.2 + 3.5 * k) * dt * Math.min(1, e.v / 10)); e.r += clamp(a.x - e.x, -0.5, 0.5) * 0.5 * k * dt; S.spray = S.t; }
    else if (a.in) { a.in = 0; S.mu = LOOKS[S.look].mu; }
  },
  cones(S, a, dt, e) { a.list.forEach((c, i) => { if (!a.down[i] && Math.abs(a.s + c[1] - e.s) < EGO.l / 2 + 0.2 && Math.abs(a.x + c[0] - e.x) < EGO.w / 2 + 0.2) { a.down[i] = [Math.sign(c[0] + a.x - e.x) || 1, e.v]; jolt(S, 0.25); S.scrape = 1; } }); },
  signal(S, a) { // amber, then red: whoever can still stop does
    const k = S.t - a.t0; a.st = k < 3 ? 1 : k < a.dur ? 2 : 0; if (a.st) for (const L of a.lines) {
      if (L.on) continue; const [x, d] = L.at, s = a.s - d * 14.1, c = S.actors.filter((b) => b.role === 'traffic' && Math.abs(b.x - x) < 1.6 && dirOf(b) === d && (s - b.s) * d > -b.l / 2 && (s - b.s) * d < 90).map((b) => ({ d: (s - b.s) * d - b.l / 2, u: b.u }));
      if (c.some((q) => q.d < 1.5 || (q.u * q.u) / (2 * q.d) > 4.4)) continue; L.on = 1; stopper(S, x, s + d * 0.5, { leave: a.t0 + a.dur + (x === 0 ? 0.6 : 1) });
    }
  },
  on(S, a) { const b = byID(S, a.on); if (!b) { a.hidden = true; return; } a.s = b.s + a.ds; a.x = b.x + a.dx; a.u = b.u; }, // rides along with another vehicle
  ride(S, a, dt) { // two-wheelers threading between the lanes; they give way late, and only to what is right in front of them
    const seen = past(S, 0.5), v0 = a.v0; let g = 1e9, v = 99; for (const b of [...S.actors, { s: S.ego.s, x: seen.x, l: EGO.l, w: EGO.w, u: S.ego.v, h: 0, solid: true }]) { if (b === a || !b.solid || b.hidden || b.y > 1.3 && b.kind !== 'block' || b.kind === 'block') continue; const d = b.s - a.s - (b.l + a.l) / 2; if (d < -a.l || d > g || b.s < a.s || Math.abs(b.x - a.x) > (b.w + a.w) / 2 + 0.02) continue; g = d; v = b.u * Math.cos(b.h); }
    const cl = a.u - v; a.a = g < 60 && cl > 0 && (cl * cl) / (2 * Math.max(g - 1, 0.3)) > 2 ? -Math.min(6.5, (cl * cl) / (2 * Math.max(g - 1, 0.3)) * 1.2) : g < 2 ? -3 : clamp((v0 - a.u) * 0.8, -2, 1.6); a.brake = a.a < -1;
    if (a.keep && Math.abs(a.s - S.ego.s) < 14) { const want = clamp(seen.x + a.keep * 1.52, a.lo, a.hi); a.x += clamp(want - a.x, -0.8 * dt, 0.8 * dt); }
  },
};

export const MORE = [
  // ---- open road
  {
    id: 'close_follow', sit: 1, env: ['hwy', 'rural'], follow: 1, name: '后车紧贴时，前车刹车',
    tip: '后面有车贴得很近，就松一点油门，把前面的车距拉大一倍。前车一减速就早刹、轻刹，给后车留出反应时间；有机会就变道让它先走。',
    arm(S, E) {
      const f = follow(S, 4, 1.2), e = S.ego; if (!f || e.v < 11) return false; let c = chaser(S); if (c && (c.a.big || c.a.script || c.a.lat || c.gap < 3)) return false; c = c && c.gap < 150 ? c.a : null;
      if (!c) { if (S.actors.some((a) => a.role === 'traffic' && Math.abs(a.x - e.x) < 2 && a.s < e.s && a.s > e.s - 170)) return false; const x = laneOf(S, e.x); c = add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - 140, u: e.v + 6, role: 'traffic', think: 9 }); }
      scripted(c); Object.assign(c, { close: true, T: 0.6, v0: Math.max(c.v0 || 0, e.v + 7), rt: range(S, 0.55, 0.8) }); E.b = c.id; E.wait = range(S, 2, 5); E.hard = range(S, 0.4, 0.62); E.to = range(S, 0.4, 0.65); E.fake = rnd(S) < 0.22;
    },
    tick(S, E, tt) {
      const c = byID(S, E.b); if (!c) return cancel(S);
      if (E.onset === null) {
        const g = gapBehind(S, c); if (g < -3 || Math.abs(laneOf(S, S.ego.x) - c.x) > 1.5) { c.v0 = c.u + 1; return cancel(S); }
        if (g < 6 + c.u * 0.5) E.t1 ??= tt; if (E.t1 === undefined || tt - E.t1 < E.wait) return; if (E.fake) return cancel(S);
        const f = follow(S, 3.8, 1.25); if (!f) { if (tt - E.t1 > 16) cancel(S); return; } E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; live(S, E, f.a);
      } else { const a = byID(S, E.a); if (a && a.script && a.u < E.v0 * E.to) { a.force = undefined; a.script = 0; } }
    },
  },
  {
    id: 'blind_spot', sit: 1, env: ['hwy', 'city'], follow: 1, name: '前车变慢，旁边盲区里正好有车',
    tip: '刚才还在后视镜里的车突然不见了，它多半就在你旁边。前车变慢时先松油门，变道前一定要转头看一眼侧后方。',
    arm(S, E) {
      const e = S.ego, f = follow(S, 4.2, 1.1); if (!f || e.v < 8) return false; const ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)), far = S.env === 'hwy' ? 170 : 110; if (Math.abs(e.x - ls[i]) > 0.7) return false;
      for (const x of rnd(S) < 0.5 ? [ls[i - 1], ls[i + 1]] : [ls[i + 1], ls[i - 1]]) {
        if (x === undefined || S.actors.some((a) => a.solid && a.role !== 'parked' && a.role !== 'walker' && Math.abs(a.x - x) < 1.9 && a.s > e.s - 1 && a.s < e.s + 45)) continue;
        const back = S.actors.filter((a) => plain(a) && Math.abs(a.x - x) < 1 && a.s <= e.s - 1).sort((p, q) => q.s - p.s)[0]; if (back && back.big && e.s - back.s < far) continue;
        const c = back && e.s - back.s < far ? back : add(S, { kind: pick(S, CARS), x, lane: x, s: e.s - far + 15, u: e.v + 5, role: 'traffic', T: 1, think: 9 }); scripted(c); c.v1 = c.v0 || e.v + 3; c.v0 = e.v + 5.5; c.pace = 99; E.b = c.id; E.fake = rnd(S) < 0.22; E.wait = range(S, 0.8, 2.2); E.hard = range(S, 0.28, 0.4); return;
      }
      return false;
    },
    tick(S, E, tt) {
      const c = byID(S, E.b), e = S.ego; if (!c) return cancel(S); const back = e.s - c.s, end = () => { c.pace = 0; c.v0 = c.v1; };
      if (E.onset === null) {
        if (Math.abs(c.x - e.x) > 4.9 || Math.abs(c.x - e.x) < 2.2) { end(); return cancel(S); } if (back > 1.2 && back < 7.5 && Math.abs(c.u - e.v) < 2) E.t1 ??= tt; if (E.t1 === undefined || tt - E.t1 < E.wait) return;
        if (E.fake || tt - E.t1 > 14) { end(); return cancel(S); } const f = follow(S, 4.2, 1.1); if (!f) return; E.a = scripted(f.a).id; f.a.force = -S.mu * G * E.hard; E.t2 = tt; live(S, E, f.a, c);
      } else {
        const a = byID(S, E.a), k = tt - E.t2; if (a && a.script && a.force < 0 && a.u < E.v0 * 0.55) a.force = 0; if (a && a.script && k > 5) { a.force = undefined; a.script = 0; }
        if (e.v < c.u - 1.5 || k > 6) end(); const dx = Math.abs(c.x - e.x); if (dx < 2.9 && back > -2 && !E.t3) E.t3 = tt; if (E.t3 && tt - E.t3 > 0.7) { c.horn = true; c.force = -5; if (tt - E.t3 > 2.2) { c.horn = false; c.force = undefined; c.script = 0; } } // hoots and brakes, a little late
      }
    },
  },
  {
    id: 'merge_both', sit: 1, env: ['hwy', 'city'], name: '两辆车同时抢进一条车道',
    tip: '空出来的车道，别人也可能正在往里进。变道前看清隔一条车道的车和身后的车，打灯两三秒再动；对方也在靠过来，就先退回原车道。',
    arm(S, E) { // the player has just begun to move over
      const e = S.ego; if (e.v < 8) return false; const ls = ENVS[S.env].lanes, from = laneOf(S, e.x), vl = e.v * Math.sin(e.psi) + e.vy, d = Math.sign(vl), off = (e.x - from) * d; if (Math.abs(vl) < 0.3 || off < 0.08 || off > 0.95) return false;
      const i = ls.indexOf(from), to = ls[i + d], far = ls[i + 2 * d]; if (to === undefined) return false; const g = S.actors.filter((a) => plain(a) && !a.big);
      const A = far !== undefined && g.find((a) => { const ds = a.s - e.s; return Math.abs(a.x - far) < 0.6 && ds > -0.5 && ds < 15 && Math.abs(a.u - e.v) < 7; }); // from the lane beyond, about level
      const c = A ? null : chaser(S, from), B = c && !c.a.big && !c.a.script && !c.a.lat && c.gap > 3 && c.gap < 24 && c.rel > -3 ? c.a : null, o = A || B; if (!o || !laneFree(S, o, to, 4, 4) && !B) return false;
      scripted(o); o.ind = Math.sign(to - o.x); E.a = o.id; E.x = o.x; E.to = to; E.cue = range(S, 0.3, 0.6); E.fake = rnd(S) < 0.2; E.yield = range(S, 1.1, 2); if (B) { E.rear = 1; E.B = 1; }
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S);
      if (E.fake) { if (tt > 1.2) cancel(S); return; } if (E.onset === null) { if (tt > 0.1) live(S, E, a); return; }
      if (!E.t1) { if (tt < E.cue) return; E.t1 = tt; shift(a, E.to, range(S, 2.1, 2.8)); a.force = E.B ? 2 : 0; return; }
      const k = tt - E.t1; if (E.B && a.u > E.v0 + 6 && a.force > 0) a.force = 0;
      if (k > E.yield && !E.back && Math.abs(e.x - E.to) < 1.5 && Math.abs(a.s - e.s) < (E.B ? 14 : 6)) { E.back = tt; if (Math.abs(a.x - E.x) < 2.4) shift(a, E.x, 1.3); a.force = E.B ? -6 : -2; } // the other one notices at last
      if (k > (E.back ? E.back - E.t1 + 1.6 : 3) && a.script) { a.force = undefined; a.script = 0; a.ind = 0; }
    },
  },
  {
    id: 'pothole_hwy', clear: 1, env: ['hwy'], name: '高速路面大坑',
    tip: '前车突然扭一下、颠一下，路上多半有坑。看到深色缺口先减速，旁边没车再小幅绕开；绕不开就把速度降下来，松开刹车直着压过去。',
    arm(S, E) { return holes(S, E, S.ego.s + 255, [[pick(S, [-0.62, 0.62]), 0, range(S, 1.0, 1.25), range(S, 1.5, 2.3)], [range(S, -1.2, 1.2), range(S, 5, 8), 0.45, 0.6]], 17); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null && gapTo(S, a) < Math.min(room(S, E), 125 * near[S.look])) { if (mine(S, a, 2.3)) live(S, E, a); else cancel(S); } },
  },
  {
    id: 'blowout', sit: 1, env: ['hwy'], name: '前面或旁边的车爆胎',
    tip: '车身开始晃、轮子冒烟，就离它远一点，不要和它并排。爆胎的车会突然偏向一侧，先松油门拉开距离，再看旁边。',
    arm(S, E) {
      const e = S.ego; if (e.v < 14) return false; const l = S.actors.filter((a) => { if (!plain(a) || a.x < -1 || a.u < 14 || Math.abs(a.x - e.x) > 4.4) return false; const g = gapTo(S, a), cl = Math.max(0, e.v - a.u); return g > berth(S, a) + cl * 1.5 + 4 && g < 45 + cl * 4 && (Math.abs(a.x - e.x) > 2 || slack(S, a) > 1.2); }).sort((p, q) => (q.big ? 1 : 0) - (p.big ? 1 : 0)); if (!l[0]) return false;
      const c = scripted(l[0]); c.force = 0; c.wob = 0.16; E.c = c.id; E.x = c.x; E.w = c.x > 1 ? -1 : 1; E.cue = range(S, 1.5, 2.8); E.fake = rnd(S) < 0.2; E.f = put(S, 'smoke', c.x, c.s, { fx: 'on', on: c.id, ds: -c.l / 2 + 1.1, dx: E.w * (c.w / 2 - 0.15), size: 0.45 }).id; later(S, c, [40, free]);
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), f = byID(S, E.f), e = S.ego; if (!c) return cancel(S); if (E.onset !== null || tt < E.cue) return; c.wob = 0;
      const same = Math.abs(c.x - e.x) < 2; if (E.fake || gapTo(S, c) < berth(S, c, 1.5) || (!same && Math.abs(c.x - e.x) > 4.8)) { if (f) f.leave = S.t + 1; Object.assign(c, { v0: 19, hazard: false }); later(S, c, [0, free]); return cancel(S); } // it was only a hot brake
      c.force = -(same ? 4.4 : 3) * Math.min(1, S.mu + 0.1); if (f) { f.size = 1.5; f.burst = 1; f.leave = S.t + 2.2; } const side = same ? E.w : Math.sign(e.x - c.x); shift(c, E.x + side * (same ? 0.75 : 1.25), 0.95);
      for (let i = 0; i < 6; i++) put(S, 'rubber', c.x + E.w * (c.w / 2), c.s - c.l / 2 + 1, { y: 0.5, u: c.u * range(S, 0.55, 0.9), slide: 7, spin: 0, vx: range(S, -3, 3), vy: range(S, 0.5, 3.2), size: range(S, 0.6, 1.4), role: 'debris', leave: S.t + 25 });
      if (E.x > 1) later(S, c, [1.5, { hazard: true }, [E.x + 0.1, 1.2]], [2.9, { force: -1.2 }, [7.45, 3.2]], [6.3, { role: 'shoulder', force: undefined, a: -3, brake: true }]); else later(S, c, [1.5, { hazard: true }, [E.x, 1.3]], [3.4, { ...free, v0: 13, big: true }]);
      live(S, E, c);
    },
  },
  {
    id: 'closure', env: ['hwy'], name: '前方封道，车辆都在并线',
    tip: '看到施工牌、锥桶或者前车成排往一边并，就尽早打灯并过去，不要开到最后一刻。并之前看清旁边和后面，进不去就先减速等空档。',
    arm(S, E) {
      const e = S.ego; if (e.v < 12) return false; const x = laneOf(S, e.x); if (Math.abs(e.x - x) > 0.8) return false; E.vary = range(S, 1, 1.3); const T0 = 430, c = [], d = x > 1 ? -1 : 1; E.x = x;
      S.actors = S.actors.filter((a) => !(a.role === 'traffic' && Math.abs(a.x - x) < 2 && a.s > e.s + T0 - 40)); S.hold = { x };
      if (x) { for (let i = 0; i < 9; i++) c.push([d * (-1.75 + (i / 8) * 3.45), i * 7]); for (let i = 1; i < 9; i++) c.push([d * 1.7, 56 + i * 9]); } // slanting across, then along the line
      else { for (let i = 0; i < 6; i++) for (const k of i ? [-1, 1] : [0]) c.push([k * i * 0.34, i * 7]); for (let i = 1; i < 6; i++) c.push([-1.7, 35 + i * 9], [1.7, 35 + i * 9]); }
      const s = e.s + T0, k = x ? 64 : 48; E.a = put(S, 'board', x, s + k, { solid: true, dir: x ? d : 2 }).id; E.k = put(S, 'cones', x, s, { list: c, down: {}, l: 140, fx: 'cones' }).id; E.b = stopper(S, x, s + (x ? 26 : 10)).id; if (x) put(S, 'truck', x, s + k + 24, { solid: true, hazard: true });
      put(S, 'sign', 8.2, s - 170, { sign: 'works' }); put(S, 'sign', 8.2, s - 70, { sign: 'lane', dir: x ? d : 2 });
    },
    tick(S, E, tt) {
      const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const g = gapTo(S, b);
      if (!(tt < (E.nx || 0))) { E.nx = tt + 0.5; for (const a of S.actors) { if (!plain(a) || a.plan !== undefined || Math.abs(a.x - E.x) > 1.5 || a.s > b.s || a.s < e.s - 40 || b.s - a.s > 210) continue; const l = ENVS.hwy.lanes, i = l.indexOf(E.x), to = [l[i - 1], l[i + 1]].filter((q) => q !== undefined).find((q) => laneFree(S, a, q, 8, 5)); if (to !== undefined && rnd(S) < 0.35) { a.plan = to; a.planT = S.t + range(S, 0.8, 1.8); a.ind = Math.sign(to - a.x); } } } // everyone ahead merges
      if (E.onset === null && g < Math.min(room(S, E, 1.5), S.look === 'fog' ? 110 : 230)) { if (mine(S, b)) live(S, E, b, byID(S, E.a)); else cancel(S); }
    },
  },
  {
    id: 'ramp_merge', sit: 1, env: ['hwy'], name: '匝道车辆强行汇入',
    tip: '看到右侧有加速车道，就提前看有没有车要进来。它打灯加速，就松一点油门让它进，或者确认左边没车后提前让出右侧车道。',
    arm(S, E) {
      const e = S.ego, x = laneOf(S, e.x); if (e.v < 17 || x < -1 || Math.abs(e.x - x) > 0.8) return false; const f = leader(S); if (x > 1 && f && f.gap < 45) return false;
      if (S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false; E.x = x; E.fake = rnd(S) < 0.2;
      if (!x) { const r = S.actors.filter((a) => plain(a) && !a.big && a.x > 3 && a.s > e.s + 8 && a.s < e.s + 170 && a.u < e.v + 1).sort((p, q) => q.s - p.s)[0]; if (!r) return false; scripted(r); E.b = r.id; r.force = 0; } // squeezed out into the player's lane
      S.actors = S.actors.filter((a) => !(plain(a) && a.x > 3 && a.id !== E.b && a.s > e.s + (x ? 45 : 175))); S.hold = { x: 3.75 }; const big = rnd(S) < 0.6;
      E.p = put(S, 'slip', 7.35, e.s + 215 + SIZE.slip[0] / 2, {}).id; put(S, 'sign', 9.6, e.s + 190, { sign: 'merge' }); E.c = add(S, { kind: big ? 'truck' : pick(S, CARS), x: 7.35, lane: 99, s: e.s + 240, u: 11, v0: big ? 23 : 27, big, T: 1.2, role: 'traffic', script: 1, force: 0.6, think: 9 }).id;
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), p = byID(S, E.p), r = E.b ? byID(S, E.b) : null, e = S.ego; if (!c || !p || (E.b && !r)) { if (c) { c.role = 'shoulder'; c.a = -2; } return cancel(S); } if (E.t2) { if (tt - E.t2 > 4 && c.script) Object.assign(c, free, { think: 6 }); return; }
      const T = r || { s: e.s, l: EGO.l, u: e.v }, cl = Math.max(0, T.u - c.u), want = r ? 9 + cl * 1.5 : berth(S, c) + 5, end = p.s + 105, tp = Math.max(0.5, (end - 45 - want - T.s) / Math.max(T.u, 5)), need = clamp((end - 45 - c.s) / tp, 11, 24); // speeds up towards the end of the slip road
      if (!E.t1) c.force = clamp((need - c.u) * 0.7, -1.2, c.big ? 1 : 1.8); if (r) r.force = clamp((clamp(e.v - 4, 17, 27) - r.u) * 0.5 + (gapTo(S, r) < berth(S, r) + 8 ? 0.8 : -0.4), -1.5, 1);
      const g = c.s - c.l / 2 - (T.s + T.l / 2), y = laneOf(S, e.x); if (Math.abs(y - E.x) > 1) { leave(); return cancel(S); }
      if (!E.t1) { if (g < want + 6 + cl && c.s > p.s - 105) { if (g < want - 9 || g < 2) { c.force = -4; if (g < -c.l - 3 || c.u < 6) { leave(); cancel(S); } return; } E.t1 = tt; c.ind = -1; } else if (c.s > end - 30) { E.t1 = tt; c.ind = -1; } return; }
      if (tt - E.t1 < 1.5) { c.force = 0.2; return; } if (E.fake) { c.ind = 0; leave(); return cancel(S); }
      if (r) { if (!E.t3) { E.t3 = tt; shift(c, 3.75, 3); } if (tt - E.t3 < 0.6) { r.ind = -1; return; } if (gapTo(S, r) < berth(S, r, 1.5) || !laneFree(S, r, 0, 5, 0) && gapTo(S, r) < 4) { r.force = -4; Object.assign(c, free); later(S, r, [1.5, free]); return cancel(S); } shift(r, 0, 1.9); r.force = -0.5; later(S, r, [2.2, free]); E.b = undefined; E.t2 = tt; live(S, E, r); return; }
      E.t2 = tt; shift(c, 3.75, 3); c.force = 0.4; later(S, c, [3.4, { ...free, think: 5 }]); live(S, E, c);
      function leave() { c.force = undefined; c.v0 = 9; c.role = 'shoulder'; c.a = -1.5; c.ind = -1; later(S, c, [8, { hidden: true, solid: false }]); if (r) later(S, r, [0, free]); }
    },
  },
  {
    id: 'missed_exit', sit: 1, env: ['hwy'], name: '前车错过出口，急刹横切',
    tip: '出口附近，忽快忽慢、反复点刹车的车可能在找路。不要跟太近，也不要停在它右边，给它留出一条车道的余地。',
    arm(S, E) {
      const e = S.ego, y = laneOf(S, e.x); if (e.v < 16) return false; const c = S.actors.filter((a) => plain(a) && !a.big && a.u > 17 && (a.x - y < 1 && a.x - y > -4.5) && gapTo(S, a) > berth(S, a) + 6 && gapTo(S, a) < 75 + Math.max(0, e.v - a.u) * 4 && (Math.abs(a.x - y) > 1 || slack(S, a) > 1.2)).sort((p, q) => p.s - q.s)[0]; if (!c || S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false;
      scripted(c); E.c = c.id; E.fake = rnd(S) < 0.2; c.force = 0; const s = Math.max(c.s + c.u * 6.5, e.s + 215); E.p = put(S, 'slip', 7.35, s + SIZE.slip[0] / 2, { out: 1 }).id; put(S, 'sign', 9.7, s + 55, { sign: 'exit' }); put(S, 'sign', 9.7, s - 45, { sign: 'exit1' }); later(S, c, [45, free]);
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), p = byID(S, E.p), e = S.ego; if (!c || !p) return cancel(S); if (E.onset !== null) return; const d = p.s - SIZE.slip[0] / 2 + 60 - c.s; // to the last point where it can still turn off
      if (d > c.u * 3.6) { c.force = d < c.u * 6 ? (tt % 1.7 < 0.6 ? -1.8 : 0.9) : 0; c.ind = d < c.u * 5 && tt % 3 > 1.4 ? 1 : 0; return; }
      if (d > c.u * 1.7) { c.ind = 0; c.force = 0.3; return; } // seems to have made up its mind to go on
      const y = laneOf(S, e.x), g = gapTo(S, c), cross = Math.abs(c.x - y) < 1.5 || c.x < y; if (E.fake || !cross || g < berth(S, c, 1.7) + 3 || S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && a.s > c.s - 14 - Math.max(0, a.u - c.u + 6) * 2 && a.s < c.s + 26)) { later(S, c, [0, free]); return cancel(S); }
      c.ind = 1; c.force = -5.2 * Math.min(1, S.mu + 0.15); shift(c, 7.35, 1.1 + (7.35 - c.x) * 0.24); later(S, c, [1.5, { force: -2 }], [2.6, { role: 'shoulder', force: undefined, a: 0, ind: 1 }], [5, { ind: 0 }], [16, { hidden: true, solid: false }]); live(S, E, c);
    },
  },
