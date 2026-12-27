// 路边车突然开门
import { gapTo, byID, add } from '../../sim/around.js';
import { clamp } from '../../sim/random.js';
import { onRoad, nearest, fake, room, way } from '../kit/basic.js';
import { when } from '../kit/cross.js';
import { cancel, live } from '../kit/live.js';
import { busy } from '../kit/scene.js';

export const door = {
  id: 'door', patience: 14, env: ['city'], name: '路边车突然开门',
  tip: '路过停着的车，留出一个车门的宽度（约 1 米）。刹车灯刚灭、车里有人，都说明随时可能开门。',
  arm(S, E) { if (!onRoad(S) || S.ego.x < -1.2) return false; const c = nearest(S, (a) => a.role === 'parked' && a.kind !== 'bus' && a.l < 5.2 && gapTo(S, a) > room(S, E) + S.ego.v * 1.6 && gapTo(S, a) < room(S, E) + S.ego.v * 1.6 + 60); if (!c) return false; E.c = c.id; c.brake = true; E.fake = fake(S, E, 0.25); },
  tick(S, E, tt) {
    if (E.onset === null) { const c = byID(S, E.c); if (!c) return cancel(S); const g = gapTo(S, c), R = room(S, E); if (g < R + S.ego.v * 1.2) c.brake = false; const go = when(S, E, g, R, R / E.vary, () => S.ego.x > -1.2 && !busy(S, c.s + 1, [0.25, 3], null)); if (!go) return; if (E.fake || go < 0) return cancel(S); // just parked: the brake lights go out, then the door opens
      E.a = add(S, { kind: 'door', x: c.x - 0.9, lane: 99, s: c.s + 0.95, w: 0.05, role: 'crosser', open: 0, hx: c.x - 0.9 }).id; E.p = add(S, { kind: 'person', x: c.x - 0.1, lane: 99, s: c.s + 0.2, h: -Math.PI / 2, role: 'crosser', solid: false, hidden: true }).id; E.t1 = tt; live(S, E, byID(S, E.a), byID(S, E.p)); }
    const d = byID(S, E.a), p = byID(S, E.p), k0 = tt - E.t1; if (!d || !p) return; const k = clamp(k0 / 0.6, 0, 1); d.open = k; d.w = 0.05 + 1.05 * k; d.x = d.hx - d.w / 2; if (k0 > 0.8) { p.hidden = false; p.solid = true; p.x = Math.max(way(S).park.x - 2, d.hx - 0.2 - (k0 - 0.8) * 1.1); }
  },
};
