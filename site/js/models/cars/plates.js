// Number plates. The letters and numbers are made up.
import * as THREE from '../../../lib/three.module.js';
import * as T from '../kit/tex.js';

// ---- number plates. Made-up numbers in the real layouts: type 'blue', 'green' (new-energy, 8 signs), 'yellow' (lorries, buses), 'ph', 'phy' (for hire there: meta.hire)
const PROV = '京沪粤浙苏川湘鄂鲁豫闽皖', LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', pick = (s) => s[Math.floor(T.rand() * s.length)], digit = () => String(Math.floor(T.rand() * 10));
const FONT = '"Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei","Heiti SC",sans-serif', LATIN = '"DIN Condensed","Bahnschrift Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif';
function plateMap(type) {
  const W = type === 'green' ? 480 : type.startsWith('ph') ? 390 : 440, H = 140;
  return T.canvasTex(W, H, (g) => {
    const ink = type === 'blue' ? '#eef1f3' : type.startsWith('ph') ? '#17181a' : '#121314';
    if (type === 'green') { const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#e2f3e4'); a.addColorStop(0.3, '#a5e0b2'); a.addColorStop(1, '#1fae62'); g.fillStyle = a; } else if (type === 'blue') { const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#1a4f9f'); a.addColorStop(1, '#0c3a86'); g.fillStyle = a; } else g.fillStyle = type === 'ph' ? '#dcdedb' : '#d99b12';
    g.fillRect(0, 0, W, H); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.roundRect(5.5, 5.5, W - 11, H - 11, 9); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    const sign = (c, x, w, h = 92, font = LATIN) => { g.save(); g.font = `700 100px ${font}`; const b = g.measureText(c), bw = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent; g.translate(x, H / 2 + 2); g.scale(Math.min(w / bw, h / bh * 1.05), h / bh); g.fillText(c, (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); g.restore(); };
    if (type.startsWith('ph')) { let x = 52; for (let i = 0; i < 7; i++) { sign(i < 3 ? pick(LET) : digit(), x, 34, 74); x += i === 2 ? 58 : 43; } }
    else {
      const n = type === 'green' ? 8 : 7, cw = type === 'green' ? 42 : 45, pitch = type === 'green' ? 52 : 57; let x = type === 'green' ? 37 : 38; sign(pick(PROV), x, cw, 90, FONT); x += pitch; sign(pick(LET), x, cw); const gap = type === 'green' ? 22 : 34; g.beginPath(); if (type !== 'green') { g.arc(x + pitch / 2 + gap / 2 - 6, H / 2, 5, 0, 7); g.fill(); } x += gap - 12;
      for (let i = 2; i < n; i++) { x += pitch; sign(type === 'green' && i === 2 ? pick('DF') : T.rand() < 0.2 ? pick(LET) : digit(), x, cw); }
    }
    const b = g.createLinearGradient(0, H * 0.5, 0, H); b.addColorStop(0, 'rgba(70,60,48,0)'); b.addColorStop(1, 'rgba(70,60,48,.16)'); g.fillStyle = b; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,52,42,${T.rr(0.03, 0.16)})`; g.fillRect(T.rand() * W, T.rand() * H, T.rr(1, 5), T.rr(1, 4)); }
    for (const x of [W * 0.17, W * 0.83]) { g.fillStyle = '#9a9d9f'; g.beginPath(); g.arc(x, 17, 4.5, 0, 7); g.fill(); }
  });
}
const pool = {}, SETS = 36; // a new number for every car; only after 36 of a kind do they come round again
export function plateMat(type) {
  const q = pool[type] ??= { n: 0, a: [] }, i = q.n++ % SETS;
  return q.a[i] ??= (() => { const map = plateMap(type); map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, roughness: 0.4, color: 0xeeeeee, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.012 }); })();
}
export const plateSize = { blue: [0.44, 0.14], green: [0.48, 0.14], yellow: [0.44, 0.14], big: [0.44, 0.22], ph: [0.39, 0.14], phy: [0.39, 0.14] };
