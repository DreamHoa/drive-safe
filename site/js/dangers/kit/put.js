// Puts something on or beside the road, and makes it do something later.
import { add } from '../../sim/around.js';

export const free = { script: 0, force: undefined, ind: 0, wob: 0 }; // hands a vehicle back to ordinary traffic
export const put = (S, kind, x, s, o) => add(S, { kind, x, s, lane: 99, role: 'works', solid: false, ...o }); // scenery and road damage: stays until the road is recycled
export const stopper = (S, x, s, o) => put(S, 'block', x, s, { solid: true, y: 2, ...o }); // other drivers stop here; the player cannot hit it
// Things a vehicle does later on, danger over or not: [seconds from now, values to set, [x, seconds] to move sideways]
export const later = (S, a, ...l) => { a.todo = l.map(([t, set, to]) => ({ t: S.t + t, set, to })); };
