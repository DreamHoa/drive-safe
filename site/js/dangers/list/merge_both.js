// 两辆车同时抢进一条车道
import { laneOf, chaser, laneFree, byID, shift } from '../../sim/around.js';
import { clamp, range, rnd } from '../../sim/random.js';
import { ENVS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { wide, press, wantLeader, coax, plain, scripted } from '../kit/scene.js';

export const merge_both = {
  id: 'merge_both', fits: wide, sit: 1, env: ['hwy', 'city'], stage(S) { // someone level with the player two lanes over, or close behind
    const e = S.ego, ls = ENVS[S.env].lanes, i = ls.indexOf(laneOf(S, e.x)); if (e.v < 8) return; for (const x of [ls[i - 2], ls[i + 2]]) if (x !== undefined) { const c = S.actors.filter((a) => plain(a) && !a.big && Math.abs(a.x - x) < 1 && Math.abs(a.s - e.s) < 90).sort((p, q) => Math.abs(p.s - e.s) - Math.abs(q.s - e.s))[0]; if (c) coax(S, c, e.v + clamp((e.s + 7 - c.s) * 0.25, -6, 7)); }
    press(S); wantLeader(S);
  }, name: '两辆车同时抢进一条车道',
  tip: '空出来的车道，别人也可能正在往里进。变道前看清隔一条车道的车和身后的车，打灯两三秒再动；对方也在靠过来，就先退回原车道。',
  arm(S, E) { // the player has just begun to move over
    const e = S.ego; if (e.v < 8) return false; const ls = ENVS[S.env].lanes, from = laneOf(S, e.x), vl = e.v * Math.sin(e.psi) + e.vy, d = Math.sign(vl), off = (e.x - from) * d; if (Math.abs(vl) < 0.3 || off < 0.08 || off > 0.95) return false;
    const i = ls.indexOf(from), to = ls[i + d], far = ls[i + 2 * d]; if (to === undefined) return false; const g = S.actors.filter((a) => plain(a) && (!a.big || S.env === 'hwy'));
    const A = far !== undefined && g.find((a) => { const ds = a.s - e.s; return Math.abs(a.x - far) < 0.6 && ds > (a.big ? -1 : -3) && ds < (a.big ? 24 : 20) && Math.abs(a.u - e.v) < 9; }); // from the lane beyond, about level
    const c = A ? null : chaser(S, from), B = c && !c.a.big && !c.a.script && !c.a.lat && c.gap > 3 && c.gap < 32 && c.rel > -4 ? c.a : null, o = A || B; if (!o || !laneFree(S, o, to, 4, 4) && !B) return false;
    scripted(o); o.ind = Math.sign(to - o.x); E.a = o.id; E.x = o.x; E.to = to; E.cue = range(S, 0.3, 0.6); E.fake = rnd(S) < 0.2 && !S.tries.merge_both; E.yield = range(S, 1.1, 2); if (B) { E.rear = 1; E.B = 1; }
  },
  tick(S, E, tt) {
    const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S);
    if (E.fake) { if (tt > 1.2) cancel(S); return; } if (E.onset === null) { if (tt > 0.1) live(S, E, a); return; }
    if (!E.t1) { if (tt < E.cue) return; E.t1 = tt; shift(a, E.to, range(S, 2.1, 2.8) * (a.big ? 1.35 : 1)); a.force = E.B ? 2 : 0; return; }
    const k = tt - E.t1; if (E.B && a.u > E.v0 + 6 && a.force > 0) a.force = 0;
    if (k > E.yield && !E.back && Math.abs(e.x - E.to) < 1.5 && Math.abs(a.s - e.s) < (E.B ? 14 : 6)) { E.back = tt; if (Math.abs(a.x - E.x) < 2.4) shift(a, E.x, 1.3); a.force = E.B ? -6 : -2; } // the other one notices at last
    if (k > (E.back ? E.back - E.t1 + 1.6 : 3) && a.script) { a.force = undefined; a.script = 0; a.ind = 0; }
  },
};
