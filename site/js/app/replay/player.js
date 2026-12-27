// Shows a piece of film again: from the seat, from above, slowly, with the moments that count.
import { sight } from '../../sim/road.js';
import { kept, spare } from '../explain/limit.js';
import { most } from '../explain/trace.js';
import { LOOK } from '../input/index.js';
import { show, fade } from '../panels.js';
import { scene } from '../scene.js';
import { snd, hush } from '../speaker.js';
import { game, opt, $, clamp, kmh } from '../state.js';
import { soft, sd } from '../words.js';
import { TOLD, between } from './film.js';

export function replay(r, back) {
  const c = r && kept.get(r)?.clip; if (!c) return; game.rp = { r, c, back, t: c.from, on: true, slow: false, view: 'seat', first: true, dirty: true, moved: false };
  game.mode = 'replay'; show('replay'); fade(0, true); if (game.world.env !== c.env || game.world.look !== c.look || game.world.to) { game.rp.moved = true; scene(c.env, c.look); } game.world.calmDown?.(); game.world.fresh = true; snd.start(); paintMarks(); paintReplay();
}
export function closeReplay() {
  const { back, moved } = game.rp; game.rp = null; game.world.carG.visible = true; game.world.mirrorOn = opt.mirror; game.world.headTarget = 0; if (moved) scene(game.S.env, game.nextLook ?? game.S.look); else game.world.calmDown?.(); game.world.postU.rain.value = game.world.P.rain; game.world.fresh = true; hush(); game.mode = back; show(back); if (back === 'debrief' && game.S.hit && soft(game.S.hit.kind)) fade(1, true);
}
export function paintMarks() { // the line of time, and one button per moment that jumps there
  const { c, r } = game.rp, l = kept.get(r).last, k = (t) => ((clamp(t, c.from, c.end) - c.from) / (c.end - c.from)) * 100, m = c.marks.filter((q) => q.kind !== 'last'); if (l !== undefined && l !== null && l < 2.95 && c.t0 !== null) m.push({ kind: 'last', t: c.t0 + l, name: TOLD.last }); m.sort((a, b) => a.t - b.t); c.marks = m; const z = c.t0 ?? c.hit?.t ?? c.from;
  $('rp-ticks').innerHTML = m.map((q) => `<i class="${q.kind}" style="left:${k(q.t).toFixed(2)}%"></i>`).join(''); $('rp-marks').innerHTML = m.map((q, i) => `<button data-at="${i}" class="${q.kind}">${q.name}${c.t0 !== null && q.t > z ? `<small>${(q.t - z).toFixed(1)} 秒</small>` : ''}</button>`).join('');
  const s = spare(r); $('rp-say').textContent = !r.id ? '' : r.rear ? (r.minGap !== null && r.how !== 'crash' ? `后车最近 ${r.minGap.toFixed(0)} 米` : '') : l === undefined ? '' : l === null ? '这一次只靠刹车停不住' : r.early ? '危险出现前你已经在减速' : s === null ? '你没有刹车' : l > 2.95 ? '你刹得很早，时间很充裕' : s > -0.04 ? `你比最晚时机早了 ${Math.max(0, s).toFixed(1)} 秒${r.how !== 'crash' ? '' : most(c.frames.filter((f) => f.t < c.hit.t), (f) => f.ego.p) < 0.85 ? '，但踩得不够重' : '，但没有一直踩住'}` : `你比最晚时机晚了 ${(-s).toFixed(1)} 秒`;
}
export function paintReplay() { const over = !game.rp.on && game.rp.t >= game.rp.c.end; $('rp-seat').setAttribute('aria-pressed', String(game.rp.view === 'seat')); $('rp-above').setAttribute('aria-pressed', String(game.rp.view === 'above')); $('rp-slow').setAttribute('aria-pressed', String(game.rp.slow)); $('rp-on').textContent = game.rp.on ? '暂停' : over ? '再看一遍' : '播放'; $('rp-x').textContent = over ? '关闭' : '跳过'; }
export function seek(t, stop) { game.rp.t = clamp(t, game.rp.c.from, game.rp.c.end); game.rp.dirty = true; game.rp.first = false; if (stop) game.rp.on = false; game.world.calmDown?.(); paintReplay(); }
export const view = (v) => { game.rp.view = v; game.rp.first = false; game.rp.dirty = true; game.world.fresh = true; if (game.rp.t >= game.rp.c.end) { game.rp.t = game.rp.c.from; game.rp.on = true; } paintReplay(); };
export function playOn() { if (game.rp.t >= game.rp.c.end) { game.rp.t = game.rp.c.from; game.rp.on = true; game.rp.first = false; } else game.rp.on = !game.rp.on; game.rp.dirty = true; paintReplay(); }
export function play(dt) {
  const { c } = game.rp, F = c.frames, h = game.rp.on ? dt * (game.rp.slow ? 0.35 : 1) : 0, t0 = game.rp.t; if (!h && !game.rp.dirty && game.idle++ % 6) return; game.rp.dirty = false; game.rp.t += h; game.time += h;
  if (game.rp.on && game.rp.t > c.end + 0.7) { if (game.rp.first) { game.rp.first = false; game.rp.view = 'above'; game.rp.t = c.from; game.world.calmDown?.(); game.world.fresh = true; } else { game.rp.t = c.end; game.rp.on = false; } paintReplay(); } // once from the seat, once from above, then it stops
  const t = Math.min(game.rp.t, F.at(-1).t), i = Math.max(0, F.findLastIndex((f) => f.t <= t)), A = F[i], B = F[i + 1] ?? A, R = between(A, B, B === A ? 0 : clamp((t - A.t) / (B.t - A.t), 0, 1)), e = R.ego, above = game.rp.view === 'above', side = sd(); if (c.hit && t >= c.hit.t) R.hit = c.hit;
  if (above) R.actors.push({ id: -3, kind: 'sedan', color: 0x20262b, role: 'traffic', s: e.s, x: e.x, y: 0, h: e.psi + (e.beta || 0), sway: 0, u: e.v, l: 4.7, w: 1.84, brake: e.p > 0.05, ind: 0 });
  game.world.headTarget = above ? 0 : A.look * LOOK; game.world.mirrorOn = opt.mirror && !above; game.world.carG.visible = !above; game.world.postU.rain.value = above ? 0 : game.world.P.rain; game.world.sync(R, h, game.time);
  if (above) { const C = game.world.cam, back = c.rear ? 20 : 13.5, up = c.rear ? 10 : 6.4, a = game.world.at(e.s - back, e.x * 0.7, up), b = game.world.at(e.s + (c.rear ? -1 : 4), e.x * 0.7, 0.6); C.position.set(a.x, a.y, a.z); C.lookAt(b.x, b.y, b.z); game.world.postU.turn.value = 0; game.world.sky.position.copy(C.position); }
  game.world.render(); snd.update(R, { on: game.rp.on && !game.rp.slow, sd: side, head: above ? 0 : (game.world.head?.x || 0) * side, wet: game.world.P?.rain }); if (c.hit && game.rp.on && t0 < c.hit.t && game.rp.t >= c.hit.t && !soft(c.hit.kind)) snd.crash(Math.min(1, c.hit.speed / 20) * 0.6, {});
  // a label over whatever is dangerous, once it can be seen: from the seat a bend may still hide it
  const q = t >= (c.t0 ?? c.hit?.t - 3) ? R.actors.filter((a) => c.haz.includes(a.id)).sort((a, b) => Math.abs(a.s - e.s) - Math.abs(b.s - e.s))[0] : null, p = q && game.world.at(q.s, q.x, (q.y || 0) + (q.l > 6 ? 3.3 : q.l > 1.5 ? 1.75 : q.kind === 'person' || q.kind === 'waver' ? 1.95 : 1.1)), v = q && game.world.cam.position.clone().set(p.x, p.y, p.z).project(game.world.cam), seen = v && v.z < 1 && (above || q.s < e.s || sight(R, q.s, q.x)) && Math.abs(v.x) < 0.97 && v.y < 0.95 && v.y > -0.6; $('rp-tag').hidden = !seen; if (seen) $('rp-tag').style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  const m = c.marks.findLast((k) => k.t <= t + 0.02 && t - k.t < 1.6), cap = $('rp-cap'); cap.hidden = !m; if (m) { const w = m.name + (m.kind === 'see' && c.rear ? '（看后视镜）' : ''); if (cap.textContent !== w) cap.textContent = w; cap.className = m.kind; }
  $('rp-v').textContent = `${kmh(e.v)} km/h${e.p > 0.05 ? '　刹车' : e.th > 0.1 ? '　油门' : ''}`; $('rp-head').style.left = ((clamp(t, c.from, c.end) - c.from) / (c.end - c.from)) * 100 + '%';
}
