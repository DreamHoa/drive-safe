// Words: what things are called, left and right, roads and countries. Texts are written for driving on the right; lr() swaps them.
import { KINDS } from '../core/fleet.js';
import { THINGS } from '../core/things.js';
import { ENVS } from '../drive/index.js';
import { opt, game, coarse } from './state.js';

export const thing = (a) => { const k = a?.kind ?? a; return THINGS[k]?.name ?? KINDS[k]?.call ?? (a?.l > 2.5 || a?.l === undefined ? null : '障碍物'); }, soft = (k) => !!(THINGS[k] ?? KINDS[k])?.soft; // names and kinds: models/things.json, models/fleet.json
// Which country's roads are on screen. Its files are fetched the first time somebody chooses it.
export const LANDS = { cn: '中国', ph: '菲律宾' };
export const limitIn = (env) => ENVS[env].limit, road = (env) => ENVS[env].name; // width, limits and traffic speeds of a country are in sim/countries/
// Driving on the left is the same drive seen in a mirror: the simulation stays as it is, the picture, steering, head and words are swapped.
export const sd = () => (opt.side === 'L' && sides() ? -1 : 1), sides = () => typeof game.world?.setSide === 'function' && game.land === 'cn'; // the Philippines drive on the right
export const lr = (t) => (sd() > 0 ? t : t.replace(/左右|左|右/g, (w) => ({ 左: '右', 右: '左' })[w] ?? w)); // texts are written for driving on the right
export const sideName = (x) => (x * sd() > 0 ? '右' : '左');
export const LOOKKEY = () => (coarse ? '按住“看左”“看右”' : '按住 Q 或 E ');
