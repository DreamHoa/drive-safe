// The latest moment at which a full brake would still have done. Works it out by driving the same seconds again and again,
// which is slow, so it is done in small pieces while nobody is driving.
import { step } from '../../drive/index.js';
import { game } from '../state.js';

export const found = []; // who wants to know when one has been worked out: found.push((r) => ...)
// Runs the seconds after the danger showed again and again. That is slow, so it is done in small pieces while nobody is driving.
export const kept = new Map(), work = []; // record of a danger -> { clip, snap, last }; last is undefined until it has been worked out
function* brakeLimit(snap, max = 3) {
  const ok = function* (r) { const s = structuredClone(snap), t0 = s.t; s.frozen = 1; for (let n = 1; s.t - t0 < 7 && !s.hit && s.ego.v > 0.1; n++) { const b = s.t - t0 >= r - 1e-6; s.set = b ? null : s.ego.v; step(s, { thr: 0, brk: b ? 1 : 0, steer: 0, hard: true }, 1 / 60); if (n % 12 === 0) yield; } return !s.hit || s.hit.rear; };
  let best = null, top = max + 0.1; for (let r = 0; r < max + 0.01; r += 0.3) if (yield* ok(r)) best = r; else { top = r; break; }
  if (best === null) return null; const b = best; for (const q of [0.1, 0.2]) if (b + q < top - 0.01 && b + q <= max + 0.01 && (yield* ok(b + q))) best = b + q; else break; return best;
}
export function study(r, first) { const k = kept.get(r) ?? {}; kept.set(r, k); if (k.last !== undefined || k.gen) return k; k.gen = brakeLimit(game.snap); work[first ? 'unshift' : 'push'](r); return k; }
export function limitNow(r) { const k = study(r, true); while (k.gen) grind(r); return k.last; }
function grind(r) { const k = kept.get(r), q = k.gen.next(); if (!q.done) return; k.last = q.value; k.gen = null; work.splice(work.indexOf(r), 1); for (const f of found) f(r); }
export function think(ms) { const end = performance.now() + ms; while (work.length && performance.now() < end) grind(work[0]); }
// Seconds between the player's brake and that moment: positive is what was left, null when there is nothing to compare.
export const spare = (r) => { const l = kept.get(r)?.last; return r.rear || r.how === undefined || l === undefined || l === null || (r.brake === null && !r.early) || !r.id ? null : l - (r.early ? 0 : r.brake); };
