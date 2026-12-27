// 皮球滚出，孩子从车缝里追出来
import { add, byID, gapTo } from '../../sim/around.js';
import { onRoad, nearest, way, startle, room } from '../kit/basic.js';
import { clash, when, tooLate } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { inSight } from '../kit/sight.js';

export const child = {
  id: 'child', patience: 14, env: ['city'], name: '皮球滚出，孩子从车缝里追出来',
  tip: '看到球滚到路上，就当后面一定有孩子。球出现的那一刻就该刹车，而不是看到孩子才刹。',
  arm(S, E) { if (!onRoad(S)) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && a.s > S.ego.s + 70 && a.s < S.ego.s + 170 && !S.actors.some((b) => b !== a && b.role === 'parked' && b.s > a.s && b.s - b.l / 2 < a.s + a.l / 2 + 1.3)); if (!c) return false; const s = c.s + c.l / 2 + 0.7; E.bus = S.actors.some((a) => a.role === 'parked' && a.w > 2.2 && a.s > S.ego.s && a.s < s); E.b = add(S, { kind: 'ball', x: way(S).verge, lane: 99, s, h: -Math.PI / 2, role: 'crosser', solid: false }).id; E.a = add(S, { kind: 'child', x: way(S).verge + 0.4, lane: 99, s: s + 0.15, h: -Math.PI / 2, role: 'crosser' }).id; },
  tick(S, E) { const b = byID(S, E.b), k = byID(S, E.a); if (!b || !k) return cancel(S); if (!E.go) { const R = room(S, E), more = S.ego.v * (0.65 + (E.bus ? 0.35 : 0)), go = when(S, E, gapTo(S, k) - more, R, R / E.vary, () => !clash(S, k.s, k.x, 2.5, -1)); if (go < 0) return cancel(S); if (go) { E.go = S.t; b.u = 3.8; E.x = S.ego.x; } return; } const t = S.t - E.go; b.y = Math.abs(Math.sin(t * 7)) * 0.25 * Math.exp(-t * 0.7); if (E.onset === null && k.x < way(S).park.x - 0.9 && tooLate(S, k)) { k.u = 0; k.scared = true; return cancel(S); } if (b.x < way(S).park.x - 0.85 && (inSight(S, b) || k.x < E.x + 0.6)) live(S, E, k); /* not while a parked bus still hides the ball */ if (t > 0.9 && !E.froze) k.u = 3.4; startle(S, E, k, E.x + 0.2, 3); },
};
