// Game flow: input, timing, on-screen panels, explanations, scores.
import { EVENTS, ENVS, LOOKS, byId, createDrive, step, leader, chaser, laneFree, laneOf, me } from './sim.js';
import { destination, distanceToLine, optionsOpen, selectRoute } from './routes.js';
import { isCity, nearest, phase, upcoming } from './signals.js';
import { curve, nextBend } from './road.js';
import { World } from './world.js';
import { recover, roadHere } from './network-drive.js';
import { networkHUD, overview } from './network-hud.js';
import { failed } from './startup.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id), KEY = 'drive-safe-v3';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: kept for this visit only */ } };
const pick = (a) => a[Math.floor(Math.random() * a.length)], kmh = (v) => Math.round(v * 3.6), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- options. Anything saved by an older version that no longer exists falls back to the default.
const CHOICES = { env: ['any', 'hwy', 'city', 'rural'], look: ['any', 'day', 'overcast', 'rain', 'dusk', 'night', 'fog'], level: ['natural', 'max', 'hell'], side: ['R', 'L'], country: ['cn', 'ph'] };
const opt = { env: 'any', look: 'any', level: 'max', side: 'R', country: 'cn', gap: true, mirror: true, sound: true, lite: false };
for (const k in opt) { const v = store.opt?.[k]; if (k in CHOICES ? CHOICES[k].includes(v) : typeof v === 'boolean') opt[k] = v; }

if (new URLSearchParams(location.search).get('lite') === '1') opt.lite = true;

const THING = {
  person: '行人', child: '孩子', dog: '动物', cow: '牛', goat: '羊', ball: '皮球', scooter: '电动车', moto: '摩托车', motorcycle: '摩托车', bike: '自行车', bicycle: '自行车', cyclist: '自行车', tricycle: '三轮车', tractor: '农用车', jeepney: '载客车', ambulance: '救护车', truck: '货车', flatbed: '货车', bus: '公交车',
  box: '掉落的货物', tyre: '路面异物', plank: '路面异物', door: '车门', cone: '锥桶', barrier: '施工护栏', sign: '路牌', rock: '落石', tree: '倒下的树', pothole: '大坑', water: '积水', rubble: '落石', cones: '锥桶', board: '施工车', waver: '施工人员', triangle: '警示牌',
};
const thing = (a) => THING[a?.kind ?? a] ?? (a?.l > 2.5 || a?.l === undefined ? null : '障碍物'), soft = (k) => ['person', 'child', 'dog', 'cow', 'goat', 'scooter', 'bike', 'bicycle', 'cyclist', 'moto', 'waver'].includes(k);

let world, S, snap, lastEv = null, mode = 'load', trip = null, only = null, last = 0, time = 0, slow = 0, frames = 0, idle = 0, demo = true, toastT = 0, seenDone = 0, prevV = 0, inp = { thr: 0, brk: 0, steer: 0 };
// Which country's roads are on screen. Its files are fetched the first time somebody chooses it.
const LANDS = { cn: '中国', ph: '菲律宾' };
let land = 'cn', fetching = null; const lands = () => typeof world?.loadCountry === 'function', limitIn = (env) => ENVS[env].limit, road = (env) => ENVS[env].name; // width, limits and traffic speeds of a country are in traffic.js
const scene = (env, look, side = S.side, c = land) => (lands() ? world.setScene(env, look, side, c) : world.setScene(env, look, side));
async function fetchLand(c, tell) { await world.loadCountry(c, tell); land = c; } // world keeps one country at a time, so this may have to load again
const snd = new Sound(), coarse = matchMedia('(pointer:coarse)').matches;
// Driving on the left is the same drive seen in a mirror: the simulation stays as it is, the picture, steering, head and words are swapped.
const sd = () => (opt.side === 'L' && sides() ? -1 : 1), sides = () => typeof world?.setSide === 'function' && land === 'cn'; // the Philippines drive on the right
const lr = (t) => (sd() > 0 ? t : t.replace(/左右|左|右/g, (w) => ({ 左: '右', 右: '左' })[w] ?? w)); // texts are written for driving on the right
const sideName = (x) => (x * sd() > 0 ? '右' : '左');

// ======== input ========
// Every device is one source with the same shape: { thr, brk, steer, look, hard, horn, analog, busy }, right = +1 as seen on screen.
// The first busy one drives; looking round and the horn work from any of them.
const LOOK = 1.15; // how far the head turns, radians
const MAP = { ArrowUp: 'thr', KeyW: 'thr', ArrowDown: 'brk', KeyS: 'brk', Space: 'hard', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', KeyQ: 'lookL', KeyE: 'lookR', KeyH: 'horn' };
const keys = {}, tap = { at: -1, hard: false }, held = (n) => Object.keys(keys).some((k) => MAP[k] === n);
const touch = { steer: 0, to: 0, look: 0, horn: false, thr: null, brk: null, tapAt: -1 }; // thr, brk: { x, y, t, far, hard } while a finger is down
const now = () => performance.now() / 1000;

function fromKeys() {
  const brk = held('brk'), hard = held('hard') || (brk && tap.hard), steer = held('R') - held('L'), thr = held('thr');
  return { thr: thr ? 1 : 0, brk: brk || hard ? 1 : 0, steer, look: held('lookR') - held('lookL'), hard, horn: held('horn'), analog: false, busy: thr || brk || hard || steer !== 0 };
}
function fromTouch(dt) { // brake: a touch is light, holding presses on, sliding the finger presses harder; two quick taps are an emergency stop
  touch.steer += clamp(touch.to - touch.steer, -dt * 6, dt * 6); const g = touch.thr, b = touch.brk, t = now();
  const brk = !b ? 0 : b.hard ? 1 : clamp(Math.max(Math.min(0.62, 0.28 + (t - b.t) * 0.45), 0.28 + b.far / 95), 0, 1), thr = !g || b ? 0 : clamp(0.35 + (t - g.t) * 0.9 + g.far / 90, 0, 1);
  return { thr, brk, steer: touch.steer, look: touch.look, hard: !!b?.hard, horn: touch.horn, analog: true, busy: !!(g || b) || touch.to !== 0 || Math.abs(touch.steer) > 0.01 };
}
const dz = (v, d = 0.12) => (Math.abs(v) < d ? 0 : (Math.sign(v) * (Math.abs(v) - d)) / (1 - d)), was = {};
const press = (gp, i, id = gp.index + ':' + i) => { const p = !!gp.buttons[i]?.pressed, e = p && !was[id]; was[id] = p; return e; };
function fromPad(gp) {
  for (const [button, dir] of [[14, -1], [12, 0], [15, 1]]) {
    if (press(gp, button) && mode === 'run' && optionsOpen(S)) chooseDirection(dir);
  }
  const x = dz(gp.axes[0] ?? 0), b = (i) => gp.buttons[i]?.value ?? 0, thr = dz(b(7), 0.04), brk = dz(b(6), 0.04), rx = dz(gp.axes[2] ?? 0, 0.3);
  if (press(gp, 9)) mode === 'run' ? pause() : mode === 'pause' && resume(); if (press(gp, 2) && mode === 'run') cruise(); if (press(gp, 0) && mode !== 'run') ({ menu: $('free-road'), replay: $('rp-x'), debrief: $('next'), 'retry-ready': $('takeover'), pause: $('resume'), summary: $('again') })[mode]?.click();
  return { thr: brk ? 0 : thr, brk, steer: Math.sign(x) * Math.abs(x) ** 1.5, look: b(5) - b(4) || rx, hard: brk > 0.97, horn: mode === 'run' && b(0) > 0.5, analog: true, busy: thr > 0 || brk > 0 || x !== 0 };
}
// Steering wheels report through the same browser interface but every model numbers its axes differently, so they need a map
// saved under store.wheels[gamepad.id]: { steer: { axis, left, right }, thr: { axis, up, down }, brk: { axis, up, down }, lookL, lookR, horn } (the last three are buttons).
function fromWheel(gp, m) {
  const ax = (q, a, b) => (q ? ((gp.axes[q.axis] ?? a) - a) / (b - a) : 0), s = m.steer ? ax(m.steer, m.steer.left, m.steer.right) * 2 - 1 : 0, thr = clamp(dz(ax(m.thr, m.thr?.up, m.thr?.down), 0.03), 0, 1), brk = clamp(dz(ax(m.brk, m.brk?.up, m.brk?.down), 0.03), 0, 1), on = (i) => (i !== undefined && gp.buttons[i]?.pressed ? 1 : 0), x = clamp(dz(s, 0.01), -1, 1);
  return { thr: brk ? 0 : thr, brk, steer: x, look: on(m.lookR) - on(m.lookL), hard: brk > 0.97, horn: !!on(m.horn), analog: true, busy: thr > 0 || brk > 0 || Math.abs(x) > 0.02 };
}
function pads() { let l = []; try { l = [...(navigator.getGamepads?.() ?? [])]; } catch { /* blocked here */ } return l.filter((g) => g?.connected).map((g) => { const m = store.wheels?.[g.id]; return m ? fromWheel(g, m) : g.mapping === 'standard' ? fromPad(g) : null; }).filter(Boolean); }
function input(dt = 0.016) {
  const all = [...pads(), fromTouch(dt), fromKeys()], a = all.find((s) => s.busy) ?? all.at(-1), look = clamp(all.reduce((n, s) => n + s.look, 0), -1, 1);
  if (world) world.headTarget = mode === 'run' ? look * LOOK * sd() : 0;
  return { thr: a.thr, brk: a.brk, steer: a.steer * sd(), hard: a.hard, analog: a.analog, look: look * sd(), horn: all.some((s) => s.horn) };
}
function letGo() { for (const k in keys) delete keys[k]; tap.hard = false; Object.assign(touch, { to: 0, steer: 0, look: 0, horn: false, thr: null, brk: null }); for (const b of document.querySelectorAll('#pads .on,#b-horn.on')) b.classList.remove('on'); $('t-steer').style.setProperty('--k', 0); }

function chooseDirection(dir) {
  if (mode !== 'run' || leaving > 0) return;
  selectRoute(S, dir * sd());
  intersectionHUD();
  $('c').focus({ preventScroll: true });
}
const directions = [...document.querySelectorAll('#routes button')];
directions.forEach((button, i) => { button.onclick = () => chooseDirection(i - 1); });

addEventListener('keydown', (e) => {
  if (mode === 'run' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const dir = { KeyJ: -1, KeyK: 0, KeyL: 1 }[e.code];
    if (dir !== undefined && optionsOpen(S)) { e.preventDefault(); chooseDirection(dir); return; }
  }
  const m = MAP[e.code];
  if (mode === 'run' && m && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!keys[e.code] && !e.repeat && m === 'brk') { const t = e.timeStamp / 1000; tap.hard = t - tap.at < 0.3; tap.at = t; } keys[e.code] = 1; return; }
  if (mode === 'replay') { const f = { Space: playOn, KeyV: () => view(rp.view === 'seat' ? 'above' : 'seat'), ArrowLeft: () => seek(rp.t - 1), ArrowRight: () => seek(rp.t + 1), Escape: closeReplay }[e.code]; if (f) { e.preventDefault(); document.activeElement?.blur?.(); f(); } return; }
  if (e.repeat) return;
  if (e.code === 'KeyB' && mode === 'run' && S.env === 'network') resetPosition();
  if (e.code === 'KeyR' && mode === 'run' && !S.hit && lastClip()) { pause(); replay(lastClip(), 'pause'); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'run') pause(); else if (mode === 'pause') resume(); }
  if (e.code === 'KeyC' && mode === 'run') cruise();
  if (e.code === 'KeyM' && (mode === 'run' || mode === 'pause')) setOpt('mirror', !opt.mirror);
  if (e.code === 'Enter' && mode === 'debrief' && performance.now() - shownAt > 500 && document.activeElement?.tagName !== 'BUTTON') $('next').click();
});
addEventListener('keyup', (e) => { delete keys[e.code]; if (!held('brk')) tap.hard = false; });
addEventListener('blur', () => { letGo(); if (mode === 'run') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run') pause(); });

function finger(id, down, move, up) {
  const el = $(id); let who = null;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (who !== null) return; who = e.pointerId; try { el.setPointerCapture(who); } catch { /* already gone */ } el.classList.add('on'); down(e, el); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === who && move) move(e, el); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (e.pointerId !== who) return; who = null; el.classList.remove('on'); up(el); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
const turn = (e, el) => { const r = el.getBoundingClientRect(), k = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), q = clamp(dz(k, 0.1), -1, 1); touch.to = Math.sign(q) * Math.abs(q) ** 1.35; el.style.setProperty('--k', k.toFixed(3)); };
const pedal = (n) => [(e) => { const t = now(); touch[n] = { x: e.clientX, y: e.clientY, t, far: 0, hard: n === 'brk' && t - touch.tapAt < 0.3 }; if (n === 'brk') touch.tapAt = t; }, (e) => { const p = touch[n]; if (p) p.far = Math.hypot(e.clientX - p.x, e.clientY - p.y); }, () => { touch[n] = null; }];
finger('t-steer', turn, turn, (el) => { touch.to = 0; el.style.setProperty('--k', 0); }); finger('t-gas', ...pedal('thr')); finger('t-brk', ...pedal('brk'));
finger('t-ll', () => { touch.look = -1; }, null, () => { touch.look = 0; }); finger('t-lr', () => { touch.look = 1; }, null, () => { touch.look = 0; }); finger('b-horn', () => { touch.horn = true; }, null, () => { touch.horn = false; });
function cruise() { S.set = S.set === null ? S.ego.v : null; $('b-cruise').setAttribute('aria-pressed', String(S.set !== null)); }

// ---- options panel
function setOpt(k, v) { opt[k] = v; store.opt = opt; save(); if (k === 'sound') snd.set(v); if (k === 'mirror' && world) world.mirrorOn = v; if (k === 'lite' && world) setLite(); paintOpts(); }
function setLite() { world.lite = opt.lite; world.quality = opt.lite ? 0.62 : 1; world.resize(innerWidth, innerHeight); }
const paceNote = {
  natural: '路口会变灯，可选路线。转弯时自己控制油门和刹车。',
  max: '间隔较短，适合集中练习。',
  hell: '间隔最短，情况可能接连出现。',
};
function paintOpts() {
  $('pace-note').textContent = paceNote[opt.level];
  for (const b of document.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', String(!!opt[b.dataset.opt])); for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(opt[k] === v)); } $('o-side').hidden = !sides(); $('o-land').hidden = !lands(); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-opt]'), v = e.target.closest('[data-set]'); if (b) { setOpt(b.dataset.opt, !opt[b.dataset.opt]); b.blur(); } if (v) { const [k, x] = v.dataset.set.split(':'); setOpt(k, x); if (k === 'country') goLand(); else if (k !== 'level' || demo && (S.level === 'natural') !== (x === 'natural')) startDemo(); } });
function goLand() { // chosen in the menu: fetch, then show it behind the menu; the last choice wins
  const c = opt.country, note = (t) => ($('o-load').textContent = t); note(''); if (c === 'cn' || c === land) { fetching = null; land = c; paintOpts(); if (demo) startDemo(); return Promise.resolve(); }
  note('正在下载…'); const p = (fetching = fetchLand(c, (k) => { if (fetching === p) { note(`正在下载 ${Math.round(k * 100)}%`); bar(k * 100); } }).then(() => { if (fetching !== p) { if (opt.country === 'cn') land = 'cn'; return; } note(''); fetching = null; paintOpts(); if (demo) startDemo(); }, (e) => { console.warn('country', e); if (fetching !== p) return; fetching = null; setOpt('country', land); note('下载失败，请检查网络后再试'); })); return p;
}

const PANELS = ['load', 'retry-ready', 'replay', 'menu', 'list', 'debrief', 'summary', 'pause', 'credits'];
let shownAt = 0;
function show(p) { for (const q of PANELS) $(q).hidden = q !== p; document.body.dataset.mode = p || 'run'; shownAt = performance.now(); if (p) for (const el of [$(p), ...$(p).querySelectorAll('.scroll')]) el.scrollTop = 0; }

// ======== flow: an endless trip ========
// Weather drifts and the road type changes, but never in the middle of a danger; crashes interrupt the trip, they do not end it.
const ROADS = Object.keys(ENVS), other = (list, x) => pick(list.filter((q) => q !== x)), GRACE = 6.5; // seconds before the first danger may start
const looksFor = (env) => ['day', 'overcast', 'rain', 'dusk', 'night', ...(env === 'city' ? [] : ['fog'])];
function chooseLook() { const d = only && byId[only]; if (d?.looks) return d.looks.includes(opt.look) ? opt.look : pick(d.looks); return opt.look !== 'any' ? opt.look : pick(['day', 'day', 'overcast', 'rain', 'dusk', 'night']); }
function startTrip(id = null, network = false) {
  only = id; kept.clear(); work.length = 0; trip = { network, done: [], dist: 0, time: 0, top: 0, crashes: 0, used: {}, clean: 0, best: 0 }; const want = opt.env === 'any' ? pick(ROADS) : opt.env, env = id ? (suits(byId[id], want) ? want : homeOf(byId[id]) ?? byId[id].env[0]) : want; go(network ? 'network' : env, chooseLook(), 'start');
  if (network) {
    hint(coarse ? '滑动打方向 · 暂停看地图 · 低速可归位' : '方向键驾驶 · P 查看地图 · 低速按 B 归位', 6);
    return;
  }
  if ((store.guided || 0) < 3) { store.guided = (store.guided || 0) + 1; save(); guide = coarse ? ['左手滑动打方向，右手踩油门和刹车', '刹车：轻点轻刹，手指滑得越远刹得越重，连点两下急刹', '变道前先看后视镜，再按住“看左”“看右”转头看一眼'] : ['↑ 油门　↓ 刹车：轻按轻刹，按住加重　空格急刹', '← → 打方向：轻点小幅，按住加大', '变道前先看后视镜，再按住 Q 或 E 转头看一眼旁边']; if (guide.length) hint(guide.shift(), 4.6); }
  else if (only && byId[only].follow) hint('这种情况要跟着前车才会出现', 5);
}
let guide = [];
function go(env, look, how = 'again') { // how: 'start' of a trip, 'on' into another kind of road, 'again' after a crash
  S = createDrive({ env, look, level: opt.level, only, seed: (Math.random() * 2 ** 31) | 0, used: trip.used, side: sd() < 0 ? 'L' : 'R', country: land }); S.next = Math.max(S.next, GRACE); snap = lastEv = null; trace.length = film.length = 0; demo = false; seenDone = 0; if (how !== 'on') { letGo(); guide = []; } leaving = 0; nextLook = null;
  if (how === 'again') { roadT = Math.max(roadT, 25); lookT = lookT > 1e6 ? 40 : Math.max(lookT, 30); } else { roadT = 150 + Math.random() * 60; lookT = 60 + Math.random() * 45; } // a crash does not hold up the change of road and weather
  scene(env, look); world.mirrorOn = opt.mirror; document.body.dataset.side = S.side; mode = 'run'; show(null); fade(0); toastT = 0; hintT = 0; $('hint').textContent = ''; $('toast').hidden = true; $('b-cruise').setAttribute('aria-pressed', 'false');
  $('navigation').hidden = $('b-reset').hidden = env !== 'network';
  $('junction').hidden = true; hudT = 0;
  $('limit').textContent = limitIn(env); place(); $('c').focus({ preventScroll: true }); snd.start(); last = performance.now();
}
let roadT = 1e9, lookT = 1e9, leaving = 0, nextRoad = 'hwy', nextLook = null;
const suits = (d, env) => d.env.includes(env) && (!d.fits || d.fits(ENVS[env])), homeOf = (d) => ROADS.find((k) => d.env[0] === k && suits(d, k)) ?? ROADS.find((k) => suits(d, k)); // some dangers need a second lane, others a narrow street
function place() { if (S.env === 'network') return networkHUD(S); const pool = EVENTS.filter((d) => suits(d, S.env)); $('place').textContent = `${land === 'cn' ? '' : LANDS[land] + ' · '}${road(S.env)} · ${LOOKS[S.look].name}`; $('seen').textContent = only ? '单项练习' : `已遇到 ${pool.filter((d) => trip.used[d.id]).length}/${pool.length} 种`; }
function journey(dt) { // runs only while driving
  if (S.hit) { if (leaving > 0) { leaving = 0; if (!soft(S.hit.kind)) fade(0); } return; }
  if (S.exitTo && !leaving) { nextRoad = S.exitTo; S.next = 1e9; leaving = 0.6; fade(1); return; }
  if (leaving > 0) { leaving -= dt; if (leaving <= 0) { tally(); const v = S.ego.v, set = S.set, e = nextRoad, top = Math.min(e === 'hwy' ? 34 : e === 'city' ? 14 : 19, (limitIn(e) * 1.02) / 3.6); go(e, opt.look === 'any' ? pick(looksFor(e)) : opt.look, 'on'); S.ego.v = Math.min(v, top); if (set !== null) S.set = Math.min(set, top); hint(`进入${road(e)}`, 3); } return; }
  const quiet = !S.ev && !S.hit && !S.route && !S.turn && !optionsOpen(S) &&
    !(isCity(S) && Math.abs(S.ego.s - nearest(S.ego.s)) < 22); lookT -= dt; if (S.env !== 'network') roadT -= dt;
  if (opt.look === 'any' && !only && lookT <= 0 && !world.to && !nextLook && quiet && roadT > 25) { nextLook = other(looksFor(S.env), S.look); world.drift(nextLook, 16); lookT = 1e9; }
  if (nextLook && quiet && (!world.to || world.k >= 0.5)) { S.look = nextLook; nextLook = null; lookT = 70 + Math.random() * 60; place(); } // the road follows once the sky has visibly changed
  if (S.env !== 'network' && opt.env === 'any' && !only && roadT <= 0 && quiet && !nextLook) { nextRoad = other(ROADS, S.env); S.next = 1e9; leaving = 0.6; fade(1); }
}
let hintT = 0; function hint(t, s) { $('hint').textContent = t; hintT = s; }
// The first bends that are coming up too fast: say it once, early enough to do something about it.
function bendHint() { if (hintT > 0 || S.ev || S.hit || trip.bend || (store.bends || 0) >= 3) return; const b = nextBend(S.env, S.country, S.ego.s); if (b.to > 20 && b.to < 40 + S.ego.v * 6 && S.ego.v > Math.sqrt(2.2 * b.r) * 1.12) { trip.bend = 1; store.bends = (store.bends || 0) + 1; save(); hint('前面有弯，先减速再转弯', 3.5); } }
function pause() { overview(S); mode = 'pause'; letGo(); $('p-re').hidden = !lastClip(); show('pause'); hush(); }
function resume() { mode = 'run'; show(null); last = performance.now(); $('c').focus({ preventScroll: true }); }
const hush = () => snd.update(S, { on: false, sd: sd() });
function tally() { if (!trip || demo) return; const d = S.dist - (S.counted || 0); trip.clean += d; trip.best = Math.max(trip.best, trip.clean); trip.dist += d; trip.time += S.t - (S.countedT || 0); S.counted = S.dist; S.countedT = S.t; }
function menu() { mode = 'menu'; show('menu'); fade(0); only = null; trip = null; startDemo(); const p = (store.trips || []).at(-1); $('past').textContent = p ? `上次：${p.km.toFixed(1)} 公里，反应中位数 ${p.med ? p.med.toFixed(2) + ' 秒' : '无'}，碰撞 ${p.crash} 次` : ''; }
function startDemo() { demo = true; S = createDrive({ env: opt.env === 'any' ? 'hwy' : opt.env, look: opt.look === 'any' ? 'day' : opt.look, level: opt.level === 'natural' ? 'natural' : 'max', seed: 11, side: sd() < 0 ? 'L' : 'R', country: land }); S.next = 1e9; S.set = S.ego.v; scene(S.env, S.look); world.mirrorOn = false; }
function fade(v, fast) { $('black').style.transition = fast ? 'opacity .08s' : 'opacity .5s'; $('black').style.opacity = v; }

// ======== the last seconds, kept to explain what happened ========
const trace = [], KEEP = 90; // ten notes a second
function note() {
  const e = S.ego, c = chaser(S); trace.push({ t: S.t, v: e.v, x: e.x, p: e.p, a: e.a, th: e.th, skid: e.abs ? 0 : e.skid, set: S.set !== null, lane: laneOf(S, e.x), look: Math.sign(inp.look || 0), back: c && { id: c.a.id, gap: c.gap, head: c.head, rel: c.rel, u: c.a.u }, free: [-1, 1].filter((d) => { const l = ENVS[S.env].lanes, x = l[l.indexOf(laneOf(S, e.x)) + d]; return x !== undefined && laneFree(S, me(S), x, 5, 5); }), near: S.actors.filter((a) => !a.hidden && a.solid && Math.abs(a.s - e.s) < 60 && Math.abs(a.x - e.x) < 9 && a.role !== 'parked').map((a) => ({ id: a.id, ds: a.s - e.s, dx: a.x - e.x, u: a.u, gap: Math.abs(a.s - e.s) - (a.l + 4.7) / 2 })) });
  if (trace.length > KEEP) trace.shift();
}
const since = (t) => trace.filter((n) => n.t >= t - 1e-6), at = (t) => trace.findLast((n) => n.t <= t) ?? trace[0], most = (l, f) => l.reduce((m, n) => Math.max(m, f(n)), 0), secs = (v) => `${v.toFixed(1)} 秒`;
const changed = () => { const l = trace.at(-1)?.lane; for (let i = trace.length - 1; i > 0; i--) if (trace[i - 1].lane !== l) return { t: trace[i].t, from: trace[i - 1].lane, to: l }; return null; };
const LOOKKEY = () => (coarse ? '按住“看左”“看右”' : '按住 Q 或 E ');

// Did a bend taken too fast throw the car out? How fast it was at the way in, and what would have been right.
function tooFast() {
  const h = S.hit, l = since(h.t - 4), k = Math.max(0, ...film.filter((f) => f.t > h.t - 2.5 && f.t <= h.t).map((f) => Math.abs(curve(S.env, S.country, f.ego.s)))); if (k < 1 / 600 || !l.length) return null;
  const fit = Math.sqrt((S.mu < 0.7 ? 1.9 : 2.4) / k), v = most(l, (q) => q.v); return v > fit * 1.25 ? { v: kmh(v), fit: Math.max(20, Math.round((fit * 3.6) / 5) * 5) } : null;
}

// Why it happened, in plain words. Returns { title, sub, name, rows, why, tip, mild }; mild: nothing the player did wrong.
function explain(r) {
  const h = S.hit, a = S.actors.find((q) => q.id === h.id), d = r.id ? byId[r.id] : null, E = d ? lastEv : null, mine = !!E && (E.haz.includes(h.id) || (h.kind === 'edge')), t0 = E ? E.onset : null, tt = E ? h.t - t0 : 0, n = trace.at(-1) ?? null;
  const what = h.kind === 'edge' ? ENVS[S.env].edge : thing(a ?? h.kind), car = what ?? '前车', other = what ?? '旁边的车', against = a && Math.cos(a.h) < -0.5 && !['parked', 'static', 'prop'].includes(a.role), limit = limitIn(S.env);
  const out = { title: '', sub: `当时车速 ${kmh(h.v)} km/h${h.kind === 'edge' ? '' : `，相对速度 ${kmh(h.speed)} km/h`}`, name: d ? d.name : '', rows: [], why: [], tip: '', mild: false, react: null }, say = (t) => out.why.push(t);
  if (S.env === 'network') {
    const p = roadHere(S.ego);
    out.title = h.kind === 'edge' ? '驶出路面' : h.rear ? '被后车追尾' : h.side ? '侧面碰撞' : '车辆碰撞';
    out.name = p?.name || '连续路网';
    out.tip = h.kind === 'edge' ? '松手会让前轮回正。入弯前减速，弯中小幅持续打方向。'
      : p?.tunnel ? '接近洞口先收油，给明暗变化和慢车留出反应空间。'
      : '经过路口和坡顶前收油，等看清前方车流再加速。';
    return out;
  }
  if (d) out.rows = timeline(r, tt, mine && !E.rear && !h.rear);

  if (h.kind === 'edge') { // ---- barrier or kerb
    out.title = `撞上${what}`; const slid = most(since(h.t - 1.5), (q) => q.skid) > 0.3, B = tooFast();
    if (B) { out.title = `弯道冲出去，撞上${what}`; say(`进弯时 ${B.v} km/h，这个弯适合 ${B.fit} km/h 以下${S.look === 'rain' ? '，雨天还要再慢' : ''}。`); out.tip = '看到弯道先松油门，在直线上就把车刹慢，再打方向。弯里不要急刹，也不要猛打方向。'; if (d) { out.name = ''; out.rows = []; } return out; }
    say(d ? '躲避时方向打得太大，车冲出了车道。' : slid ? '方向打得太猛，轮胎打滑，车不听使唤了。' : '方向打多了，车一直往路边偏。'); if (d && slid) say('轮胎已经打滑。');
    out.tip = d ? '先直线刹车把速度降下来，再小幅打方向。速度越快，方向越要轻。' : '车速越高，方向越要轻：轻点一下就够，松手后车会自己回正。'; return out;
  }
  // The sim calls it 'rear' as soon as most of the other car is behind; squeezed in with no room at all, it was really the lane change.
  const c0 = changed(), cut = h.rear && c0 && h.t - c0.t < 4.5 && at(c0.t)?.back?.id === h.id ? at(c0.t).back : null, me0 = trace.findLast((q) => q.t < h.t - 0.2 && Math.abs(q.x - (n?.x ?? 0)) > 0.7), beside = n?.near.find((q) => q.id === h.id);
  const sweep = h.rear && !(E?.rear && mine) && !a?.lat && ((cut && cut.gap < 5 && cut.rel < 5) || (me0 && beside && h.t - me0.t < 2 && Math.abs(beside.dx) > 0.7 && Math.sign(beside.dx) === Math.sign(n.x - me0.x) && beside.u - n.v < 5));
  if (h.rear && !sweep && !(E?.rear && mine)) { // ---- run into from behind by an ordinary driver
    out.title = '被后车追尾'; const from = h.t - 3.5, hard = -Math.min(0, ...since(from).map((q) => q.a)), start = since(from).find((q) => q.a < -2.5), b = (start && at(start.t - 0.1)?.back) || since(from).find((q) => q.back?.id === h.id)?.back;
    const far = b && b.id === h.id ? `（刹车前只隔 ${b.gap.toFixed(0)} 米，${secs(b.head)}车程）` : '';
    if (cut && cut.gap < 25) { say(`你并到它前面时，它离你只有 ${Math.max(1, cut.gap).toFixed(0)} 米${cut.rel > 1.5 ? `，还比你快 ${kmh(cut.rel)} km/h` : ''}，来不及刹。`); out.tip = `变道前先看后视镜，再${LOOKKEY()}转头看一眼。后面的车正在变大，就等它过去再并。`; } else if (hard > 5.2) {
      say(`你刹得太急，后车跟得太近，来不及反应${far}。`); if (d) say('前面确实要刹，但越早松油门、越早轻刹，后车就越跟得上。');
      out.tip = '平时常看一眼后视镜。后面贴着车时，就离前车更远一些，这样有情况可以早刹、轻刹，不必一脚踩死。';
    } else if (h.v < 9 && !leader(S)) { say(`你的车速只有 ${kmh(h.v)} km/h，前面又没有车，后车没想到你会这么慢。`); out.tip = '前面没有危险，就不要在车道上停下或开得很慢。要减速时先看后视镜。'; } else if (hard > 2.5) { say(`你在减速，后车跟得太近，没有刹住${far}。主要是它的责任。`); out.mild = true; out.tip = '后面贴着车时，刹车再早一点、再轻一点，或者找机会让它先走。'; } else { say('你没有急刹，是后车自己没刹住，这次不怪你。'); out.mild = true; out.tip = '后视镜里有车一直贴着，就找机会变道让它先走。'; }
    return out;
  }
  if (h.rear && !sweep) { // ---- a fast one from behind: the danger itself
    out.title = d.id === 'rush' ? '被后方快车追尾' : `被${car === '前车' ? '后车' : car}追尾`; const seen = since(t0), braked = most(seen, (q) => q.p) > 0.3, late = tt - 2, c = changed(), moved = c && c.t > t0, room = seen.filter((q) => q.t < h.t - 1.6 && q.free.length), slowed = seen.length > 5 && seen[0].v - h.v > 4;
    if (moved && h.t - c.t < 2.5) say('你变道的时候，它也正往这边绕，两车撞到了一起。要让就早一点让，来不及了就保持直线。'); else if (braked || slowed) say('后面有快车冲上来时你减了速，它就更来不及了。');
    if (!moved && room.length > 5) { const x = room.at(-1).free, w = x.includes(1) ? 1 : -1; say(`从出现到撞上有 ${secs(tt)}，${sideName(w)}边车道空着，可以让开。`); } else if (!moved && !braked && !slowed) { say('当时两边都没有空位，这次不怪你。'); out.mild = true; }
    if (!seen.some((q) => q.look) && !moved) say('它一路都在后视镜里，灯越来越大。'); out.tip = d.tip; return out;
  }
  if (h.lane || sweep) { // ---- changing lane into somebody
    out.title = `变道撞上旁边的${what ?? '车'}`; const go = cut ? at(c0.t - 1) : trace.findLast((q) => q.t < h.t - 0.2 && Math.abs(q.x - (n?.x ?? 0)) > 0.9) ?? at(h.t - 1.5), w = Math.sign(cut ? c0.to - c0.from : beside?.dx ?? (a ? a.x - S.ego.x : S.ego.psi)) || 1, side = sideName(w), q = go?.near.find((k) => k.id === h.id), looked = trace.some((k) => k.look === w && k.t > (go?.t ?? h.t) - 3.5 && k.t <= h.t);
    if (q) say(q.ds > 1.5 ? `它就在你${side}边，稍微靠前。` : q.gap < 8 || q.ds > -9 ? `它在你${side}后方的盲区里，后视镜照不到，要转头才看得见。` : `它从${side}后方开上来，比你快 ${kmh(Math.max(0, q.u - go.v))} km/h，后视镜里看得到。`); say(looked ? `你转头看过${side}边，但它还没让开你就并了过去。` : `变道前你没有转头看${side}边。`);
    out.tip = `变道三步：先看后视镜，再${LOOKKEY()}转头看一眼旁边，确认没车，再轻轻打方向。`; if (d) { out.name = ''; out.rows = []; } return out;
  }
  out.title = against ? `和对向来的${what ?? '车'}相撞` : h.side ? `和${other}相撞` : h.kind === 'pothole' ? '轮胎撞进大坑' : `撞上${car}`; if (h.kind === 'pothole') out.sub = `当时车速 ${kmh(h.v)} km/h`;
  if (d && mine) { frontEvent(r, d, out, say, n); out.tip = d.tip; if (h.side && a?.lat) out.title = `和${other}相撞`; return out; }
  // ---- ordinary driving
  if (against) { const w = Math.sign(a.x - laneOf(S, 0)) || -1; const B = tooFast(); if (B) { say(`进弯时 ${B.v} km/h，这个弯适合 ${B.fit} km/h 以下，车被甩到了对向车道。`); out.tip = '弯前先减速，过弯时靠自己车道的右侧开。'; return out; } say(`你开到了${sideName(w)}边的对向车道上。`); out.tip = '超车前要确认对向很远都没有车，没把握就跟在后面等。'; return out; }
  if (h.side) { say(`旁边的${what ?? '车'}靠了过来，你和它离得太近。`); out.mild = !n || Math.abs(n.x - n.lane) < 0.6; out.tip = '不要和旁边的车长时间并排走，要么超过去，要么退到它后面。'; return out; }
  if (h.kind === 'pothole') { say('坑很深，这个车速压上去会毁掉轮胎和悬挂。'); out.tip = '前车突然绕一下，或者路面颜色不一样，先减速，看清旁边没车再绕。'; return out; }
  const b = at(h.t - 4), f = b?.near.find((q) => q.id === h.id), hold = since(h.t - 6).find((q) => q.p > 0.05), c = changed(), gap = f ? f.gap : null;
  if (c && h.t - c.t < 3) say(`你刚变过来，离${car}已经太近。`); else if (f && gap / Math.max(b.v, 1) < 1.3) say(`撞上前 4 秒，你离${car}只有 ${Math.max(0, gap).toFixed(0)} 米，${secs(Math.max(0, gap) / Math.max(b.v, 1))}车程，它一减速就来不及了。`); else if (f && b.v - f.u > 4) say(`${car}比你慢 ${kmh(b.v - f.u)} km/h，你接近得太快。`); else say(`你离${car}越来越近，没有及时减速。`);
  say(!hold ? '一直没有刹车。' : h.t - hold.t < 2 ? `相撞前 ${secs(h.t - hold.t)}你才开始刹车。` : most(since(hold.t), (q) => q.p) < 0.8 ? '虽然早早踩了刹车，但一直踩得太轻。' : ''); out.tip = '和前车隔开 3 秒的车程，雨天再加长。看到前面的车变大，先松油门。'; return out;
}
function frontEvent(r, d, out, say, n) { // a danger ahead: was there a way out, and what was missing?
  const limit = limitIn(S.env), head = r.gap0 !== null ? r.gap0 / Math.max(r.v0, 1) : 9, m = out.rows.last, turnable = ['wrong_way', 'overtaker', 'truck_drift', 'cut_in', 'pothole_hwy', 'pothole_rural', 'curve_line', 'narrow', 'ramp_merge', 'closure', 'missed_exit', 'blowout'].includes(r.id), top = most(since(S.hit.t - 3), (q) => q.p);
  if (S.env === 'rural' && n && n.x < -1.3) say(`你越过了中线，开到了${sideName(-1)}边。`);
  if (r.early) say('危险出现前你已经在刹车，这点做得对。');
  if (m === undefined) { if (r.rear) { const l = since(lastEv.onset); say('它从后面上来，先在后视镜里出现。'); if (l.length && Math.abs(l.at(-1).x - l[0].x) > 0.6) say('它经过时，你往它那边偏了。'); } return; }
  if (m === null) {
    if (kmh(r.v0) > limit * 1.06) say(`当时车速 ${kmh(r.v0)} km/h，比限速快 ${kmh(r.v0) - limit} km/h。这个速度下，看见后马上踩死也停不住。`); else if (d.follow && head < 1.6) say(`当时离前车只有 ${secs(head)}车程，看见后马上踩死也来不及，只能靠平时留出车距。`); else if (turnable) say('只刹车不够，还要让开。'); else { say('看见后马上踩死也来不及，这次不怪你。能做的是看到苗头就先松油门。'); out.mild = true; } return;
  }
  if (r.brake === null && !r.early) say('一直没有刹车。'); else if (r.brake !== null && r.brake > m + 0.05) say(`刹车比最晚时机晚了 ${secs(r.brake - m)}。`); else if (top < 0.85) say(coarse ? '刹车不算晚，但踩得不够重。紧急时连点两下，或手指滑远一些。' : '刹车不算晚，但踩得不够重。紧急时按空格，或快速连按两下 ↓。'); else say('刹车不算晚，但中途松开过，或者方向帮了倒忙。');
}
function timeline(r, tt, front) { // what happened when, counted from the moment the danger could be seen
  const rows = [[0, '危险出现', [r.gap0 !== null ? `${r.rear ? '后方' : '前方'} ${Math.max(0, r.gap0).toFixed(0)} 米` : '', `你 ${kmh(r.v0)} km/h`, r.rear ? (r.rel0 > 1.5 ? `它快 ${kmh(r.rel0)} km/h` : '') : r.rel0 > r.v0 + 3 ? `迎面接近 ${kmh(r.rel0)} km/h` : r.rel0 > 1.5 && r.rel0 < r.v0 - 2 ? `你快 ${kmh(r.rel0)} km/h` : ''].filter(Boolean).join('，'), 'see']];
  if (r.lift > 0.05) rows.push([r.lift, '松开油门', '']); if (r.early) rows.push([0, '你已经在刹车', '']); else if (r.brake !== null) rows.push([r.brake, '踩下刹车', r.brakeM ? `又开出 ${r.brakeM.toFixed(0)} 米` : '']); if (r.steer !== null) rows.push([r.steer, '开始打方向', '']);
  let m; if (front && snap) { m = limitNow(r); if (m !== null && m <= tt) rows.push([m, '全力刹车的最晚时机', '再晚就停不住', 'last']); }
  rows.sort((a, b) => a[0] - b[0]); rows.push([tt, '相撞', `${kmh(S.hit.v)} km/h`, 'hit']); rows.last = m; return rows;
}

// ======== the latest moment a full brake would still have done ========
// Runs the seconds after the danger showed again and again. That is slow, so it is done in small pieces while nobody is driving.
const kept = new Map(), work = []; // record of a danger -> { clip, snap, last }; last is undefined until it has been worked out
function* brakeLimit(snap, max = 3) {
  const ok = function* (r) { const s = structuredClone(snap), t0 = s.t; s.frozen = 1; for (let n = 1; s.t - t0 < 7 && !s.hit && s.ego.v > 0.1; n++) { const b = s.t - t0 >= r - 1e-6; s.set = b ? null : s.ego.v; step(s, { thr: 0, brk: b ? 1 : 0, steer: 0, hard: true }, 1 / 60); if (n % 12 === 0) yield; } return !s.hit || s.hit.rear; };
  let best = null, top = max + 0.1; for (let r = 0; r < max + 0.01; r += 0.3) if (yield* ok(r)) best = r; else { top = r; break; }
  if (best === null) return null; const b = best; for (const q of [0.1, 0.2]) if (b + q < top - 0.01 && b + q <= max + 0.01 && (yield* ok(b + q))) best = b + q; else break; return best;
}
function study(r, first) { const k = kept.get(r) ?? {}; kept.set(r, k); if (k.last !== undefined || k.gen) return k; k.gen = brakeLimit(snap); work[first ? 'unshift' : 'push'](r); return k; }
function limitNow(r) { const k = study(r, true); while (k.gen) grind(r); return k.last; }
function grind(r) { const k = kept.get(r), q = k.gen.next(); if (!q.done) return; k.last = q.value; k.gen = null; work.splice(work.indexOf(r), 1); if (mode === 'summary') rows(); if (rp?.r === r) paintMarks(); }
function think(ms) { const end = performance.now() + ms; while (work.length && performance.now() < end) grind(work[0]); }
// Seconds between the player's brake and that moment: positive is what was left, null when there is nothing to compare.
const spare = (r) => { const l = kept.get(r)?.last; return r.rear || r.how === undefined || l === undefined || l === null || (r.brake === null && !r.early) || !r.id ? null : l - (r.early ? 0 : r.brake); };

// ======== replay: the last seconds again ========
// Twenty plain snapshots a second are kept. Playing them back only draws, nothing is simulated again.
const film = [], RATE = 0.05, FILM = 15, CLIPS = 10, LIVE = ['s', 'x', 'y', 'h', 'sway', 'u', 'open', 'spin', 'brake', 'ind', 'flash', 'hazard', 'horn', 'siren', 'scared'], TOLD = { see: '危险出现', brake: '你开始刹车', steer: '你开始打方向', last: '最晚该刹车', hit: '相撞' };
let filmT = 0, rp = null;
function roll() { // whatever has not changed since the last snapshot is shared with it
  const e = S.ego, m = new Map(), old = film.at(-1)?.m; for (const a of S.actors) { if (a.hidden || (S.env === 'network' ? Math.hypot(a.x-e.x, a.s-e.s) > 310 : a.s - e.s > 420 || a.s - e.s < -160)) continue; const p = old?.get(a.id); m.set(a.id, p && LIVE.every((k) => p[k] === a[k]) ? p : { ...a }); }
  film.push({ t: S.t, dist: S.dist, linkAt: S.linkAt, m, ego: { ...e }, set: S.set, scrape: S.scrape, spray: S.spray, look: inp.look || 0 }); while (film[0].t < S.t - FILM) film.shift();
}
function keep(r) { // cut the seconds around this danger out of the film
  if (r.id && !r.rear && snap && !(r.how === 'crash' && S.hit.rear)) study(r); const k = kept.get(r) ?? {}; kept.set(r, k); if (k.clip) return;
  const hit = r.how === 'crash' ? S.hit : null, t0 = r.id && lastEv ? lastEv.onset : null, end = hit ? hit.t + (soft(hit.kind) ? -0.04 : 1) : Math.min(S.t, t0 + 10), from = Math.max(end - 13, Math.min(end - 8, (t0 ?? 1e9) - 1.5), film[0]?.t ?? 0), frames = film.filter((f) => f.t >= from - RATE && f.t <= end + RATE); if (end - from < 1) return;
  const marks = [], add = (kind, t, name = TOLD[kind]) => t >= from - 0.01 && t <= end + 0.06 && marks.push({ kind, t, name });
  if (t0 !== null) { add('see', t0); if (r.brake !== null && !r.early) add('brake', t0 + r.brake); if (r.steer !== null) add('steer', t0 + r.steer); }
  else { const l = frames.filter((f) => f.t < hit.t); let i = l.findLastIndex((f) => f.ego.p > 0.08); if (i > 0 && hit.t - l[i].t < 1.5) { while (i > 0 && l[i - 1].ego.p > 0.08) i--; if (i) add('brake', l[i].t); } if (hit.lane || r.title?.startsWith('变道')) { const x = l.at(-1)?.ego.x, q = l.findLast((f) => Math.abs(f.ego.x - x) > 0.9); if (q) add('steer', q.t, '你开始变道'); } }
  if (hit) add('hit', hit.t); const old = [...kept.values()].filter((q) => q.clip); if (old.length >= CLIPS) old[0].clip = null;
  k.clip = { country: S.country, level: S.level, lightOffset: S.lightOffset, env: S.env, look: world.look ?? S.look, frames, from, end, t0, marks, hit, haz: hit && !t0 ? [hit.id] : [...(lastEv?.haz ?? [])], rear: !!(r.rear || hit?.rear) };
}
const lastClip = () => [...kept].findLast(([, k]) => k.clip)?.[0];
const mix = (a, b, k) => a + (b - a) * k, TWO = Math.PI * 2, bend = (a, b, k) => a + ((((b - a) % TWO) + Math.PI * 3) % TWO - Math.PI) * k;
function between(A, B, k) { // the drive at a moment between two snapshots
  const d = B.ego.s - A.ego.s, j = Math.abs(d) > 100 ? Math.round(d - A.ego.v * (B.t - A.t)) : 0, ego = { ...A.ego }; for (const q of ['x', 'v', 'psi', 'vy', 'beta', 'st', 'p', 'th', 'a', 'ay', 'rpm']) ego[q] = mix(A.ego[q], B.ego[q], k); ego.s = mix(A.ego.s, B.ego.s - j, k);
  if (rp.c.env === 'network') for (const key of ['y','pitch','bank','dl']) ego[key] = mix(A.ego[key] || 0, B.ego[key] || 0, k);
  const actors = []; for (const [id, a] of A.m) { const b = B.m.get(id); if (!b || a === b) { actors.push(a); continue; } const o = { ...a }; for (const q of ['x', 'y', 'u', 'sway', 'open', 'spin']) if (typeof a[q] === 'number' && typeof b[q] === 'number') o[q] = mix(a[q], b[q], k); o.s = mix(a.s, b.s - j, k); o.h = bend(a.h, b.h, k); actors.push(o); }
  return { t: mix(A.t, B.t, k), linkAt: A.linkAt, dist: mix(A.dist, B.dist, k), env: rp.c.env, country: rp.c.country, level: rp.c.level, lightOffset: rp.c.lightOffset, look: rp.c.look, side: S.side, ego, actors, set: A.set, scrape: A.scrape, spray: A.spray, ev: null, hit: null };
}
function replay(r, back) {
  const c = r && kept.get(r)?.clip; if (!c) return; rp = { r, c, back, t: c.from, on: true, slow: false, view: 'seat', first: true, dirty: true, moved: false };
  mode = 'replay'; show('replay'); fade(0, true); if (world.env !== c.env || world.look !== c.look || world.to) { rp.moved = true; scene(c.env, c.look); } world.calmDown?.(); world.fresh = true; snd.start(); paintMarks(); paintReplay();
}
function closeReplay() {
  const { back, moved } = rp; rp = null; world.carG.visible = true; world.mirrorOn = opt.mirror; world.headTarget = 0; if (moved) scene(S.env, nextLook ?? S.look); else world.calmDown?.(); world.postU.rain.value = world.P.rain; world.fresh = true; hush(); mode = back; show(back); if (back === 'debrief' && S.hit && soft(S.hit.kind)) fade(1, true);
}
function paintMarks() { // the line of time, and one button per moment that jumps there
  const { c, r } = rp, l = kept.get(r).last, k = (t) => ((clamp(t, c.from, c.end) - c.from) / (c.end - c.from)) * 100, m = c.marks.filter((q) => q.kind !== 'last'); if (l !== undefined && l !== null && l < 2.95 && c.t0 !== null) m.push({ kind: 'last', t: c.t0 + l, name: TOLD.last }); m.sort((a, b) => a.t - b.t); c.marks = m; const z = c.t0 ?? c.hit?.t ?? c.from;
  $('rp-ticks').innerHTML = m.map((q) => `<i class="${q.kind}" style="left:${k(q.t).toFixed(2)}%"></i>`).join(''); $('rp-marks').innerHTML = m.map((q, i) => `<button data-at="${i}" class="${q.kind}">${q.name}${c.t0 !== null && q.t > z ? `<small>${(q.t - z).toFixed(1)} 秒</small>` : ''}</button>`).join('');
  const s = spare(r); $('rp-say').textContent = !r.id ? '' : r.rear ? (r.minGap !== null && r.how !== 'crash' ? `后车最近 ${r.minGap.toFixed(0)} 米` : '') : l === undefined ? '' : l === null ? '这一次只靠刹车停不住' : r.early ? '危险出现前你已经在减速' : s === null ? '你没有刹车' : l > 2.95 ? '你刹得很早，时间很充裕' : s > -0.04 ? `你比最晚时机早了 ${Math.max(0, s).toFixed(1)} 秒${r.how !== 'crash' ? '' : most(c.frames.filter((f) => f.t < c.hit.t), (f) => f.ego.p) < 0.85 ? '，但踩得不够重' : '，但没有一直踩住'}` : `你比最晚时机晚了 ${(-s).toFixed(1)} 秒`;
}
function paintReplay() { const over = !rp.on && rp.t >= rp.c.end; $('rp-seat').setAttribute('aria-pressed', String(rp.view === 'seat')); $('rp-above').setAttribute('aria-pressed', String(rp.view === 'above')); $('rp-slow').setAttribute('aria-pressed', String(rp.slow)); $('rp-on').textContent = rp.on ? '暂停' : over ? '再看一遍' : '播放'; $('rp-x').textContent = over ? '关闭' : '跳过'; }
function seek(t, stop) { rp.t = clamp(t, rp.c.from, rp.c.end); rp.dirty = true; rp.first = false; if (stop) rp.on = false; world.calmDown?.(); paintReplay(); }
const view = (v) => { rp.view = v; rp.first = false; rp.dirty = true; world.fresh = true; if (rp.t >= rp.c.end) { rp.t = rp.c.from; rp.on = true; } paintReplay(); };
function playOn() { if (rp.t >= rp.c.end) { rp.t = rp.c.from; rp.on = true; rp.first = false; } else rp.on = !rp.on; rp.dirty = true; paintReplay(); }
function play(dt) {
  const { c } = rp, F = c.frames, h = rp.on ? dt * (rp.slow ? 0.35 : 1) : 0, t0 = rp.t; if (!h && !rp.dirty && idle++ % 6) return; rp.dirty = false; rp.t += h; time += h;
  if (rp.on && rp.t > c.end + 0.7) { if (rp.first) { rp.first = false; rp.view = 'above'; rp.t = c.from; world.calmDown?.(); world.fresh = true; } else { rp.t = c.end; rp.on = false; } paintReplay(); } // once from the seat, once from above, then it stops
  const t = Math.min(rp.t, F.at(-1).t), i = Math.max(0, F.findLastIndex((f) => f.t <= t)), A = F[i], B = F[i + 1] ?? A, R = between(A, B, B === A ? 0 : clamp((t - A.t) / (B.t - A.t), 0, 1)), e = R.ego, above = rp.view === 'above', side = sd(); if (c.hit && t >= c.hit.t) R.hit = c.hit;
  if (above) R.actors.push({ id: -3, kind: 'sedan', color: 0x20262b, role: 'traffic', s: e.s, x: e.x, y: e.y || 0, pitch: e.pitch, h: e.psi + (e.beta || 0), sway: 0, u: e.v, l: 4.7, w: 1.84, brake: e.p > 0.05, ind: 0 });
  world.headTarget = above ? 0 : A.look * LOOK; world.mirrorOn = opt.mirror && !above; world.carG.visible = !above; world.postU.rain.value = above ? 0 : world.P.rain; world.sync(R, h, time);
  if (above) { const C = world.cam, back = c.rear ? 20 : 13.5, up = c.rear ? 10 : 6.4, a = world.at(e.s - back, e.x * 0.7, up), b = world.at(e.s + (c.rear ? -1 : 4), e.x * 0.7, 0.6); if (R.env === 'network') {
      Object.assign(a, world.at(e.s - back*Math.cos(e.psi), e.x - back*Math.sin(e.psi), e.y + (e.tunnel ? 4.4 : up)));
      Object.assign(b, world.at(e.s + 4*Math.cos(e.psi), e.x + 4*Math.sin(e.psi), e.y + 0.65));
    }
    C.position.set(a.x, a.y, a.z); C.lookAt(b.x, b.y, b.z); world.postU.turn.value = 0; world.sky.position.copy(C.position); }
  world.render(); snd.update(R, { on: rp.on && !rp.slow, sd: side, head: above ? 0 : (world.head?.x || 0) * side, wet: world.P?.rain }); if (c.hit && rp.on && t0 < c.hit.t && rp.t >= c.hit.t && !soft(c.hit.kind)) snd.crash(Math.min(1, c.hit.speed / 20) * 0.6, {});
  // a label over whatever is dangerous, once it can be seen
  const q = t >= (c.t0 ?? c.hit?.t - 3) ? R.actors.filter((a) => c.haz.includes(a.id)).sort((a, b) => Math.abs(a.s - e.s) - Math.abs(b.s - e.s))[0] : null, p = q && world.at(q.s, q.x, (q.y || 0) + (q.l > 6 ? 3.3 : q.l > 1.5 ? 1.75 : q.kind === 'person' || q.kind === 'waver' ? 1.95 : 1.1)), v = q && world.cam.position.clone().set(p.x, p.y, p.z).project(world.cam), seen = v && v.z < 1 && Math.abs(v.x) < 0.97 && v.y < 0.95 && v.y > -0.6; $('rp-tag').hidden = !seen; if (seen) $('rp-tag').style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  const m = c.marks.findLast((k) => k.t <= t + 0.02 && t - k.t < 1.6), cap = $('rp-cap'); cap.hidden = !m; if (m) { const w = m.name + (m.kind === 'see' && c.rear ? '（看后视镜）' : ''); if (cap.textContent !== w) cap.textContent = w; cap.className = m.kind; }
  $('rp-v').textContent = `${kmh(e.v)} km/h${e.p > 0.05 ? '　刹车' : e.th > 0.1 ? '　油门' : ''}`; $('rp-head').style.left = ((clamp(t, c.from, c.end) - c.from) / (c.end - c.from)) * 100 + '%';
}

// ======== panels ========
function toast(r) { // shown while driving on, nothing stops
  if (r.id) { const h = ((store.practice ??= {})[r.id] ??= { attempts: 0, safe: 0 }); h.attempts++; h.missed = r.how === 'crash'; if (!h.missed) h.safe++; save(); }
  trip.done.push(r); place(); if (r.how === 'crash') return; keep(r); let a, b, bad = false;
  if (r.rear) { const l = since(S.t - 8), c = changed(), moved = c && lastEv && c.t > lastEv.onset; r.moved = !!moved; bad = most(l.filter((q) => lastEv && q.t >= lastEv.onset), (q) => q.p) > 0.45; a = bad ? '后面有快车时不要急刹' : moved ? '你让开了' : '稳住了'; b = r.minGap !== null && r.minGap < 60 ? `后车最近 ${r.minGap.toFixed(0)} 米` : ''; } else { a = r.early ? '你提前减速了' : r.react === null ? '没有操作' : `反应 ${r.react.toFixed(2)} 秒`; b = r.minGap !== null && r.minGap < 200 ? `最近 ${r.minGap.toFixed(1)} 米` : '避开了'; }
  $('t-n').textContent = lr(r.name); $('t-r').textContent = a; $('t-g').textContent = b; $('toast').dataset.bad = bad ? 1 : 0; $('toast').hidden = false; $('t-re').hidden = !kept.get(r)?.clip; toastT = 5;
}
function crashed() {
  tally(); trip.crashes++; trip.clean = 0; const r = S.done.at(-1); if (trip.done.at(-1) !== r) trip.done.push(r); mode = 'debrief'; hush();
  const x = explain(r), react = r.id && !r.rear && !S.hit.rear && !S.hit.lane && !r.early && x.rows.length; r.title = x.title; r.mild = x.mild; keep(r); $('d-re-play').hidden = !kept.get(r)?.clip; $('retry').hidden = !(r.id && snap?.ev?.id === r.id && snap.ev.onset === lastEv?.onset); x.tip = lr(x.tip);
  $('debrief').dataset.state = x.mild ? 'warn' : 'bad'; $('debrief').dataset.plain = x.rows.length ? 0 : 1; $('d-h').textContent = x.title; $('d-sub').textContent = x.sub; $('d-name').textContent = lr(x.name); $('d-name').hidden = !x.name;
  $('d-re').hidden = !react; $('d-react').textContent = r.react !== null ? r.react.toFixed(2) : '没有操作'; $('d-unit').textContent = r.react !== null ? '秒反应' : '';
  $('d-list').innerHTML = x.rows.map(([t, a, b, c]) => `<li class="${c || ''}"><time>${t.toFixed(1)} 秒</time><b>${a}</b><span>${b.replace(/ km/g, '&nbsp;km')}</span></li>`).join(''); $('d-list').hidden = !x.rows.length;
  $('d-why').textContent = x.why.join(''); $('d-why').hidden = !x.why.length; $('d-tip').textContent = x.tip; show('debrief');
}
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const noticed = (r) => (r.react === null || r.react === undefined ? null : r.lift > 0.1 ? Math.min(r.lift, r.react) : r.react); // the first sign of having seen it: off the throttle, or else brake or wheel
function finish() { // reaction times count dangers ahead only: with a fast car behind there is nothing to stamp on
  tally(); const ev = trip.done.filter((r) => r.id), med = median(ev.filter((r) => r.react !== null && !r.rear).map((r) => r.react)), safe = ev.filter((r) => r.how !== 'crash').length, old = (store.trips || []).at(-1); trip.prev = old;
  if (trip.dist > 300) { (store.trips ??= []).push({ t: Date.now(), km: trip.dist / 1000, med, crash: trip.crashes, safe, n: ev.length }); store.trips = store.trips.slice(-30); save(); }
  $('s-safe').textContent = `${safe}/${ev.length}`; $('s-crash').textContent = trip.crashes; $('s-top').textContent = (trip.best / 1000).toFixed(1); rows(); mode = 'summary'; show('summary');
}
function rows() { // painted again as the latest braking points come in
  const ahead = trip.done.filter((r) => r.id && !r.rear), med = median(ahead.filter((r) => r.react !== null).map((r) => r.react)), saw = median(ahead.map(noticed).filter((t) => t !== null)), left = median(ahead.map(spare).filter((t) => t !== null)), n = (v) => (v === null ? '无' : v.toFixed(2)), prev = trip.prev;
  $('s-saw').textContent = n(saw); $('s-med').textContent = n(med); $('s-left').textContent = left === null ? '无' : left.toFixed(1); $('s-left').dataset.bad = left !== null && left < 0 ? 1 : 0;
  $('s-line').textContent = `一共开了 ${(trip.dist / 1000).toFixed(1)} 公里，平均 ${trip.time > 1 ? kmh(trip.dist / trip.time) : 0} km/h，最快 ${kmh(trip.top)} km/h。` + (med === null ? '这次还没有可以统计的反应时间。' : `按你的反应时间，时速 ${limitIn('hwy')} 公里时，车会先开出 ${((med * limitIn('hwy')) / 3.6).toFixed(0)} 米才开始减速。${prev?.med ? (Math.abs(prev.med - med) < 0.02 ? '和上次基本持平。' : `比上次${med < prev.med ? '快' : '慢'} ${Math.abs(prev.med - med).toFixed(2)} 秒。`) : ''}`);
  const x = (t) => (clamp(t, 0, 3) / 3) * 100, did = (r) => (!r.id ? '' : r.rear ? (r.how === 'crash' ? '' : r.moved ? '让开了' : '稳住了') : r.early ? '提前减速' : r.react === null ? '没有操作' : r.react.toFixed(2) + ' 秒');
  const room = (r) => { const k = kept.get(r), s = spare(r), g = r.how !== 'crash' && r.minGap !== null && r.minGap !== undefined && r.minGap < 100 ? `最近 ${r.minGap.toFixed(0)} 米` : ''; return s === null ? (k?.gen ? '正在计算' : g) : s < -0.04 ? `晚 ${(-s).toFixed(1)} 秒` : `早 ${s.toFixed(1)} 秒`; };
  const bar = (r) => { if (!r.id || r.rear) return ''; const l = kept.get(r)?.last, s = noticed(r); return (r.react !== null ? `<i style="width:${x(r.react)}%"></i>` : '') + (s !== null && s < r.react - 0.04 ? `<b style="left:${x(s)}%"></b>` : '') + (l !== undefined && l !== null && l < 2.95 ? `<u style="left:${x(l)}%"></u>` : ''); };
  $('s-key').hidden = !ahead.length; $('s-rows').innerHTML = trip.done.map((r, i) => { const own = r.title && r.title.startsWith('被') && !r.rear, name = r.id && !own ? lr(r.name) : r.title || r.name; return `<li class="${r.how === 'crash' ? 'bad' : 'good'}"><span class="n">${name}<small>${kmh(r.v0)} km/h</small></span><span class="t">${bar(r)}</span><b>${did(r)}<small>${room(r)}</small></b><em>${r.how === 'crash' ? '碰撞' : '避开'}</em>${kept.get(r)?.clip ? `<button data-play="${i}">回放</button>` : '<span></span>'}</li>`; }).join('');
}
// Try the same danger once more: the exact traffic of the moment it showed. The first attempt stays in the results,
// and its time and distance are not counted twice.
$('retry').onclick = () => {
  S = structuredClone(snap); S.used = trip.used; S.counted = S.dist; S.countedT = S.t; lastEv = S.ev;
  seenDone = noteT = filmT = toastT = hintT = hudT = leaving = 0; nextLook = null; lookT = Math.min(lookT, 60); guide = []; trace.length = film.length = 0; letGo();
  $('toast').hidden = true; $('hint').textContent = ''; fade(0); mode = 'retry-ready'; show(mode); scene(S.env, S.look); world.headTarget = 0; world.sync(S, 1 / 60, time); world.render(); $('takeover').focus();
};
$('takeover').onclick = () => { resume(); hud(0); };
// ======== one danger at a time, with what was practised on this computer ========
function practice(filter) {
  const log = store.practice || {}, all = EVENTS.filter(homeOf), some = (f) => all.filter(f).length; $('progress').textContent = `本机已练 ${some((s) => log[s.id])} / ${all.length} 种，上次发生碰撞的有 ${some((s) => log[s.id]?.missed)} 种。`;
  for (const b of $('filters').querySelectorAll('[data-filter]')) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  const fits = all.filter((s) => filter === 'all' || (filter === 'new' ? !log[s.id] : log[s.id]?.missed));
  $('l-body').innerHTML = Object.keys(ENVS).map((k) => { const l = fits.filter((s) => homeOf(s) === k); return l.length ? `<section><h3>${road(k)}</h3><div>${l.map((s) => { const h = log[s.id]; return `<button data-run="${s.id}"${h?.missed ? ' data-missed' : ''}>${lr(s.name)}<small>${h ? `避开 ${+h.safe}/${+h.attempts}` : '未练习'}</small></button>`; }).join('')}</div></section>` : ''; }).join('') || (filter === 'new' ? '所有情况都练过了。' : '目前没有需要重练的碰撞。');
}
function list() { practice('all'); mode = 'list'; show('list'); }
$('filters').addEventListener('click', (e) => { const f = e.target.dataset.filter; if (f) practice(f); }); $('l-home').onclick = () => menu();
$('l-body').addEventListener('click', (e) => { const b = e.target.closest('[data-run]'); if (b) begin(b.dataset.run); });
const begin = async (id, network = false) => { if (fetching) { mode = 'load'; $('l-msg').textContent = `正在下载${LANDS[opt.country]}的道路…`; show('load'); await fetching; }
  try { startTrip(id, network); }
  catch (error) { mode = 'load'; show('load'); failed(network ? '连续路网创建失败' : '驾驶场景创建失败', error); }
}; $('go').onclick = () => begin(null);
$('free-road').onclick = () => begin(null, true);
function resetPosition() {
  if (mode !== 'run' || S.env !== 'network' || S.hit) return;
  if (S.ego.v > 2) { hint('减速至步行速度后再归位', 2.5); return; }
  letGo(); if (!recover(S)) { hint('附近有车，稍后再归位', 2); return; } world.calmDown(); $('c').focus({ preventScroll: true });
  film.length = 0; trace.length = 0;
}
$('b-reset').onclick = resetPosition;
$('city-drive').onclick = () => {
  setOpt('env', 'city'); setOpt('level', 'natural');
  begin(null);
};
function continueDrive() {
  if (S.env !== 'network' || !recover(S, true)) return go(S.env, S.look);
  letGo(); film.length = trace.length = 0; S.inp = { thr: 0, brk: 0, steer: 0 };
  world.calmDown(); fade(0); resume(); snd.start(); hint('已在附近停车，观察车流后起步', 3);
}
$('cr').onclick = () => { mode = 'credits'; show('credits'); }; $('cr-back').onclick = menu; $('pickone').onclick = list; $('l-back').onclick = menu; $('next').onclick = continueDrive; $('d-re-play').onclick = () => replay(trip.done.at(-1), 'debrief'); $('p-re').onclick = () => replay(lastClip(), 'pause'); $('t-re').onclick = () => { if (mode === 'run' && !S.hit) { pause(); replay(lastClip(), 'pause'); } };
$('rp-seat').onclick = () => view('seat'); $('rp-above').onclick = () => view('above'); $('rp-on').onclick = playOn; $('rp-slow').onclick = () => { rp.slow = !rp.slow; rp.first = false; paintReplay(); }; $('rp-x').onclick = closeReplay; $('rp-marks').addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (b) seek(rp.c.marks[b.dataset.at].t, true); });
{ const el = $('rp-line'), to = (e) => { const r = el.getBoundingClientRect(); seek(rp.c.from + clamp((e.clientX - r.left) / r.width, 0, 1) * (rp.c.end - rp.c.from), true); }; el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); to(e); }); el.addEventListener('pointermove', (e) => el.hasPointerCapture(e.pointerId) && to(e)); }
$('s-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-play]'); if (b) replay(trip.done[b.dataset.play], 'summary'); });
 $('d-end').onclick = finish; $('again').onclick = () => startTrip(only, trip.network); $('home').onclick = menu; $('resume').onclick = resume; $('quit').onclick = finish; $('b-pause').onclick = () => mode === 'run' && pause(); $('b-cruise').onclick = () => { if (mode === 'run') { cruise(); $('c').focus({ preventScroll: true }); } };
const full = () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); } catch { /* not allowed here */ } }; for (const b of document.querySelectorAll('.full')) { b.hidden = !document.fullscreenEnabled; b.onclick = full; }

// ======== main loop ========
let noteT = 0, bumped = null;
function advance(dt, i = input(dt)) {
  inp = i; const n = Math.max(1, Math.ceil(dt / (1 / 120))), had = !!S.hit;
  for (let k = 0; k < n; k++) { const on = S.ev?.onset ?? null; step(S, inp, dt / n); if (S.ev) lastEv = S.ev; if (!demo && on === null && S.ev && S.ev.onset !== null) snap = structuredClone({ ...S, done: [] }); if (!demo && (filmT -= dt / n) <= 0) { filmT += RATE; roll(); } if (!demo && !S.hit && (noteT -= dt / n) <= 0) { noteT = 0.1; if (S.env !== 'network') { note(); manners(0.1); } } }
  if (demo) return; trip.top = Math.max(trip.top, S.ego.v); if (S.bump && S.bump !== bumped) { bumped = S.bump; snd.bump(S.bump.k); } while (seenDone < S.done.length) toast(S.done[seenDone++]);
  if (S.hit && !had) { const r = S.done.at(-1); if (r.id && !r.rear && !S.hit.rear && snap) study(r, true); const a = S.actors.find((q) => q.id === S.hit.id), pan = S.hit.kind === 'edge' ? Math.sign(S.ego.x) * sd() * 0.6 : S.hit.side && a ? Math.sign(a.x - S.ego.x) * sd() * 0.6 : 0; snd.crash(Math.min(1, S.hit.speed / 20), { soft: soft(S.hit.kind), pan }); if (soft(S.hit.kind)) fade(1, true); }
}
// Other drivers sound the horn when they have reason to: cut up from the side, held up by a stopped car, or met head-on in their lane.
const ire = { lane: null, still: 0, next: 0 };
function manners(dt) {
  if (S.turn || (isCity(S) && distanceToLine(S) < 35 &&
      (S.route || phase(S, upcoming(S.ego.s)).main !== 'green'))) { ire.still = 0; return; }
  const n = trace.at(-1), c = chaser(S), e = S.ego; if (!n) return; if (trace.length === 1) Object.assign(ire, { lane: n.lane, still: 0, next: 0 });
  if (n.lane !== ire.lane) { ire.lane = n.lane; if (c && e.v > 5 && c.gap < 3 + e.v * 0.3 + Math.max(0, c.rel) * 2.2) snd.honk(c.a.id, 0.5 + Math.min(0.9, Math.max(0, c.rel) * 0.12), S); }
  const f = leader(S); ire.still = e.v < 1.5 && !(f && f.gap < 14) && c && c.gap < 14 ? ire.still + dt : 0; if (ire.still > 3.5 && S.t > ire.next) { ire.next = S.t + 4 + Math.random() * 4; snd.honk(c.a.id, 0.35 + Math.random() * 0.4, S); }
  if (S.t > ire.next) for (const a of S.actors) if (a.role === 'traffic' && Math.cos(a.h) < 0 && Math.abs(a.x - e.x) < 1.8 && a.s > e.s && (a.s - e.s) / (a.u + e.v + 0.1) < 3.2) { ire.next = S.t + 2; snd.honk(a.id, 1.3, S); break; }
}
let hudT = 0;
function intersectionHUD() {
  const panel = $('junction'), lamp = $('phase'), note = $('route-note');
  const city = isCity(S), open = optionsOpen(S), warning = S.t < S.redUntil;
  if (S.t < S.missedUntil && !warning && !S.hit) {
    panel.hidden = false; lamp.hidden = $('routes').hidden = true;
    note.hidden = false; note.textContent = '错过转向点，继续直行';
    return;
  }
  const d = city ? distanceToLine(S) : S.linkAt - S.dist;
  panel.hidden = !!S.hit || leaving > 0 || !(open || S.turn || warning || city && d <= 105 && d > -3);
  if (panel.hidden) return;
  $('routes').hidden = !open;
  lamp.hidden = !!S.turn;
  if (city) {
    const state = warning ? 'red' : phase(S, upcoming(S.ego.s)).main;
    lamp.dataset.state = state;
    lamp.textContent = warning ? '红灯越线 · 留意横向来车' :
      ({ red: '红灯', amber: '黄灯', green: '绿灯' })[state] + ' · ' + (d < 1 ? '停止线' : Math.ceil(d) + ' m');
  } else {
    lamp.dataset.state = 'link';
    lamp.textContent = '进城连接线 · ' + Math.ceil(d) + ' m';
  }
  if (open) directions.forEach((button, i) => {
    const dir = (i - 1) * sd();
    button.hidden = !city && dir < 0;
    const place = destination(S, dir) === 'rural' ? '乡道' : city ? '街区' : '进城';
    button.textContent = ['←', '↑', '→'][i] + (dir ? place : '直行') + (coarse ? '' : ' ' + 'JKL'[i]);
    button.setAttribute('aria-pressed', String((S.route || 0) === dir));
  });
  note.textContent = S.turn ? '辅助转向中 · 油门和刹车由你控制' :
    !S.route ? '' : city ? S.routeNote : S.env === 'hwy' ? '请提前进入最外侧车道' : '沿连接线进城';
  note.hidden = !note.textContent;
}

function hud(dt) {
  const e = S.ego, v = kmh(e.v); if (v !== prevV) { $('v').textContent = v; prevV = v; } if (hintT > 0 && (hintT -= dt) <= 0) { $('hint').textContent = ''; if (guide.length) hint(guide.shift(), 4.6); } if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true;
  $('p-b').style.transform = `scaleY(${e.p.toFixed(3)})`; $('p-g').style.transform = `scaleY(${e.th.toFixed(3)})`;
  if ((hudT -= dt) > 0) return; hudT = 0.12; if (!demo && S.env !== 'network') { bendHint(); intersectionHUD(); } $('l-abs').dataset.on = e.abs ? 1 : 0; $('l-skid').dataset.on = !e.abs && e.skid > 0.25 ? 1 : 0; if ((S.set !== null) !== ($('b-cruise').getAttribute('aria-pressed') === 'true')) $('b-cruise').setAttribute('aria-pressed', String(S.set !== null));
  $('clean').textContent = `无事故 ${((trip.clean + S.dist - (S.counted || 0)) / 1000).toFixed(1)} 公里`; if (S.env === 'network') return networkHUD(S); const f = opt.gap && !S.turn ? leader(S) : null, ok = f && f.gap < 180 && f.gap > 0; $('gap').hidden = !ok; if (ok) { const r = kmh(f.rel); $('g-m').textContent = f.gap.toFixed(0) + ' 米'; $('g-s').textContent = e.v > 3 ? f.head.toFixed(1) + ' 秒' : ''; $('g-r').textContent = Math.abs(r) < 2 ? '同速' : r > 0 ? `你快 ${r} km/h` : `你慢 ${-r} km/h`; $('gap').dataset.near = e.v > 8 && f.head < 1 ? 1 : 0; }
}
function menuDriver(dt) {
  const f = leader(S), v = S.ego.v;
  let target = ENVS[S.env].start / 3.6;
  if (f && f.gap < 60) target = clamp(v - f.rel + (f.gap - 5 - v) * 0.4, 0, target);
  if (isCity(S)) {
    const d = distanceToLine(S), light = phase(S, upcoming(S.ego.s)).main;
    if (d >= 0 && (light === 'red' || light === 'amber' && d > v * v / 7)) {
      target = Math.min(target, Math.sqrt(3.2 * Math.max(0, d - 2)));
    }
  }
  const brake = clamp((v - target) * 0.18, 0, 0.6);
  S.set = target;
  // The unattended menu is the only driver that tracks the road automatically.
  const e = S.ego, k = curve(S.env, S.country, e.s + v * 0.25);
  const lateral = k * v * v - e.x * 0.85 - (e.psi - e.beta) * v * 1.7;
  const steer = Math.sign(lateral) * clamp((Math.abs(lateral) - 1.2) / 6.8, 0.06, 1);
  advance(dt, { thr: 0, brk: brake, steer, analog: true });
  if (S.state === 'done') startDemo();
}
function frame(stamp) {
  requestAnimationFrame(frame); let dt = Math.min(0.1, (stamp - last) / 1000 || 0.016); last = stamp; if (dt < 0) dt = 0.016; // up to 0.1 s so slow computers still run in real time
  if (!S || mode === 'load') return; if (mode === 'retry-ready') { pads(); if (idle++ % 6 === 0) { world.sync(S, 0.0001, time); world.render(); } return; } const i = input(dt); if (mode === 'replay') { play(dt); think(4); return; } if (mode === 'pause' || mode === 'summary' || mode === 'debrief') think(10); if (mode === 'pause') return;
  if (mode === 'run') { advance(dt, i); time += dt; snd.update(S, { on: true, sd: sd(), head: world.head?.x ? world.head.x * sd() : 0, horn: i.horn, wet: world.P?.rain }); hud(dt); journey(dt); if (S.hit) think(7); if (S.state === 'done') crashed(); } else if (demo) { menuDriver(dt); time += dt; } else { if (idle++ % 6) return; dt = 0.0001; }
  if (mode === 'run') { slow += stamp - (frame.p || stamp); if (++frames === 45) { const ms = slow / 45; if (ms > 22 && world.quality > 0.4) { world.quality *= 0.8; world.resize(innerWidth, innerHeight); } else if (ms > 30 && !world.lite) world.lite = true; frames = slow = 0; } } frame.p = stamp; // before drawing: a new size empties the picture
  world.sync(S, dt, time); world.render();
}
addEventListener('resize', () => world?.rt && world.resize(innerWidth, innerHeight));

const wait = () => new Promise((r) => setTimeout(r, 30)), bar = (p) => ($('l-bar').style.width = p + '%');
async function boot() {
  const canvas = $('c');
  let stage = '读取设置失败', contextError = '';
  const recordError = e => { contextError = e.statusMessage || '浏览器未提供 WebGL 2 上下文'; };
  try {
    paintOpts();
    await wait();
    stage = '初始化 3D 画面失败';
    canvas.addEventListener('webglcontextcreationerror', recordError);
    world = new World(canvas, opt.lite);
    world.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    stage = '加载模型和贴图失败';
    await world.load(k => bar(4 + k * 70));
    stage = '准备驾驶场景失败';
    setLite();
    if (!lands()) opt.country = 'cn';
    else if (opt.country !== 'cn') {
      $('l-msg').textContent = `正在下载${LANDS[opt.country]}的道路…`;
      try { await fetchLand(opt.country, k => bar(k * 100)); }
      catch (e) { console.warn('country', e); opt.country = 'cn'; }
    }
    paintOpts();
    $('l-msg').textContent = '正在铺设道路…';
    // On smaller GPUs build only the current scene. setScene caches the rest on demand.
    if (!opt.lite) for (const [env, p] of [['city', 82], ['rural', 90], ['hwy', 97]]) {
      await wait();
      scene(env, 'day', 'R');
      bar(p);
    }
    if (world.r.getContext().isContextLost()) throw new Error('加载期间 WebGL 2 上下文丢失');
    menu();
    requestAnimationFrame(frame);
  } catch (error) {
    mode = 'load';
    show('load');
    if (!world && contextError) failed('无法启动 WebGL 2', contextError);
    else failed(stage, error);
  } finally {
    canvas.removeEventListener('webglcontextcreationerror', recordError);
  }
}
boot();
export const debug = { get S() { return S; }, get mode() { return mode; }, get trip() { return trip; }, get world() { return world; }, get input() { return inp; }, get opt() { return opt; }, snd, trace, setOpt, input, advance, startTrip, go, journey, hud, crashed, replay, play, think, kept, film, get rp() { return rp; }, get land() { return land; } };
