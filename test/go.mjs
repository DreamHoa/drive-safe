// The one command for testing: looks at what has changed and runs only what can have been affected, on every core.
//   node test/go.mjs            what changed since the last time everything passed (quick look; whatever is doubtful is repeated with 10 runs)
//   node test/go.mjs lead_brake,dog      just these dangers, both countries
//   node test/go.mjs quick      everything, quick look       node test/go.mjs full   everything with 10 runs, and the real page: before publishing
// Prints one line for each group and the details only of what failed. No check is softer here than in the tests it calls.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process';
import { EVENTS, ENVS } from '../site/js/drive/index.js'; import { setCountry } from '../site/js/sim/index.js';
const root = path.resolve(import.meta.dirname, '..'), arg = process.argv[2] || '', t0 = Date.now(), full = arg === 'full', every = full || arg === 'quick', named = arg && !every ? arg.split(',') : null, MARK = root + '/.git/ds-tested', TIMES = root + '/.git/ds-times.json';
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: root, encoding: 'utf8' }).trim(), read = (f) => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return ''; } };
if (named) for (const n of named) if (!EVENTS.some((d) => d.id === n)) { console.log(`没有叫 ${n} 的突发情况`); process.exit(2); }

// ---- what has changed
const head = git('rev-parse', 'HEAD'), since = read(MARK); let changed = [], all = every;
if (!named && !every) { if (!since) all = true; else { try { changed = [...new Set((git('diff', '--name-only', since, '--', 'site', 'test') + '\n' + git('ls-files', '-o', '--exclude-standard', '--', 'site', 'test')).split('\n').filter(Boolean))]; } catch { all = true; } } }
const hit = (re) => all || changed.some((f) => re.test(f)), list = /^site\/js\/dangers\/list\/(\w+)\.js$/, one = named || [...new Set(changed.map((f) => list.exec(f)?.[1]).filter(Boolean))];
const rules = !named && hit(/^site\/js\/(core|sim|drive)\/|^site\/js\/dangers\/(kit|moves|index)|^test\/(driver|fair)\.mjs/), only = (c) => !all && changed.filter((f) => /^site\/js\/(core|sim|drive|dangers)\//.test(f)).every((f) => f.startsWith(`site/js/sim/countries/${c}`)); // only the numbers of one country: the other is left alone

// ---- the jobs
const jobs = [], times = JSON.parse(read(TIMES) || '{}'), add = (group, name, cmd, o = {}) => jobs.push({ group, name, cmd, ...o });
const fair = (env, id, c, n, quick) => ['node', ['test/fair.mjs', env, String(n), id, c, 'why'], quick ? { ATTENTIVE: '1' } : {}];
if (!named) add('结构', 'structure', ['node', ['test/structure.mjs']]);
if (!named && hit(/^site\/js\/models\/|^site\/models\/|^test\/fleet/)) add('车型', 'fleet', ['node', ['test/fleet.test.mjs']]);
if (!named && hit(/^site\/js\/app\/|^site\/index\.html|^test\/startup/)) add('启动', 'startup', ['node', ['test/startup.test.mjs']]);
const parts = [...read(root + '/test/sim.test.mjs').split('\nconst parts = {')[1].matchAll(/^  (\w+)(?:\(\) \{|: )/gm)].map((m) => m[1]); // whatever parts that test has
if (!named) for (const p of rules || hit(/^test\/sim\.test/) ? parts : [...(one.length ? ['kinds'] : []), ...(hit(/^site\/models\/fleet\.json/) ? ['traffic'] : [])]) add('车流和手感', p, ['node', ['test/sim.test.mjs', p]]);
for (const c of ['cn', 'ph']) { if (rules && !every && only(c === 'cn' ? 'ph' : 'cn')) continue; setCountry(c); for (const env of ['hwy', 'city', 'rural']) for (const d of EVENTS) if (d.env.includes(env) && (!d.fits || d.fits(ENVS[env])) && (rules || one.includes(d.id))) add('躲得掉', `${c} ${env} ${d.id}`, fair(env, d.id, c, full ? 10 : 2, !full), { again: full ? null : fair(env, d.id, c, 10) }); }
const page = 'keys,crash,bend,event,trip,replay,end,phone,left,land,practice'.split(','); if (full) for (const p of page) add('真实网页', 'play ' + p, ['bash', ['交接/slot.sh', 'node', 'test/play.cjs', path.join(os.tmpdir(), 'ds-play', p), p]], { slow: true });

// ---- run them, the longest first; the page is drawn in software and wants the machine to itself, so it comes last, two at a time
const run = ([cmd, a, env]) => new Promise((done) => { const t = Date.now(), c = spawn(cmd, a, { cwd: root, env: { ...process.env, ...env } }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('error', (e) => done({ code: 1, o: String(e), s: 0 })); c.on('close', (code) => done({ code, o, s: (Date.now() - t) / 1000 })); });
const doubt = (o) => /^✗/m.test(o) || [...o.matchAll(/专心 晴 (\d+)\/\d+ 雨 (\d+)\/\d+(?: 夜 (\d+)\/)?/g)].some((m) => +m[1] + +m[2] + +(m[3] || 0) > 0); // a single crash is enough to look again properly
const failed = []; let again = 0;
const pool = async (l, n) => { l.sort((a, b) => (times[b.name] ?? 99) - (times[a.name] ?? 99)); await Promise.all(Array.from({ length: n }, async () => { for (let j; (j = l.shift()); ) { let r = await run(j.cmd); if (!full) times[j.name] = r.s; if (j.again && (r.code || doubt(r.o))) { again++; r = await run(j.again); } if (r.code) { failed.push(j); console.log(`✗ ${j.name}\n${r.o.trim().split('\n').filter((q) => !/^(✓|  ok )/.test(q) && !/^(合计|全部|\d+ 项)/.test(q)).slice(0, 15).map((q) => '    ' + q).join('\n')}`); } } })); };
if (!jobs.some((j) => j.name !== 'structure')) console.log('改动不影响模拟和界面，只查结构');
await pool(jobs.filter((j) => !j.slow), os.cpus().length); await pool(jobs.filter((j) => j.slow), 2); fs.writeFileSync(TIMES, JSON.stringify(times));
for (const g of new Set(jobs.map((j) => j.group))) { const n = jobs.filter((j) => j.group === g).length, b = failed.filter((j) => j.group === g).length; console.log(`${b ? '✗' : '✓'} ${g}：${n - b}/${n} 过`); }
if (again) console.log(`（${again} 种快查时撞过或出现太少，已各跑 10 趟再判）`); if (!failed.length && !named) fs.writeFileSync(MARK, head);
console.log(`${failed.length ? '没过：' + failed.map((j) => j.name).join('、') : '全过'}（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`); process.exit(failed.length ? 1 : 0);
