// 前车错过出口，急刹横切
import { laneOf, gapTo, byID, shift } from '../../sim/around.js';
import { clamp, rnd } from '../../sim/random.js';
import { SIZE } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { wantLeader, drop, last, scripted, way, plain, berth, slack, coax } from '../kit/scene.js';

export const missed_exit = {
  id: 'missed_exit', sit: 1, env: ['hwy'], stage: wantLeader, name: '前车错过出口，急刹横切',
  tip: '出口附近，忽快忽慢、反复点刹车的车可能在找路。不要跟太近，也不要停在它右边，给它留出一条车道的余地。',
  arm(S, E) {
    const e = S.ego, y = laneOf(S, e.x); if (e.v < 16) return false; const c = S.actors.filter((a) => plain(a) && !a.big && a.u > 17 && (a.x - y < 1 && a.x - y > -4.5) && gapTo(S, a) > berth(S, a) + 6 && gapTo(S, a) < 100 + Math.max(0, e.v - a.u) * 6 && (Math.abs(a.x - y) > 1 || slack(S, a) > 1.2)).sort((p, q) => p.s - q.s)[0]; if (!c || S.actors.some((a) => a.kind === 'slip' && a.s > e.s - 200)) return false;
    const s = Math.max(c.s + c.u * (6.5 + clamp((gapTo(S, c) - e.v * 1.9) / 4, 0, 6)), e.s + 215), P = s + 60 - c.u * 1.3, tq = (P - c.s) / c.u; if (S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && Math.abs(a.s + a.u * tq - P) < 18)) return false; // someone would be in its way when it gets there
    drop(S, last(S), 200); if (y < 3) S.hold = { x: last(S) }; scripted(c); E.c = c.id; E.fake = rnd(S) < 0.2 && !S.tries.missed_exit; c.force = 0; E.p = put(S, 'slip', way(S).shoulder - 0.25, s + SIZE.slip[0] / 2, { out: 1 }).id; put(S, 'sign', way(S).maxX + 0.7, s + 55, { sign: 'exit' }); put(S, 'sign', way(S).maxX + 0.7, s - 45, { sign: 'exit1' }); later(S, c, [45, free]);
  },
  tick(S, E, tt) {
    const c = byID(S, E.c), p = byID(S, E.p), e = S.ego; if (!c || !p) return cancel(S); if (E.onset !== null) return; const d = p.s - SIZE.slip[0] / 2 + 60 - c.s; // to the last point where it can still turn off
    for (const a of S.actors) if (plain(a) && a !== c && a.x > c.x + 1 && a.x < 6 && Math.abs(a.s - c.s) < 45) coax(S, a, a.s < c.s + 7 ? c.u - 6 : c.u + 4); // a gap opens on its right
    if (d > c.u * 3.6) { const keep = clamp((e.v - c.u) * 0.5 + (e.v * 1.7 + berth(S, c) - gapTo(S, c)) * 0.05, c.u < e.v - 5 ? 0 : -1.8, 1.2); c.force = keep + (d < c.u * 6 ? (tt % 1.7 < 0.6 ? -1.5 : 0.8) : 0); c.ind = d < c.u * 5 && tt % 3 > 1.4 ? 1 : 0; return; } // dawdles, so the player comes up behind
    if (d > c.u * 1.7) { c.ind = 0; c.force = 0.2; return; } // seems to have made up its mind to go on
    const y = laneOf(S, e.x), g = gapTo(S, c); if (g > e.v * 3.2) E.fake = true; const cross = Math.abs(c.x - y) < 1.5 || c.x < y; if ((E.fake || !cross || !clearRight() || g < berth(S, c, 1.7) + 3) && d > c.u * 0.9 && !E.fake) return; if (E.fake || !cross || g < berth(S, c, 1.7) + 3 || !clearRight()) { later(S, c, [0, free]); return cancel(S); }
    c.ind = 1; c.force = -5.2 * Math.min(1, S.mu + 0.15); shift(c, way(S).shoulder - 0.25, 1.1 + (way(S).shoulder - 0.25 - c.x) * 0.24); later(S, c, [1.5, { force: -2 }], [2.6, { role: 'shoulder', force: undefined, a: 0, ind: 1 }], [5, { ind: 0 }], [16, { hidden: true, solid: false }]); live(S, E, c);
    function clearRight() { return !S.actors.some((a) => a !== c && a.role === 'traffic' && a.x > c.x + 1 && a.x < 6 && a.s > c.s - 9 - Math.max(0, a.u - c.u + 4) * 1.6 && a.s < c.s + 18); }
  },
};
