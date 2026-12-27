// Checks site/models/fleet.json against the files that are really there: node test/fleet.test.mjs
import fs from 'node:fs';
import { FLEET, KINDS, FILES, mix, hasty, plainList, modelOf, filesFor, sizeOf } from '../site/js/core/fleet.js';
const dir = new URL('../site/models/', import.meta.url), CLASSES = ['car', 'lorry', 'bus', 'trike', 'bike'], KNOWN = ['name', 'class', 'size', 'models', 'share', 'fast', 'pick', 'colors', 'livery', 'extra', 'slow', 'call', 'make', 'soft'], PARTS = ['hi', 'mid', 'lo', 'wheel', 'tail', 'brake', 'ind', 'head', 'drl', 'shadow'];
let bad = 0, n = 0; const ok = (t, what) => { n++; if (!t) { bad++; console.log('✗ ' + what); } };
const nodes = (f) => { const b = fs.readFileSync(f); if (b.toString('latin1', 0, 4) !== 'glTF') return null; return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))).nodes.map((q) => q.name); };
for (const [k, v] of Object.entries(KINDS)) {
  ok(CLASSES.includes(v.class), `${k}: class 要是 ${CLASSES.join('、')} 之一`); for (const f in v) ok(KNOWN.includes(f), `${k}: 不认识 "${f}"，是不是写错了`);
  ok(sizeOf(k).every((x) => x > 0.3 && x < 20), `${k}: size 不对`); for (const c in v.share) ok(typeof v.share[c] === 'number' || Object.keys(v.share[c]).every((e) => ['hwy', 'city', 'rural'].includes(e)), `${k}: share.${c} 里只能写 hwy、city、rural`);
  for (const m of v.models || []) {
    const f = new URL('cars/' + m.file + '.glb', dir); ok(fs.existsSync(f), `${k}: 没有文件 site/models/cars/${m.file}.glb`); if (!fs.existsSync(f)) continue; const p = nodes(f); ok(p, `${m.file}.glb 不是 glb 文件`); if (!p) continue;
    ok(p.includes('hi') || p.some((x) => !PARTS.includes(x)), `${m.file}.glb: 缺 hi 这一层`); ok(!p.includes('wheel') || FILES[m.file]?.wheels, `${m.file}: files 里缺 wheels（四个轮子的位置）`); ok(fs.statSync(f).size < 1.5e6, `${m.file}.glb 超过 1.5 MB`);
    const l = (FILES[m.file]?.l || sizeOf(k)[0]) * (m.scale || 1); ok(Math.abs(l - sizeOf(k)[0]) < 0.45, `${k}: size 写的长度 ${sizeOf(k)[0]} 和模型 ${m.file} 的 ${l.toFixed(2)} 差太多，撞车判断会不准`);
  }
}
for (const c of Object.keys(FLEET.plates)) { for (const e of ['hwy', 'city', 'rural']) ok(Object.keys(mix('car', e, c)).length > 2, `${c} ${e}: 小车不到三种`); ok(Object.keys(hasty(c)).length, `${c}: 没有开快车的（fast）`); ok(plainList(c).length, `${c}: 没有 pick`); }
for (const [k, v] of Object.entries(KINDS)) if (v.models) { const gone = v.models[0].file, q = modelOf(k, 0, (f) => f !== gone); ok(q && q.file !== gone, `${k}: 文件坏了没有别的车能顶上`); }
ok(filesFor('cn').length > 3, '中国要下载的车太少'); console.log(bad ? `${bad} 处要改` : `✓ 车辆清单没问题（${Object.keys(KINDS).length} 种车，${n} 项检查）`); process.exit(bad ? 1 : 0);
