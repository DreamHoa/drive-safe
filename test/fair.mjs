// Is every danger survivable? A driver at a normal speed and distance who reacts in 1.2 s must
// get through nearly always (day, rain, night); one who reacts far too late should not. node test/fair.mjs [env|all] [runs] [id,id…|core|more|-] [cn|ph] [why: list every crash]
// ATTENTIVE=1 leaves out the late driver, who does not count for passing (test/go.mjs).
import { EVENTS, ENVS } from '../site/js/drive/index.js';
import { setCountry } from '../site/js/sim/index.js';
import { MORE } from '../site/js/dangers/index.js';
import { drive } from './driver.mjs';
const country = process.argv[5] || 'cn', why = process.argv[6] === 'why', W = process.argv[4] === '-' ? '' : process.argv[4], want = (d) => !W || (W === 'core' ? !MORE.includes(d) : W === 'more' ? MORE.includes(d) : W.split(',').includes(d.id));
const envs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['hwy', 'city', 'rural'], N = +(process.argv[3] || 10), SP = { cn: { hwy: 108, city: 50, rural: 62 }, ph: { hwy: 92, city: 33, rural: 55 } }[country]; setCountry(country); let bad = 0; const sum = { a: [0, 0], l: [0, 0], other: 0 };
for (const env of envs) for (const d of EVENTS.filter((q) => q.env.includes(env) && (!q.fits || q.fits(ENVS[env])) && want(q))) {
  const row = [], list = [];
  for (const [r, looks, look, k] of [[1.2, true, d.looks ? 'night' : 'day', d.looks ? 0.85 : 1], [1.2, true, 'rain', 0.8], [1.2, true, d.looks ? 'rain' : 'night', d.looks ? 0.8 : 0.9], [2.6, false, d.looks ? 'night' : 'day', 1.1]]) {
    if (!looks && process.env.ATTENTIVE) { row.push([0, 0, 0, 0]); continue; }
    let n = 0, c = 0, t = 0, o = 0; for (let i = 1; i <= N; i++) { const { S } = drive({ env, country, only: d.id, look, seed: i * 31 + 5, speed: SP[env] * k, head: looks ? 2 : 1, r, looks, wander: 6, time: 45, straight: i % 2 === 0 }); t += S.t; for (const e of S.done) { if (e.id) { n++; if (e.how === 'crash') c++; } else o++; if (looks && e.how === 'crash') list.push(`${look} seed ${i * 31 + 5}: ${e.id ? '' : '其他 '}${S.hit.kind}${S.hit.rear ? ' 后' : S.hit.side ? ' 侧' : ''} ${(S.hit.v * 3.6).toFixed(0)} km/h`); } } row.push([n, c, t / Math.max(n, 1), o]);
  }
  const [a, w, m, l] = row; for (const [k, q] of d.looks ? [['a', a], ['a', w], ['l', l]] : [['a', a], ['a', w], ['a', m], ['l', l]]) { sum[k][0] += q[1]; sum[k][1] += q[0]; } sum.other += l[3]; const at = (q) => q[1] / Math.max(q[0], 1), fail = at([a[0] + w[0] + m[0], a[1] + w[1] + m[1]]) > 0.1 || [a, w, m].some((q) => q[1] > 1 && at(q) > 0.1) || a[0] + w[0] < 3; if (fail) bad++;
  console.log(`${fail ? '✗' : '✓'} ${env.padEnd(5)} ${d.id.padEnd(14)} 专心 晴 ${a[1]}/${a[0]} 雨 ${w[1]}/${w[0]} ${d.looks ? '' : `夜 ${m[1]}/${m[0]} `} 走神 ${l[1]}/${l[0]}  每 ${a[2].toFixed(0)}s  其他 ${a[3] + w[3] + (d.looks ? 0 : m[3])}/${l[3]}`); if (why) for (const q of list) console.log('      ' + q);
}
const p = ([c, n]) => `${c}/${n} (${(c / Math.max(n, 1) * 100).toFixed(0)}%)`; console.log(`合计 专心 ${p(sum.a)}  走神 ${p(sum.l)}，另有 ${sum.other} 次是没看就变道、被追尾等`);
console.log(bad ? `${bad} 项不合格` : '全部合格'); process.exit(bad ? 1 : 0);
