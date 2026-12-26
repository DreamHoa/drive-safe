// Stills of the objects in props.js and of the dangers in events-more.js, several to one picture.
//   node test/props.cjs out.png '<json: [{...}, ...]>' [columns] [w] [h]      entries as for shot() / play() in props.html
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => {
  if (e) { r.writeHead(404); return r.end(); } if (f.endsWith('models.js') && !d.includes('buildProp')) d = d.toString().replace("import * as T from './tex.js';", "import * as T from './tex.js'; import { PROPS, buildProp } from './props.js';").replace('export function build(a) {', 'export function build(a) { if (PROPS.has(a.kind)) return buildProp(a, { M, T, std, mesh, blob, rb, wheel, paint, person, vehicle, sprite });');
  if (f.endsWith('world.js') && !d.includes('userData.flip')) d = d.toString().replace("if (a.kind === 'door') g.scale.x = sd;", "if (a.kind === 'door' || g.userData.flip) g.scale.x = sd;"); if (f.endsWith('world.js')) d = d.toString().replace('this.carG.visible = eye;', 'this.carG.visible = eye && !this.hideCar;');
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  const [, , out, js, cols = 2, W = 960, H = 540] = process.argv, shots = JSON.parse(js); await new Promise((k) => srv.listen(+process.env.PORT || 0, k)); const url = `http://localhost:${srv.address().port}/test/props.html`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text().slice(0, 400))); await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 50000 }); const im = [];
  for (const s of shots) { console.log(s.id || s.list?.[0][0], JSON.stringify(await p.evaluate((a) => { W.hideCar = 0; return a.id ? play(a) : shot(a); }, s))); im.push((await p.screenshot({ type: 'jpeg', quality: 90 })).toString('base64')); }
  const q = await b.newPage({ viewport: { width: W * cols, height: H * Math.ceil(shots.length / cols) } }); await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px)">${im.map((i) => `<img src="data:image/jpeg;base64,${i}">`).join('')}`); await q.screenshot({ path: out }); await b.close(); srv.close();
})();
