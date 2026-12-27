// node tr2.mjs id env look seed country speed  : trace of the arm/cancel/live/resolve + state each second
import { drive } from '/home/claude/drive-safe/test/driver.mjs';
import { ENVS, KMH, gapTo, leader } from '/home/claude/drive-safe/site/js/sim.js';
import { setCountry, dirOf } from '/home/claude/drive-safe/site/js/traffic.js';
const [id, env, look, seed, country, sp, every, t0, t1] = process.argv.slice(2); setCountry(country);
import { readFileSync } from 'fs'; import * as SM from '/home/claude/drive-safe/site/js/sim.js';
const src = readFileSync('/home/claude/drive-safe/test/more.mjs', 'utf8'), cut = src.slice(src.indexOf('const answer ='), src.indexOf('// Whatever is fixed to the road'));
const { answer, honest } = new Function('ENVS', 'LOOKS', 'laneOf', 'laneFree', 'me', 'gapTo', 'dirOf', cut + ';return { answer, honest };')(ENVS, SM.LOOKS, SM.laneOf, SM.laneFree, SM.me, gapTo, dirOf);
let last = null, on = null, T = 0, nd = 0;
drive({ env, country, only: id, look, seed: +seed, speed: +sp || ENVS[env].limit * (look === 'rain' ? 0.82 : 1), head: 2, r: 1.2, looks: true, wander: id === 'merge_both' ? 6 : 14, time: 60, straight: ((+seed - 5) / 31) % 2 === 0, each(S, M) {
  const E = S.ev, e = S.ego; if (E !== last) { if (!E && S.done.length === nd) console.log(S.t.toFixed(1), 'CANCEL', last.id, 'after', (S.t - last.t0).toFixed(1)); if (E) console.log(S.t.toFixed(1), 'ARM', E.id, 'v', (e.v * 3.6).toFixed(0)); last = E; on = null; }
  if (S.done.length !== nd) { nd = S.done.length; const d = S.done.at(-1); console.log(S.t.toFixed(1), 'DONE', d.id, d.name, d.how, 'minGap', d.minGap?.toFixed(1), S.hit ? JSON.stringify(S.hit) : ''); }
  if (E && E.onset !== null && on !== E) { on = E; const a = S.actors.find((q) => q.id === E.haz[0]); if (!a) console.log(S.t.toFixed(1), 'LIVE'); else console.log(S.t.toFixed(1), 'LIVE gap', gapTo(S, a).toFixed(0), a.kind, 'x', a.x.toFixed(2), 'v', (e.v * 3.6).toFixed(0)); }
  if (S.t >= T && S.t >= (+t0 || 0) && S.t < (+t1 || 1e9)) { T = S.t + (+every || 1); console.log('   ', S.t.toFixed(1), 's', e.s.toFixed(0), 'x', e.x.toFixed(2), 'v', (e.v * 3.6).toFixed(0), 'lane', M.lane.toFixed(2), 'near', S.actors.filter((a) => a.solid && a.s > e.s - 25 && a.s < e.s + (+every ? 60 : 90) && a.role !== 'parked' && a.role !== 'walker').sort((p, q) => p.s - q.s).map((a) => `${E && [E.a, E.b, E.c, ...E.haz].includes(a.id) ? '*' : ''}${a.kind}(${a.role[0]}${a.role[1]} ${(a.s - e.s).toFixed(0)} x${a.x.toFixed(1)} ${(a.u * Math.cos(a.h) * 3.6).toFixed(0)}${a.script ? 's' : ''})`).join(' ')); }
  answer(1.2)(S, M); honest(S);
} });
