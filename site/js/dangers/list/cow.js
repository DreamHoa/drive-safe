// 牛从路边走上公路
import { add, byID } from '../../sim/around.js';
import { onRoad, out, way, fake, room } from '../kit/basic.js';
import { ready, clash } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';

export const cow = {
  id: 'cow', patience: 14, clear: 1, env: ['rural'], name: '牛从路边走上公路',
  tip: '牲畜走得慢，但不会躲车，而且常常不止一头。提前停住等它过去，不要从它前面抢过。',
  arm(S, E) { if (!onRoad(S)) return false; const s = S.ego.s + out(S, way(S).verge); E.a = add(S, { kind: 'cow', x: way(S).verge, lane: 99, s, h: -Math.PI / 2, role: 'crosser' }).id; add(S, { kind: 'cow', x: way(S).verge + 4.1, lane: 99, s: s + 3, h: -1.2, role: 'prop', solid: false }); E.fake = fake(S, E, 0.2); },
  tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { const go = ready(S, E, c, room(S, E, 1.1), 1.7, -1); if (go < 0) return cancel(S); if (go) { if (E.fake) return cancel(S); c.u = 1.7; live(S, E, c); } } else if (c.x < 0.4 && !E.st) { E.st = S.t; c.u = 0.5; } if (E.st && S.t - E.st > 2) c.u = c.x > -1.2 && clash(S, c.s, c.x - 1.2, 1.9) ? 0 : 1.9; },
};
