// Lettering on lorries and buses.
import { zh } from './sign-face.js';
import { canvasTex, rr, rand } from './tex.js';

export function truckMarks() { // enlarged number and reflective strips required on Chinese lorries
  return canvasTex(512, 512, (g, w) => {
    g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(30,34,38,.9)'; g.font = `700 74px ${zh}`; g.textAlign = 'center'; g.fillText('川B·68', 128, 210, 200); g.fillText('305', 384, 210, 170); g.font = `700 34px ${zh}`; g.fillStyle = 'rgba(170,30,24,.92)'; g.fillText('保持车距', 128, 84); g.fillText('注意盲区', 384, 84);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#eceff0' : '#b8141a'; g.fillRect(i * 32, 478, 32, 20); if (i > 4) { g.fillRect(4, i * 32, 14, 32); g.fillRect(494, i * 32, 14, 32); } }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(74,64,52,${rr(0.01, 0.06)})`; g.fillRect(rand() * w, w * Math.sqrt(rand()), rr(1, 4), rr(10, 80)); }
  });
}
export const ledSign = () => canvasTex(512, 72, (g, w, h) => { g.fillStyle = '#070504'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9a1c'; g.font = `700 54px ${zh}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('28 路  城东客运站', w / 2, h / 2 + 3); g.fillStyle = 'rgba(0,0,0,.42)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.4, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4); });
