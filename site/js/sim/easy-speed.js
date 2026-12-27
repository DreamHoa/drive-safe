// The speed at which people take the bends.
import { WRAP, curve } from './road.js';

// ---- bends ----------------------------------------------------------------
// The speed at which people take the road at s, going in direction dir: 0.22 g sideways, and slowing down in time.
// The same as bendSpeed() in road.js, but looked up in a table and for both directions.
const STEP = 5, SIDE = 2.2, EASE = 1.5, tables = {};
function bendTable(S) {
  const key = S.country + S.env; if (tables[key]) return tables[key]; const n = WRAP / STEP, v = Array.from({ length: n }, (_, i) => { const k = Math.abs(curve(S.env, S.country, i * STEP)); return k > 1e-5 ? Math.min(99, Math.sqrt(SIDE / k)) : 99; }), f = Float32Array.from(v), b = Float32Array.from(v);
  for (let i = 2 * n - 1; i >= 0; i--) { const p = i % n, q = (p + 1) % n; f[p] = Math.min(f[p], Math.sqrt(f[q] ** 2 + 2 * EASE * STEP)); } for (let i = 0; i < 2 * n; i++) { const p = i % n, q = (p + n - 1) % n; b[p] = Math.min(b[p], Math.sqrt(b[q] ** 2 + 2 * EASE * STEP)); }
  return (tables[key] = { f, b });
}
export function easySpeed(S, s, dir = 1) { const t = bendTable(S), n = WRAP / STEP, i = ((Math.floor(s / STEP) % n) + n) % n; return (dir > 0 ? t.f : t.b)[i] * (S.mu < 0.7 ? 0.9 : 1); }
