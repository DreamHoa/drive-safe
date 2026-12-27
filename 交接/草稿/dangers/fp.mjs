// node fp.mjs <root> [ids] : hash of everything the simulation does, per kind, road and weather
import { createHash } from 'crypto'; const root = process.argv[2], ids = (process.argv[3] || '').split(',').filter(Boolean);
const { EVENTS } = await import(root + '/site/js/sim.js'), { drive } = await import(root + '/test/driver.mjs'); const LIM = { hwy: 108, city: 45, rural: 66 };
for (const d of EVENTS) for (const env of d.env) { if (ids.length && !ids.includes(d.id)) continue; let o = d.id.padEnd(14) + env.padEnd(6);
  for (const look of ['day', 'rain', 'night']) { const h = createHash('md5'); let n = 0; for (let i = 1; i <= 4; i++) { let k = 0; const { S } = drive({ env, only: d.id, look, seed: i * 37 + 11, speed: LIM[env] * (look === 'rain' ? 0.85 : 1), head: 1.8, r: 1.2, looks: true, wander: 10, time: 50, each: (S) => { if (k++ % 10 === 0) h.update(JSON.stringify([S.ego.s, S.ego.x, S.ego.v, S.actors.map((a) => [a.id, a.kind, a.s, a.x, a.u, a.h, a.color])], (k, v) => (typeof v === "number" ? +v.toFixed(4) : v))); } }); n += S.done.filter((q) => q.id).length; } o += ` ${look}:${h.digest('hex').slice(0, 8)}/${n}`; }
  console.log(o); }
