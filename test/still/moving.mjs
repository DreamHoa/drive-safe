// A fingerprint of the picture in motion: whole dangers are driven and drawn, and at every step it is noted where everything
// stands, what is lit and hidden, how the camera, the mirrors, the weather and the lamps are set. Goes with print.mjs, which looks at the things themselves.
//   RIG=folder node test/still/moving.mjs [site folder] > before.txt      then compare with diff
import { fork } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url'; import path from 'path'; import fs from 'fs'; import crypto from 'crypto';
const RUNS = { a: [['hwy', 'cn', 'day', 'blowout'], ['hwy', 'cn', 'rain', 'cargo'], ['hwy', 'cn', 'dusk', 'closure']], b: [['city', 'cn', 'night', 'door'], ['city', 'cn', 'day', 'amber_stop', 'L'], ['city', 'cn', 'rain', 'gap_ped']], c: [['rural', 'cn', 'day', 'slow_farm'], ['rural', 'cn', 'rain', 'water_rock', 'L'], ['rural', 'cn', 'fog', 'cow']], d: [['rural', 'ph', 'day', 'street_dog'], ['city', 'ph', 'night', 'bus_pull'], ['hwy', 'ph', 'rain', 'debris']] };
const site = path.resolve(process.argv[2] || new URL('../../site', import.meta.url).pathname), part = process.env.PART;
if (!part) { const out = await Promise.all(Object.keys(RUNS).map((k) => new Promise((ok) => { let s = ''; const p = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env: { ...process.env, PART: k }, silent: true }); p.stdout.on('data', (d) => (s += d)); p.stderr.pipe(process.stderr); p.on('exit', () => ok(s)); }))); process.stdout.write(out.join('')); process.exit(0); }
const { screen } = await import('./dom.mjs'), at = (...l) => import(pathToFileURL(l.map((q) => path.join(site, q)).find((q) => fs.existsSync(q))).href), W = 160, H = 90; globalThis.innerWidth = W; globalThis.innerHeight = H;
const { World } = await at('js/view/world.js', 'js/world.js'), T = await at('js/models/kit/tex.js', 'js/tex.js'), M = await at('js/drive/index.js', 'js/sim.js');
let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // only while drawing: the simulation has its own
const f = (v) => (typeof v === 'number' ? (Math.abs(v) < 1e-9 ? 0 : v).toPrecision(9) : v?.isTexture ? 'tex' : v?.isColor ? [v.r, v.g, v.b].map(f).join() : v?.elements ? Array.from(v.elements, f).join() : v?.toArray ? v.toArray().map(f).join() : typeof v === 'boolean' ? String(v) : Array.isArray(v) ? v.map(f).join() : '');
const uni = (u) => Object.keys(u).sort().map((k) => k + f(u[k].value)).join(';'), w = new World(screen(W, H)); await w.load(() => {}); await w.loadCountry('ph', () => {});
for (const [env, country, look, id, side = 'R'] of RUNS[part]) {
  T.reseed(77); seed = 5; w.resize(W, H); w.setScene(env, look, side, country); const S = M.createDrive({ env, country, look, seed: 11, only: id, side }), h = crypto.createHash('md5'), t0 = Date.now(); let calls = 0; S.next = 2;
  const spec = id && M.byId[id]; if (id && !spec) console.log('no danger called', id);
  for (let n = 0; n < 160; n++) {
    const go = { thr: n < 100 ? 0.35 : 0, brk: n > 120 ? 0.8 : 0, steer: Math.sin(n / 40) * 0.02 }; for (let k = 0; k < 3; k++) M.step(S, go, 1 / 60); w.headTarget = n > 60 && n < 90 ? 1.2 : 0; if (n === 40) w.drift(look === 'day' ? 'overcast' : 'day', 3);
    w.sync(S, 1 / 20, S.t); const deep = n % 10 === 0; if (n % 50 === 0) { w.render(); calls += w.r.info.render.calls; }
    h.update([f(w.cam.matrix), f(w.carG.matrix), f(w.sun.position), f(w.cam.fov), uni(w.fx), uni(w.postU), uni(w.skyU), uni(w.rainU), uni(w.cabin.U), w.things.length, f(w.headG.position), S.ev?.id].join('|'));
    if (deep) w.scene.traverse((o) => { h.update([o.type, o.visible, f(o.matrixWorld), o.count ?? '', o.castShadow, o.material ? [].concat(o.material).map((m) => [m.opacity, m.emissiveIntensity, m.envMapIntensity, m.color && f(m.color)].join()).join('+') : ''].join(' ')); if (o.isInstancedMesh) h.update(o.instanceMatrix.array); }); if (deep) for (const m of w.mir) h.update(uni(m.mat.uniforms) + f(m.cam.matrix) + m.rt.width);
  }
  console.log([env, country, look, id || '-', side].join(' ').padEnd(30), h.digest('hex').slice(0, 12), 'pictures', calls, 'at', S.ego.s.toFixed(2), S.ev?.id || S.last || '', process.env.TELL ? ((Date.now() - t0) / 1000).toFixed(0) + 's' : '');
}
process.exit(0);
