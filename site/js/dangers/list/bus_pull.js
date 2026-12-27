// 公交或载客车突然靠边、离站
import { gapTo, byID, shift } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { CROSS } from '../../sim/road.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { wantLeader, room, follow, scripted, way, slack } from '../kit/scene.js';

export const bus_pull = {
  id: 'bus_pull', sit: 1, env: ['city'], stage: wantLeader, name: '公交或载客车突然靠边、离站',
  tip: '路边有人招手，前面的出租车、小巴随时会一脚刹停靠边。公交车打左灯就是要出站，先减速让它，别从旁边抢。',
  arm(S, E) {
    const e = S.ego; if (e.v < 6 || Math.abs(e.x) > 0.8) return false; E.fake = rnd(S) < 0.22; const R = room(S, E), f = follow(S, 4, 1.2);
    if (f && (rnd(S) < 0.6 || ['taxi', 'mpv', 'bus'].includes(f.a.kind))) { // someone waving at the kerb
      const c = scripted(f.a), s = Math.max(c.s + c.u * 5.5, e.s + 85); if (Math.abs(s - Math.round(s / CROSS) * CROSS) < 32) { c.script = 0; return false; }
      E.c = c.id; c.force = 0; E.p = put(S, 'waver', way(S).verge + 0.1, s + 1.5, { h: -Math.PI / 2 }).id; E.k = range(S, 3.4, 5) * Math.min(1, S.mu + 0.15); E.dive = 1; later(S, c, [25, free]); return;
    }
    const b = S.actors.find((a) => a.role === 'parked' && a.kind === 'bus' && gapTo(S, a) > R + e.v * 2 && gapTo(S, a) < R + e.v * 2 + 70); if (!b) return false; if (f && f.gap > gapTo(S, b) - 5) return false;
    S.actors = S.actors.filter((a) => !(a.role === 'parked' && a.s > b.s && a.s < b.s + 34)); E.c = b.id; b.ind = 0;
  },
  tick(S, E, tt) {
    const c = byID(S, E.c), e = S.ego; if (!c) return cancel(S); if (E.onset !== null) return;
    if (E.dive) {
      const p = byID(S, E.p); if (!p || Math.abs(c.x - e.x) > 2) { later(S, c, [0, free]); return cancel(S); } const D = p.s - 0.7 - c.l / 2 - c.s, need = (c.u * c.u) / (2 * Math.max(D, 0.5)); if (need < E.k) return; if (E.fake || slack(S, c) < 0.9) { later(S, c, [0, free]); return cancel(S); }
      const tight = S.actors.some((a) => (a.role === 'parked' || (a !== c && a.role === 'traffic' && a.x > 1.2)) && Math.abs(a.s - p.s + c.l / 2) < (c.l + a.l) / 2 + 4), to = way(S).park.x - (tight ? 1.15 + c.w / 2 : c.kind === 'bus' ? 0.25 : 0); c.force = -need; c.ind = rnd(S) < 0.5 ? 1 : 0; shift(c, to, 2.3); c.fx = 'kerb'; c.goT = S.t + c.u / need + range(S, 3.5, 5); c.todo = undefined; live(S, E, c); return;
    }
    const g = gapTo(S, c), R = room(S, E, 0.9); if (g < R + e.v * 1.7) c.ind = -1; if (g > R) return; if (E.fake || Math.abs(e.x) > 1.5 || S.actors.some((a) => a !== c && a.role === 'traffic' && a.s > e.s && Math.abs(a.x) < 1.9 && a.s - c.s < c.l / 2 + 8 && c.s - a.s < c.l / 2 + 4 + a.u * 3)) return cancel(S);
    Object.assign(c, { role: 'traffic', v0: 11, T: 1.3, u: 1.6, big: true, force: 1.15, script: 1, think: 5 }); shift(c, 0, 4.6); later(S, c, [5.5, free]); live(S, E, c);
  },
};
