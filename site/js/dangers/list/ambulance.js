// 救护车从后方赶来
import { laneOf, add, byID, gapBehind, freeSide, laneFree, gapTo, shift } from '../../sim/around.js';
import { rnd, pick, range } from '../../sim/random.js';
import { ENVS } from '../../sim/rules.js';
import { cancel, live } from '../kit/live.js';
import { later, free } from '../kit/put.js';
import { wide, drop, plain, berth, scripted } from '../kit/scene.js';

export const ambulance = {
  id: 'ambulance', fits: wide, env: ['city', 'hwy'], rear: 1, name: '救护车从后方赶来',
  tip: '听到警笛先看镜子，弄清它在哪条车道，再打灯让开。让之前看清旁边，不要急刹；别的车也会同时乱让，留意它们挤过来。',
  arm(S, E) {
    const e = S.ego, hw = S.env === 'hwy', ls = ENVS[S.env].lanes, y = laneOf(S, e.x); if (e.v < (hw ? 15 : 7) || Math.abs(e.x - y) > 0.8 || S.actors.some((a) => a.kind === 'ambulance' && a.s < e.s + 200)) return false; const i = ls.indexOf(y), o = [ls[i - 1], ls[i + 1]].filter((q) => q !== undefined); E.rear = 1; E.mode = rnd(S) < 0.6 ? 1 : 2; const x = E.mode === 1 ? y : pick(S, o), u = Math.max(hw ? 33 : 17, Math.min(e.v + (hw ? 12 : 8.5), hw ? 42 : 23)) * (S.mu < 0.7 ? 0.92 : 1), back = hw ? 175 : 140;
    drop(S, x, -back - 30, -6); E.a = add(S, { kind: 'ambulance', x, lane: x, s: e.s - back, u, v0: u, T: 0.75, role: 'traffic', script: 1, think: 9, siren: true, rt: 0.6 }).id; E.fake = E.mode === 2 && rnd(S) < 0.35;
  },
  tick(S, E, tt) {
    const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S); const g = gapBehind(S, a);
    if (!(tt < (E.nx || 0))) { E.nx = tt + 0.4; for (const b of S.actors) { if (!plain(b) || b.id === E.a || b.id === E.b || Math.abs(b.x - a.x) > 1.5 || b.s < a.s || b.s - a.s > 150 || b.plan !== undefined) continue; const q = freeSide(S, b, 5, 4); if (q !== undefined) { b.plan = q; b.planT = S.t + range(S, 0.3, 1.1); b.ind = Math.sign(q - b.x); } } } // the others make way
    if (E.onset === null) { if (g < Math.max(45, (a.u - e.v) * 6)) { live(S, E, a); E.t1 = tt; } else if (tt > 38) cancel(S); return; } const k = tt - E.t1;
    if (E.mode === 2 && !E.fake && !E.b && k > 0.8 && k < 7 && Math.abs(laneOf(S, e.x) - a.x) > 2) { const x = laneOf(S, e.x), b = S.actors.find((q) => plain(q) && !q.big && q.id !== E.a && Math.abs(q.x - a.x) < 1 && gapTo(S, q) > berth(S, q) && gapTo(S, q) < berth(S, q) + 26); if (b && laneFree(S, b, x, 6, 0) || b && gapTo(S, b) > berth(S, b)) { E.b = scripted(b).id; b.ind = Math.sign(x - b.x); b.force = -1; later(S, b, [0.8, { force: -1.5 }, [x, 1.7]], [2.8, free]); E.haz.push(b.id); } } // someone dodges into the player's lane
    const mineNow = Math.abs(e.x - a.x) < 1.95 && g > 0; a.horn = mineNow && g < 12 && k % 3 < 1; if (mineNow && g < 16) E.w = (E.w || 0) + 1; if (E.w > 260 && !a.lat && mineNow) { const q = freeSide(S, a, 4, 3); if (q !== undefined) { shift(a, q, 1.8); E.w = 0; } } // no way through: it goes round
    if (g > 0 && k < 14) E.calm = Math.min(E.calm, 0.5);
  },
};
