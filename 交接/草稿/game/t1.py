p='/home/user/drive-safe/test/sim.test.mjs'; t=open(p).read()
def sub(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
sub("[['hwy', 116, 78], ['city', 54, 35], ['rural', 68, 47]]","[['hwy', 116, 70], ['city', 54, 34], ['rural', 68, 42]]")
sub("let T = 0, D = 0, n = 0, fr = 0","/* five drives differ by 5 km/h from one set to the next */ let T = 0, D = 0, n = 0, fr = 0")
sub("for (let i = 1; i <= 4; i++) drive({ env: 'hwy', seed: i * 7,","for (let i = 1; i <= 8; i++) drive({ env: 'hwy', seed: i * 7,")
sub("// country (traffic speeds in the Philippines).","// country (traffic speeds in the Philippines), bends (the player's car and everybody else on every bend of every road).")
sub("  country() { // the Phil","""  bends() {
    const go = (country, env, look, f, hands) => { // every bend by itself, entered at f times the comfortable speed; hands: keeps to the lane as people do, or does not steer at all
      const l = bends(env, country).filter((b) => env !== 'hwy' || f < 1.1), o = { n: 0, out: 0, max: 0, off: 0 }; for (const b of l) {
        const S = createDrive({ env, look, country, seed: 2 }), at = env === 'city' ? WRAP : 0, v = Math.min(Math.sqrt(2.2 * b.r) * (look === 'rain' ? 0.95 : 1) * f, 125 * KMH * f); S.actors = []; S.frozen = 1; S.ego.s = b.s - 25 - at; S.ego.v = v; let m = 0;
        while (S.ego.s < b.end + 5 - at && S.t < 40 && !S.hit) { S.next = 1e9; const w = steer(S, 0); step(S, { thr: S.ego.v < v - 0.3 ? 1 : 0, brk: 0, steer: hands && Math.abs(w) > 0.04 ? w : 0, analog: true }, dt); m = Math.max(m, Math.abs(S.ego.x)); }
        o.n++; o.max = Math.max(o.max, m); if (m > ENVS[env].width / 2 - EGO.w / 2 + 0.35 || S.hit) o.out++;
      } return o; };
    for (const country of ['cn', 'ph']) for (const env of ['hwy', 'city', 'rural']) {
      for (const look of ['day', 'rain']) { const a = go(country, env, look, 1, true); check(a.out <= a.n * 0.05, `${country} ${env} ${look}: every bend at normal speed`, `${pct(a.out, a.n)} out of lane, at most ${a.max.toFixed(1)} m off`); }
      if (env === 'hwy') continue; const h = go(country, env, 'day', 1, false); check(h.max > 0.5 && h.max < 2.5, `${country} ${env}: not steering drifts outwards slowly`, `${h.max.toFixed(1)} m at most`); const w = go(country, env, 'day', 1.6, true); check(w.out > w.n * 0.8, `${country} ${env}: 60% too fast runs wide`, pct(w.out, w.n));
    }
    { // cruise control and the other cars slow down by themselves
      let over = 0, n = 0, worst = 0, side = 0; for (const [country, env] of [['cn', 'rural'], ['ph', 'rural'], ['ph', 'city']]) drive({ env, country, seed: 9, speed: 60, head: 2, r: 1, looks: true, time: 150, each: (S) => { S.next = 1e9; for (const a of S.actors) if (a.role === 'traffic' && a.u > 3 && !a.lat) { n++; const g = a.u * a.u * Math.abs(curve(env, country, a.s)); worst = Math.max(worst, g); if (g > 3.6) over++; if (Math.abs(a.x - a.lane) > 0.7) side++; } } });
      check(over / n < 0.01, 'traffic slows down for bends', `${((over / n) * 100).toFixed(2)}% above 3.6 m/s², at most ${worst.toFixed(1)}`); check(side / n < 0.01, 'and stays in its lane', `${((side / n) * 100).toFixed(2)}%`);
      const S = createDrive({ env: 'rural', seed: 4 }); S.actors = []; S.frozen = 1; S.set = S.ego.v = 80 * KMH; let g = 0, m = 0; while (S.t < 90 && !S.hit) { S.next = 1e9; const w = steer(S, 0); step(S, { thr: 0, brk: 0, steer: Math.abs(w) > 0.04 ? w : 0, analog: true }, dt); g = Math.max(g, S.ego.v ** 2 * Math.abs(curve('rural', 'cn', S.ego.s))); m = Math.max(m, Math.abs(S.ego.x)); } check(!S.hit && g < 3.2 && m < 1.6, 'cruise control takes bends at a sensible speed', `${g.toFixed(1)} m/s², ${m.toFixed(1)} m off`);
    }
  },

  country() { // the Phil""")
sub("import { drive } from './driver.mjs';","import { curve, bends } from '../site/js/road.js';\nimport { drive } from './driver.mjs';")
open(p,'w').write(t)
