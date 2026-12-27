// The dangers in MORE (js/dangers/index.js) one at a time: do they come up, can they be answered, does traffic recover?
//   node test/more.mjs [id or road, or all] [runs]
//   ✗ 撞: attentive drivers crash too often; ✗ 慢: it is fair but comes late or not at all in some of the drives
//   add ph anywhere for the Philippines
//   node test/more.mjs tab [runs] [road|all] [id,id…|core|more|-] [look,look…] [why]   the fairness table: every kind by itself at the
//       speed limit (rain 0.82 of it), attentive driver, day, rain and night; 看 = how often it was already counted as noticed while a
//       bend still hid it (must be 0); why lists every crash with its seed
//   node test/more.mjs bends [runs] [id,id…]   things behind bends: same attentive driver (1.2 s, only brakes) taking the bends at the easy speed,
//       a third faster, at 1.7 times that speed (and 1.4 times the limit), and the same with 1.9 s reaction: the first must have time, the last must not
//       刹得住的最高: from that distance, with that reaction and full brakes, the highest speed (km/h) that still stops short of something standing there
//   node test/more.mjs wx [runs] [id,id…]   things lying on the road, every kind of weather, driving at the speed limit
import { setCountry, dirOf } from '../site/js/sim/index.js';
import { ENVS, LOOKS, byId, laneOf, laneFree, me, gapTo } from '../site/js/drive/index.js';
import { MORE } from '../site/js/dangers/index.js';
import { EVENTS } from '../site/js/drive/index.js';
import { sight } from '../site/js/sim/road.js';
import { drive } from './driver.mjs';
const ph = process.argv.indexOf('ph'), country = ph > 1 ? 'ph' : 'cn'; if (ph > 1) process.argv.splice(ph, 1); setCountry(country);
const what = process.argv[2] || 'all', N = +(process.argv[3] || 8), SP = { cn: { hwy: 108, city: 50, rural: 62 }, ph: { hwy: 92, city: 32, rural: 54 } }[country], fits = (d, env) => !d.fits || d.fits(ENVS[env]); let bad = 0;
// The right answer where braking or changing lane, which the shared driver knows, is not all there is to it.
const answer = (r) => (S, M) => {
  const E = S.ev, on = E && E.onset !== null && S.t - E.onset >= r; if (!on) { if (laneOf(S, S.ego.x) < -1 && S.env !== 'rural' && S.t > (M.back ??= S.t + 12) && laneFree(S, me(S), 0, 12, 9)) { M.lane = 0; M.moveT = S.t + 6; M.back = undefined; } // keeps right again after overtaking
    if (S.env === 'rural' && S.ego.x > 1.5 && M.lane === 0 && (!laneFree(S, me(S), 0, 8, 12) || (S.ego.v < 5 && S.ego.x > ENVS.rural.shoulder - 0.45 && S.actors.some((a) => a.role === 'traffic' && dirOf(a) > 0 && Math.abs(a.x) < 1.6 && a.s < S.ego.s && S.ego.s - a.s < 12 + a.u * 7)))) { M.lane = ENVS.rural.shoulder; M.moveT = S.t + 0.5; } // looks behind before pulling back onto the road, from a standstill a good way back
    if (E === null && S.only === 'merge_both' && S.t > (M.next ??= 5) && Math.abs(M.lane - S.ego.x) < 0.4) { // this one only happens to people who change lane: do so every eight seconds or so
      const l = ENVS[S.env].lanes, i = l.indexOf(laneOf(S, S.ego.x)), x = [l[i - 1], l[i + 1]].sort(() => ((S.t | 0) % 2 ? 1 : -1)).find((q) => q !== undefined && laneFree(S, me(S), q, 12, 9)); if (x !== undefined) { M.lane = x; M.moveT = S.t + 4; M.next = S.t + 8; } }
    if (M.mine) { M.mine = 0; M.lane = laneOf(S, S.ego.x); } return; }
  const to = { curve_line: ENVS[S.env].edges[1] - 0.05, narrow: E.far ? 1.6 : undefined }[E.id]; if (to !== undefined) { M.lane = to; M.mine = 1; }
  if (['blind_spot', 'bike_side', 'filter_moto'].includes(E.id)) { M.lane = laneOf(S, S.ego.x); M.moveT = S.t + 1; } // stay put
  if (E.id === 'merge_both' && !M.mine) { M.lane = laneOf(S, S.ego.x - (E.to - S.ego.x) * 0.4); M.mine = 1; M.moveT = S.t + 3; }
};
// The shared driver follows whatever solid thing is ahead from 160 m, a rock in the dark included. Here it knows
// nothing of it before live() has said that it can be made out (and of what is left lying there, 40 m before).
const honest = (S) => {
  const E = S.ev, on = E && E.onset !== null, hid = on ? [] : S.actors.filter((a) => a.solid && a.s > S.ego.s && (['debris', 'static', 'crosser', 'works'].includes(a.role) || a.kind === 'tractor') && gapTo(S, a) > 40);
  if (!S.eyes) { let v = S.inp; S.eyes = 1; Object.defineProperty(S, 'inp', { configurable: true, get: () => v, set: (q) => { v = q; if (S.all) { S.actors = S.all; S.all = null; } for (const a of S.slow || []) a.u = 0; S.slow = null; } }); } // step() sees everything again
  if (on) { S.slow = S.actors.filter((a) => a.kind === 'pothole' && E.haz.includes(a.id)); for (const a of S.slow) a.u = S.ego.v - Math.sqrt(Math.max(0, S.ego.v ** 2 - (a.max * 0.8) ** 2)); } // nobody stops dead for a hole: brake down to a speed at which it can be driven over (the driver reckons with closing speeds, hence the root)
  if (hid.length) { S.all = S.actors; S.actors = S.all.filter((a) => !hid.includes(a)); }
};
// Whatever is fixed to the road is hardest at the speed limit and where it shows late. A careful driver keeps to
// the limit in the dry and slows down as the law and good sense ask in rain and fog; the last column (not judged)
// is someone who drives at the limit whatever the weather.
if (what === 'wx') {
  const ids = (process.argv[4] || 'pothole_hwy,closure,water_rock,pothole_rural,narrow,unlit').split(','), slow = { rain: 0.82, fog: 0.6 }, only = process.argv[5];
  for (const id of ids) for (const env of byId[id].env.filter((q) => fits(byId[id], q))) for (const look of byId[id].looks || Object.keys(LOOKS)) {
    if (only && !only.split(',').includes(look)) continue;
    const row = [1.2, 1.2].map((r, k) => { const q = { n: 0, c: 0, o: 0, g: 0, v: 0, why: {} }; if (k && !slow[look]) return null; for (let i = 1; i <= N || (q.n < N && i <= N * 3); i++) {
      const { S } = drive({ env, country, only: id, look, seed: i * 31 + 5, speed: ENVS[env].limit * (k ? 1 : slow[look] || 1), head: 2, r, looks: true, wander: 14, time: 60, straight: i % 2 === 0, each: (S, M) => { answer(r)(S, M); honest(S); } });
      for (const e of S.done) { const c = e.how === 'crash'; if (c && !e.id) e.name += S.hit.kind; if (e.id) { q.n++; q.g += e.gap0; q.v += e.v0 * 3.6; if (c) { q.c++; const w = `${S.hit.kind}${S.hit.rear ? ' 后' : S.hit.side ? ' 侧' : ''} ${(S.hit.v * 3.6).toFixed(0)}${i % 2 ? '' : ' 直'}`; q.why[w] = (q.why[w] || 0) + 1; } } else { q.o++; q.why['其他 ' + e.name] = (q.why['其他 ' + e.name] || 0) + 1; } }
    } return q; }), [a, b] = row, fail = a.n < N / 2 || a.c / a.n > 0.1; if (fail) bad++;
    console.log(`${fail ? '✗' : '✓'} ${env.padEnd(5)} ${id.padEnd(13)} ${LOOKS[look].name} ${(ENVS[env].limit * (slow[look] || 1)).toFixed(0).padStart(3)} km/h  撞 ${a.c}/${a.n}  看见时 ${(a.g / Math.max(a.n, 1)).toFixed(0)} 米、${(a.v / Math.max(a.n, 1)).toFixed(0)} km/h  其他 ${a.o}  ${b ? `不减速的人 ${b.c}/${b.n}  ` : ''}${JSON.stringify(a.why)}`);
  }
} else if (what === 'tab') {
  const road = process.argv[4] || 'all', W = process.argv[5] || '-', looks = (process.argv[6] || 'day,rain,night').split(','), why = process.argv.includes('why'), want = (d) => (W === '-' ? true : W === 'core' ? !MORE.includes(d) : W === 'more' ? MORE.includes(d) : W.split(',').includes(d.id)), sum = {};
  for (const env of ['hwy', 'city', 'rural']) for (const d of EVENTS) { if (!['all', env].includes(road) || !d.env.includes(env) || !fits(d, env) || !want(d)) continue; const row = [], list = []; let no = 0, hid = 0;
    for (const look of looks) { if (d.looks && !d.looks.includes(look)) { row.push('  –  '); continue; } let n = 0, c = 0, o = 0, none = 0; for (let i = 1; i <= N; i++) {
      let was = null; const { S } = drive({ env, country, only: d.id, look, seed: i * 31 + 5, speed: ENVS[env].limit * (look === 'rain' ? 0.82 : 1), head: 2, r: 1.2, looks: true, wander: d.id === 'merge_both' ? 6 : 14, time: 60, straight: i % 2 === 0, each: (S, M) => { const E = S.ev; if (E && E !== was && E.onset !== null) { was = E; const a = S.actors.find((q) => q.id === E.haz[0]); if (a && a.s > S.ego.s && [0, 4].every((q) => !sight(S, a.s - a.l / 2 - q, a.x))) { hid++; list.push(`${look} ${i * 31 + 5}: 还看不见就算开始 ${a.kind} ${gapTo(S, a).toFixed(0)} 米 t=${S.t.toFixed(0)}`); } } answer(1.2)(S, M); honest(S); } });
      let k = 0; for (const e of S.done) if (e.id) { n++; k++; if (e.how === 'crash') { c++; list.push(`${look} ${i * 31 + 5}: ${S.hit.kind}${S.hit.rear ? ' 后' : S.hit.side ? ' 侧' : ''} ${(S.hit.v * 3.6).toFixed(0)} km/h t=${S.t.toFixed(0)} gap0=${e.gap0?.toFixed(0)} v0=${(e.v0 * 3.6).toFixed(0)}${i % 2 ? '' : ' 直'}`); } } else { o++; list.push(`${look} ${i * 31 + 5}: 其他 ${e.name} ${S.hit.kind} t=${S.t.toFixed(0)}`); } if (!k) none++; }
      const s = (sum[look] ??= [0, 0]); s[0] += c; s[1] += n; row.push(`${c}/${n}${o ? '+' + o : ''}`); if (c > 0.1 * n) no = 1; if (!n) no ||= 2; }
    if (no === 1) bad++; console.log(`${['✓', '✗ 撞', '– 没来'][no]} ${country} ${env.padEnd(5)} ${d.id.padEnd(13)} ${looks.map((l, i) => `${LOOKS[l].name} ${row[i].padEnd(7)}`).join(' ')}${hid ? ` 看 ${hid}` : ''}`); if (why) for (const l of list) console.log('      ' + l);
  }
  console.log(Object.entries(sum).map(([k, [c, n]]) => `${LOOKS[k].name} ${c}/${n}`).join('  '));
} else if (what === 'bends') {
  for (const id of (process.argv[4] || 'bend_stop,bend_walk,curve_line,slow_farm').split(',')) for (const env of byId[id].env.filter((q) => fits(byId[id], q))) for (const look of ['day', 'rain', 'night']) {
    const row = [[1, 1.2], [1.33, 1.2], [1.7, 1.2], [1.7, 1.9]].map(([k, r]) => { let n = 0, c = 0, g = 0, v = 0, o = 0, vm = 0; for (let i = 1; i <= N; i++) { const { S } = drive({ env, country, only: id, look, seed: i * 31 + 5, speed: ENVS[env].limit * (look === 'rain' ? 0.82 : 1) * (1 + (k - 1) * 0.6), bend: k, head: 2, r, looks: true, wander: 14, time: 60, straight: true, each: (S, M) => { answer(k > 1 && id === 'curve_line' ? 1e9 : r)(S, M); honest(S); } }); for (const e of S.done) if (e.id) { n++; g += e.gap0; v += e.v0 * 3.6; const b = 2 * S.mu * 9.81 * 0.95; vm += 3.6 * (Math.sqrt((r * b) ** 2 / 4 + b * Math.max(e.gap0 - 2, 0)) - (r * b) / 2); if (e.how === 'crash' && !S.hit.rear) c++; } else o++; } return `${(c + '/' + n).padEnd(5)} (${(g / Math.max(n, 1)).toFixed(0)} 米、${(v / Math.max(n, 1)).toFixed(0)} km/h，刹得住的最高 ${(vm / Math.max(n, 1)).toFixed(0)}${o ? `，其他 ${o}` : ''})`; });
    console.log(`${country} ${env.padEnd(5)} ${id.padEnd(11)} ${LOOKS[look].name}  弯道车速 ${row[0]}  快三成 ${row[1]}  快七成 ${row[2]}  快七成又慢半拍 ${row[3]}`);
  }
} else for (const d of MORE) for (const env of d.env) {
  if (!['all', env, d.id].includes(what) || !fits(d, env)) continue; const row = [];
  for (const [r, looks, look, k] of [[1.2, true, d.looks ? 'night' : 'day', d.looks ? 0.88 : 1], [1.2, true, 'rain', 0.8], [2.6, false, d.looks ? 'night' : 'day', 1.12]]) {
    if (d.looks && look === 'rain') { row.push({ n: 0, c: 0, t: 0, o: 0, first: [], tries: 0 }); continue; }
    const q = { n: 0, c: 0, t: 0, o: 0, first: [], tries: 0, v: 0, m: 0, why: {} }; for (let i = 1; i <= N; i++) {
      let f0 = null, last = null; const { S } = drive({ env, country, only: d.id, look, seed: i * 31 + 5, speed: SP[env] * k, head: looks ? 2 : 1, r, looks, wander: d.id === 'merge_both' ? 6 : 14, time: 60, each: (S, M) => { if (S.ev && S.ev !== last) { last = S.ev; q.tries++; } if (f0 === null && S.ev && S.ev.onset !== null) f0 = S.t; answer(looks ? r : 1e9)(S, M); honest(S); } });
      q.first.push(f0 ?? 99); q.t += S.t; q.m += S.dist; for (const e of S.done) if (e.id) { q.n++; if (e.how === 'crash') { q.c++; const w = `${S.hit.kind}${S.hit.rear ? ' 后' : S.hit.side ? ' 侧' : ''}`; q.why[w] = (q.why[w] || 0) + 1; } } else { q.o++; q.why['其他 ' + e.name] = (q.why['其他 ' + e.name] || 0) + 1; }
    } row.push(q);
  }
  const [a, w, l] = row, n = a.n + w.n, med = [...a.first, ...w.first].sort((x, y) => x - y), fail = (a.c + w.c) / Math.max(n, 1) > 0.1 || n < N || med[Math.floor(med.length * 0.75)] > 35 || a.o + w.o > 0.1 * n + 1; if (fail) bad++;
  console.log(`${(a.c + w.c) / Math.max(n, 1) > 0.1 ? '✗ 撞' : fail ? '✗ 慢' : '✓'} ${env.padEnd(5)} ${d.id.padEnd(13)} 专心 晴 ${a.c}/${a.n} 雨 ${w.c}/${w.n}  走神 ${l.c}/${l.n}  首次 ${med[med.length >> 1].toFixed(0)}s(${med.at(-1) > 90 ? `${med.filter((t) => t > 90).length}/${med.length} 趟没来` : `最慢 ${med.at(-1).toFixed(0)}`})  布置 ${a.tries + w.tries}  其他 ${a.o + w.o}/${l.o}  均速 ${((a.m + (w.m || 0)) / (a.t + w.t) * 3.6).toFixed(0)}  ${JSON.stringify([a.why, w.why, l.why])}`);
}
console.log(bad ? `${bad} 项不合格` : '全部合格');
