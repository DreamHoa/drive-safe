// An endless trip: the weather drifts and the road type changes, but never in the middle of a danger; crashes interrupt it, they do not end it.
import { ENVS, byId, createDrive, EVENTS, LOOKS } from '../drive/index.js';
import { nextBend } from '../sim/road.js';
import { kept, work } from './explain/limit.js';
import { trace } from './explain/trace.js';
import { letGo } from './input/index.js';
import { hint, show, fade } from './panels.js';
import { film, lastClip } from './replay/film.js';
import { scene } from './scene.js';
import { snd, hush } from './speaker.js';
import { pick, game, opt, store, save, coarse, $ } from './state.js';
import { sd, limitIn, soft, road, LANDS } from './words.js';

// ======== flow: an endless trip ========
// Weather drifts and the road type changes, but never in the middle of a danger; crashes interrupt the trip, they do not end it.
const ROADS = Object.keys(ENVS), other = (list, x) => pick(list.filter((q) => q !== x)), GRACE = 6.5; // seconds before the first danger may start
const looksFor = (env) => ['day', 'overcast', 'rain', 'dusk', 'night', ...(env === 'city' ? [] : ['fog'])];
function chooseLook() { const d = game.only && byId[game.only]; if (d?.looks) return d.looks.includes(opt.look) ? opt.look : pick(d.looks); return opt.look !== 'any' ? opt.look : pick(['day', 'day', 'overcast', 'rain', 'dusk', 'night']); }
export function startTrip(id = null) {
  game.only = id; kept.clear(); work.length = 0; game.trip = { done: [], dist: 0, time: 0, top: 0, crashes: 0, used: {}, clean: 0, best: 0 }; const want = opt.env === 'any' ? pick(ROADS) : opt.env, env = id ? (suits(byId[id], want) ? want : homeOf(byId[id]) ?? byId[id].env[0]) : want; go(env, chooseLook(), 'start');
  if ((store.guided || 0) < 3) { store.guided = (store.guided || 0) + 1; save(); game.guide = coarse ? ['左手滑动打方向，右手踩油门和刹车', '刹车：轻点轻刹，手指滑得越远刹得越重，连点两下急刹', '变道前先看后视镜，再按住“看左”“看右”转头看一眼'] : ['↑ 油门　↓ 刹车：轻按轻刹，按住加重　空格急刹', '← → 打方向：轻点小幅，按住加大', '变道前先看后视镜，再按住 Q 或 E 转头看一眼旁边']; if (game.guide.length) hint(game.guide.shift(), 4.6); }
  else if (game.only && byId[game.only].follow) hint('这种情况要跟着前车才会出现', 5);
}

export function go(env, look, how = 'again') { // how: 'start' of a trip, 'on' into another kind of road, 'again' after a crash
  game.S = createDrive({ env, look, level: opt.level, only: game.only, seed: (Math.random() * 2 ** 31) | 0, used: game.trip.used, side: sd() < 0 ? 'L' : 'R', country: game.land }); game.S.next = Math.max(game.S.next, GRACE); game.snap = game.lastEv = null; trace.length = film.length = 0; game.demo = false; game.seenDone = 0; if (how !== 'on') { letGo(); game.guide = []; } game.leaving = 0; game.nextLook = null;
  if (how === 'again') { game.roadT = Math.max(game.roadT, 25); game.lookT = game.lookT > 1e6 ? 40 : Math.max(game.lookT, 30); } else { game.roadT = 150 + Math.random() * 60; game.lookT = 60 + Math.random() * 45; } // a crash does not hold up the change of road and weather
  scene(env, look); game.world.mirrorOn = opt.mirror; document.body.dataset.side = game.S.side; game.mode = 'run'; show(null); fade(0); game.toastT = 0; game.hintT = 0; $('hint').textContent = ''; $('toast').hidden = true; $('b-cruise').setAttribute('aria-pressed', 'false');
  $('limit').textContent = limitIn(env); place(); $('c').focus({ preventScroll: true }); snd.start(); game.last = performance.now();
}

export const suits = (d, env) => d.env.includes(env) && (!d.fits || d.fits(ENVS[env])), homeOf = (d) => ROADS.find((k) => d.env[0] === k && suits(d, k)) ?? ROADS.find((k) => suits(d, k)); // some dangers need a second lane, others a narrow street
export function journey(dt) { // runs only while driving
  if (game.S.hit) { if (game.leaving > 0) { game.leaving = 0; if (!soft(game.S.hit.kind)) fade(0); } return; } // a crash while the picture fades out for the next road is still a crash: stay and explain it
  if (game.leaving > 0) { game.leaving -= dt; if (game.leaving <= 0) { tally(); const v = game.S.ego.v, set = game.S.set, e = game.nextRoad, top = Math.min(e === 'hwy' ? 34 : e === 'city' ? 14 : 19, (limitIn(e) * 1.02) / 3.6); go(e, opt.look === 'any' ? pick(looksFor(e)) : opt.look, 'on'); game.S.ego.v = Math.min(v, top); if (set !== null) game.S.set = Math.min(set, top); hint(`进入${road(e)}`, 3); } return; }
  const quiet = !game.S.ev && !game.S.hit; game.lookT -= dt; game.roadT -= dt;
  if (opt.look === 'any' && !game.only && game.lookT <= 0 && !game.world.to && !game.nextLook && quiet && game.roadT > 25) { game.nextLook = other(looksFor(game.S.env), game.S.look); game.world.drift(game.nextLook, 16); game.lookT = 1e9; }
  if (game.nextLook && quiet && (!game.world.to || game.world.k >= 0.5)) { game.S.look = game.nextLook; game.nextLook = null; game.lookT = 70 + Math.random() * 60; place(); } // the road follows once the sky has visibly changed
  if (opt.env === 'any' && !game.only && game.roadT <= 0 && quiet && !game.nextLook) { game.nextRoad = other(ROADS, game.S.env); game.S.next = 1e9; game.leaving = 0.6; fade(1); }
}
// The first time a bend comes up for which one has to slow down, and later (once a trip, three times in all) when it is coming up too fast.
export function bendHint() {
  if (game.hintT > 0 || game.S.ev || game.S.hit || game.trip.bend || (store.bends || 0) >= 3) return; const b = nextBend(game.S.env, game.S.country, game.S.ego.s), v = game.S.ego.v, fit = Math.sqrt(2.2 * b.r) * (game.S.mu < 0.7 ? 0.9 : 1); if (b.to < 20 || b.to > 40 + v * 5) return;
  if (v > fit * 1.12 || (!store.bends && fit < (limitIn(game.S.env) / 3.6) * 0.95 && v > fit * 0.8)) { game.trip.bend = 1; store.bends = (store.bends || 0) + 1; save(); hint('弯前先减速', 3.5); }
}
export function pause() { game.mode = 'pause'; letGo(); $('p-re').hidden = !lastClip(); show('pause'); hush(); }
export function resume() { game.mode = 'run'; show(null); game.last = performance.now(); $('c').focus({ preventScroll: true }); }
export function tally() { if (!game.trip || game.demo) return; const d = game.S.dist - (game.S.counted || 0); game.trip.clean += d; game.trip.best = Math.max(game.trip.best, game.trip.clean); game.trip.dist += d; game.trip.time += game.S.t - (game.S.countedT || 0); game.S.counted = game.S.dist; game.S.countedT = game.S.t; }
export function menu() { game.mode = 'menu'; show('menu'); fade(0); game.only = null; game.trip = null; startDemo(); const p = (store.trips || []).at(-1); $('past').textContent = p ? `上次：${p.km.toFixed(1)} 公里，反应中位数 ${p.med ? p.med.toFixed(2) + ' 秒' : '无'}，碰撞 ${p.crash} 次` : ''; }
export function startDemo() { game.demo = true; game.S = createDrive({ env: opt.env === 'any' ? 'hwy' : opt.env, look: opt.look === 'any' ? 'day' : opt.look, level: 'max', seed: 11, side: sd() < 0 ? 'L' : 'R', country: game.land }); game.S.next = 1e9; game.S.set = game.S.ego.v; scene(game.S.env, game.S.look); game.world.mirrorOn = false; }
export function place() { const pool = EVENTS.filter((d) => suits(d, game.S.env)); $('place').textContent = `${game.land === 'cn' ? '' : LANDS[game.land] + ' · '}${road(game.S.env)} · ${LOOKS[game.S.look].name}`; $('seen').textContent = game.only ? '单项练习' : `已遇到 ${pool.filter((d) => game.trip.used[d.id]).length}/${pool.length} 种`; }
export function cruise() { game.S.set = game.S.set === null ? game.S.ego.v : null; $('b-cruise').setAttribute('aria-pressed', String(game.S.set !== null)); }
