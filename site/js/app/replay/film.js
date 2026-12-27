// The film of the last seconds: twenty plain snapshots a second. Playing them back only draws, nothing is simulated again.
import { study, kept } from '../explain/limit.js';
import { game } from '../state.js';
import { soft } from '../words.js';

// ======== replay: the last seconds again ========
// Twenty plain snapshots a second are kept. Playing them back only draws, nothing is simulated again.
const film = [], RATE = 0.05, FILM = 15, CLIPS = 10, LIVE = ['s', 'x', 'y', 'h', 'sway', 'u', 'open', 'spin', 'brake', 'ind', 'flash', 'hazard', 'horn', 'siren', 'scared'], TOLD = { see: '危险出现', brake: '你开始刹车', steer: '你开始打方向', last: '最晚该刹车', hit: '相撞' };

export function roll() { // whatever has not changed since the last snapshot is shared with it
  const e = game.S.ego, m = new Map(), old = film.at(-1)?.m; for (const a of game.S.actors) { if (a.hidden || a.s - e.s > 420 || a.s - e.s < -160) continue; const p = old?.get(a.id); m.set(a.id, p && LIVE.every((k) => p[k] === a[k]) ? p : { ...a }); }
  film.push({ t: game.S.t, m, ego: { ...e }, set: game.S.set, scrape: game.S.scrape, spray: game.S.spray, look: game.inp.look || 0 }); while (film[0].t < game.S.t - FILM) film.shift();
}
export function keep(r) { // cut the seconds around this danger out of the film
  if (r.id && !r.rear && game.snap && !(r.how === 'crash' && game.S.hit.rear)) study(r); const k = kept.get(r) ?? {}; kept.set(r, k); if (k.clip) return;
  const hit = r.how === 'crash' ? game.S.hit : null, t0 = r.id && game.lastEv ? game.lastEv.onset : null, end = hit ? hit.t + (soft(hit.kind) ? -0.04 : 1) : Math.min(game.S.t, t0 + 10), from = Math.max(end - 13, Math.min(end - 8, (t0 ?? 1e9) - 1.5), film[0]?.t ?? 0), frames = film.filter((f) => f.t >= from - RATE && f.t <= end + RATE); if (end - from < 1) return;
  const marks = [], add = (kind, t, name = TOLD[kind]) => t >= from - 0.01 && t <= end + 0.06 && marks.push({ kind, t, name });
  if (t0 !== null) { add('see', t0); if (r.brake !== null && !r.early) add('brake', t0 + r.brake); if (r.steer !== null) add('steer', t0 + r.steer); }
  else { const l = frames.filter((f) => f.t < hit.t); let i = l.findLastIndex((f) => f.ego.p > 0.08); if (i > 0 && hit.t - l[i].t < 1.5) { while (i > 0 && l[i - 1].ego.p > 0.08) i--; if (i) add('brake', l[i].t); } if (hit.lane || r.title?.startsWith('变道')) { const x = l.at(-1)?.ego.x, q = l.findLast((f) => Math.abs(f.ego.x - x) > 0.9); if (q) add('steer', q.t, '你开始变道'); } }
  if (hit) add('hit', hit.t); const old = [...kept.values()].filter((q) => q.clip); if (old.length >= CLIPS) old[0].clip = null;
  k.clip = { env: game.S.env, look: game.world.look ?? game.S.look, frames, from, end, t0, marks, hit, haz: hit && !t0 ? [hit.id] : [...(game.lastEv?.haz ?? [])], rear: !!(r.rear || hit?.rear) };
}
export const lastClip = () => [...kept].findLast(([, k]) => k.clip)?.[0];
const mix = (a, b, k) => a + (b - a) * k, TWO = Math.PI * 2, bend = (a, b, k) => a + ((((b - a) % TWO) + Math.PI * 3) % TWO - Math.PI) * k;
export function between(A, B, k) { // the drive at a moment between two snapshots
  const d = B.ego.s - A.ego.s, j = Math.abs(d) > 100 ? Math.round(d - A.ego.v * (B.t - A.t)) : 0, ego = { ...A.ego }; for (const q of ['x', 'v', 'psi', 'vy', 'beta', 'st', 'p', 'th', 'a', 'ay', 'rpm']) ego[q] = mix(A.ego[q], B.ego[q], k); ego.s = mix(A.ego.s, B.ego.s - j, k);
  const actors = []; for (const [id, a] of A.m) { const b = B.m.get(id); if (!b || a === b) { actors.push(a); continue; } const o = { ...a }; for (const q of ['x', 'y', 'u', 'sway', 'open', 'spin']) if (typeof a[q] === 'number' && typeof b[q] === 'number') o[q] = mix(a[q], b[q], k); o.s = mix(a.s, b.s - j, k); o.h = bend(a.h, b.h, k); actors.push(o); }
  return { t: mix(A.t, B.t, k), env: game.rp.c.env, look: game.rp.c.look, side: game.S.side, country: game.S.country, ego, actors, set: A.set, scrape: A.scrape, spray: A.spray, ev: null, hit: null };
}
export { film, RATE, TOLD };
