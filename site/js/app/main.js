// Puts the page together: buttons and keys, loading, start.
import { does } from './input/pad.js';
import { World } from '../view/world.js';
import { think, kept, found } from './explain/limit.js';
import { trace } from './explain/trace.js';
import { letGo, input } from './input/index.js';
import { MAP, keys, tap, held } from './input/keys.js';
import { hud, frame, advance } from './loop.js';
import { setOpt, goLand, paintOpts, setLite } from './options.js';
import { shownAt, fade, show, bar } from './panels.js';
import { practice, begin, list } from './practice.js';
import { lastClip, film } from './replay/film.js';
import { playOn, closeReplay, view, seek, replay, paintReplay, play, paintMarks } from './replay/player.js';
import { finish, crashed, rows } from './results.js';
import { scene, lands, fetchLand } from './scene.js';
import { snd } from './speaker.js';
import { NO3D, failed } from './startup.js';
import { game, opt, $, clamp } from './state.js';
import { pause, resume, startDemo, menu, go, startTrip, journey, cruise } from './trip.js';
import { LANDS } from './words.js';

Object.assign(does, { pause, resume, cruise }); found.push((r) => { if (game.mode === 'summary') rows(); if (game.rp?.r === r) paintMarks(); });
addEventListener('keydown', (e) => {
  const m = MAP[e.code];
  if (game.mode === 'run' && m && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!keys[e.code] && !e.repeat && m === 'brk') { const t = e.timeStamp / 1000; tap.hard = t - tap.at < 0.3; tap.at = t; } keys[e.code] = 1; return; }
  if (game.mode === 'replay') { const f = { Space: playOn, KeyV: () => view(game.rp.view === 'seat' ? 'above' : 'seat'), ArrowLeft: () => seek(game.rp.t - 1), ArrowRight: () => seek(game.rp.t + 1), Escape: closeReplay }[e.code]; if (f) { e.preventDefault(); document.activeElement?.blur?.(); f(); } return; }
  if (e.repeat) return;
  if (e.code === 'KeyR' && game.mode === 'run' && !game.S.hit && lastClip()) { pause(); replay(lastClip(), 'pause'); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game.mode === 'run') pause(); else if (game.mode === 'pause') resume(); }
  if (e.code === 'KeyC' && game.mode === 'run') cruise();
  if (e.code === 'KeyM' && (game.mode === 'run' || game.mode === 'pause')) setOpt('mirror', !opt.mirror);
  if (e.code === 'Enter' && game.mode === 'debrief' && performance.now() - shownAt > 500 && document.activeElement?.tagName !== 'BUTTON') $('next').click();
});
addEventListener('keyup', (e) => { delete keys[e.code]; if (!held('brk')) tap.hard = false; });
addEventListener('blur', () => { letGo(); if (game.mode === 'run') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'run') pause(); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-opt]'), v = e.target.closest('[data-set]'); if (b) { setOpt(b.dataset.opt, !opt[b.dataset.opt]); b.blur(); } if (v) { const [k, x] = v.dataset.set.split(':'); setOpt(k, x); if (k === 'country') goLand(); else if (k !== 'level') startDemo(); } });
// Try the same danger once more: the exact traffic of the moment it showed. The first attempt stays in the results,
// and its time and distance are not counted twice.
$('retry').onclick = () => {
  game.S = structuredClone(game.snap); game.S.used = game.trip.used; game.S.counted = game.S.dist; game.S.countedT = game.S.t; game.lastEv = game.S.ev;
  game.seenDone = game.noteT = game.filmT = game.toastT = game.hintT = game.hudT = game.leaving = 0; game.nextLook = null; game.lookT = Math.min(game.lookT, 60); game.guide = []; trace.length = film.length = 0; letGo();
  $('toast').hidden = true; $('hint').textContent = ''; fade(0); game.mode = 'retry-ready'; show(game.mode); scene(game.S.env, game.S.look); game.world.headTarget = 0; game.world.sync(game.S, 1 / 60, game.time); game.world.render(); $('takeover').focus();
};
$('takeover').onclick = () => { resume(); hud(0); };
$('filters').addEventListener('click', (e) => { const f = e.target.dataset.filter; if (f) practice(f); });
$('l-home').onclick = () => menu();
$('l-body').addEventListener('click', (e) => { const b = e.target.closest('[data-run]'); if (b) begin(b.dataset.run); });
$('go').onclick = () => begin(null);
$('cr').onclick = () => { game.mode = 'credits'; show('credits'); };
$('cr-back').onclick = menu;
$('pickone').onclick = list;
$('l-back').onclick = menu;
$('next').onclick = () => go(game.S.env, game.S.look);
$('d-re-play').onclick = () => replay(game.trip.done.at(-1), 'debrief');
$('p-re').onclick = () => replay(lastClip(), 'pause');
$('t-re').onclick = () => { if (game.mode === 'run' && !game.S.hit) { pause(); replay(lastClip(), 'pause'); } };
$('rp-seat').onclick = () => view('seat');
$('rp-above').onclick = () => view('above');
$('rp-on').onclick = playOn;
$('rp-slow').onclick = () => { game.rp.slow = !game.rp.slow; game.rp.first = false; paintReplay(); };
$('rp-x').onclick = closeReplay;
$('rp-marks').addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (b) seek(game.rp.c.marks[b.dataset.at].t, true); });
{ const el = $('rp-line'), to = (e) => { const r = el.getBoundingClientRect(); seek(game.rp.c.from + clamp((e.clientX - r.left) / r.width, 0, 1) * (game.rp.c.end - game.rp.c.from), true); }; el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); to(e); }); el.addEventListener('pointermove', (e) => el.hasPointerCapture(e.pointerId) && to(e)); }
$('s-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-play]'); if (b) replay(game.trip.done[b.dataset.play], 'summary'); });
$('d-end').onclick = finish;
$('again').onclick = () => startTrip(game.only);
$('home').onclick = menu;
$('resume').onclick = resume;
$('quit').onclick = finish;
$('b-pause').onclick = () => game.mode === 'run' && pause();
$('b-cruise').onclick = () => { if (game.mode === 'run') { cruise(); $('c').focus({ preventScroll: true }); } };
const full = () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); } catch { /* not allowed here */ } };
for (const b of document.querySelectorAll('.full')) { b.hidden = !document.fullscreenEnabled; b.onclick = full; }
addEventListener('resize', () => game.world && game.world.resize(innerWidth, innerHeight));

const wait = () => new Promise((r) => setTimeout(r, 30));
async function boot() {
  let why;
  try {
    paintOpts(); await wait(); why = NO3D; game.world = new World($('c')); why = undefined; game.world.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; await game.world.load((k) => bar(4 + k * 70)); setLite(); if (!lands()) opt.country = 'cn'; else if (opt.country !== 'cn') { $('l-msg').textContent = `正在下载${LANDS[opt.country]}的道路…`; try { await fetchLand(opt.country, (k) => bar(74 + k * 7)); } catch (e) { console.warn('country', e); opt.country = 'cn'; } } paintOpts();
    $('l-msg').textContent = '正在铺设道路…'; for (const [e, p] of [['city', 82], ['rural', 90], ['hwy', 97]]) { await wait(); scene(e, 'day', 'R'); bar(p); }
    if (game.world.r.getContext().isContextLost()) { why = NO3D; throw new Error('WebGL context lost'); }
    menu(); requestAnimationFrame(frame);
  } catch (e) { game.mode = 'load'; show('load'); failed(e, why); }
}
boot();
export const debug = { get S() { return game.S; }, get mode() { return game.mode; }, get trip() { return game.trip; }, get world() { return game.world; }, get input() { return game.inp; }, get opt() { return opt; }, snd, trace, setOpt, input, advance, startTrip, go, journey, hud, crashed, replay, play, think, kept, film, get rp() { return game.rp; }, get land() { return game.land; } };
