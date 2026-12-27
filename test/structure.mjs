// Is everything where it belongs? node test/structure.mjs      (what the folders are for: 交接/并行开发.md)
// Finds: a module that reaches across a boundary, modules that need each other in a circle, a list that names a file which is not
// there or not the other way round, a model file without a maker, and files that belong to nobody or to two at once.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), site = root + '/site/', JS = site + 'js/', M = site + 'models/', bad = []; let checks = 0;
const ok = (v, t) => { checks++; if (!v) bad.push(t); return v; }, there = (p) => fs.existsSync(p), json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const walk = (d, end) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + e.name + '/', end) : e.name.endsWith(end) ? [d + e.name] : []));

// ---- who may use whom: each folder only what stands behind it. The simulation knows nothing of pictures.
const MAY = { core: [], sim: ['core'], dangers: ['sim', 'core'], drive: ['dangers', 'sim', 'core'], models: ['core'], places: ['models', 'sim', 'core'], view: ['places', 'models', 'sim', 'core'], app: ['view', 'drive', 'sim', 'core'] };
// Inside a folder: one model does not use another, one danger not another, one country not another. What several need stands in kit/.
const SHARED = ['models/people/body.js', 'models/kit/'], ALLOWED = { // the few exceptions, each with its reason
  'models/special/tractor.js': ['models/signs/triangle.js'], // the triangle on its back
  'models/index.js': ['models/'], // hands out all of them
  'places/index.js': ['places/cn/', 'places/ph/'], // the list of countries
  'places/ph/': ['models/cars/jeepney.js'], // comes and goes with the country
};
const allow = (f, g) => SHARED.some((s) => g.startsWith(s)) || Object.entries(ALLOWED).some(([a, l]) => (f === a || (a.endsWith('/') && f.startsWith(a))) && l.some((x) => g.startsWith(x)));
const files = walk(JS, '.js').map((p) => path.relative(JS, p)), code = Object.fromEntries(files.map((f) => [f, fs.readFileSync(JS + f, 'utf8')])), uses = {};
const out = (f) => new Set([...code[f].matchAll(/^export (?:default )?(?:async )?(?:function\*? |class )(\w+)/gm)].map((m) => m[1]).concat([...code[f].matchAll(/^export (?:const|let) ([^\n]*)/gm)].flatMap((m) => [...m[1].matchAll(/(?:^|, )(\w+) = /g)].map((q) => q[1])), [...code[f].matchAll(/^export \{ ([^}]*) \}/gm)].flatMap((m) => m[1].split(',').map((q) => q.trim().split(' as ').at(-1))), /^export default/m.test(code[f]) ? ['default'] : [], [...code[f].matchAll(/^export \* from '([^']+)'/gm)].flatMap((m) => [...out(path.normalize(path.join(path.dirname(f), m[1])))])));
for (const f of files) {
  const list = [...code[f].matchAll(/^(?:import|export) ((?:[^'"\n;]*? from )?)'(\.[^']+)'/gm)].map((m) => [m[1], m[2]]).concat([...code[f].matchAll(/\bimport\('(\.[^']+)'\)/g)].map((m) => ['', m[1], 1])); uses[f] = [];
  for (const [what, to, late] of list) {
    const g = path.normalize(path.join(path.dirname(f), to)); if (g.startsWith('../lib/')) { ok(there(JS + g), `${f}：没有 ${to}`); ok(['models', 'places', 'view'].includes(f.split('/')[0]), `${f} 不该用画图的库：只有 models、places、view 可以`); continue; }
    if (!ok(code[g], `${f}：没有 ${to} 这个文件`)) continue; if (!late) uses[f].push(g); const a = f.split('/')[0], b = g.split('/')[0]; if (a !== b) ok(MAY[a].includes(b), `${f} 用了 ${g}：${a}/ 只能用 ${MAY[a].join('、') || '自己'}`);
    const names = /\{([^}]*)\}/.exec(what); if (names) { const has = out(g); for (const n of names[1].split(',').map((q) => q.trim().split(' as ')[0]).filter(Boolean)) ok(has.has(n), `${f}：${g} 里没有 ${n}`); }
    const [, p, q] = f.split('/'), [, r, s] = g.split('/'); if (a === b && s && (a === 'models' || a === 'places') && p !== r && r !== 'kit') ok(allow(f, g), `${f} 用了 ${g}：${a}/ 里各个文件夹互不相干，共用的放 ${a}/kit/`); if (f.startsWith('dangers/list/')) ok(!g.startsWith('dangers/list/'), `${f} 用了另一种突发情况 ${g}：共用的放 dangers/kit/`);
    if (a === b && q && p === r && a === 'models' && !['kit', 'cars', 'people', 'cabin', 'trees'].includes(p)) ok(!/^export default/m.test(code[g]) || allow(f, g), `${f} 用了另一个模型 ${g}：共用的放到一个没有 default 的文件里`);
  }
}
for (const f of files) ok(files.length && f.split('/')[0] in MAY && f.includes('/'), `${f} 不在任何一层里`), ok(/^\/\//.test(code[f]), `${f} 第一行要写它是做什么的`);
{ const state = {}, go = (f, way) => { if (state[f] === 2) return; if (state[f] === 1) { ok(false, '互相依赖：' + [...way.slice(way.indexOf(f)), f].join(' → ')); return; } state[f] = 1; for (const g of uses[f] || []) go(g, [...way, f]); state[f] = 2; }; for (const f of files) go(f, []); checks++; }
{ const seen = new Set(), go = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of code[f].matchAll(/import\('(\.[^']+)'\)/g)) go(path.normalize(path.join(path.dirname(f), m[1]))); uses[f].forEach(go); }; go('app/startup.js'); for (const q of Object.values({ ...json(M + 'things.json').kinds, ...json(M + 'fleet.json').kinds })) if (q.make && code[`models/${q.make}.js`]) go(`models/${q.make}.js`); for (const f of files) ok(seen.has(f), `${f} 没有人用`); }

// ---- the lists
const things = json(M + 'things.json').kinds, fleet = json(M + 'fleet.json'), trees = json(M + 'trees.json').kinds, places = json(M + 'places.json'), makers = new Set();
for (const [k, q] of Object.entries({ ...things, ...fleet.kinds })) { if (q.make) { const f = `models/${q.make}.js`; makers.add(f); if (ok(code[f], `${k}：没有 js/${f}`)) ok(/^export default/m.test(code[f]), `js/${f} 要有 export default，返回做好的模型`); } if (q.file) ok(there(M + q.file.replace(/\.glb$/, '') + '.glb'), `${k}：没有 models/${q.file}`); if (things[k]) ok(Array.isArray(q.size) && q.size.length === 2 && q.size.every((v) => v > 0), `things.json：${k} 缺 size（长、宽）`); }
for (const k in things) ok(!fleet.kinds[k], `${k} 同时写在 things.json 和 fleet.json 里`); for (const f of files) if (/^models\/(people|animals|riders|special|things|road|signs)\//.test(f) && /^export default/m.test(code[f])) ok(makers.has(f), `js/${f} 没有写进 things.json 或 fleet.json`);
for (const n in fleet.files) ok(there(`${M}cars/${n}.glb`), `fleet.json 的 files 里有 ${n}，但是没有 models/cars/${n}.glb`); for (const f of fs.readdirSync(M + 'cars')) ok(fleet.files[f.replace('.glb', '')], `models/cars/${f} 没有写进 fleet.json 的 files`);
for (const k in trees) for (const f of ['mesh.bin', 'bark.webp', 'leaf.webp']) ok(there(`${M}trees/${k}/${f}`), `没有 models/trees/${k}/${f}`); for (const d of fs.readdirSync(M + 'trees')) ok(trees[d], `models/trees/${d} 没有写进 trees.json`);
for (const c of ['cn', 'ph']) for (const [n, f] of Object.entries(places[c])) ok(there(M + f.replace(/\.glb$/, '') + '.glb'), `places.json：${n} 没有 models/${f}`);
{ const { EVENTS } = bad.length ? { EVENTS: null } : await import('../site/js/dangers/index.js').catch((e) => (ok(false, `突发情况读不出来：${String(e.message).split('\n')[0]}`), {})); if (EVENTS) { const ids = EVENTS.map((d) => d.id), have = fs.readdirSync(JS + 'dangers/list').map((f) => f.replace('.js', '')); for (const h of have) ok(ids.includes(h), `dangers/list/${h}.js 没有写进 dangers/index.js`); for (const i of ids) ok(have.includes(i), `${i}：文件名要和 id 一样`); ok(new Set(ids).size === ids.length, '有两种突发情况用了同一个 id'); } }

// ---- every file has exactly one owner (交接/paths.sh)
try {
  const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean), own = {};
  for (const l of execFileSync('bash', ['-c', '. 交接/paths.sh; for a in "${!P[@]}"; do echo "$a ${P[$a]}"; done'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)) { const [who, ...spec] = l.split(' '); for (const f of git('ls-files', '-co', '--exclude-standard', '--', ...spec)) (own[f] ??= []).push(who); for (const s of spec) if (!s.startsWith(':')) ok(there(path.join(root, s)), `交接/paths.sh：${who} 名下没有 ${s}`); }
  for (const f of git('ls-files', '-co', '--exclude-standard', '--', 'site', 'test', 'build')) if (there(path.join(root, f))) { ok(own[f], `${f} 没有主人，写进 交接/paths.sh`); ok(!(own[f]?.length > 1), `${f} 有两个主人：${own[f]}`); }
} catch (e) { console.log('（没有 git 或 bash，跳过文件归属的检查）', String(e.message).split('\n')[0]); }

if (bad.length) { console.log(bad.slice(0, 200).map((b) => '✗ ' + b).join('\n')); console.log(`有 ${bad.length} 处不对`); process.exit(1); }
console.log(`✓ 结构没问题（${files.length} 个文件，${checks} 项检查）`);
