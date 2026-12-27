// The outline of a puddle, also used for spilt dust.
import { keep } from '../kit/materials.js';
import * as T from '../kit/tex.js';
import { px, sm } from '../kit/tex.js';

export const pondAlpha = () => keep('pondA', () => { const n = 256, a = T.tileNoise(n, 5), b = T.tileNoise(n, 17); return T.canvasTex(n, n, (g) => px(g, n, (x, y, i) => { const X = (x - 0.5) * 2, Y = (y - 0.5) * 2, e = 1 - (Math.abs(X) ** 3 + Math.abs(Y) ** 2.6) + (a[i] - 0.5) * 1.5 + (b[i] - 0.5) * 0.55, k = 255 * sm(0.1, 0.42, e) * Math.min(1, 14 * Math.min(x, 1 - x, y, 1 - y)); return [k, k, k, 255]; }), { srgb: false }); });
