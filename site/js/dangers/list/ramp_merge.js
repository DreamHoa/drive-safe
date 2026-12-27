// 匝道车辆强行汇入
import { laneOf, leader, add, byID, gapTo, shift, laneFree } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { rnd, pick, clamp } from '../../sim/random.js';
import { SIZE, CARS } from '../../sim/rules.js';
import { live, cancel } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { last, way, scripted, plain, steady, berth } from '../kit/scene.js';

export const ramp_merge = {
  id: 'ramp_merge', sit: 1, env: ['hwy'], name: '匝道车辆强行汇入',
  tip: '看到右侧有加速车道，就提前看有没有车要进来。它打灯加速，就松一点油门让它进，或者确认左边没车后提前让出右侧车道。',
  arm(S, E) {
    const e = S.ego, x = laneOf(S, e.x); if (e.v < 17 || x < -1 || Math.abs(e.x - x) > 0.8) return false; const f = leader(S); if (x > 1 && f && f.gap < 45) return false;
    if (S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false; E.x = x; E.fake = rnd(S) < 0.17 && !S.tries.ramp_merge;
    if (!x) { const r = S.actors.filter((a) => plain(a) && a.x > 3 && a.s > e.s + 30 + Math.max(0, e.v - a.u) * 7 && a.s < e.s + 215 && a.u < e.v + 2).sort((p, q) => q.s - p.s)[0]; if (!r) return false; scripted(r); E.b = r.id; r.force = 0; } // squeezed out into the player's lane
    S.actors = S.actors.filter((a) => !(plain(a) && a.x > 3 && a.id !== E.b && a.s > e.s + (x ? 45 : 175))); S.hold = { x: last(S) }; const big = rnd(S) < 0.6;
    E.p = put(S, 'slip', way(S).shoulder - 0.25, e.s + 215 + SIZE.slip[0] / 2, {}).id; put(S, 'sign', way(S).maxX + 0.6, e.s + 190, { sign: 'merge' }); E.c = add(S, { kind: big ? 'truck' : pick(S, CARS), x: way(S).shoulder - 0.25, lane: 99, s: e.s + 240, u: 11, v0: big ? 23 : 27, big, T: 1.2, role: 'traffic', script: 1, force: 0.6, think: 9 }).id;
  },
  tick(S, E, tt) {
    const c = byID(S, E.c), p = byID(S, E.p), r = E.b ? byID(S, E.b) : null, e = S.ego; if (!c || !p || (E.b && !r)) { if (c) { c.role = 'shoulder'; c.a = -2; } return cancel(S); } if (!E.t2 && !E.x) steady(S); if (E.t2) { if (tt - E.t2 > 4 && c.script) Object.assign(c, free, { think: 6 }); return; }
    const T = r || { s: e.s, l: EGO.l, u: e.v }, cl = Math.max(0, T.u - c.u), want = r ? 9 + cl * 1.5 : berth(S, c) + 5, end = p.s + 105, tp = Math.max(0.5, (end - 45 - want - T.s) / Math.max(T.u, 5)), need = clamp((end - 45 - c.s) / tp, 11, 24); // speeds up towards the end of the slip road
    if (!E.t1) c.force = clamp((need - c.u) * 0.7, -1.2, c.big ? 1 : 1.8); if (r) r.force = clamp((clamp(e.v - 4, 17, 27) - r.u) * 0.5 + (gapTo(S, r) < berth(S, r) + 8 ? 0.8 : -0.4), -1.5, 1);
    const g = c.s - c.l / 2 - (T.s + T.l / 2), y = laneOf(S, e.x); if (Math.abs(y - E.x) > 1) { leave(); return cancel(S); }
    if (!E.t1) { if (g < want + 6 + cl && c.s > p.s - 105) { if (g < want - 9 || g < 2) { c.force = -4; if (g < -c.l - 3 || c.u < 6) { leave(); cancel(S); } return; } E.t1 = tt; c.ind = -1; } else if (c.s > end - 30) { E.t1 = tt; c.ind = -1; } return; }
    if (tt - E.t1 < 1.5) { c.force = 0.2; return; } if (E.fake) { c.ind = 0; leave(); return cancel(S); }
    if (r) { if (!E.t3) { E.t3 = tt; shift(c, last(S), 3); } if (tt - E.t3 < 0.6) { r.ind = -1; return; } if (gapTo(S, r) < berth(S, r, 1.5) || !laneFree(S, r, 0, 5, 0) && gapTo(S, r) < 4) { r.force = -4; Object.assign(c, free); later(S, r, [1.5, free]); return cancel(S); } shift(r, 0, 1.9); r.force = -0.5; later(S, r, [2.2, free]); E.b = undefined; E.t2 = tt; live(S, E, r); return; }
    E.t2 = tt; shift(c, last(S), 3); c.force = 0.4; later(S, c, [3.4, { ...free, think: 5 }]); live(S, E, c);
    function leave() { c.force = undefined; c.v0 = 9; c.role = 'shoulder'; c.a = -1.5; c.ind = -1; later(S, c, [8, { hidden: true, solid: false }]); if (r) later(S, r, [0, free]); }
  },
};
