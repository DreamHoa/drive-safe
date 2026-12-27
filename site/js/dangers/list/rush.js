// 后方快车高速冲上来
import { laneOf, gapBehind, add, dirOf, freeSide, shift, byID } from '../../sim/around.js';
import { KMH, EGO, G } from '../../sim/ego.js';
import { range, pick, clamp } from '../../sim/random.js';
import { rushing, fastKind } from '../../sim/rules.js';
import { free, escape } from '../kit/basic.js';
import { cancel, live } from '../kit/live.js';

export const rush = {
  id: 'rush', patience: 14, sit: 1, env: ['hwy'], rear: 1, name: '后方快车高速冲上来',
  tip: '每隔几秒扫一眼后视镜。后面的车灯迅速变大，就先看右侧，有空位马上让开；没有空位就稳住车速和方向，不要急刹。',
  arm(S, E) {
    const e = S.ego; if (e.v < 14 || e.v > 160 * KMH) return false; const x = laneOf(S, e.x), wet = S.look === 'fog' ? 0.72 : S.look === 'rain' ? 0.88 : 1;
    if (Math.abs(e.x - x) > 0.8) return false; const u = Math.max(e.v + 9, Math.min(range(S, ...rushing()) * KMH * wet, e.v + 21));
    // someone quick is already on the way up? then it is that car; otherwise a new one comes into view, and those in between let it by
    const o = { u, v0: u, T: 0.8, close: true, script: 1, force: 0, rush: 1, think: 9, pace: 0 }, far = Math.max(165, (u - e.v) * 9), c = S.actors.find((q) => free(q) && q.u > e.v + 9 && Math.abs(q.x - x) < 1.9 && gapBehind(S, q) > 90 && gapBehind(S, q) < 260), back = c ? gapBehind(S, c) : far + 30;
    const mid = S.actors.filter((q) => q !== c && q.role === 'traffic' && dirOf(q) > 0 && Math.abs(q.x - x) < 2 && gapBehind(S, q) > -3 && gapBehind(S, q) < back); if (mid.some((q) => q.script || q.lat)) return false;
    for (const q of mid) { const y = freeSide(S, q, 8, 5); if (y === undefined) return false; q.plan = undefined; q.ind = Math.sign(y - q.x); shift(q, y, range(S, 2.2, 3)); }
    const a = c ? Object.assign(c, o, { u: c.u, plan: undefined, ind: 0 }) : add(S, { kind: fastKind(S), x, lane: x, s: e.s - far, role: 'traffic', ...o }); S.actors = S.actors.filter((q) => q === a || !(q.role === 'traffic' && !q.lat && Math.abs(q.x - x) < 2 && q.s < a.s + 30 && q.s > a.s - 60)); E.a = a.id; E.rear = 1; E.do = pick(S, ['dodge', 'dodge', 'brake', 'blind', 'blind']);
  },
  tick(S, E) {
    const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S); const g = gapBehind(S, a), cl = a.u - e.v, T = cl > 0.5 ? g / cl : 99, mine = Math.abs(e.x - a.x) < 1.95;
    if (E.onset === null) { if (T < 6.5) live(S, E, a); else if (cl < 2 && S.t - E.t0 > 12) return cancel(S); }
    a.flash = mine && T < 5.5; a.horn = mine && T < 2.8;
    if (mine && !E.act && !a.lat) { const must = 6 + cl * 0.3 + (cl * cl) / (2 * S.mu * G * 0.8); // last chance to stop behind the player: longer on a wet road
      // the driver who is not looking only stays that way if the player has had a lane to move into for a while
      if (E.do === 'blind' && E.onset !== null) { if (escape(S)) E.room = (E.room || 0) + 1 / 60; if (T < 2.8 && !((E.room || 0) > 2)) E.do = 'brake'; }
      if (E.do === 'dodge' && (T < 1.7 || g < must)) { const x = freeSide(S, a, 1, 2); if (x !== undefined) { shift(a, x, 1.4); E.act = 1; } else E.do = 'brake'; }
      if (E.do === 'brake' && (T < 2.9 || g < must)) { E.act = 1; E.slow = 1; } if (E.do === 'blind' && T < 0.8) { E.act = 1; E.slow = 1; }
    }
    if (E.slow) { const need = (cl * cl) / (2 * Math.max(g - 4, 0.5)); a.force = cl > 0.3 ? -clamp(need * 1.25, 3, S.mu * G * 0.95) : undefined; if (cl <= 0.3) { E.slow = 0; a.script = 0; } }
    if (g < -EGO.l - a.l - 6) { a.script = 0; a.force = undefined; a.flash = a.horn = false; a.rush = 0; }
  },
};
