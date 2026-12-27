s=open('/tmp/claude-0/s/030704002320/scratchpad/ph/sw3.cjs').read()
a=s.index("  for (let i = 0; i < 3; i++) console.log"); b=s.index("await b.close()",a)
s=s[:a]+"""  console.log(await p.evaluate(async () => { const w = W, gl = w.r.getContext(), live = new Map(), c0 = gl.createTexture.bind(gl), d0 = gl.deleteTexture.bind(gl); let phase = ''; gl.createTexture = () => { const t = c0(); live.set(t, phase + ' ' + new Error().stack.split('\\n').slice(3, 12).map((l) => l.trim().slice(3).replace(/http.*\\//, '')).join(' < ')); return t; }; gl.deleteTexture = (t) => { live.delete(t); d0(t); };
    const S = (env, c) => { const st = { env, look: 'day', side: 'R', ego: { s: env === 'city' ? -4960 : 2130, x: 0, v: 16, psi: 0, st: 0, p: 0, a: 0, ay: 0, skid: 0 }, actors: [], t: 1, hit: null }; w.setScene(env, 'day', 'R', c); for (let k = 0; k < 3; k++) w.sync(st, 1 / 60, 20); w.render(); w.render(); };
    const up = w.r.properties; for (const x of [1, 2, 3]) { phase = 'round' + x; await w.loadCountry('ph', () => {}); S('rural', 'ph'); S('city', 'ph'); S('rural', 'cn'); }
    const n = {}; for (const v of live.values()) n[v] = (n[v] || 0) + 1; return Object.entries(n).map(([k, v]) => v + ' ' + k.slice(0, 420)).join('\\n'); })); """+s[b:]
open('/tmp/claude-0/s/030704002320/scratchpad/ph/leak.cjs','w').write(s)
