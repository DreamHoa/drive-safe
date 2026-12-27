// 前车突然变道，露出停着的故障车
import { freeSide, gapTo, laneOf, add, byID, ahead, shift } from '../../sim/around.js';
import { seen, carKind } from '../../sim/rules.js';
import { findLeader, roomBeside, follow, clearLane, scripted, room, inLane } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const cutout_static = {
  id: 'cutout_static', patience: 14, sit: 1, env: ['hwy'], follow: 1, name: '前车突然变道，露出停着的故障车',
  tip: '跟车时前方是盲区。跟得近，露出故障车时已经来不及刹停，只能靠事先留出的车距。旁边确认没车，才能打方向绕开。',
  stage(S) { const f = findLeader(S); if (f && f.a.role === 'traffic') roomBeside(S, f.a); },
  arm(S, E) {
    const f = follow(S, 3); if (!f || f.a.u < 16) return false; const x = freeSide(S, f.a); if (x === undefined) return false;
    const D = Math.max(seen(S) + 10, gapTo(S, f.a) + 140); if (!clearLane(S, laneOf(S, f.a.x), D + 20, f.a)) return false; scripted(f.a);
    const o = add(S, { kind: carKind(S), x: f.a.x, lane: f.a.x, s: S.ego.s + D, hazard: true, role: 'static' }); f.a.blind = o.id; E.a = f.a.id; E.b = o.id; E.x = x; S.hold = { x: f.a.lane };
  },
  tick(S, E) {
    const a = byID(S, E.a), b = byID(S, E.b); if (!a || !b) return cancel(S); if (E.onset !== null) return;
    const m = ahead(S, a, a.s, a.x, 1, true); if (m && m.a.s < b.s && m.v < a.u - 3 && !(m.a.lat && Math.abs(m.a.lat.x1 - a.x) > 2)) return cancel(S);
    const g = b.s - a.s - (a.l + b.l) / 2, need = Math.max(room(S, E) - gapTo(S, a) - a.l, a.u * 1.05); if (g < Math.min(need, a.u * 2.6)) { shift(a, freeSide(S, a, 0, 1) ?? E.x, 1.1); a.blind = b.id; if (inLane(S, b) && gapTo(S, a) < S.ego.v * 3.4) live(S, E, b); else cancel(S); }
  },
};
