// 前面被停车占住，对面正好来车
import { leader, add, dirOf, byID, gapTo } from '../../sim/around.js';
import { pick, range, clamp } from '../../sim/random.js';
import { seen, SIZE, CARS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { street, moveOn, way, midblock, emptied, roundIt, room, mine } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const meet = {
  id: 'meet', fits: street, clear: 1, env: ['city'], stage: moveOn, name: '前面被停车占住，对面正好来车',
  tip: '障碍在你这边，就该你等。离它一个半车身停下，留出绕行的角度，等对面的车全过完、看清后面没有第二辆，再慢慢绕。',
  arm(S, E) {
    const e = S.ego, R = way(S), f = leader(S), D = seen(S) + 14, s = e.s + D; if (e.v < 5.5 || midblock(s) < 34 || (f && f.gap < 60) || S.actors.some((a) => a.role === 'static' && a.s > e.s)) return false; emptied(S, 60); S.hold = { all: 1 };
    S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > s) && !(a.role === 'parked' && Math.abs(a.s - s) < 13)); const kind = pick(S, ['truck', SIZE.jeepney ? 'jeepney' : 'mpv', 'mpv']);
    E.b = add(S, { kind, x: R.edges[1] - 0.25, lane: 99, s, hazard: true, role: 'static', fx: 'lorry' }).id; const u = range(S, 7, 10); E.ids = [];
    for (let i = 0; i < 2; i++) E.ids.push(add(S, { kind: i ? pick(S, ['tricycle', 'scooter', ...CARS]) : pick(S, CARS), x: R.opp[0], lane: R.opp[0], s: s + 5 + u * (D / e.v) + i * range(S, 15, 24), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9 }).id); E.a = E.ids[0];
  },
  tick(S, E, tt) {
    const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s; if (d > 10 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 3) + 0.3, 1), 5, 11); roundIt(S, b);
    if (E.onset === null) { if (g < room(S, E, 1.2) && inSight(S, b)) { if (mine(S, b, 2.6)) live(S, E, b, c); else cancel(S); } return; } if (d > -8 && S.t - E.onset < 10.5) E.calm = Math.min(E.calm, 0.4);
  },
};
