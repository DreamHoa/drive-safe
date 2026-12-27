// Stills of the three mirrors, head turns, night, rain and left-hand traffic, with draw calls per frame.
//   node test/mirrors.cjs [output folder] [names, comma separated]      WxH=1920x1080 to change the size, DPR=2 for sharp stills
// Needs a static server for the project root: python3 -m http.server 8131 (or set URL=http://localhost:PORT)
const { chromium } = require('playwright'), os = require('os'), fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(os.tmpdir(), 'drive-safe-mirrors'), only = process.argv[3] ? process.argv[3].split(',') : null, [W, H] = (process.env.WxH || '1600x900').split('x').map(Number), url = (process.env.URL || 'http://localhost:8131') + '/test/mirrors.html';
const three = [['sedan', 0, -20], ['suv', -3.75, -60], ['hatch', 3.75, -60], ['mpv', -3.75, -150], ['truck', 3.75, -100], ['sedan', 0, 45], ['truck', 3.75, 60]], blind = [['sedan', -3.75, -3], ['suv', 3.75, -3], ['sedan', 0, 40]];
const street = [['taxi', 0, -14], ['bus', -3.3, -34], ['sedan', 0, -60], ['hatch', 0, 22], ['sedan', 2.95, -12, { role: 'parked' }], ['suv', 2.95, 9, { role: 'parked' }], ['suv', 2.95, 18, { role: 'parked' }], ['sedan', -6.6, 30, { h: Math.PI }], ['taxi', -9.9, -20, { h: Math.PI }], ['bus', 2.98, 40, { role: 'parked', ind: 1 }], ['person', 6, 16, { u: 1.3, role: 'walker' }]];
const lane = [['sedan', 0, -20], ['truck', 0, -70], ['hatch', 0, 40], ['suv', -3.5, 60, { h: Math.PI }], ['sedan', -3.5, -25, { h: Math.PI }]];
const scenes = {
  day: { cars: three }, night: { look: 'night', cars: three }, rain: { look: 'rain', cars: three }, dusk: { look: 'dusk', cars: three }, fog: { look: 'fog', cars: three },
  city: { env: 'city', cars: street }, cityrain: { env: 'city', look: 'rain', cars: street }, citynight: { env: 'city', look: 'night', cars: street }, cityover: { env: 'city', look: 'overcast', cars: street }, over: { look: 'overcast', cars: three }, near: { cars: [['ev', -3.75, 7], ['ev', 3.75, 6], ['suv', 0, 12], ['sedan', -3.75, 22]] }, nearnight: { env: 'city', look: 'night', cars: [['ev', -3.3, 7], ['suv', 0, 9], ['sedan', -3.3, 24]] }, nearcity: { env: 'city', cars: [['ev', -3.3, 6], ['suv', 0, 11], ['sedan', -3.3, 22]] }, rural: { env: 'rural', cars: lane }, ruralnight: { env: 'rural', look: 'night', cars: lane },
  blind: { cars: blind }, left: { cars: blind, head: -1.15 }, right: { cars: blind, head: 1.15 }, left14: { cars: blind, head: -1.4 }, right14: { cars: blind, head: 1.4 }, half: { cars: blind, head: -0.55 }, rainleft: { look: 'rain', cars: blind, head: -1.15 }, nightleft: { look: 'night', cars: blind, head: -1.15 },
  gap5: { cars: [['sedan', -3.75, -5.2]], head: -1.4 }, gap7: { cars: [['sedan', -3.75, -7.6]] },
  flash: { cars: [['suv', 0, -35, { flash: true }], ['sedan', -3.75, -90, { flash: true }]], t: 20.02 }, flashnight: { look: 'night', cars: [['suv', 0, -35, { flash: true }], ['sedan', -3.75, -90, { flash: true }], ['sedan', -13.7, 90, { h: Math.PI, flash: true }]], t: 20.02 }, ind: { cars: [['suv', 0, -25, { ind: -1 }], ['sedan', 0, 25, { ind: 1, brake: true }]], t: 20.05 },
  brake: { cars: three, ego: { a: -9 } }, accel: { cars: three, ego: { a: 4 } }, swerve: { cars: three, ego: { ay: 7, psi: 0.06, beta: 0.03, st: 0.7 } },
  Lhwy: { side: 'L', cars: three }, Lcity: { side: 'L', env: 'city', cars: street }, Lrural: { side: 'L', env: 'rural', cars: lane }, Lnight: { side: 'L', look: 'night', cars: three }, Lhead: { side: 'L', cars: blind, head: -1.15 }, Lkerb: { side: 'L', cars: blind, head: 1.15 }, Lcityrain: { side: 'L', env: 'city', look: 'rain', cars: street },
  ph: { country: 'ph', cars: three }, phcity: { country: 'ph', env: 'city', cars: street }, phrural: { country: 'ph', env: 'rural', cars: lane }, phrain: { country: 'ph', env: 'city', look: 'rain', cars: street },
  lite: { cars: three, lite: true }, off: { cars: three, mirror: false }, Lgantry: { side: 'L', s: 2992, cars: lane }, gantry: { s: 2992, cars: lane },
};
if (process.env.SCENES) Object.assign(scenes, JSON.parse(process.env.SCENES)); // extra scenes: {"name": {env, look, side, cars, ...}}
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +process.env.DPR || 1 });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => /error|warn/i.test(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
  await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 180000 });
  for (const [n, o] of Object.entries(scenes)) { if (only && !only.includes(n)) continue; const r = await p.evaluate((q) => shot(q), o); await p.screenshot({ path: path.join(out, n + '.png'), timeout: 180000 }); console.log(n.padEnd(11), 'draw calls', r.calls.join(' '), ' average', r.avg, ' triangles', r.tris); }
  await b.close();
})();
