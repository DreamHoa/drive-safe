// Game flow: input, timing, on-screen panels, scores.
import { EVENTS, ENVS, LOOKS, LEVELS, VMAX, byId, createDrive, step, leader, latestBrake } from './sim.js';
import { World } from './world.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id), KEY = 'drive-safe-v3';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: kept for this visit only */ } };
const opt = { env: 'any', look: 'any', level: 'max', gap: true, mirror: true, sound: true, lite: false, ...store.opt };
const THING = { person: '行人', child: '孩子', dog: '动物', cow: '牛', scooter: '电动车', tricycle: '三轮车', box: '掉落的货物', tyre: '路面异物', plank: '路面异物', door: '车门', truck: '货车', flatbed: '货车', bus: '公交车' };
const thing = (k) => THING[k] ?? '前车', soft = (k) => ['person', 'child', 'dog', 'cow', 'scooter'].includes(k);
const pick = (a) => a[Math.floor(Math.random() * a.length)], kmh = (v) => Math.round(v * 3.6);

let world, S, snap, mode = 'load', trip = null, only = null, last = 0, time = 0, slow = 0, frames = 0, idle = 0, demo = true, toastT = 0, seenDone = 0, prevV = 0;
const snd = new Sound(), keys = {}, touch = { thr: 0, brk: 0, steer: 0 };

// ---- input: every key press reaches the car in the same frame
const MAP = { ArrowUp: 'thr', KeyW: 'thr', ArrowDown: 'brk', KeyS: 'brk', Space: 'brk', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
addEventListener('keydown', (e) => {
  if (mode === 'run' && MAP[e.code]) { keys[e.code] = 1; e.preventDefault(); return; }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'run') pause(); else if (mode === 'pause') resume(); }
  if (e.code === 'KeyC' && mode === 'run') cruise();
  if (e.code === 'KeyM' && (mode === 'run' || mode === 'pause')) setOpt('mirror', !opt.mirror);
  if (e.code === 'Enter' && mode === 'debrief' && performance.now() - shownAt > 500 && document.activeElement?.tagName !== 'BUTTON') $('next').click();
});
addEventListener('keyup', (e) => { delete keys[e.code]; });
addEventListener('blur', () => { for (const k in keys) delete keys[k]; if (mode === 'run') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run') pause(); });
const held = (n) => Object.keys(keys).some((k) => MAP[k] === n);
function input() { const brk = held('brk') || touch.brk ? 1 : 0, gas = held('thr') || touch.thr ? 1 : 0; return { brk, thr: brk ? 0 : gas, steer: (held('R') ? 1 : 0) - (held('L') ? 1 : 0) || touch.steer }; }
function cruise() { S.set = S.set === null ? S.ego.v : null; $('b-cruise').setAttribute('aria-pressed', String(S.set !== null)); }
for (const [id, k] of [['t-gas', 'thr'], ['t-brk', 'brk'], ['t-l', 'L'], ['t-r', 'R']]) {
  const set = (on) => { if (k === 'L') touch.steer = on ? -1 : 0; else if (k === 'R') touch.steer = on ? 1 : 0; else touch[k] = on ? 1 : 0; $(id).classList.toggle('on', on); };
  $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); $(id).setPointerCapture?.(e.pointerId); set(true); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(ev, () => set(false)); $(id).addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---- options
function setOpt(k, v) { opt[k] = v; store.opt = opt; save(); if (k === 'sound') snd.set(v); if (k === 'mirror' && world) world.mirrorOn = v; if (k === 'lite' && world) setLite(); paintOpts(); }
function setLite() { world.lite = opt.lite; world.quality = opt.lite ? 0.62 : 1; world.resize(innerWidth, innerHeight); }
function paintOpts() { for (const b of document.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', String(!!opt[b.dataset.opt])); for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(opt[k] === v)); } }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-opt]'), v = e.target.closest('[data-set]'); if (b) { setOpt(b.dataset.opt, !opt[b.dataset.opt]); b.blur(); } if (v) { const [k, x] = v.dataset.set.split(':'); setOpt(k, x); if (k !== 'level') startDemo(); } });

const PANELS = ['load', 'menu', 'list', 'debrief', 'summary', 'pause', 'credits'];
let shownAt = 0;
function show(p) { for (const q of PANELS) $(q).hidden = q !== p; document.body.dataset.mode = p || 'run'; shownAt = performance.now(); if (p) $(p).scrollTop = 0; }

// ---- flow: an endless trip. Weather drifts, the road type changes, crashes interrupt but do not end it
const ROADS = Object.keys(ENVS), other = (list, x) => pick(list.filter((q) => q !== x));
const looksFor = (env) => ['day', 'overcast', 'rain', 'dusk', 'night', ...(env === 'city' ? [] : ['fog'])];
function chooseLook(env) { const d = only && byId[only]; if (d?.looks) return d.looks.includes(opt.look) ? opt.look : pick(d.looks); return opt.look !== 'any' ? opt.look : pick(['day', 'day', 'overcast', 'rain', 'dusk', 'night']); }
function startTrip(id = null) { only = id; trip = { done: [], dist: 0, time: 0, top: 0, crashes: 0, used: {}, clean: 0, best: 0 }; const want = opt.env === 'any' ? pick(ROADS) : opt.env, env = id ? (byId[id].env.includes(want) ? want : byId[id].env[0]) : want; go(env, chooseLook(env)); }
function go(env, look) {
  S = createDrive({ env, look, level: opt.level, only, seed: (Math.random() * 2 ** 31) | 0, used: trip.used }); snap = null; demo = false; seenDone = 0; for (const k in keys) delete keys[k]; roadT = 150 + Math.random() * 60; lookT = 60 + Math.random() * 45;
  world.setScene(env, look); world.mirrorOn = opt.mirror; mode = 'run'; show(null); fade(0); toastT = 0; $('toast').hidden = true; $('b-cruise').setAttribute('aria-pressed', 'false');
  $('limit').textContent = ENVS[env].limit; place(); hint(only && byId[only].follow ? '这种情况要跟近前车才会出现' : trip.dist > 0 ? '' : '↑ 加速　↓ 刹车　← → 变道　C 定速', 6); $('c').focus({ preventScroll: true }); snd.start(); last = performance.now();
}
let roadT = 1e9, lookT = 1e9, leaving = 0;
function place() { const pool = EVENTS.filter((d) => d.env.includes(S.env)); $('place').textContent = `${ENVS[S.env].name} · ${LOOKS[S.look].name}`; $('seen').textContent = only ? '单项练习' : `已遇到 ${pool.filter((d) => trip.used[d.id]).length}/${pool.length} 种`; }
function journey(dt) { // runs only while driving
  if (leaving > 0) { leaving -= dt; if (leaving <= 0) { tally(); const v = S.ego.v, e = nextRoad; go(e, opt.look === 'any' ? pick(looksFor(e)) : opt.look); S.ego.v = Math.min(v, e === 'hwy' ? 34 : e === 'city' ? 14 : 19); hint(`进入${ENVS[e].name}`, 3); } return; }
  lookT -= dt; if (opt.look === 'any' && !only && lookT <= 0 && !world.to) { const l = other(looksFor(S.env), S.look); world.drift(l, 16); S.look = l; lookT = 70 + Math.random() * 60; place(); }
  roadT -= dt; if (opt.env === 'any' && !only && roadT <= 0 && !S.ev && !S.hit) { nextRoad = other(ROADS, S.env); S.next = 1e9; leaving = 0.6; fade(1); }
}
let nextRoad = 'hwy';
let hintT = 0; function hint(t, s) { $('hint').textContent = t; hintT = s; }
function pause() { mode = 'pause'; show('pause'); snd.update(S, 0, false); }
function resume() { mode = 'run'; show(null); last = performance.now(); $('c').focus({ preventScroll: true }); }
function tally() { if (!trip || demo) return; trip.clean += S.dist - (S.counted || 0); trip.best = Math.max(trip.best, trip.clean); trip.dist += S.dist - (S.counted || 0); trip.time += S.t - (S.countedT || 0); S.counted = S.dist; S.countedT = S.t; }
function menu() { mode = 'menu'; show('menu'); fade(0); only = null; trip = null; startDemo(); const h = store.trips || [], p = h.at(-1); $('past').textContent = p ? `上次：${p.km.toFixed(1)} 公里，反应中位数 ${p.med ? p.med.toFixed(2) + ' 秒' : '无'}，碰撞 ${p.crash} 次` : ''; }
function startDemo() { demo = true; S = createDrive({ env: opt.env === 'any' ? 'hwy' : opt.env, look: opt.look === 'any' ? 'day' : opt.look, level: 'max', seed: 11 }); S.next = 1e9; S.set = S.ego.v; world.setScene(S.env, S.look); world.mirrorOn = false; }
function fade(v, fast) { $('black').style.transition = fast ? 'opacity .08s' : 'opacity .5s'; $('black').style.opacity = v; }
const sec = (v) => (v === null || v === undefined ? '没有' : v.toFixed(2) + ' 秒');

function toast(r) { // shown while driving on, nothing stops
  trip.done.push(r); place(); if (r.how === 'crash') return; $('t-n').textContent = r.name; $('t-r').textContent = r.early ? '你提前减速了' : r.react === null ? '没有操作' : `反应 ${r.react.toFixed(2)} 秒`; $('t-g').textContent = r.minGap !== null && r.minGap < 200 ? `最近 ${r.minGap.toFixed(1)} 米` : '避开了'; $('toast').hidden = false; toastT = 5.5;
}
function crashed() {
  tally(); trip.crashes++; trip.clean = 0; const r = S.done.at(-1), h = S.hit, d = r.id ? byId[r.id] : null; if (trip.done.at(-1) !== r) trip.done.push(r); mode = 'debrief'; snd.update(S, 0, false);
  $('d-h').textContent = h.kind === 'edge' ? `撞上${ENVS[S.env].edge}` : h.side ? `和${thing(h.kind) === '前车' ? '旁边的车' : thing(h.kind)}相撞` : `撞上${thing(h.kind)}`;
  $('d-sub').textContent = `当时车速 ${kmh(h.v)} km/h${h.kind !== 'edge' ? `，相对速度 ${kmh(h.speed)} km/h` : ''}`; $('d-name').textContent = r.name;
  const reacted = r.react !== null && r.react !== undefined; $('d-re').hidden = !d; $('d-react').textContent = r.early ? '提前' : reacted ? r.react.toFixed(2) : '未操作'; $('d-unit').textContent = reacted ? '秒' : ''; $('d-note').textContent = r.early ? '危险出现前你已经在刹车，不计入反应成绩。' : reacted ? '从危险出现到第一次刹车或打方向' : '危险出现后没有刹车或打方向。';
  const rows = d ? [['危险出现时车速', kmh(r.v0) + ' km/h'], ['踩下刹车', r.early ? '提前' : sec(r.brake)], ['开始打方向', sec(r.steer)]] : []; if (d && r.gap0 !== null) { rows.unshift(['当时的距离', `${r.gap0.toFixed(0)} 米`], ['相当于', `${(r.gap0 / Math.max(r.v0, 1)).toFixed(1)} 秒车程`]); if (r.rel0 > 0.8) rows.push(['比它快', kmh(r.rel0) + ' km/h']); }
  $('d-list').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); let lim = '';
  if (d && snap) { const m = latestBrake(snap); lim = m === null ? '以当时的车速和车距，只靠直线刹车已经来不及，只能事先离得更远或开得更慢。' : m < 2.95 ? `以当时的车速和车距，全力刹车最晚要在危险出现后 ${m.toFixed(1)} 秒内开始。` : ''; }
  if (d?.follow && S.env === 'hwy' && r.v0 * 3.6 > 100 && r.gap0 < 95) lim += '法规要求高速上车速超过 100 km/h 时，与前车至少保持 100 米。';
  $('d-limit').textContent = lim; $('d-limit').hidden = !lim; $('d-tip').textContent = d ? d.tip : h.kind === 'edge' ? '车速越高，方向越要轻。高速上小幅打方向，松手让车自己回正。' : '这次没有突发情况，是正常行驶中的碰撞。变道前先看后视镜和旁边车道，接近慢车时提前收油。'; show('debrief');
}
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
function finish() {
  tally(); const ev = trip.done.filter((r) => r.id), rt = ev.filter((r) => r.react !== null).map((r) => r.react), med = median(rt), safe = ev.filter((r) => r.how !== 'crash').length, prev = (store.trips || []).at(-1);
  if (trip.dist > 300) { (store.trips ??= []).push({ t: Date.now(), km: trip.dist / 1000, med, crash: trip.crashes, safe, n: ev.length }); store.trips = store.trips.slice(-30); save(); }
  $('s-med').textContent = med === null ? '无' : med.toFixed(2); $('s-safe').textContent = `${safe}/${ev.length}`; $('s-crash').textContent = trip.crashes; $('s-top').textContent = (trip.best / 1000).toFixed(1);
  $('s-line').textContent = `一共开了 ${(trip.dist / 1000).toFixed(1)} 公里，平均 ${trip.time > 1 ? kmh(trip.dist / trip.time) : 0} km/h，最快 ${kmh(trip.top)} km/h。` + (med === null ? '这次还没有可以统计的反应时间。' : `按你的反应时间，时速 120 公里时，车会先开出 ${(med * 33.33).toFixed(0)} 米才开始减速。${prev?.med ? (Math.abs(prev.med - med) < 0.02 ? '和上次基本持平。' : `比上次${med < prev.med ? '快' : '慢'} ${Math.abs(prev.med - med).toFixed(2)} 秒。`) : ''}`);
  const top = Math.max(1.5, ...rt); $('s-rows').innerHTML = trip.done.map((r) => `<li class="${r.how === 'crash' ? 'bad' : 'good'}"><span class="n">${r.name}<small>${kmh(r.v0)} km/h</small></span><span class="t"><i style="width:${r.react ? (Math.min(r.react, top) / top) * 100 : 0}%"></i></span><b>${!r.id ? '' : r.early ? '提前减速' : r.react === null ? '未操作' : r.react.toFixed(2) + ' 秒'}</b><em>${r.how === 'crash' ? '碰撞' : '避开'}</em></li>`).join(''); mode = 'summary'; show('summary');
}
function list() { $('l-body').innerHTML = Object.entries(ENVS).map(([k, v]) => `<section><h3>${v.name}</h3><div>${EVENTS.filter((s) => s.env[0] === k).map((s) => `<button data-run="${s.id}">${s.name}</button>`).join('')}</div></section>`).join(''); mode = 'list'; show('list'); }
$('l-body').addEventListener('click', (e) => { const b = e.target.closest('[data-run]'); if (b) startTrip(b.dataset.run); });
$('go').onclick = () => startTrip(); $('cr').onclick = () => { mode = 'credits'; show('credits'); }; $('cr-back').onclick = menu; $('pickone').onclick = list; $('l-back').onclick = menu; $('next').onclick = () => go(S.env, S.look); $('d-end').onclick = finish; $('again').onclick = () => startTrip(only); $('home').onclick = menu; $('resume').onclick = resume; $('quit').onclick = finish; $('b-pause').onclick = () => mode === 'run' && pause(); $('b-cruise').onclick = () => { if (mode === 'run') { cruise(); $('c').focus({ preventScroll: true }); } };
const full = () => { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}); } catch { /* not allowed here */ } }; for (const b of document.querySelectorAll('.full')) { b.hidden = !document.fullscreenEnabled; b.onclick = full; }

// ---- main loop
function advance(dt, inp) {
  const n = Math.max(1, Math.ceil(dt / (1 / 120))), had = !!S.hit;
  for (let i = 0; i < n; i++) { const on = S.ev?.onset ?? null; step(S, inp, dt / n); if (!demo && on === null && S.ev && S.ev.onset !== null) snap = structuredClone(S); }
  if (demo) return; while (seenDone < S.done.length) toast(S.done[seenDone++]);
  if (S.hit && !had) { snd.thud(Math.min(1, S.hit.speed / 24)); if (soft(S.hit.kind)) fade(1, true); }
}
let hudT = 0;
function hud(dt) {
  const v = kmh(S.ego.v); if (v !== prevV) { $('v').textContent = v; prevV = v; } trip.top = Math.max(trip.top, S.ego.v); if (hintT > 0 && (hintT -= dt) <= 0) $('hint').textContent = ''; if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true;
  if ((hudT -= dt) > 0) return; hudT = 0.12; if ((S.set !== null) !== ($('b-cruise').getAttribute('aria-pressed') === 'true')) $('b-cruise').setAttribute('aria-pressed', String(S.set !== null));
  $('clean').textContent = `无事故 ${((trip.clean + S.dist - (S.counted || 0)) / 1000).toFixed(1)} 公里`; const f = opt.gap ? leader(S) : null, ok = f && f.gap < 180 && f.gap > 0; $('gap').hidden = !ok; if (ok) { const r = kmh(f.rel); $('g-m').textContent = f.gap.toFixed(0) + ' 米'; $('g-s').textContent = S.ego.v > 3 ? f.head.toFixed(1) + ' 秒' : ''; $('g-r').textContent = Math.abs(r) < 2 ? '同速' : r > 0 ? `你快 ${r} km/h` : `你慢 ${-r} km/h`; $('gap').dataset.near = S.ego.v > 8 && f.head < 1 ? 1 : 0; }
}
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; // up to 0.1 s so slow computers still run in real time
  if (!S || mode === 'load' || mode === 'pause') return;
  if (mode === 'run') { const inp = input(); advance(dt, inp); time += dt; snd.update(S, inp.thr, true); hud(dt); journey(dt); if (S.state === 'done') crashed(); }
  else if (demo) { S.set ??= S.ego.v; const f = leader(S); S.set = f && f.gap < 60 ? Math.min(S.set, S.ego.v - f.rel) : ENVS[S.env].start / 3.6; advance(dt, { thr: 0, brk: 0, steer: 0 }); if (S.state === 'done') startDemo(); time += dt; }
  else { if (idle++ % 6) return; dt = 0.0001; }
  world.sync(S, dt, time); world.render();
  if (mode === 'run') { slow += now - (frame.p || now); if (++frames === 45) { const ms = slow / 45; if (ms > 22 && world.quality > 0.4) { world.quality *= 0.8; world.resize(innerWidth, innerHeight); } else if (ms > 30 && !world.lite) world.lite = true; frames = slow = 0; } } frame.p = now;
}
addEventListener('resize', () => world && world.resize(innerWidth, innerHeight));

const wait = () => new Promise((r) => setTimeout(r, 30)), bar = (p) => ($('l-bar').style.width = p + '%');
async function boot() {
  try {
    paintOpts(); await wait(); world = new World($('c')); world.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; await world.load((k) => bar(4 + k * 70)); setLite();
    $('l-msg').textContent = '正在铺设道路…'; for (const [e, p] of [['city', 82], ['rural', 90], ['hwy', 97]]) { await wait(); world.setScene(e, 'day'); bar(p); }
    menu(); requestAnimationFrame(frame);
  } catch (e) { console.error(e); $('l-msg').textContent = '这个浏览器没能启动 3D 画面。请换用新版 Chrome 或 Edge，并确认已开启硬件加速。'; $('l-track').hidden = true; }
}
boot();
export const debug = { get S() { return S; }, get mode() { return mode; }, get trip() { return trip; }, get world() { return world; }, advance, startTrip, go };
