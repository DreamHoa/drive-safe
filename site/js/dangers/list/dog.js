// 动物窜上公路
import { add, byID, laneOf } from '../../sim/around.js';
import { range } from '../../sim/random.js';
import { onRoad, clearLane, way, out, fake, startle, room } from '../kit/basic.js';
import { dash, shown } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';

export const dog = {
  id: 'dog', patience: 14, clear: 1, env: ['hwy', 'rural'], name: '动物窜上公路',
  tip: '看到路边有动物就先收油。它冲出来时握稳方向、直线减速，不要猛打方向。车速高时，躲避失控往往更危险。',
  arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; if (S.env === 'hwy') S.hold = { x }; /* nobody in front for it to run into */ E.a = add(S, { kind: 'dog', x: way(S).verge + (S.env === 'hwy' ? 0 : 0.3), lane: 99, s: S.ego.s + out(S, way(S).verge), h: 2.7 /* looks at the car: at night its eyes shine */, role: 'crosser' }).id; E.fake = fake(S, E, 0.25); },
  tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.go && E.onset === null) return shown(S, E, d); if (E.onset === null) { E.u ??= range(S, 6.5, 9); const go = dash(S, E, d, room(S, E, 0.95), E.u, S.ego.x - 0.5); if (go < 0) return cancel(S); if (go) { if (E.fake) { d.h = 1.9; d.u = 3; return cancel(S); } d.h = -Math.PI / 2; d.u = E.u; E.x = S.ego.x; E.go = 1; shown(S, E, d); } } else startle(S, E, d, E.x + 0.2, 6); },
};
