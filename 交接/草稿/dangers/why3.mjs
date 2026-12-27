// node why3.mjs ids env look n country : arm tries / reasons
import { drive } from '/home/claude/drive-safe/test/driver.mjs'; import { byId, ENVS, leader } from '/home/claude/drive-safe/site/js/sim.js'; import { setCountry } from '/home/claude/drive-safe/site/js/traffic.js';
const [ids, env, look, n, country] = process.argv.slice(2); setCountry(country);
for (const id of ids.split(',')) { const d = byId[id], arm = d.arm, q = {}; const inc = (k) => (q[k] = (q[k] || 0) + 1); let never = 0, t = 0;
 d.arm = (S, E) => { const f = leader(S), r = arm(S, E); inc(r !== false ? 'ARM' : f && f.gap < 75 ? 'no(leader<75)' : S.ego.v < 6 ? 'no(slow)' : 'no'); return r; };
 for (let i = 1; i <= n; i++) { let last = null; const { S } = drive({ env, country, only: id, look, seed: i * 31 + 5, speed: ENVS[env].limit * (look === 'rain' ? 0.82 : 1), head: 2, r: 1.2, looks: true, wander: 14, time: 60, straight: i % 2 === 0, each(S) { if (last && !S.ev && last.onset === null) inc(last.fake ? 'fake' : 'cancel'); if (S.ev && S.ev !== last) { S.ev._on = 0; } if (S.ev && S.ev.onset !== null && !S.ev._on) { S.ev._on = 1; inc('LIVE'); } last = S.ev; } }); if (!S.done.some((x) => x.id)) never++; t += S.t; }
 d.arm = arm; console.log(id, env, look, country, JSON.stringify(q), 'never', never + '/' + n); }
