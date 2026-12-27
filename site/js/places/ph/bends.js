// Signs before bends.
import * as THREE from '../../../lib/three.module.js';
import { WRAP, bends } from '../../sim/road.js';
import { post } from './street.js';
import { Tile } from './tile.js';

// before a tight bend a warning sign, along its outside a row of arrow boards. Templates are shared, every bend gets its own copy
export function bendMarks(w, env, L, R, warn, arrows) {
  const made = {}, get = (key, f) => (made[key] ??= (() => { const t = new Tile(w, 240); f(t); return t.done('', 0); })()), out = [], put = (key, off, f) => { const all = new THREE.Group(); all.add(get(key, f).clone()); out.push({ g: all, every: WRAP, off: ((off % WRAP) + WRAP) % WRAP }); };
  for (const b of bends(env, 'ph')) { const left = b.dir < 0; if (b.r < warn) put('w' + b.dir, b.s - 55, (t) => post(t, 'posty', 'w_curve', R, 2.35, 0, 0, 0.8, { shape: 'tri', flip: left }));
    if (b.r < arrows) { const n = Math.min(8, Math.max(4, Math.round((b.end - b.s) / 10))); put(`a${b.dir}${n}`, (b.s + b.end) / 2, (t) => { for (let i = 0; i < n; i++) post(t, 'post', 'chev', left ? R + 0.05 : L - 0.05, 1.45, (i - (n - 1) / 2) * 8.5, left ? 0.25 : -0.25, 0.5, { flip: left }); }); } } // left bend: the outside is on the right
  return out;
}
