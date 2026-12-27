// 摩托车从两侧车缝穿过
import { laneOf, byID, gapBehind } from '../../sim/around.js';
import { rnd, range } from '../../sim/random.js';
import { cancel, live } from '../kit/live.js';
import { put, later, free } from '../kit/put.js';
import { street, way, follow, scripted } from '../kit/scene.js';

export const filter_moto = {
  id: 'filter_moto', env: ['city'], rear: 1, name: '摩托车从两侧车缝穿过',
  tip: '后视镜里出现单个车灯，就当它马上要从旁边挤过来。稳住方向，走在车道中间；要变道或靠边，动之前再看一次镜子。',
  arm(S, E) {
    const e = S.ego; if (e.v < 5 || Math.abs(e.x - laneOf(S, e.x)) > 0.7 || S.actors.some((a) => a.kind === 'moto' && a.s < e.s + 40)) return false; const x = laneOf(S, e.x), slim = street(way(S)), bus = !x && S.actors.some((a) => a.role === 'parked' && (slim || a.kind === 'bus') && a.s > e.s - (slim ? 95 : 60) && a.s < e.s + 170); E.rear = 1; E.m = []; let s = e.s - 95; const v = Math.max(e.v, 7);
    for (let i = 0, n = 3 + Math.floor(rnd(S) * 3); i < n; i++) { const k = bus || (i ? rnd(S) < 0.55 : rnd(S) < 0.5) ? -1 : 1, u = Math.min(v + range(S, 3.2, 6), 18); E.m.push(put(S, 'moto', x + k * (slim ? 1.45 : 1.6), s, { role: 'rider', solid: true, script: 1, fx: 'ride', keep: k, lo: x + (k < 0 ? (slim ? -1.55 : -1.78) : 1.42), hi: x + (k < 0 ? (slim ? -1.4 : -1.46) : x ? 1.78 : 1.58), u, v0: u, lamp: 1 }).id); s -= range(S, 7, 15); }
  },
  tick(S, E, tt) {
    const l = E.m.map((i) => byID(S, i)).filter(Boolean); if (!l.length) return cancel(S); if (E.onset === null) { for (const a of l) a.v0 = Math.max(a.v0, Math.min(S.ego.v + 4, S.country === 'ph' ? 15 : 19)); /* the player has speeded up since */ if (gapBehind(S, l[0]) < 24) { live(S, E, ...l); E.t1 = tt; } else if (tt > 20) cancel(S); return; }
    if (l.some((a) => a.s < S.ego.s + 4) && tt - E.t1 < 12) E.calm = 0; // the last of them may still be coming
    if (!E.a && tt - E.t1 > 0.6) { const f = follow(S, 4, 1.2); E.a = 0; if (f && rnd(S) < 0.5) { E.a = scripted(f.a).id; f.a.force = -2.4; later(S, f.a, [2.4, free]); } } // slowing traffic makes moving over tempting
  },
};
