// 公交车前突然有人冲出（鬼探头）
import { add, byID, gapTo } from '../../sim/around.js';
import { range } from '../../sim/random.js';
import { onRoad, nearest, way, fake, startle, room } from '../kit/basic.js';
import { tooLate } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { inSight } from '../kit/sight.js';

export const ped_bus = {
  id: 'ped_bus', patience: 14, fits: (R) => R.park && !R.park.zone, sit: 1, env: ['city'], name: '公交车前突然有人冲出（鬼探头）',
  tip: '经过停着的公交车或大车时，先降到 30 km/h 左右，脚放在刹车上，并尽量离它远一点。',
  arm(S, E) { if (!onRoad(S)) return false; const b = nearest(S, (a) => a.role === 'parked' && a.kind === 'bus' && a.s > S.ego.s + 60 && a.s < S.ego.s + 160); if (!b) return false; E.a = add(S, { kind: 'person', x: way(S).park.x + 0.8, lane: 99, s: b.s + b.l / 2 + 0.85, h: -Math.PI / 2, role: 'crosser' }).id; E.fake = fake(S, E, 0.3); E.u = range(S, 2, 3.2); for (let i = 0; i < 2; i++) add(S, { kind: 'person', x: way(S).walk[0] - 0.2 + i * 0.7, s: b.s - 2 + i * 1.7, u: 0, h: -1.6, role: 'walker', solid: false }); },
  tick(S, E) {
    const p = byID(S, E.a); if (!p) return cancel(S);
    if (!E.go) { if (gapTo(S, p) < room(S, E) + (S.ego.v * 1.75) / E.u) { E.go = 1; p.u = E.u; E.x = S.ego.x; } return; }
    if (E.onset === null && p.x < way(S).park.x - 0.97) { if (E.fake) { p.u = 0; p.scared = true; return cancel(S); } if (tooLate(S, p)) { p.u = 0; p.scared = true; return cancel(S); } if (inSight(S, p) || p.x < E.x + 0.8) live(S, E, p); } // peeks out: some look first and wait
    if (E.onset !== null) startle(S, E, p, E.x + 0.25, 3);
  },
};
