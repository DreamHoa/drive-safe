// A rolling, driver-centred view. Store relative distances so that wrapping
// the endless road cannot introduce jumps. No coordinates go to localStorage.
import { EGO, ENVS } from './sim.js';

export function sample(S) {
  const e = S.ego;
  return {
    t: S.t, v: e.v, x: e.x, yaw: e.psi + (e.beta || 0), brake: e.p,
    actors: S.actors.filter(a => !a.hidden && (a.solid || a.fx === 'hole' || a.fx === 'water') && a.y < 1.5 && Math.abs(a.s - e.s) < 250)
      .map(a => ({ id: a.id, x: a.x, ds: a.s - e.s, w: a.w, l: a.l, yaw: a.h + a.sway }))
  };
}

export function review(frames, S, onset) {
  const get = id => document.getElementById(id);
  const slider = get('scrub'), canvas = get('map'), ctx = canvas.getContext('2d');
  const { lanes, minX, maxX } = ENVS[S.env], side = S.side === 'L' ? -1 : 1;
  const { width, height } = canvas, scale = height / 58, centre = width / 2;
  const y = height * (S.hit.rear ? 0.35 : 0.65);
  function draw() {
    const f = frames[+slider.value];
    const x = pos => centre + (pos - f.x) * side * scale;
    ctx.fillStyle = '#162b27';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#374248';
    ctx.fillRect(x(minX), 0, (maxX - minX) * scale * side, height);
    function line(pos, color, dash = []) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(x(pos), 0); ctx.lineTo(x(pos), height); ctx.stroke();
    }
    for (const pos of [minX, maxX]) line(pos, '#f4f6f6');
    for (let i = 1; i < lanes.length; i++) line((lanes[i] + lanes[i - 1]) / 2, '#a2adb2', [14, 14]);
    if (S.env !== 'hwy') line(S.env === 'city' ? -4.95 : -1.75, '#ffcc55');
    function car(cx, cy, yaw, w, l, color) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(yaw * side);
      w = Math.max(7, w * scale); l = Math.max(7, l * scale);
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-w/2, -l/2, w, l, 3); ctx.fill();
      if (l > 18) { ctx.fillStyle = '#20363c'; ctx.fillRect(-w * .37, -l * .3, w * .74, l * .18); }
      ctx.restore();
    }
    for (const a of f.actors) car(x(a.x), y - a.ds * scale, a.yaw, a.w, a.l, a.id === S.hit.id ? '#ff887b' : '#a8b7c2');
    car(centre, y, f.yaw, EGO.w, EGO.l, '#6ce7ac');
    // An obstacle can still be well beyond the diagram at the moment
    // it first becomes visible. Keep its bearing and distance on screen.
    const target = f.actors.find(a => a.id === S.hit.id);
    if (target) {
      const ty = y - target.ds * scale;
      if (ty < 0 || ty > height) {
        ctx.fillStyle = '#ff9589';
        ctx.font = 'bold 28px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText((ty < 0 ? '↑ ' : '↓ ') + Math.round(Math.abs(target.ds)) + ' m',
          Math.max(65, Math.min(width - 65, x(target.x))), ty < 0 ? 32 : height - 12);
      }
    }
    const dt = S.hit.t - f.t;
    const label = dt < .05 ? '碰撞' : '碰撞前 ' + dt.toFixed(1) + ' 秒';
    get('readout').textContent = label + ' · ' + Math.round(f.v * 3.6) + ' km/h · ' + (f.brake > .05 ? '制动 ' + Math.round(f.brake * 100) + '%' : '未制动');
    slider.setAttribute('aria-valuetext', label);
  }
  slider.max = frames.length - 1;
  slider.value = slider.max;
  slider.oninput = draw;
  const at = frames.findIndex(f => f.t >= onset);
  get('onset').hidden = onset == null || onset < frames[0].t || at < 0;
  get('onset').onclick = () => { slider.value = at; draw(); };
  draw();
}
