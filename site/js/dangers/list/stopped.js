// 看不清的前方停着一辆车
import { laneOf, add, byID, gapTo } from '../../sim/around.js';
import { range, rnd } from '../../sim/random.js';
import { carKind } from '../../sim/rules.js';
import { onRoad, clearLane, out, swerver, swerve } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';
import { inSight } from '../kit/sight.js';

export const stopped = {
  id: 'stopped', patience: 14, clear: 1, env: ['hwy', 'rural'], looks: ['fog', 'night', 'rain'], name: '看不清的前方停着一辆车',
  tip: '能见度低于 100 米时，法规要求车速不超过 40 km/h、车距至少 50 米。看得见多远，就只能开多快。',
  arm(S, E) { const x = laneOf(S, S.ego.x); if (!onRoad(S) || (S.env === 'hwy' && !clearLane(S, x, out(S) + 20))) return false; const a = add(S, { kind: carKind(S), x, lane: x, s: S.ego.s + out(S), h: range(S, -0.25, 0.25) * (S.env === 'rural' ? 0.3 : 1), role: 'static', hazard: rnd(S) < 0.5 }); E.a = a.id; S.hold = { x }; if (S.env === 'rural') swerver(S, E, a); },
  tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); swerve(S, E, a); if (E.onset === null && gapTo(S, a) < { fog: a.hazard ? 80 : 60, night: 110, rain: 120 }[S.look] && inSight(S, a)) { if (Math.abs(S.ego.x - a.x) < 2) live(S, E, a); else cancel(S); } },
};
