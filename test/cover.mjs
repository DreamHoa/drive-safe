// How a long trip goes for different kinds of driver: node test/cover.mjs [hwy|city|rural] [minutes] [level] [core]
import { EVENTS } from '../site/js/drive/index.js';
import { MORE } from '../site/js/dangers/index.js';
import { drive } from './driver.mjs';
const level = process.argv[4] || 'max', core = process.argv[5] === 'core'; // core: leave out MORE of js/dangers/index.js
const env = process.argv[2] || 'hwy', min = +(process.argv[3] || 25), LIM = { hwy: 120, city: 55, rural: 70 }[env], LOOK = ['day', 'rain', 'night', 'dusk', env === 'city' ? 'day' : 'fog'];
const slow = { rain: 0.82, fog: 0.6, night: 0.92 };
for (const [name, o] of [['眼观六路', { head: 2.2, r: 0.9, looks: true, wander: 5, k: 0.97 }], ['普通', { head: 1.4, r: 1.3, looks: true, wander: 5, k: 1.02 }], ['不看镜子', { head: 1.2, r: 1.3, looks: false, wander: 5, k: 1.05 }], ['走神', { head: 0.9, r: 2.4, looks: false, wander: 7, k: 1.1 }]]) {
  let t = 0, n = 0, dist = 0, k = 0, all = null; const used = core ? Object.fromEntries(MORE.map((d) => [d.id, 1e6])) : {}, by = {}, cr = {}, plain = {}, pool = EVENTS.filter((d) => d.env.includes(env) && !(core && MORE.includes(d)));
  while (t < min * 60) {
    const look = LOOK[k % 5], { S } = drive({ env, look, level, seed: 17 * ++k + 3, used, time: Math.min(240, min * 60 - t + 5), ...o, speed: LIM * o.k * (o.looks ? slow[look] || 1 : 1), each: (S) => { if (!all && pool.every((d) => used[d.id])) all = t + S.t; } });
    t += S.t; dist += S.dist; for (const d of S.done) if (d.id) { n++; by[d.id] = (by[d.id] || 0) + 1; if (d.how === 'crash') cr[d.id] = (cr[d.id] || 0) + 1; } else plain[d.name] = (plain[d.name] || 0) + 1;
  }
  const c = Object.values(cr).reduce((a, b) => a + b, 0);
  console.log(`${env} ${name}: ${(dist / t * 3.6).toFixed(0)} km/h, 每 ${(t / n).toFixed(0)} 秒一次, 撞 ${c}/${n} (${(c / n * 100).toFixed(0)}%), ${all ? (all / 60).toFixed(1) + ' 分钟遇全' : '缺 ' + pool.filter((d) => !used[d.id]).map((d) => d.id)}\n   ${pool.map((d) => `${d.id} ${cr[d.id] || 0}/${by[d.id] || 0}`).join('  ')}\n   其他 ${JSON.stringify(plain)}`);
}
