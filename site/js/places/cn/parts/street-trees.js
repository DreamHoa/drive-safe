// Trees along the pavement.
import * as T from '../../../models/kit/tex.js';
import { mergeG } from '../../../models/kit/shape.js';
import { box, piece, small } from '../../kit/ground.js';
import { plant } from '../../kit/plants.js';

export function streetTrees(view, tile, P) {
  const m = view.m, rr = T.rr, H = P / 2, env = 'city';
  const t = [], pit = []; for (const s of [1, -1]) for (let z = 24; z < H - 2; z += 9) { t.push([5.6, s * z, rr(6.4, 8.4), rr(0, 6), 0.1], [-15.5, s * z, rr(6.4, 8.4), rr(0, 6), 0.1]); pit.push(box(1.2, 0.02, 1.2, 5.6, 0.155, s * z), box(1.2, 0.02, 1.2, -15.5, 0.155, s * z)); } plant(view, tile, env, 'ash', t.filter((_, i) => i % 5 < 3)); plant(view, tile, env, 'oak', t.filter((_, i) => i % 5 > 2)); small(piece(view, tile, mergeG(pit), m.dirt));
}
