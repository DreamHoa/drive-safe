// Faces of road signs: direction signs and speed limits.
import { canvasTex } from './tex.js';

export const zh = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
export function guideSign(rows, w = 1024, h = 512, bg = '#0b6b46') {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f7f5'; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#f7faf8'; g.textBaseline = 'middle';
    for (const [t, x, y, s, a = 'left'] of rows) { g.font = `600 ${s}px ${zh}`; g.textAlign = a; g.fillText(t, x * w, y * h); }
  });
}
export function limitSign(n) {
  return canvasTex(256, 256, (g) => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `700 ${n > 99 ? 92 : 116}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 128, 136); });
}
