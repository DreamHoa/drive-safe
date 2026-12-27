// 行人突然横穿公路
import { add, byID, laneOf } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, clearLane, out, fake, way, startle, room } from '../kit/basic.js';
import { dash, shown } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { put } from '../kit/put.js';

export const runner = {
  id: 'runner', patience: 14, clear: 1, env: ['hwy', 'rural'], name: '行人突然横穿公路',
  tip: '看到路边有人、有停着的车，就先收油，尽量让出靠边的车道。夜里穿深色衣服的人，往往几十米内才看得见。',
  arm(S, E) {
    const hx = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, hx, out(S) + 20))) return false; if (S.env === 'hwy') S.hold = { x: hx }; /* nobody in front for them to run into */ const s = S.ego.s + out(S, way(S).verge), hw = S.env === 'hwy', dim = !['day', 'overcast'].includes(S.look); E.fake = fake(S, E, 0.3);
    if (hw) E.c = add(S, { kind: carKind(S), x: way(S).shoulder - 0.1, lane: 99, s: s + 4.5, hazard: true, role: 'shoulder' }).id; // a breakdown on the hard shoulder with someone standing by it
    E.a = add(S, { kind: 'person', x: hw ? way(S).shoulder - 0.7 : way(S).verge - 0.2, lane: 99, s, h: -Math.PI / 2, dark: S.look === 'night' || rnd(S) < 0.4, vest: hw && dim, role: 'crosser' }).id; E.u = range(S, 2.8, 4.4); // on a motorway in the dark nobody could stop for someone in black: the reflective vest shows from far off
    if (!hw && S.look === 'night') put(S, 'bag', way(S).verge - 0.2, s, { fx: 'on', on: E.a, ds: 0.25, dx: 0 }); // as in unlit.js
  },
  tick(S, E) { const d = byID(S, E.a); if (!d) return cancel(S); if (E.go && E.onset === null) return shown(S, E, d); if (E.onset === null) { const go = dash(S, E, d, room(S, E, 1.05), E.u, S.ego.x - 0.5); if (go < 0) return cancel(S); if (go) { if (E.fake) return cancel(S); d.u = E.u; E.x = S.ego.x; E.go = 1; shown(S, E, d); } } else startle(S, E, d, E.x + 0.3, 4); },
};
