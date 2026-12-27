// A closed lane, and cones that can be knocked over.
import { laneFree } from '../../sim/around.js';
import { EGO } from '../../sim/ego.js';
import { rnd, range } from '../../sim/random.js';
import { ENVS } from '../../sim/rules.js';
import { plain } from '../kit/scene.js';
import { jolt } from './jolt.js';

export function cones(S, a, dt, e) {
  const l = ENVS[S.env].lanes, stop = a.s + 26; // the closed lane comes to an end about here
  if (!a.one && !(S.t < a.nx)) { a.nx = S.t + 0.5; for (const b of S.actors) { if (!plain(b) || b.plan !== undefined || Math.abs(b.x - a.x) > 1.5 || b.s > stop || stop - b.s > 210 || b.u < 4) continue; const i = l.indexOf(a.x), to = [l[i - 1], l[i + 1]].filter((q) => q !== undefined).find((q) => laneFree(S, b, q, 8, 5)); if (to !== undefined && rnd(S) < 0.35) { b.plan = to; b.planT = S.t + range(S, 0.8, 1.8); b.ind = Math.sign(to - b.x); } } } // everyone ahead merges
  a.list.forEach((c, i) => { if (!a.down[i] && Math.abs(a.s + c[1] - e.s) < EGO.l / 2 + 0.2 && Math.abs(a.x + c[0] - e.x) < EGO.w / 2 + 0.2) { a.down[i] = [Math.sign(c[0] + a.x - e.x) || 1, e.v]; jolt(S, 0.25); S.scrape = 1; } });
}
