// Stills of the Philippine roads as the driver sees them, with draw calls and triangles per frame.
//   node test/ph.cjs [output folder] [names, comma separated] [old]      WxH=1280x720 DPR=2: size and sharpness
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..'), out = process.argv[2] || path.join(os.tmpdir(), 'drive-safe-ph'), only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, old = process.argv[4] === 'old', PORT = +(process.env.PORT || 8135);
const [W, H] = (process.env.WxH || '1280x720').split('x').map(Number);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(ROOT)) return r.writeHead(403).end(); fs.readFile(f, (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b))); });
const lane = [['sedan', 0, 34], ['truck', -3.05, 95, { h: Math.PI }], ['hatch', -3.05, 48, { h: Math.PI }]], street = [['jeepney', 0, 19], ['sedan', 2.42, 13.5, { role: 'parked' }], ['suv', 2.42, 30, { role: 'parked' }], ['sedan', -3, 27, { h: Math.PI }], ['mpv', -3, 60, { h: Math.PI }], ['sedan', 0, 44]], three = [['sedan', 0, 45], ['truck', 3.75, 60], ['suv', -3.75, 30]];
const scenes = {
  rural: { env: 'rural', cars: lane }, rural2: { env: 'rural', s: 2235 }, rural3: { env: 'rural', s: 2330 }, rural4: { env: 'rural', s: 2425 }, ruralrain: { env: 'rural', look: 'rain', cars: lane, s: 2330 }, ruraldusk: { env: 'rural', look: 'dusk', cars: lane }, ruralnight: { env: 'rural', look: 'night', cars: lane, s: 2330 }, ruralover: { env: 'rural', look: 'overcast', s: 2235 }, rl: { env: 'rural', head: -1.15 }, rr: { env: 'rural', head: 1.15 },
  city: { env: 'city', cars: street }, city2: { env: 'city', s: -4900 }, city3: { env: 'city', s: -4720 }, city4: { env: 'city', s: -4640 }, cityrain: { env: 'city', look: 'rain', cars: street }, citydusk: { env: 'city', look: 'dusk', cars: street }, citynight: { env: 'city', look: 'night', cars: street }, cityover: { env: 'city', look: 'overcast', s: -4900 }, cl: { env: 'city', head: -1.15 }, cr: { env: 'city', head: 1.15 },
  hwy: { env: 'hwy', cars: three, s: 2130, v: 27 }, hwy2: { env: 'hwy', s: 2350, v: 27 }, hwy3: { env: 'hwy', s: 3000, v: 27 }, hwyrain: { env: 'hwy', look: 'rain', cars: three, v: 27 }, hwydusk: { env: 'hwy', look: 'dusk', cars: three, v: 27 }, hwynight: { env: 'hwy', look: 'night', cars: three, v: 27 },
};
(async () => {
  await new Promise((r) => srv.listen(PORT, r)); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) });
  p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => /error|warn/i.test(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
  await p.goto(`http://localhost:${PORT}/test/ph.html${old ? '?old' : ''}`); await p.waitForFunction('window.ready', null, { timeout: 300000 });
  const list = process.env.SCENES ? JSON.parse(process.env.SCENES) : scenes; // SCENES: a JSON object of scenes to try by hand
  for (const [n, o] of Object.entries(list)) { if (only && !only.includes(n)) continue; const r = await p.evaluate((q) => shot(q), o); await p.screenshot({ path: path.join(out, n + '.png'), timeout: 180000 }); console.log(n.padEnd(11), 'draw calls', r.calls.join(' '), ' triangles', r.tris.join(' ')); }
  await b.close(); srv.close();
})();
