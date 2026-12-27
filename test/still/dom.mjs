// The few browser things the game's drawing code asks for, so that js/view/world.js can draw in Node without a browser.
// Needs two npm packages that are not part of the game: gl (WebGL 2 in Node) and @napi-rs/canvas (2D canvas), found through RIG=folder with node_modules; and python3 with Pillow.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import os from 'os'; import crypto from 'crypto'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const rig = createRequire(path.join(process.env.RIG || process.cwd(), 'x.js')), { createCanvas: glCanvas } = rig('gl'), N = rig('@napi-rs/canvas');
const HERE = path.dirname(fileURLToPath(import.meta.url)), CACHE = path.join(os.tmpdir(), 'drive-safe-raw'); fs.mkdirSync(CACHE, { recursive: true });
let busy = 0; const queue = [];
const slot = () => new Promise((r) => (busy < 6 ? (busy++, r()) : queue.push(r))), free = () => { const n = queue.shift(); if (n) n(); else busy--; };
export async function decode(buf) { // exact colours, also where a picture is see-through (a 2D canvas would lose those)
  const f = path.join(CACHE, crypto.createHash('sha1').update(buf).digest('hex')); let b;
  if (fs.existsSync(f)) b = fs.readFileSync(f); else { await slot(); try { b = await new Promise((ok, no) => { const p = spawn('python3', ['-I', path.join(HERE, 'decode.py')]), o = []; p.stdout.on('data', (d) => o.push(d)); p.stderr.on('data', (d) => process.stderr.write(d)); p.on('close', (c) => (c ? no(new Error('decode')) : ok(Buffer.concat(o)))); p.stdin.end(buf); }); } finally { free(); } fs.writeFileSync(f + '.' + process.pid, b); fs.renameSync(f + '.' + process.pid, f); }
  return { width: b.readUInt32LE(0), height: b.readUInt32LE(4), data: new Uint8ClampedArray(b.buffer, b.byteOffset + 8, b.length - 8) };
}
let line = Promise.resolve(); const inTurn = (f) => { const p = line.then(f, f); line = p.catch(() => {}); return p; }; // files arrive one after the other, always in the order they were asked for: the same picture every time
const blobs = new Map(); let nb = 0; const fetched = async (u) => { u = String(u); if (blobs.has(u)) return Buffer.from(await blobs.get(u).arrayBuffer()); if (u.startsWith('data:')) return Buffer.from(u.split(',')[1], 'base64'); return fs.promises.readFile(fileURLToPath(u.split('?')[0])); };
const read = (u) => inTurn(() => fetched(u));
class Img { constructor() { this.on = {}; this.width = this.height = 0; this.complete = false; this.style = {}; } addEventListener(k, f) { this.on[k] = f; } removeEventListener(k) { delete this.on[k]; } get naturalWidth() { return this.width; } get naturalHeight() { return this.height; }
  set src(u) { this._s = u; inTurn(async () => decode(await fetched(u))).then((d) => { Object.assign(this, d); this.complete = true; (this.on.load || this.onload)?.call(this); }, (e) => (this.on.error || this.onerror)?.call(this, e)); } get src() { return this._s; } }
URL.createObjectURL = (b) => { const k = 'blob:' + ++nb; blobs.set(k, b); return k; }; URL.revokeObjectURL = () => {};
const el = (n) => (n === 'canvas' ? N.createCanvas(300, 150) : n === 'img' ? new Img() : { style: {}, appendChild() {}, addEventListener() {} });
Object.assign(globalThis, { self: globalThis, window: globalThis, Image: Img, HTMLImageElement: Img, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, requestAnimationFrame: (f) => setTimeout(f, 16), document: { createElement: el, createElementNS: (_, n) => el(n), addEventListener() {}, body: el('div') }, addEventListener() {} });
globalThis.ProgressEvent ??= class { constructor(t, o) { Object.assign(this, { type: t }, o); } };
process.on('uncaughtException', (e) => { console.error('ERR', String(e?.stack || e?.message || e?.type || e).split('\n').filter((l) => l.length < 400).slice(0, 12).join('\n')); process.exit(1); }); process.on('unhandledRejection', (e) => { throw e; });
const node = globalThis.fetch; globalThis.fetch = async (q, o) => { const u = typeof q === 'string' ? q : q.url || String(q); if (!/^(file|blob|data):/.test(u)) return node(q, o); try { return new Response(await read(u)); } catch { return new Response('', { status: 404 }); } };
globalThis.Request = class { constructor(u, o) { this.url = String(u); Object.assign(this, o); } };
export const screen = (w, h) => { const c = glCanvas(w, h); c.addEventListener ??= () => {}; c.removeEventListener ??= () => {}; c.clientWidth = w; c.clientHeight = h; return c; };
export async function save(r, w, h, file) { const gl = r.getContext(), px = new Uint8Array(w * h * 4); r.setRenderTarget(null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = N.createCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) d.data[y * w * 4 + i] = i % 4 === 3 ? 255 : px[(h - 1 - y) * w * 4 + i]; x.putImageData(d, 0, 0); fs.writeFileSync(file, /\.jpe?g$/.test(file) ? await c.encode('jpeg', 92) : await c.encode('png')); }
