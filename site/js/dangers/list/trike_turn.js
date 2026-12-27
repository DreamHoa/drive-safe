// 路边三轮车突然横着掉头
import { add, byID, gapTo, dirOf } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { seen } from '../../sim/rules.js';
import { clash, when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { street, parkedAt, midblock, way, room, busy, moveOn } from '../kit/scene.js';
import { inSight } from '../kit/sight.js';

export const trike_turn = {
  id: 'trike_turn', fits: street, env: ['city'], clear: 1, name: '路边三轮车突然横着掉头',
  tip: '三轮车、摩托车很少打灯，车头往外一偏就是要出来。经过停着的三轮车先松油门、稍微离远一点，手放在喇叭上。',
  stage(S) { moveOn(S); if (!parkedAt(S, 30, 300, (a) => a.kind === 'tricycle')) { const s = S.ego.s + seen(S) + 25; if (midblock(s) > 30 && !S.actors.some((a) => a.role === 'parked' && Math.abs(a.s - s) < 5.5)) add(S, { kind: 'tricycle', x: way(S).park.x, s, role: 'parked' }); } },
  arm(S, E) {
    if (S.ego.v < 5.5) return false; const R = room(S, E), c = parkedAt(S, R + S.ego.v, R + S.ego.v + 60, (a) => a.kind === 'tricycle' && midblock(a.s) > 22 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s < a.s + 5.2)); if (!c) return false; E.a = c.id; E.fake = rnd(S) < 0.2 && !S.tries.trike_turn; E.r = range(S, 2.5, 2.9); c.fx = undefined;
  },
  tick(S, E, tt) {
    const c = byID(S, E.a); if (!c) return cancel(S); const g = gapTo(S, c);
    if (E.onset === null) {
      if (E.go) { if (inSight(S, c) || c.x < 1.2) live(S, E, c); return; } /* behind other parked cars at first: it counts from when it can be seen */
      const R = room(S, E), go = when(S, E, g - (inSight(S, c) ? 0 : S.ego.v * 0.9), R, R / E.vary, () => !busy(S, c.s + 1, [0.4, 5], null) && !clash(S, c.s, c.x, 1.6, -4) && !S.actors.some((a) => a.role === 'traffic' && dirOf(a) < 0 && a.s > c.s - 9 && a.s < c.s + 20) /* nor into an oncoming car that is there already */); if (!go) return; if (E.fake || go < 0) return cancel(S);
      Object.assign(c, { role: 'crosser', u: 0.8, a: 1.3, r: E.r, fx: 'uturn' }); E.go = 1; return;
    }
  },
};
