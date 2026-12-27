// All textures are painted here in code, so the page loads no image files.
import * as THREE from '../lib/three.module.js';

let seed = 7;
export const reseed = (n) => { seed = n; }; // for pictures and fingerprints that have to come out the same twice
export const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const rr = (a, b) => a + (b - a) * rand();
export const choose = (l) => l[Math.floor(rand() * l.length)];

export function canvasTex(w, h, draw, { srgb = true, repeat = false, mip = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16; t.generateMipmaps = mip;
  if (!mip) t.minFilter = THREE.LinearFilter;
  return t;
}

// tiling value noise
function noiseGrid(n) { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = rand(); return g; }
export function tileNoise(size, cells) {
  const g = noiseGrid(cells), out = new Float32Array(size * size), k = cells / size;
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x * k, fy = y * k, x0 = fx | 0, y0 = fy | 0, u = s(fx - x0), v = s(fy - y0), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
    out[y * size + x] = (g[y0 * cells + x0] * (1 - u) + g[y0 * cells + x1] * u) * (1 - v) + (g[y1 * cells + x0] * (1 - u) + g[y1 * cells + x1] * u) * v;
  }
  return out;
}
function pixels(ctx, size, fn) {
  const d = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const c = fn(i); d.data[i * 4] = c[0]; d.data[i * 4 + 1] = c[1]; d.data[i * 4 + 2] = c[2]; d.data[i * 4 + 3] = c[3] ?? 255; }
  ctx.putImageData(d, 0, 0);
}

export function paint(color, wear = 0.28) { // worn road marking
  const n = 256, a = tileNoise(n, 10), c = tileNoise(n, 90);
  return canvasTex(n, n, (g) => pixels(g, n, (i) => {
    const w = a[i] * 0.45 + c[i] * 0.55; return [...color, w < wear ? 40 : 205 + 40 * a[i]];
  }), { repeat: true });
}
export function blob() { // contact shadow under vehicles
  return canvasTex(128, 256, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ax = Math.max(0, Math.abs(x / w - 0.5) - 0.3) / 0.2, ay = Math.max(0, Math.abs(y / h - 0.5) - 0.38) / 0.12;
      const r = Math.min(1, Math.hypot(ax, ay)); d.data[(y * w + x) * 4 + 3] = 225 * (1 - r) ** 1.6;
    }
    g.putImageData(d, 0, 0);
  });
}
export function glow() {
  return canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.1, 'rgba(255,255,255,.75)'); r.addColorStop(0.28, 'rgba(255,255,255,.2)'); r.addColorStop(0.6, 'rgba(255,255,255,.045)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}

const zh = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
export function guideSign(rows, w = 1024, h = 512, bg = '#0b6b46') {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f7f5'; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#f7faf8'; g.textBaseline = 'middle';
    for (const [t, x, y, s, a = 'left'] of rows) { g.font = `600 ${s}px ${zh}`; g.textAlign = a; g.fillText(t, x * w, y * h); }
  });
}
export function limitSign(n) {
  return canvasTex(256, 256, (g) => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `700 ${n > 99 ? 92 : 116}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 128, 136); });
}
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', PV = '京沪粤浙苏川湘鄂鲁豫';
export function plate(yellow) {
  let t = ''; for (let i = 0; i < 5; i++) t += Math.floor(rand() * 10);
  return canvasTex(220, 70, (g, w, h) => {
    g.fillStyle = yellow ? '#e8b11c' : '#1746a8'; g.fillRect(0, 0, w, h); g.strokeStyle = yellow ? '#111' : '#fff'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = yellow ? '#111' : '#fff'; g.font = `700 44px ${zh}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PV[Math.floor(rand() * 10)] + AB[Math.floor(rand() * 24)] + '·' + t, w / 2, h / 2 + 2, w - 16);
  });
}
export function truckMarks() { // enlarged number and reflective strips required on Chinese lorries
  return canvasTex(512, 512, (g, w) => {
    g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(30,34,38,.9)'; g.font = `700 74px ${zh}`; g.textAlign = 'center'; g.fillText('川B·68', 128, 210, 200); g.fillText('305', 384, 210, 170); g.font = `700 34px ${zh}`; g.fillStyle = 'rgba(170,30,24,.92)'; g.fillText('保持车距', 128, 84); g.fillText('注意盲区', 384, 84);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#eceff0' : '#b8141a'; g.fillRect(i * 32, 478, 32, 20); if (i > 4) { g.fillRect(4, i * 32, 14, 32); g.fillRect(494, i * 32, 14, 32); } }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(74,64,52,${rr(0.01, 0.06)})`; g.fillRect(rand() * w, w * Math.sqrt(rand()), rr(1, 4), rr(10, 80)); }
  });
}
export const ledSign = () => canvasTex(512, 72, (g, w, h) => { g.fillStyle = '#070504'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9a1c'; g.font = `700 54px ${zh}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('28 路  城东客运站', w / 2, h / 2 + 3); g.fillStyle = 'rgba(0,0,0,.42)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.4, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4); });
export const taxiSign = () => canvasTex(256, 64, (c) => { c.fillStyle = '#f0f0ec'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#123'; c.font = `700 42px ${zh}`; c.textAlign = 'center'; c.fillText('出租 TAXI', 128, 47); });
export const cardboard = () => { const n = 256, a = tileNoise(n, 6), b = tileNoise(n, 90); return canvasTex(n, n, (g) => { pixels(g, n, (i) => { const y = (i / n) | 0, v = 1 + (a[i] - 0.5) * 0.16 + (b[i] - 0.5) * 0.12 + (y % 6 < 1 ? -0.03 : 0); return [176 * v, 134 * v, 88 * v]; }); g.fillStyle = 'rgba(214,190,150,.75)'; g.fillRect(108, 0, 40, n); g.fillStyle = 'rgba(40,30,20,.65)'; g.font = `600 24px ${zh}`; g.fillText('小心轻放', 12, 226); g.strokeStyle = 'rgba(40,30,20,.6)'; g.lineWidth = 3; g.strokeRect(196, 190, 40, 44); g.strokeStyle = 'rgba(70,50,30,.5)'; g.strokeRect(1, 1, n - 2, n - 2); }); };
export const deliveryBox = () => canvasTex(128, 128, (g) => { g.fillStyle = '#e2b400'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(20,20,20,.85)'; g.fillRect(0, 100, 128, 9); g.font = `700 30px ${zh}`; g.textAlign = 'center'; g.fillText('外卖', 64, 66); });
export const ball = () => canvasTex(256, 128, (c) => { c.fillStyle = '#e6e6e1'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#c62a1f'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 32, 128); c.fillStyle = 'rgba(60,50,40,.18)'; for (let i = 0; i < 300; i++) c.fillRect(rand() * 256, rand() * 128, 3, 2); });
export const mist = () => { const n = 128, a = tileNoise(n, 5), b = tileNoise(n, 14); return canvasTex(n, n, (g) => pixels(g, n, (i) => { const x = (i % n) / n - 0.5, y = ((i / n) | 0) / n - 0.5, r = Math.max(0, 1 - Math.hypot(x, y) * 2.05); return [255, 255, 255, 255 * r ** 1.4 * (0.35 + 0.9 * a[i] * 0.6 + 0.4 * b[i])]; })); };
export const tuft = () => canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 230; i++) { const x = rr(6, w - 6), H = rr(0.35, 0.97) * h * (1 - Math.abs(x / w - 0.5) * 0.7), b = rr(-22, 22), q = i / 230, c = [62 + 70 * q + rr(-14, 22), 78 + 74 * q + rr(-12, 12), 34 + 30 * q]; g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(x - 1.7, h); g.quadraticCurveTo(x + b * 0.3, h - H * 0.6, x + b, h - H); g.quadraticCurveTo(x + b * 0.3 + 2, h - H * 0.6, x + 1.9, h); g.fill(); } });
