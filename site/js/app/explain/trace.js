// Notes about the last seconds, kept to explain what happened.
import { chaser, laneOf, ENVS, laneFree, me } from '../../drive/index.js';
import { game } from '../state.js';

// ======== the last seconds, kept to explain what happened ========
const trace = [], KEEP = 90; // ten notes a second
export function note() {
  const e = game.S.ego, c = chaser(game.S); trace.push({ t: game.S.t, v: e.v, x: e.x, p: e.p, a: e.a, th: e.th, skid: e.abs ? 0 : e.skid, set: game.S.set !== null, lane: laneOf(game.S, e.x), look: Math.sign(game.inp.look || 0), back: c && { id: c.a.id, gap: c.gap, head: c.head, rel: c.rel, u: c.a.u }, free: [-1, 1].filter((d) => { const l = ENVS[game.S.env].lanes, x = l[l.indexOf(laneOf(game.S, e.x)) + d]; return x !== undefined && laneFree(game.S, me(game.S), x, 5, 5); }), near: game.S.actors.filter((a) => !a.hidden && a.solid && Math.abs(a.s - e.s) < 60 && Math.abs(a.x - e.x) < 9 && a.role !== 'parked').map((a) => ({ id: a.id, ds: a.s - e.s, dx: a.x - e.x, u: a.u, gap: Math.abs(a.s - e.s) - (a.l + 4.7) / 2 })) });
  if (trace.length > KEEP) trace.shift();
}
export const since = (t) => trace.filter((n) => n.t >= t - 1e-6), at = (t) => trace.findLast((n) => n.t <= t) ?? trace[0], most = (l, f) => l.reduce((m, n) => Math.max(m, f(n)), 0), secs = (v) => `${v.toFixed(1)} 秒`;
export const changed = () => { const l = trace.at(-1)?.lane; for (let i = trace.length - 1; i > 0; i--) if (trace[i - 1].lane !== l) return { t: trace[i].t, from: trace[i - 1].lane, to: l }; return null; };
export { trace };
