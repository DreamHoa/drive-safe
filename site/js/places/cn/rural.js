// A Chinese country road. One tile of 240 m, repeated; see hwy.js.
import { mergeG } from '../../models/kit/shape.js';
import { strip, dashes, piece } from '../kit/ground.js';
import { land } from '../kit/land.js';
import { tufts } from '../kit/tufts.js';
import { avenue } from './parts/avenue.js';
import { farmhouses } from './parts/farmhouses.js';
import { hills } from './parts/hills.js';
import { limitSign70 } from './parts/limit-sign-rural.js';
import { poles } from './parts/poles.js';

export const rural = {
  P: 240, N: 6, back: 2, hall: [8.5, 12, 11],
  tile(view, tile, P) {
    const m = view.m;
    piece(view, tile, strip(-6.5, 3.0, P, 0, 4, 3), m.rural); piece(view, tile, mergeG([strip(1.62, 1.75, P, 0.012, 1), strip(-5.25, -5.12, P, 0.012, 1)]), m.white); piece(view, tile, mergeG(dashes(P, -1.75, 4, 6, 0.14)), m.yellow); piece(view, tile, strip(2.9, 6.6, P, -0.02, 4, 3), m.dirt); piece(view, tile, strip(-10.1, -6.4, P, -0.02, 4, 3), m.dirt);
    land(view, tile, P, 5.6, 330, m.field, 3, -0.05); land(view, tile, P, -9.2, -330, m.field, 3, -0.05, -1); tufts(view, tile, P, 2600, [[3.5, 10, 0.55], [-14, -7, 0.45]]);
    avenue(view, tile, P); poles(view, tile, P); farmhouses(view, tile);
  },
  far(view, root) { hills(view, root, 'rural'); },
  marks: [[600, 200, limitSign70]],
};
