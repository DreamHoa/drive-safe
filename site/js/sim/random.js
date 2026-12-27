// Chance: every drive has its own seed, so the same drive can be made again.
export function rnd(S) {
  let t = (S.seed = (S.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (S, a, b) => a + (b - a) * rnd(S);
export const pick = (S, list) => list[Math.floor(rnd(S) * list.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
