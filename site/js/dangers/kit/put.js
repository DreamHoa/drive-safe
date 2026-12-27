// Puts something on or beside the road, and makes it do something later.
import { add } from '../../sim/around.js';
import { ENVS } from '../../sim/rules.js';

export const free = { script: 0, force: undefined, ind: 0, wob: 0 }; // hands a vehicle back to ordinary traffic
export const put = (S, kind, x, s, o) => add(S, { kind, x, s, lane: 99, role: 'works', solid: false, ...o }); // scenery and road damage: stays until the road is recycled
export const stopper = (S, x, s, o) => put(S, 'block', x, s, { solid: true, y: 2, ...o }); // other drivers stop here; the player cannot hit it
// Things a vehicle does later on, danger over or not: [seconds from now, values to set, [x, seconds] to move sideways]
export const later = (S, a, ...l) => { a.todo = l.map(([t, set, to]) => ({ t: S.t + t, set, to })); };
// Setting the scene between dangers (stage in drive/director.js): a car drives a little faster or slower for a moment.
export const coax = (S, a, v, T) => { if (a.ease || (a.todo && a.vk === undefined)) return; a.vk ??= a.v0; a.Tk ??= a.T; a.v0 = Math.max(6 * Math.min(1, ENVS[S.env].limit / 60), v); if (T) a.T = Math.min(a.Tk, T); later(S, a, [1.5, { v0: a.vk, vk: undefined, T: a.Tk, Tk: undefined }]); };
