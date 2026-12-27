// What happens in every picture: read the wheel, drive, sound, instruments, draw.
import { step, chaser, leader, ENVS } from '../drive/index.js';
import { study, think } from './explain/limit.js';
import { note, trace } from './explain/trace.js';
import { input } from './input/index.js';
import { pads } from './input/pad.js';
import { fade, hint } from './panels.js';
import { RATE, roll } from './replay/film.js';
import { play } from './replay/player.js';
import { toast, crashed } from './results.js';
import { snd } from './speaker.js';
import { game, kmh, $, opt } from './state.js';
import { bendHint, journey, startDemo } from './trip.js';
import { sd, soft } from './words.js';

let slow = 0, frames = 0, prevV = 0;

// ======== main loop ========
let bumped = null;
export function advance(dt, i = input(dt)) {
  game.inp = i; const n = Math.max(1, Math.ceil(dt / (1 / 120))), had = !!game.S.hit;
  for (let k = 0; k < n; k++) { const on = game.S.ev?.onset ?? null; step(game.S, game.inp, dt / n); if (game.S.ev) game.lastEv = game.S.ev; if (!game.demo && on === null && game.S.ev && game.S.ev.onset !== null) game.snap = structuredClone({ ...game.S, done: [] }); if (!game.demo && (game.filmT -= dt / n) <= 0) { game.filmT += RATE; roll(); } if (!game.demo && !game.S.hit && (game.noteT -= dt / n) <= 0) { game.noteT = 0.1; note(); manners(0.1); } }
  if (game.demo) return; game.trip.top = Math.max(game.trip.top, game.S.ego.v); if (game.S.bump && game.S.bump !== bumped) { bumped = game.S.bump; snd.bump(game.S.bump.k); } while (game.seenDone < game.S.done.length) toast(game.S.done[game.seenDone++]);
  if (game.S.hit && !had) { const r = game.S.done.at(-1); if (r.id && !r.rear && !game.S.hit.rear && game.snap) study(r, true); const a = game.S.actors.find((q) => q.id === game.S.hit.id), pan = game.S.hit.kind === 'edge' ? Math.sign(game.S.ego.x) * sd() * 0.6 : game.S.hit.side && a ? Math.sign(a.x - game.S.ego.x) * sd() * 0.6 : 0; snd.crash(Math.min(1, game.S.hit.speed / 20), { soft: soft(game.S.hit.kind), pan }); if (soft(game.S.hit.kind)) fade(1, true); }
}
// Other drivers sound the horn when they have reason to: cut up from the side, held up by a stopped car, or met head-on in their lane.
const ire = { lane: null, still: 0, next: 0 };
function manners(dt) {
  const n = trace.at(-1), c = chaser(game.S), e = game.S.ego; if (!n) return; if (trace.length === 1) Object.assign(ire, { lane: n.lane, still: 0, next: 0 });
  if (n.lane !== ire.lane) { ire.lane = n.lane; if (c && e.v > 5 && c.gap < 3 + e.v * 0.3 + Math.max(0, c.rel) * 2.2) snd.honk(c.a.id, 0.5 + Math.min(0.9, Math.max(0, c.rel) * 0.12), game.S); }
  const f = leader(game.S); ire.still = e.v < 1.5 && !(f && f.gap < 14) && c && c.gap < 14 ? ire.still + dt : 0; if (ire.still > 3.5 && game.S.t > ire.next) { ire.next = game.S.t + 4 + Math.random() * 4; snd.honk(c.a.id, 0.35 + Math.random() * 0.4, game.S); }
  if (game.S.t > ire.next) for (const a of game.S.actors) if (a.role === 'traffic' && Math.cos(a.h) < 0 && Math.abs(a.x - e.x) < 1.8 && a.s > e.s && (a.s - e.s) / (a.u + e.v + 0.1) < 3.2) { ire.next = game.S.t + 2; snd.honk(a.id, 1.3, game.S); break; }
}

export function hud(dt) {
  const e = game.S.ego, v = kmh(e.v); if (v !== prevV) { $('v').textContent = v; prevV = v; } if (game.hintT > 0 && (game.hintT -= dt) <= 0) { $('hint').textContent = ''; if (game.guide.length) hint(game.guide.shift(), 4.6); } if (game.toastT > 0 && (game.toastT -= dt) <= 0) $('toast').hidden = true;
  $('p-b').style.transform = `scaleY(${e.p.toFixed(3)})`; $('p-g').style.transform = `scaleY(${e.th.toFixed(3)})`;
  if ((game.hudT -= dt) > 0) return; game.hudT = 0.12; if (!game.demo) bendHint(); $('l-abs').dataset.on = e.abs ? 1 : 0; $('l-skid').dataset.on = !e.abs && e.skid > 0.25 ? 1 : 0; if ((game.S.set !== null) !== ($('b-cruise').getAttribute('aria-pressed') === 'true')) $('b-cruise').setAttribute('aria-pressed', String(game.S.set !== null));
  $('clean').textContent = `无事故 ${((game.trip.clean + game.S.dist - (game.S.counted || 0)) / 1000).toFixed(1)} 公里`; const f = opt.gap ? leader(game.S) : null, ok = f && f.gap < 180 && f.gap > 0; $('gap').hidden = !ok; if (ok) { const r = kmh(f.rel); $('g-m').textContent = f.gap.toFixed(0) + ' 米'; $('g-s').textContent = e.v > 3 ? f.head.toFixed(1) + ' 秒' : ''; $('g-r').textContent = Math.abs(r) < 2 ? '同速' : r > 0 ? `你快 ${r} km/h` : `你慢 ${-r} km/h`; $('gap').dataset.near = e.v > 8 && f.head < 1 ? 1 : 0; }
}
export function frame(stamp) {
  requestAnimationFrame(frame); let dt = Math.min(0.1, (stamp - game.last) / 1000 || 0.016); game.last = stamp; if (dt < 0) dt = 0.016; // up to 0.1 s so slow computers still run in real time
  if (!game.S || game.mode === 'load') return; if (game.mode === 'retry-ready') { pads(); if (game.idle++ % 6 === 0) { game.world.sync(game.S, 0.0001, game.time); game.world.render(); } return; } const i = input(dt); if (game.mode === 'replay') { play(dt); think(4); return; } if (game.mode === 'pause' || game.mode === 'summary' || game.mode === 'debrief') think(10); if (game.mode === 'pause') return;
  if (game.mode === 'run') { advance(dt, i); game.time += dt; snd.update(game.S, { on: true, sd: sd(), head: game.world.head?.x ? game.world.head.x * sd() : 0, horn: i.horn, wet: game.world.P?.rain }); hud(dt); journey(dt); if (game.S.hit) think(7); if (game.S.state === 'done') crashed(); } else if (game.demo) { game.S.set ??= game.S.ego.v; const f = leader(game.S); game.S.set = f && f.gap < 60 ? Math.min(game.S.set, game.S.ego.v - f.rel) : ENVS[game.S.env].start / 3.6; advance(dt, { thr: 0, brk: 0, steer: 0 }); if (game.S.state === 'done') startDemo(); game.time += dt; } else { if (game.idle++ % 6) return; dt = 0.0001; }
  if (game.mode === 'run') { slow += stamp - (frame.p || stamp); if (++frames === 45) { const ms = slow / 45; if (ms > 22 && game.world.quality > 0.4) { game.world.quality *= 0.8; game.world.resize(innerWidth, innerHeight); } else if (ms > 30 && !game.world.lite) game.world.lite = true; frames = slow = 0; } } frame.p = stamp; // before drawing: a new size empties the picture
  game.world.sync(game.S, dt, game.time); game.world.render();
}
