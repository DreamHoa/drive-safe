// 三轮车从岔路突然驶出
import { add, byID } from '../../sim/around.js';
import { onRoad, way, out, fake, room } from '../kit/basic.js';
import { ready, clash } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';

export const tricycle = {
  id: 'tricycle', patience: 14, clear: 1, env: ['rural'], name: '三轮车从岔路突然驶出',
  tip: '乡村路口常常没有信号灯。看到岔路、缺口或停着的农用车就提前收油，随时准备停下。',
  arm(S, E) { if (!onRoad(S)) return false; E.a = add(S, { kind: 'tricycle', x: way(S).verge + (S.country === 'ph' ? 1 : 2.3), lane: 99, s: S.ego.s + out(S, way(S).verge + (S.country === 'ph' ? 1 : 2.3)), h: -Math.PI / 2, role: 'crosser' }).id; E.fake = fake(S, E, 0.2); },
  tick(S, E) { const c = byID(S, E.a); if (!c) return cancel(S); if (E.onset === null) { const go = ready(S, E, c, room(S, E, 1.1), 3, -1); if (go < 0) return cancel(S); if (go) { if (E.fake) return cancel(S); c.u = 1.2; c.a = 2.6; live(S, E, c); } } else { if (c.u > 4.2) c.a = 0; if (c.x < S.ego.x + 1.4 && !E.st) { E.st = S.t; c.a = -5; } if (E.st && S.t - E.st > 2.4) c.a = c.u < 0.2 && clash(S, c.s, c.x - 1.3, 2) ? 0 : c.u < 3 ? 1.5 : 0; } },
};
