// The rules of the road in the country in use: how wide the roads are, how fast, what drives there, weather and level. No graphics.
// Metres and seconds: s = forward along the road, x = to the right of the default lane.
// Headings: 0 = forward, positive = right. The numbers of each country are in countries/.
import { KINDS, sizeOf, hasty, plainList, mix } from '../core/fleet.js';
import { THINGS } from '../core/things.js';
import { COUNTRIES } from './countries/index.js';
import { rnd, range } from './random.js';

// The road of the country in use (setCountry below fills this in; read it when needed, do not copy it). x of everything
// across the road, metres to the right of the default lane:
//   width            of one lane            lanes   middle of each lane going our way, left to right
//   opp              middle of the oncoming lanes, nearest first; [] behind a central barrier
//   mid              line between the two directions (null: barrier)
//   edges            [left, right] painted edge or end of the driving lanes, both directions together
//   shoulder         where a car stands that has pulled over (null: nowhere to go)
//   park             { x, share, zone }: parked cars, share of the places taken, zone: only in some stretches (null: none)
//   rider, walk      where scooters keep to the side; pavement [from, to] for people on foot (null: none)
//   verge            where a person or an animal waits at the roadside before stepping out
//   minX, maxX       kerb, barrier or trees: the player's car cannot go beyond
export const ENVS = { hwy: {}, city: {}, rural: {} };
// Peak tyre-road friction under full ABS braking.
export const LOOKS = {
  day: { name: '晴天', mu: 0.95 }, overcast: { name: '阴天', mu: 0.95 }, dusk: { name: '黄昏', mu: 0.95 },
  night: { name: '夜间', mu: 0.92 }, rain: { name: '雨天', mu: 0.62 }, fog: { name: '大雾', mu: 0.75 },
};
// How often something happens. The danger itself is the same in both: speeds, distances and
// other drivers' reactions are as in real life, only far more frequent.
export const LEVELS = {
  max: { name: '频繁', rest: [4, 9], wait: 3, busy: 1, chain: 0.1 },
  hell: { name: '密集', rest: [0.8, 3], wait: 1.5, busy: 0.6, chain: 0.4 },
};

// Length and width in metres. Vehicles: models/fleet.json, everything else: models/things.json
export const SIZE = { ...Object.fromEntries(Object.keys(KINDS).map((k) => [k, sizeOf(k)])), ...Object.fromEntries(Object.keys(THINGS).map((k) => [k, THINGS[k].size])) };
// What drives in the country in use (fill() below): MIX road -> class -> weights; FAST those in a hurry; CARS plain list for a quick pick
const MIX = {}, FAST = {};
export const CARS = [];
const CLASSES = ['car', 'lorry', 'bus', 'trike', 'bike'];
export function weighted(S, table) { let r = rnd(S) * Object.values(table).reduce((a, b) => a + b, 0); for (const k in table) if ((r -= table[k]) < 0) return k; return Object.keys(table)[0]; }
export const carKind = (S) => weighted(S, MIX[S.env].car);
export const kindOf = (S, cls) => { const t = MIX[S.env][cls], n = Object.keys(t); return n.length > 1 ? weighted(S, t) : n[0]; }; // undefined: none in this country
export const fastKind = (S) => weighted(S, FAST);

// ---- who is on the road -------------------------------------------------
export let here = 'cn', LANES = COUNTRIES.cn, PASS = COUNTRIES.cn.passing;
// Everything that asks ENVS for the limit follows the country of the drive that is being stepped (drive/drive.js calls this).
export function setCountry(c = 'cn') { if (c === here) return; here = COUNTRIES[c] ? c : 'cn'; LANES = COUNTRIES[here]; PASS = LANES.passing; fill(); }
// those in a hurry: elsewhere as common among the fast ones as on that country's motorways
function fill() { for (const k in ENVS) Object.assign(ENVS[k], LANES.road[k], { limit: LANES.limit[k], start: LANES.start[k] }); for (const e in ENVS) MIX[e] = Object.fromEntries(CLASSES.map((c) => [c, mix(c, e, here)])); for (const k in FAST) delete FAST[k]; Object.assign(FAST, hasty(here)); if (here !== 'cn') for (const k in FAST) FAST[k] *= (MIX.hwy.car[k] || 0) / (mix('car', 'hwy', 'cn')[k] || 1); CARS.splice(0, CARS.length, ...plainList(here)); }
export const hurry = () => LANES.hurry; // km/h of those who come up from behind far too fast,
export const rushing = () => LANES.rush; // and of the one that is a danger (dangers/list/rush.js)
export const FAR = { hwy: 520, city: 300, rural: 430 }, BACK = { hwy: 340, city: 170, rural: 230 };
// Beyond this distance a vehicle is only a dot: scenes may be set up there without anyone noticing.
export const seen = (S) => ({ hwy: 185, city: 125, rural: 165 })[S.env] * (S.look === 'fog' ? 0.6 : 1);
fill();
export { MIX };
// Where on the pavement somebody walks who goes that way (h: 0 with the traffic, π against it), so that people pass each other instead of walking through: away from the road or next to it.
export const walkAt = (S, h) => { const [a, b] = ENVS[S.env].walk, m = Math.min(0.225, (b - a - 0.06) / 2), c = (a + b) / 2; return Math.cos(h) > 0 ? range(S, c + m, b) : range(S, a, c - m); };
