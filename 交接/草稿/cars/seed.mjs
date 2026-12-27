// fingerprint of seeded drives: node seed.mjs <repo root>
import { createHash } from 'node:crypto';
const R = process.argv[2], { createDrive, step } = await import(R + '/site/js/sim.js'), T = await import(R + '/site/js/traffic.js');
await import(R + '/site/js/events-more.js').catch(() => 0);
const own = new Set(['truck', 'flatbed', 'bus', 'taxi']);
for (const c of ['cn', 'ph']) { T.setCountry(c); for (const env of ['hwy', 'city', 'rural']) { const h = createHash('md5'), n = {}; for (let seed = 1; seed <= 6; seed++) { const S = createDrive({ env, look: seed % 2 ? 'day' : 'night', seed: seed * 77 }), seen = new Set();
  for (let i = 0; i < 60 * 60 && !S.hit; i++) { const v = T.ENVS[env].limit / 3.6 * .8; step(S, { thr: S.ego.v < v ? .4 : 0, brk: 0, steer: 0, analog: true }, 1 / 60); for (const a of S.actors) if (!seen.has(a.id)) { seen.add(a.id); n[a.kind] = (n[a.kind] || 0) + 1; h.update([a.id, a.kind, a.l, a.w, own.has(a.kind) ? '' : a.color].join()); } if (i % 20 === 0) h.update(S.actors.map((a) => [a.id, a.s, a.x, a.u].join()).join(';') + S.ego.s + S.seed); } }
  console.log(c, env, h.digest('hex'), JSON.stringify(n).slice(0, 170)); } }
