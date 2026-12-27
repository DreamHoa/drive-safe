// Downloads that fail and what the page then says, without a browser: node test/startup.test.mjs
import http from 'node:http';
import fs from 'node:fs';
const els = {}, el = (id) => (els[id] ??= { hidden: id === 'l-retry', textContent: '' }); globalThis.document = { getElementById: el }; globalThis.location = { reload() { reloaded++; } }; let reloaded = 0, bad = 0;
const check = (ok, name, val = '') => { if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${name}${val === '' ? '' : ': ' + val}`); };
globalThis.ProgressEvent ??= class extends Event { constructor(t, o) { super(t); Object.assign(this, o); } };
const { asset, data } = await import('../site/js/core/assets.js'), THREE = await import('../site/lib/three.module.js');
// a server that breaks off the first `lose` requests for a path
let lose = 0, asked = 0; const clips = fs.readFileSync(new URL('../site/models/people/clips.json', import.meta.url));
const server = http.createServer((q, r) => { asked++; if (q.url === '/gone.json') { r.writeHead(404); return r.end('{}'); } if (asked <= lose) return q.socket.destroy(); r.end(clips); }); await new Promise((r) => server.listen(0, r)); const at = `http://127.0.0.1:${server.address().port}/`;
const get = async (path, n, load) => { lose = n; asked = 0; try { return [load ? await asset(at + path, load) : await data(at + path), null, asked]; } catch (e) { return [null, e, asked]; } };
{ const [v, , n] = await get('models/people/clips.json', 0); check(v && n === 1, 'a good download is asked for once', n); }
{ const [v, , n] = await get('models/people/clips.json', 2); check(v && n === 3, 'broken off twice, then it arrives', n + ' requests'); }
{ const L = new THREE.FileLoader(), [v, , n] = await get('models/people/clips.json', 2, (u) => L.loadAsync(u)); check(v?.length > 100 && n === 3, "the same through three's loader", n + ' requests'); }
{ const [, e, n] = await get('models/people/clips.json', 9); check(e?.file === 'people/clips.json' && n === 3, 'gives up after three tries and names the file', e?.file); }
{ const [, e, n] = await get('gone.json', 0); check(e && n === 1, 'a file that is not there is not asked for again', e?.message); }
{ const L = new THREE.FileLoader(), [, e, n] = await get('gone.json', 0, (u) => L.loadAsync(u)); check(e && n === 1, "the same through three's loader", n + ' request'); }
server.close();
console.error = () => {}; const { failed, NO3D } = await import('../site/js/app/startup.js'); await new Promise((r) => setTimeout(r, 1500)); // the game itself cannot run here, so the page already says so
check(el('l-msg').textContent && !el('l-retry').hidden, 'game.js that does not start is reported', el('l-msg').textContent);
failed(Object.assign(new Error('HTTP 503'), { file: 'img/shop.webp' }), NO3D); check(/没下载下来/.test(el('l-msg').textContent) && el('l-detail').textContent === 'img/shop.webp · HTTP 503', 'a failed download is not blamed on the browser', el('l-detail').textContent);
failed(new Error('Error creating WebGL context.'), NO3D); check(el('l-msg').textContent === NO3D, 'no 3D is'); el('l-retry').onclick(); check(reloaded === 1, 'the button loads the page again');
console.log(bad ? `FAILED: ${bad}` : 'ALL OK'); process.exit(bad ? 1 : 0);
