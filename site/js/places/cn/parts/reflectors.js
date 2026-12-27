// Small reflectors on the guard rails.
import { mergeG } from '../../../models/kit/shape.js';
import { box, piece, small } from '../../kit/ground.js';

export function reflectors(view, tile, P) {
  const m = view.m;
  const refl = []; for (let z = -P / 2; z < P / 2; z += 20) refl.push(box(0.09, 0.09, 0.03, 9.05, 0.95, z), box(0.09, 0.09, 0.03, -6.9, 0.95, z)); small(piece(view, tile, mergeG(refl), m.yellow));
}
