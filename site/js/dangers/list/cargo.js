// 前方货车掉落货物
import { laneOf, gapTo, dirOf, byID, add } from '../../sim/around.js';
import { G } from '../../sim/ego.js';
import { range } from '../../sim/random.js';
import { wantTruck, onRoad, scripted } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const cargo = {
  id: 'cargo', patience: 14, sit: 1, env: ['hwy', 'rural'], name: '前方货车掉落货物',
  tip: '跟在装货的车后面，至少保持平时两倍的车距，能不跟就尽快超过去。遇到掉落物以直线重刹为主。',
  stage: (S) => wantTruck(S, true),
  arm(S, E) { if (!onRoad(S)) return false; const c = S.actors.find((a) => { const g = gapTo(S, a); return a.kind === 'flatbed' && dirOf(a) > 0 && a.role === 'traffic' && !a.script && Math.abs(a.x - S.ego.x) < 4.2 && g > 14 + S.ego.v * 0.6 + Math.max(0, S.ego.v - a.u) * 1.2 + (S.ego.v ** 2 / (2 * G)) * (1 / S.mu - 1.05) && g < Math.min(S.ego.v * 3.2, 95); }); if (!c) return false; E.a = scripted(c).id; E.to = laneOf(S, S.ego.x); c.wob = 0.28; E.cue = range(S, 0.8, 1.6); },
  tick(S, E, tt) {
    const t = byID(S, E.a); if (!t) return E.onset === null ? cancel(S) : undefined;
    if (E.onset === null) { if (tt < E.cue) return; t.wob = 0; E.t1 = tt; live(S, E); }
    const k = tt - E.t1; for (let i = 0; i < 4; i++) if (k > i * 0.2 && !E['b' + i]) { E['b' + i] = 1; const b = add(S, { kind: 'box', x: t.x + [0.1, -0.5, 0.5, -0.1][i] * (S.env === 'rural' ? 0.7 : 1), lane: 99, s: t.s - t.l / 2 - 0.5, y: 1.7, u: t.u - 1, slide: 5.5, spin: 1, role: 'debris', vx: (E.to - t.x) / 0.9 + (S.env === 'rural' ? [0, -0.5, 0.15, -0.1] : [0.1, -0.5, 0.5, 0.2])[i] }); E.haz.push(b.id); if (E.gap0 === null) E.gap0 = gapTo(S, b); }
    if (k > 3) t.script = 0;
  },
};
