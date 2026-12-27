// What stands in the open shops of the street houses. The pictures are painted by build/ph/shops.py into empty corners of city.webp;
// here the back and side walls behind each shop opening get theirs, and freezers, crates and counters are put in as boxes.
import * as THREE from '../../../lib/three.module.js';
import { GEO } from './stock.js';

const W = 4096, PIC = { // left, top, width, height in pixels, and how many metres that is
  a: [3584, 0, 512, 384, 3, 2.65], b: [3584, 384, 512, 384, 3, 2.65], food: [3584, 768, 512, 384, 3, 2.65], work: [3072, 2688, 512, 384, 3, 2.65],
  fridge: [3584, 2688, 128, 384], crates: [3712, 2688, 200, 200], sacks: [3912, 2688, 184, 200], counter: [3712, 2888, 384, 184], freezer: [3072, 3072, 232, 128], freezer2: [3304, 3072, 232, 128], side: [3536, 3072, 100, 128, 1.5, 2.65], cartons: [3636, 3072, 96, 128], red: [3502, 3112, 28, 28], blue: [3270, 3112, 28, 28] };
const RURAL = { sachets: [2880, 1088, 336, 128], crates2: [2880, 1331, 66, 148] }; // in rural.webp
// house -> rooms: [x0, x1, y0, y1, depth of the back wall, of the opening, picture, metres to start at (x, y), turned round]; boxes: [picture, x0, x1, y0, y1, z0, z1]
const stool = (c, x, z) => [[c, x - 0.15, x + 0.15, 0.41, 0.45, z - 0.15, z + 0.15], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c, x + i * 0.14 - 0.02, x + i * 0.14 + 0.02, 0, 0.41, z + j * 0.14 - 0.02, z + j * 0.14 + 0.02]), [c, x - 0.14, x + 0.14, 0.16, 0.19, z - 0.13, z + 0.13]]; // a plastic stool
const SHOPS = {
  c1: { rooms: [[-4.5, -1.65, 0.15, 2.95, -1.1, 0, 'a', 0, 0]] },
  c2: { rooms: [[-0.6, 1.7, 0.9, 2.55, -0.8, 0, 'a', 0.35, 0.95, 1]] },
  c3: { rooms: [[-4.2, -1.3, 0.12, 2.6, -1.4, 0, 'food', 0, 0], [1.8, 4.2, 0.95, 2.5, -0.7, 0, 'a', 0.5, 1.05]], boxes: [['counter', -4.1, -2.2, 0.12, 1.32, -0.8, -0.22], ['cartons', -2.05, -1.4, 0.12, 1.0, -0.75, -0.3]] },
  c4: { rooms: [[-5.5, -2.4, 0.1, 3, -4.2, -2.6, 'food', 0, 0, 1], [2.4, 5.5, 0.1, 3, -3.7, -2.6, 'b', 0, 0]], boxes: [['counter', -5.4, -3.25, 0.1, 1.35, -3.4, -2.75], ['fridge', -3.15, -2.48, 0.1, 2.05, -3.4, -2.75], ['crates', 4.3, 5.4, 0.1, 1.2, -3.2, -2.75]] },
  c5: { rooms: [[-5.1, -2.7, 0.35, 3, -1.5, 0, 'a', 0, 0], [-2.5, -0.1, 0.35, 3, -1.5, 0, 'b', 0.6, 0], [0.1, 2.5, 0.35, 3, -1.5, 0, 'a', 0.6, 0, 1], [2.7, 5.1, 0.35, 3, -1.5, 0, 'b', 0, 0, 1]], cut: [[-5.1, 2.3, 0.45, 1.95, -0.03, -0.01]],
    boxes: [['freezer', -5.0, -3.42, 0.35, 1.22, -0.8, -0.12], ['fridge', -3.38, -2.74, 0.35, 2.3, -0.8, -0.12], ['crates', -2.45, -1.25, 0.35, 1.51, -0.55, -0.12], ['cartons', -0.8, -0.14, 0.35, 1.25, -0.6, -0.15], ['freezer2', 0.2, 1.75, 0.35, 1.21, -0.8, -0.12], ['sacks', 2.75, 4.7, 0.35, 1.42, -0.75, -0.12]] },
  c6: { rooms: [[-5.8, -1.8, 0.06, 3.3, -1.8, 0, 'work', 0, 0]] },
  c7: { rooms: [[-4.8, -1.5, 0.05, 2.4, -1.8, 0, 'work', 0, 0, 1], [-1.1, 1.3, 0.95, 2.3, -0.6, 0, 'a', 0, 1.15], [1.7, 4.7, 0.05, 2.4, -1.6, 0, 'food', 0, 0]], boxes: [['counter', 1.8, 3.95, 0.05, 1.3, -0.75, -0.2], ['cartons', 4.0, 4.65, 0.05, 0.95, -0.7, -0.25], ...stool('red', 2.46, 1.6), ...stool('blue', 3.86, 1.6), ...stool('red', 3.05, 1.72), ...stool('blue', 2.3, 0.55), ...stool('red', 4.2, 0.6)], cut: [[2, 4.6, -0.02, 0.46, 1.4, 1.8]] },
  r3: { rooms: [], strips: [0.12, -2.5, 0.25], cut: [[1.38, 2.64, -0.02, 0.3, 0.54, 0.96]], boxes: [['crates2', 2.52, 2.93, 0, 0.87, 0.06, 0.38]] },
};
const at = (n, u, v) => { const p = PIC[n] || RURAL[n], H = PIC[n] ? 3200 : 1920, q = 0.006; return [(p[0] + p[2] * (q + u * (1 - 2 * q))) / W, (p[1] + p[3] * (1 - q - v * (1 - 2 * q))) / H]; }; // u to the right, v up, 0..1
const near = (a, b) => Math.abs(a - b) < 0.02, inside = (a, lo, hi) => a > lo - 0.02 && a < hi + 0.02;

export function refit() {
  for (const n in SHOPS) { const g = GEO[n], s = SHOPS[n]; if (!g) continue; const p = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
    for (const [x0, x1, y0, y1, z, front, pic, sx, sy, turn] of s.rooms) { const [, , , , mw, mh] = PIC[pic], w = Math.min(1 - sx / mw, (x1 - x0) / mw), h = Math.min(1 - sy / mh, (y1 - y0) / mh);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = p.getZ(i); if (!inside(x, x0, x1) || !inside(y, y0, y1) || !inside(q, z, front)) continue; const v = (y - y0) / (y1 - y0);
        if (N.getZ(i) > 0.9 && near(q, z)) { const u = (x - x0) / (x1 - x0); uv.setXY(i, ...at(pic, sx / mw + w * (turn ? 1 - u : u), sy / mh + h * v)); }
        else if (Math.abs(N.getX(i)) > 0.9 && (near(x, x0) || near(x, x1))) uv.setXY(i, ...(pic === 'a' && near(x, turn ? x1 : x0) ? at('a', 0.02 + (front - q) / mw, sy / mh + h * v) : at('side', (front - q) / 1.8, sy / mh + (1 - sy / mh) * v))); } }
    if (s.strips) { const [z, x0, d] = s.strips; for (let i = 0; i < p.count; i++) if (near(p.getZ(i), z) && N.getZ(i) > 0.9 && p.getY(i) > 1.5 && p.getY(i) < 2.4) { const k = Math.floor((p.getX(i) - x0 + 0.03) / d), u = (p.getX(i) - x0 - k * d) / 0.13; uv.setXY(i, ...at('sachets', (Math.min(13, k) + 0.04 + 0.92 * u) / 14, (p.getY(i) - 1.55) / 0.85)); } } // what hangs before the window of the sari-sari store
    const I = [...g.index.array], P = [...p.array], M = [...N.array], U = [...uv.array];
    for (const [x0, x1, y0, y1, z0, z1] of s.cut || []) { const off = (i) => p.getX(i) >= x0 && p.getX(i) <= x1 && p.getY(i) >= y0 && p.getY(i) <= y1 && p.getZ(i) >= z0 && p.getZ(i) <= z1; for (let i = I.length - 3; i >= 0; i -= 3) if (off(I[i]) && off(I[i + 1]) && off(I[i + 2])) I.splice(i, 3); } // plain coloured blocks from the first version
    for (const [pic, x0, x1, y0, y1, z0, z1] of s.boxes || []) { const quad = (c, n, t) => { const b = P.length / 3; c.forEach((q, i) => { P.push(...q); M.push(...n); U.push(...at(pic, ...t[i])); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[0, 0], [0.12, 0], [0.12, 1], [0, 1]]);
      quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[0.88, 0], [1, 0], [1, 1], [0.88, 1]]);
      quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[0, 0.95], [1, 0.95], [1, 1], [0, 1]]); }
    g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); }
}
