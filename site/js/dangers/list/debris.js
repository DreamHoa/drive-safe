// 路面突然出现遗撒物
import { laneOf, add, byID, gapTo } from '../../sim/around.js';
import { onRoad, clearLane, out, swerver, swerve, room, inLane } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';
import { inSight } from '../kit/sight.js';
import { victim } from '../kit/victim.js';

export const debris = {
  id: 'debris', patience: 14, clear: 1, env: ['hwy', 'rural'], name: '路面突然出现遗撒物',
  tip: '夜里近光灯只能照亮几十米，车速要降到“灯光照到的距离内刹得住”。发现异物先重刹，确认旁边没车再绕。',
  arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: 'tyre', x: x + 0.3, lane: x, s: S.ego.s + out(S), role: 'debris' }); add(S, { kind: 'plank', x: x - 0.4, lane: x, s: a.s + 1.6, role: 'debris', pal: a.id }); E.a = a.id; S.hold = { x }; victim(S, E, x, a.s); if (S.env === 'rural') swerver(S, E, a); },
  tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a); if (E.onset === null && gapTo(S, a) < (E.lit || Math.min(room(S, E), { night: 60, fog: 52, rain: 90, dusk: 110 }[S.look] ?? 150)) && inSight(S, a)) { if (inLane(S, a)) live(S, E, a); else cancel(S); } },
};
