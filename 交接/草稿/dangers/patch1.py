p='/home/claude/drive-safe/test/more.mjs'; t=open(p).read()
t=t.replace("""//   node test/more.mjs wx [runs]""","""//   node test/more.mjs tab [runs] [road|all] [id,id…|core|more|-] [look,look…] [why]   the fairness table: every kind by itself at the
//       speed limit (rain 0.82 of it), attentive driver, day, rain and night; 看 = how often it was already counted as noticed while a
//       bend still hid it (must be 0); why lists every crash with its seed
//   node test/more.mjs wx [runs]""",1)
t=t.replace("import { MORE } from '../site/js/events-more.js';","import { MORE } from '../site/js/events-more.js';\nimport { EVENTS } from '../site/js/sim.js';\nimport { sight } from '../site/js/road.js';",1)
t=t.replace("""} else for (const d of MORE) for""","""} else if (what === 'tab') {
  const road = process.argv[4] || 'all', W = process.argv[5] || '-', looks = (process.argv[6] || 'day,rain,night').split(','), why = process.argv.includes('why'), want = (d) => (W === '-' ? true : W === 'core' ? !MORE.includes(d) : W === 'more' ? MORE.includes(d) : W.split(',').includes(d.id)), sum = {};
  for (const env of ['hwy', 'city', 'rural']) for (const d of EVENTS) { if (!['all', env].includes(road) || !d.env.includes(env) || !fits(d, env) || !want(d)) continue; const row = [], list = []; let no = 0, hid = 0;
    for (const look of looks) { if (d.looks && !d.looks.includes(look)) { row.push('  –  '); continue; } let n = 0, c = 0, o = 0, none = 0; for (let i = 1; i <= N; i++) {
      let was = null; const at = [], { S } = drive({ env, country, only: d.id, look, seed: i * 31 + 5, speed: ENVS[env].limit * (look === 'rain' ? 0.82 : 1), head: 2, r: 1.2, looks: true, wander: d.id === 'merge_both' ? 6 : 14, time: 60, straight: i % 2 === 0, each: (S, M) => { const E = S.ev; if (E && E !== was && E.onset !== null) { was = E; const a = S.actors.find((q) => q.id === E.haz[0]); if (a && a.s > S.ego.s && !sight(S, a.s - (a.l / 2) * Math.sign(a.s - S.ego.s), a.x)) { hid++; at.push('藏'); } } answer(1.2)(S, M); honest(S); } });
      let k = 0; for (const e of S.done) if (e.id) { n++; k++; if (e.how === 'crash') { c++; list.push(`${look} ${i * 31 + 5}: ${S.hit.kind}${S.hit.rear ? ' 后' : S.hit.side ? ' 侧' : ''} ${(S.hit.v * 3.6).toFixed(0)} km/h t=${S.t.toFixed(0)} gap0=${e.gap0?.toFixed(0)} v0=${(e.v0 * 3.6).toFixed(0)}${i % 2 ? '' : ' 直'}`); } } else { o++; list.push(`${look} ${i * 31 + 5}: 其他 ${e.name} ${S.hit.kind} t=${S.t.toFixed(0)}`); } if (!k) none++; }
      const s = (sum[look] ??= [0, 0]); s[0] += c; s[1] += n; row.push(`${c}/${n}${o ? '+' + o : ''}`); if (c > 0.1 * n) no = 1; if (!n) no ||= 2; }
    if (no === 1) bad++; console.log(`${['✓', '✗ 撞', '– 没来'][no]} ${country} ${env.padEnd(5)} ${d.id.padEnd(13)} ${looks.map((l, i) => `${LOOKS[l].name} ${row[i].padEnd(7)}`).join(' ')}${hid ? ` 看 ${hid}` : ''}`); if (why) for (const l of list) console.log('      ' + l);
  }
  console.log(Object.entries(sum).map(([k, [c, n]]) => `${LOOKS[k].name} ${c}/${n}`).join('  '));
} else for (const d of MORE) for""",1)
open('/home/claude/scratch/more/more.new.mjs','w').write(t)
