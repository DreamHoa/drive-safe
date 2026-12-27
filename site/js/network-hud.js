import { lights, roads, district } from './network.js';
import { roadHere } from './network-drive.js';
import { signalAhead } from './network-traffic.js';

const el = id => document.getElementById(id);
const mapPaths = Object.values(roads).map(r => {
  const path = new Path2D();
  for (const p of r.points) path.lineTo(p.x, -p.s);
  return { path, fast: r.id === 'main' };
});

// No traffic dots. Vehicles beyond the crest or tunnel wall should only
// become apparent when the driver can actually see them.
function map(canvas, S, wide) {
  const e = S.ego, ctx = canvas.getContext('2d'), mirror = S.side === 'L' ? -1 : 1;
  const W = canvas.width, H = canvas.height, scale = wide ? W / 2220 : W / (e.v > 17 ? 370 : 225);
  ctx.clearRect(0, 0, W, H); ctx.save();
  ctx.translate(W/2, wide ? H/2 : H*0.72); ctx.scale(mirror*scale, scale);
  if (wide) ctx.translate(-765, 85);
  else { ctx.rotate(-e.psi); ctx.translate(-e.x, e.s); }
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const { path, fast } of mapPaths) {
    ctx.lineWidth = wide ? 9 : 7.8; ctx.strokeStyle = fast ? '#ffd17f' : '#cee4e0'; ctx.stroke(path);
  }
  ctx.fillStyle = '#ff8d73';
  for (const [x, s] of lights) { ctx.beginPath(); ctx.arc(x, -s, wide ? 11 : 4.8, 0, 7); ctx.fill(); }
  if (wide) {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
    for (const [x, s, text] of [[0, 305, '丁字路口'], [355, 290, '环岛'], [536, 290, '坡顶'],
      [725, -246, '隧道'], [1050, -247, '收窄'], [943, 115, '入口'], [1232, 115, '出口'],
      [1650, -35, '高架'], [424, -75, '辅路'], [118, 100, '城区']]) {
      ctx.save(); ctx.translate(x, -s); ctx.scale(mirror, 1); ctx.fillText(text, 0, 0); ctx.restore();
    }
  }
  ctx.translate(e.x, -e.s); ctx.rotate(e.psi);
  const r = wide ? 22 : 9;
  ctx.beginPath(); ctx.moveTo(0,-r); ctx.lineTo(r*0.78,r); ctx.lineTo(0,r*0.6); ctx.lineTo(-r*0.78,r); ctx.closePath();
  ctx.fillStyle = '#40e7ad'; ctx.strokeStyle = '#092d2e'; ctx.lineWidth = r*0.21; ctx.stroke(); ctx.fill();
  ctx.restore();
}

export function overview(S) {
  el('atlas').hidden = S.env !== 'network';
  if (!el('atlas').hidden) map(el('atlas'), S, true);
}

function notice(e, p, mirrored) {
  const east = Math.sin(e.psi), north = Math.cos(e.psi);
  if (roads[p.id].oneWay && Math.cos(e.psi - p.h) < -0.5) return '单向道路 · 注意行驶方向';
  if (p.id === 'circle' || district(e.x,e.s)) return '绕岛行驶 · 注意出口';
  if (p.id === 'centre' && e.s > 143 && north > 0.7) return '丁字路口 · 前方须转弯';
  if (Math.hypot(e.x-260, e.s-240) < 100) return '进环岛前让行';
  if (p.id === 'entry' || p.id === 'service') return '汇入前观察后视镜';
  if (p.id === 'main') {
    if (e.s > 150 && Math.abs(e.x - 520) < 140) return '坡顶 · 减速留余量';
    if (e.s > 210 && east > 0.7 && e.x > 995 && e.x < 1190) return mirrored ? '左侧出口回城' : '右侧出口回城';
    if (e.s < -280 && east < -0.7 && e.x < 1340 && e.x > 1070) return mirrored ? '左道收窄' : '右道收窄';
    if (p.tunnel && (east < 0 ? e.x < 717 : e.x > 890)) return '隧道出口 · 注意明暗变化';
    if (p.tunnel) return '隧道内保持车距';
    if (p.bridge) return '高架弯道 · 手动转向';
  }
  return '暂停查看全图';
}

export function networkHUD(S) {
  const e = S.ego, p = roadHere(e), light = signalAhead(S), missed = S.t < S.redUntil;
  if (!p) return;
  map(el('radar'), S, false);
  el('place').textContent = (S.country === 'ph' ? '菲律宾 · ' : '') + p.name;
  el('seen').textContent = S.scrape ? '靠边停住 · 可点归位' : notice(e, p, S.side === 'L');
  el('limit').textContent = p.limit;
  el('junction').hidden = true; el('gap').hidden = true;
  const lamp = el('map-phase');
  lamp.hidden = !light && !missed;
  if (!lamp.hidden) {
    const state = missed ? 'red' : light.colour;
    lamp.dataset.state = state;
    lamp.textContent = missed ? '红灯越线' : ({ red:'红灯', amber:'黄灯', green:'绿灯' })[state] +
      ' · ' + Math.max(0, Math.ceil(light.dist)) + ' m';
  }
}
