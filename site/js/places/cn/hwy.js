// A Chinese motorway. One tile of 420 m, repeated; lanes, barriers and verges are where sim/countries/cn.js expects them.
// The order of the lines counts: each part takes numbers from the same stream of chance (kit/tex.js), so a new part goes last
// if the rest is to stay as it is.
import { mergeG } from '../../models/kit/shape.js';
import { strip, dashes, piece } from '../kit/ground.js';
import { land } from '../kit/land.js';
import { guardRail } from '../kit/rail.js';
import { tufts } from '../kit/tufts.js';
import { belt } from './parts/belt.js';
import { distanceSign } from './parts/distance-sign.js';
import { gantry } from './parts/gantry.js';
import { hills } from './parts/hills.js';
import { limitSign120 } from './parts/limit-sign.js';
import { overbridge } from './parts/overbridge.js';
import { reflectors } from './parts/reflectors.js';

export const hwy = {
  P: 420, N: 4, back: 1, hall: [15, 31, 9], // length of a tile, how many, how many stay behind the car for the mirrors; distance of the walls right and left, and their height, for reflections
  tile(view, tile, P) {
    const m = view.m;
    piece(view, tile, strip(-8.2, 9.0, P, 0, 4, 6), m.hwy); piece(view, tile, strip(-26.6, -9.3, P, 0), m.hwy); piece(view, tile, strip(-10.3, -7.1, P, 0.06), m.dirt);
    const w = [strip(-5.79, -5.63, P, 0.012, 1), strip(5.63, 5.79, P, 0.012, 1), strip(-11.9, -11.74, P, 0.012, 1), strip(-23.3, -23.14, P, 0.012, 1)]; for (const x of [-1.875, 1.875, -15.6, -19.35]) w.push(...dashes(P, x, 6, 9, 0.15)); piece(view, tile, mergeG(w), m.white);
    guardRail(view, tile, P, 9.15, 1); guardRail(view, tile, P, -7.0, -1); guardRail(view, tile, P, -10.4, 1); guardRail(view, tile, P, -26.8, -1);
    land(view, tile, P, 9.0, 330, m.grass, 9, -0.12, 1, 0.55); land(view, tile, P, -26.6, -330, m.grass, 9, -0.12, -1, 0.55); tufts(view, tile, P, 3000, [[9.5, 17, 0.62], [-10, -7.4, 0.3], [-31, -27.2, 0.08]]);
    belt(view, tile, P); reflectors(view, tile, P);
  },
  far(view, root) { hills(view, root, 'hwy'); },
  marks: [[1400, 260, gantry], [1400, 960, overbridge], [700, 90, limitSign120], [700, 500, distanceSign]], // every so many metres, starting at: what
};
