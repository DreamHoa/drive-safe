// REAL='{"name":{"env":"city","at":-4960,"t":6}}': pictures of the road with its ordinary traffic instead
// node 交接/草稿/ph/jeep.cjs <folder> [city:day:5,rural:day:77]   pictures of a jeepney pulling over, letting people out and moving off
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../../..'), out = process.argv[2], runs = (process.argv[3] || 'city:day:5').split(','), PORT = +(process.env.PORT || 8151);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }).end(b))));
(async () => {
  await new Promise((r) => srv.listen(PORT, r)); fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) } });
  p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); await p.goto(`http://localhost:${PORT}/${encodeURIComponent('交接')}/${encodeURIComponent('草稿')}/ph/jeep.html`); await p.waitForFunction('window.ready', null, { timeout: 300000 });
  if (process.env.REAL) for (const [n, o] of Object.entries(JSON.parse(process.env.REAL))) { console.log(n, await p.evaluate((q) => real(q), o)); await p.screenshot({ path: path.join(out, n + '.png'), timeout: 180000 }); }
  else for (const run of runs) { const [env, look, seed] = run.split(':');
  const at = +(process.env.AT || (env === 'city' ? 9080 : 13320)); await p.evaluate((o) => begin(o), { env, look, at, seed: +seed, back: +(process.env.BACK || 7) });
  const side = [[env === 'city' ? 3.3 : 3.6, 1.7, 5.5, 0.35, -0.08, 55]], shots = [['1-来', 'J.kerb && J.kerb.on===0 && J.u<5'], ['2-停', 'J.kerb && J.kerb.on===1'], ['3-下人', 'S.actors.some(a=>a.foot!==undefined) && (S.q=(S.q||0)+1)>50', side[0]], ['4-走开', '(S.q2=(S.q2||0)+1)>70', side[0]], ['5-并回', 'J.kerb && J.kerb.on===2 && J.lat && J.lat.t>0.45'], ['6-走了', '!J.kerb']];
  for (const [n, f, v] of shots) { console.log(n, await p.evaluate(([a, q]) => { const r = until(a, 60); view(q); return r; }, [f, null])); await p.screenshot({ path: path.join(out, `${env}-${look}-${n}.png`), timeout: 180000 }); if (v || n[0] === '2') { await p.evaluate((q) => view(q), v || side[0]); await p.screenshot({ path: path.join(out, `${env}-${look}-${n}-外面.png`), timeout: 180000 }); } }
  }
  await b.close(); srv.close();
})();
