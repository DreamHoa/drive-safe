// Was a bend taken too fast? Read off the film.
import { laneOf } from '../../drive/index.js';
import { nextBend } from '../../sim/road.js';
import { film } from '../replay/film.js';
import { game, kmh } from '../state.js';
import { most } from './trace.js';

// The bend the car was in at time t or up to 2.5 s before, as the film shows it: speed on the way in, highest speed in it, whether
// it was braked in time, and the speed at which people take it comfortably (0.22 g, as the other traffic does; a tenth less in the wet).
function bendAt(t) {
  const l = film.filter((f) => f.t <= t + 1e-6), of = (f) => { const b = nextBend(game.S.env, game.S.country, f.ego.s); return b.to === 0 ? b : null; }; let i = l.length - 1; while (i >= 0 && l[i].t > t - 2.5 && !of(l[i])) i--;
  const b = i >= 0 && l[i].t > t - 2.5 ? of(l[i]) : null; if (!b) return null; const end = i; while (i > 0 && of(l[i - 1])?.s === b.s) i--;
  const run = l.slice(i, end + 1), way = l[Math.max(0, i - 1)], v = way.ego.v, top = most(run, (f) => f.ego.v), fit = Math.sqrt(2.2 * b.r) * (game.S.mu < 0.7 ? 0.9 : 1); return { dir: b.dir, r: b.r, v, top, fit, early: way.ego.p > 0.1, late: way.ego.p <= 0.1 && run.some((f) => f.ego.p > 0.3) };
}
export const about = (v) => Math.max(15, Math.floor((v * 3.6) / 5) * 5); // the speed to name for a bend: rounded down to five
// Did a bend taken too fast carry the car out of its lane, to the outer side? In words, or null when the film does not show it.
export function tooFast() {
  const B = bendAt(game.S.hit.t); if (!B || B.top < B.fit * 1.25 || (game.S.ego.x - laneOf(game.S, 0)) * -B.dir < 0.5) return null;
  const fit = about(B.fit), slow = B.v < B.fit * 1.15, v = kmh(slow ? B.top : B.v); // came in slowly enough, but sped up in it
  return `${slow ? '弯里加速到' : '进弯时'} ${v} km/h，这个弯${game.S.mu < 0.7 ? '雨天' : ''}适合 ${fit} km/h 左右，快了 ${v - fit} km/h，车被甩向弯的外侧。${slow ? '' : B.late ? '进了弯才刹车，已经晚了。' : B.early ? '' : '进弯前没有刹车。'}`;
}
