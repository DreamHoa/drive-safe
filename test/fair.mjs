// Is every danger survivable? A driver at a normal speed and distance who reacts in 1.2 s must
// get through nearly always; one who reacts far too late should not. node test/fair.mjs [env|all] [runs] [id,id…|core|more|-] [cn|ph]
import { EVENTS } from '../site/js/sim.js';
import { MORE } from '../site/js/events-more.js';
import { drive } from './driver.mjs';
const country = process.argv[5] || 'cn', W = process.argv[4] === '-' ? '' : process.argv[4], want = (d) => !W || (W === 'core' ? !MORE.includes(d) : W === 'more' ? MORE.includes(d) : W.split(',').includes(d.id));
const envs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['hwy', 'city', 'rural'], N = +(process.argv[3] || 10), SP = { cn: { hwy: 108, city: 50, rural: 62 }, ph: { hwy: 92, city: 42, rural: 55 } }[country]; let bad = 0; const sum = { a: [0, 0], l: [0, 0], other: 0 };
for (const env of envs) for (const d of EVENTS.filter((q) => q.env.includes(env) && want(q))) {
  const row = [];
  for (const [r, looks, look, k] of [[1.2, true, d.looks ? 'night' : 'day', d.looks ? 0.85 : 1], [1.2, true, 'rain', 0.8], [2.6, false, d.looks ? 'night' : 'day', 1.1]]) {
    let n = 0, c = 0, t = 0, o = 0; for (let i = 1; i <= N; i++) { const { S } = drive({ env, country, only: d.id, look, seed: i * 31 + 5, speed: SP[env] * k, head: looks ? 2 : 1, r, looks, wander: 6, time: 45, straight: i % 2 === 0 }); t += S.t; for (const e of S.done) if (e.id) { n++; if (e.how === 'crash') c++; } else o++; } row.push([n, c, t / Math.max(n, 1), o]);
  }
  const [a, w, l] = row; for (const [k, q] of [['a', a], ['a', w], ['l', l]]) { sum[k][0] += q[1]; sum[k][1] += q[0]; } sum.other += l[3]; const fail = (a[1] + w[1]) / Math.max(a[0] + w[0], 1) > 0.1 || a[0] + w[0] < 3; if (fail) bad++;
  console.log(`${fail ? '✗' : '✓'} ${env.padEnd(5)} ${d.id.padEnd(14)} 专心 晴 ${a[1]}/${a[0]} 雨 ${w[1]}/${w[0]}  走神 ${l[1]}/${l[0]}  每 ${a[2].toFixed(0)}s  其他 ${a[3] + w[3]}/${l[3]}`);
}
const p = ([c, n]) => `${c}/${n} (${(c / Math.max(n, 1) * 100).toFixed(0)}%)`; console.log(`合计 专心 ${p(sum.a)}  走神 ${p(sum.l)}，另有 ${sum.other} 次是没看就变道、被追尾等`);
console.log(bad ? `${bad} 项不合格` : '全部合格'); process.exit(bad ? 1 : 0);
