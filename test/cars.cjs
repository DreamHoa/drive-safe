// node test/cars.cjs <port> <out.png> '<json: [[list, look, options], ...]>' [columns] [scale] [w] [h]
const { chromium } = require('playwright'), fs = require('fs'); (async () => {
  const [, , port, out, js, cols = 2, scale = 1, W = 900, H = 500] = process.argv, shots = JSON.parse(js), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +scale });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text().slice(0, 300))); await p.goto(`http://localhost:${port}/test/cars.html`); await p.waitForFunction('window.ready', null, { timeout: 150000 }); const im = [];
  for (const s of shots) { await p.evaluate((a) => window.show(...a), s); im.push((await p.screenshot()).toString('base64')); }
  const q = await b.newPage({ viewport: { width: W * cols, height: H * Math.ceil(shots.length / cols) }, deviceScaleFactor: +scale }); await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px)">${im.map((i) => `<img style="width:${W}px;height:${H}px;display:block" src="data:image/png;base64,${i}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out }); await b.close();
})();
