import re,sys
D='/tmp/claude-0/s/030704002320/scratchpad/game/site/'
g=open(D+'js/game.js').read(); h=open(D+'index.html').read()
def sub(t,a,b,n=1):
    c=t.count(a)
    if c!=n: sys.exit(f'{c}x: {a[:90]}')
    return t.replace(a,b)
G=lambda a,b,n=1: globals().__setitem__('g',sub(g,a,b,n))
H=lambda a,b,n=1: globals().__setitem__('h',sub(h,a,b,n))
G("laneOf, me, latestBrake } from","laneOf, me } from")
# --- country
G("side: ['R', 'L'] };","side: ['R', 'L'], country: ['cn', 'ph'] };")
G("side: 'R', gap: true","side: 'R', country: 'cn', gap: true")
G("const sd = () => (opt.side === 'L' && sides() ? -1 : 1), sides = () => typeof world?.setSide === 'function';",
"const sd = () => (opt.side === 'L' && sides() ? -1 : 1), sides = () => typeof world?.setSide === 'function' && land === 'cn'; // the Philippines drive on the right")
G("const snd = new Sound(), coarse","""// Which country's roads are on screen. Its files are fetched the first time somebody chooses it.
const LANDS = { cn: { name: '中国', hwy: [120, '高速公路'], city: [60, '城市道路'], rural: [70, '乡村公路'] }, ph: { name: '菲律宾', hwy: [100, '高速公路'], city: [60, '市区街道'], rural: [80, '省道'] } };
let land = 'cn', fetching = null; const lands = () => typeof world?.loadCountry === 'function', got = new Set(['cn']);
function settle(c) { land = c; for (const k in ENVS) [ENVS[k].limit, ENVS[k].name] = LANDS[c][k]; }
const scene = (env, look, side = S.side, c = land) => (lands() ? world.setScene(env, look, side, c) : world.setScene(env, look, side));
async function fetchLand(c, tell) { if (!got.has(c)) { await world.loadCountry(c, tell); got.add(c); } settle(c); }
const snd = new Sound(), coarse""")
G("if (k !== 'level') startDemo(); } });","if (k === 'country') goLand(); else if (k !== 'level') startDemo(); } });\nfunction goLand() { // chosen in the menu: fetch, then show it behind the menu; the last choice wins\n  const c = opt.country, note = (t) => ($('o-load').textContent = t); note(''); if (got.has(c)) { fetching = null; settle(c); paintOpts(); if (demo) startDemo(); return Promise.resolve(); }\n  note('正在下载…'); const p = (fetching = fetchLand(c, (k) => { if (fetching === p) { note(`正在下载 ${Math.round(k * 100)}%`); bar(k * 100); } }).then(() => { if (fetching !== p) { settle(opt.country); return; } note(''); fetching = null; paintOpts(); if (demo) startDemo(); }, (e) => { console.warn('country', e); if (fetching !== p) return; fetching = null; setOpt('country', land); note('下载失败，请检查网络后再试'); })); return p;\n}")
G("$('o-side').hidden = !sides(); }","$('o-side').hidden = !sides(); $('o-land').hidden = !lands(); }")
G("world.setScene(env, look, S.side); world.mirrorOn = opt.mirror;","scene(env, look); world.mirrorOn = opt.mirror;")
G("world.setScene(S.env, S.look, S.side); world.mirrorOn = false; }","scene(S.env, S.look); world.mirrorOn = false; }")
G("$('place').textContent = `${ENVS","$('place').textContent = `${land === 'cn' ? '' : LANDS[land].name + ' · '}${ENVS")
G("$('go').onclick = () => startTrip();","""const begin = async (id) => { if (fetching) { mode = 'load'; $('l-msg').textContent = `正在下载${LANDS[opt.country].name}的道路…`; show('load'); await fetching; } startTrip(id); }; $('go').onclick = () => begin(null);""")
G("if (b) startTrip(b.dataset.run); });","if (b) begin(b.dataset.run); });")
G("await world.load((k) => bar(4 + k * 70)); setLite(); paintOpts();","await world.load((k) => bar(4 + k * 70)); setLite(); if (!lands()) opt.country = 'cn'; else if (opt.country !== 'cn') { $('l-msg').textContent = `正在下载${LANDS[opt.country].name}的道路…`; try { await fetchLand(opt.country, (k) => bar(k * 100)); } catch (e) { console.warn('country', e); opt.country = 'cn'; } } paintOpts();")
G("world.setScene(e, 'day'); bar(p); }","scene(e, 'day', 'R'); bar(p); }")
# --- film and latest braking point
G("function toast(r) { // shown while driving on, nothing stops\n  trip.done.push(r); place(); if (r.how === 'crash') return;","function toast(r) { // shown while driving on, nothing stops\n  trip.done.push(r); place(); if (r.how === 'crash') return; keep(r);")
G("$('toast').hidden = false; toastT = 5;","$('toast').hidden = false; $('t-re').hidden = !kept.get(r)?.clip; toastT = 5;")
G("mode = 'debrief'; hush();","mode = 'debrief'; hush(); keep(r); $('d-re-play').hidden = !kept.get(r)?.clip;")
G("if (front && snap) { m = latestBrake(snap);","if (front && snap) { m = limitNow(r);")
G("snap = lastEv = null; trace.length = 0;","snap = lastEv = null; trace.length = film.length = 0;")
G("only = id; trip = {","only = id; kept.clear(); work.length = 0; trip = {")
G("snap = structuredClone(S); if (!demo && !S.hit &&","snap = structuredClone(S); if (!demo && (filmT -= dt / n) <= 0) { filmT += RATE; roll(); } if (!demo && !S.hit &&")
G("  if (S.hit && !had) { const a","  if (S.hit && !had) { const r = S.done.at(-1); if (r.id && !r.rear && !S.hit.rear && snap) study(r, true); const a")
G("function explain(r) {","function explain(r) {",1)
G("// ======== panels ========","""// ======== the latest moment a full brake would still have done ========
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
  const e = S.ego, m = new Map(), old = film.at(-1)?.m; for (const a of S.actors) { if (a.hidden || a.s - e.s > 420 || a.s - e.s < -160) continue; const p = old?.get(a.id); m.set(a.id, p && LIVE.every((k) => p[k] === a[k]) ? p : { ...a }); }
  film.push({ t: S.t, m, ego: { ...e }, set: S.set, scrape: S.scrape, spray: S.spray, look: inp.look || 0 }); while (film[0].t < S.t - FILM) film.shift();
}
function keep(r) { // cut the seconds around this danger out of the film
  if (r.id && !r.rear && snap && !(r.how === 'crash' && S.hit.rear)) study(r); const k = kept.get(r) ?? {}; kept.set(r, k); if (k.clip) return;
  const hit = r.how === 'crash' ? S.hit : null, t0 = r.id && lastEv ? lastEv.onset : null, end = hit ? hit.t + (soft(hit.kind) ? -0.04 : 1) : Math.min(S.t, t0 + 10), from = Math.max(end - 13, Math.min(end - 8, (t0 ?? 1e9) - 1.5), film[0]?.t ?? 0), frames = film.filter((f) => f.t >= from - RATE && f.t <= end + RATE); if (end - from < 1) return;
  const marks = [], add = (kind, t, name = TOLD[kind]) => t >= from - 0.01 && t <= end + 0.06 && marks.push({ kind, t, name });
  if (t0 !== null) { add('see', t0); if (r.brake !== null && !r.early) add('brake', t0 + r.brake); if (r.steer !== null) add('steer', t0 + r.steer); }
  else { const l = frames.filter((f) => f.t < hit.t); let i = l.findLastIndex((f) => f.ego.p > 0.08); if (i > 0 && hit.t - l[i].t < 1.5) { while (i > 0 && l[i - 1].ego.p > 0.08) i--; if (i) add('brake', l[i].t); } if (hit.lane || r.title?.startsWith('变道')) { const x = l.at(-1)?.ego.x, q = l.findLast((f) => Math.abs(f.ego.x - x) > 0.9); if (q) add('steer', q.t, '你开始变道'); } }
  if (hit) add('hit', hit.t); const old = [...kept.values()].filter((q) => q.clip); if (old.length >= CLIPS) old[0].clip = null;
  k.clip = { env: S.env, look: world.look ?? S.look, frames, from, end, t0, marks, hit, haz: hit && !t0 ? [hit.id] : [...(lastEv?.haz ?? [])], rear: !!(r.rear || hit?.rear) };
}
const lastClip = () => [...kept].findLast(([, k]) => k.clip)?.[0];
const mix = (a, b, k) => a + (b - a) * k, TWO = Math.PI * 2, bend = (a, b, k) => a + ((((b - a) % TWO) + Math.PI * 3) % TWO - Math.PI) * k;
function between(A, B, k) { // the drive at a moment between two snapshots
  const d = B.ego.s - A.ego.s, j = Math.abs(d) > 100 ? Math.round(d - A.ego.v * (B.t - A.t)) : 0, ego = { ...A.ego }; for (const q of ['x', 'v', 'psi', 'vy', 'beta', 'st', 'p', 'th', 'a', 'ay', 'rpm']) ego[q] = mix(A.ego[q], B.ego[q], k); ego.s = mix(A.ego.s, B.ego.s - j, k);
  const actors = []; for (const [id, a] of A.m) { const b = B.m.get(id); if (!b || a === b) { actors.push(a); continue; } const o = { ...a }; for (const q of ['x', 'y', 'u', 'sway', 'open', 'spin']) if (typeof a[q] === 'number' && typeof b[q] === 'number') o[q] = mix(a[q], b[q], k); o.s = mix(a.s, b.s - j, k); o.h = bend(a.h, b.h, k); actors.push(o); }
  return { t: mix(A.t, B.t, k), env: rp.c.env, look: rp.c.look, side: S.side, ego, actors, set: A.set, scrape: A.scrape, spray: A.spray, ev: null, hit: null };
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
  const s = spare(r); $('rp-say').textContent = !r.id ? '' : r.rear ? (r.minGap !== null && r.how !== 'crash' ? `后车最近 ${r.minGap.toFixed(0)} 米` : '') : l === undefined ? '' : l === null ? '这一次只靠刹车停不住' : r.early ? '危险出现前你已经在减速' : s === null ? '你没有刹车' : l > 2.95 ? '你刹得很早，时间很充裕' : s >= 0 ? `你比最晚时机早了 ${s.toFixed(1)} 秒` : `你比最晚时机晚了 ${(-s).toFixed(1)} 秒`;
}
function paintReplay() { const over = !rp.on && rp.t >= rp.c.end; $('rp-seat').setAttribute('aria-pressed', String(rp.view === 'seat')); $('rp-above').setAttribute('aria-pressed', String(rp.view === 'above')); $('rp-slow').setAttribute('aria-pressed', String(rp.slow)); $('rp-on').textContent = rp.on ? '暂停' : over ? '再看一遍' : '播放'; $('rp-x').textContent = over ? '关闭' : '跳过'; }
function seek(t, stop) { rp.t = clamp(t, rp.c.from, rp.c.end); rp.dirty = true; rp.first = false; if (stop) rp.on = false; world.calmDown?.(); paintReplay(); }
const view = (v) => { rp.view = v; rp.first = false; rp.dirty = true; world.fresh = true; if (rp.t >= rp.c.end) { rp.t = rp.c.from; rp.on = true; } paintReplay(); };
function playOn() { if (rp.t >= rp.c.end) { rp.t = rp.c.from; rp.on = true; rp.first = false; } else rp.on = !rp.on; rp.dirty = true; paintReplay(); }
function play(dt) {
  const { c } = rp, F = c.frames, h = rp.on ? dt * (rp.slow ? 0.35 : 1) : 0, t0 = rp.t; if (!h && !rp.dirty && idle++ % 6) return; rp.dirty = false; rp.t += h; time += h;
  if (rp.on && rp.t > c.end + 0.7) { if (rp.first) { rp.first = false; rp.view = 'above'; rp.t = c.from; world.calmDown?.(); world.fresh = true; } else { rp.t = c.end; rp.on = false; } paintReplay(); } // once from the seat, once from above, then it stops
  const t = Math.min(rp.t, F.at(-1).t), i = Math.max(0, F.findLastIndex((f) => f.t <= t)), A = F[i], B = F[i + 1] ?? A, R = between(A, B, B === A ? 0 : clamp((t - A.t) / (B.t - A.t), 0, 1)), e = R.ego, above = rp.view === 'above', side = sd(); if (c.hit && t >= c.hit.t) R.hit = c.hit;
  if (above) R.actors.push({ id: -3, kind: 'sedan', color: 0x20262b, role: 'traffic', s: e.s, x: e.x, y: 0, h: e.psi + (e.beta || 0), sway: 0, u: e.v, l: 4.7, w: 1.84, brake: e.p > 0.05, ind: 0 });
  world.headTarget = above ? 0 : A.look * LOOK; world.mirrorOn = opt.mirror && !above; world.carG.visible = !above; world.postU.rain.value = above ? 0 : world.P.rain; world.sync(R, h, time);
  if (above) { const C = world.cam, back = c.rear ? 19 : 10.5, up = c.rear ? 9.5 : 5.4, x = e.x * side * 0.7; C.position.set(x, up, -(e.s - back)); C.lookAt(x, 0.6, -(e.s + (c.rear ? 5 : 13))); world.postU.turn.value = 0; world.sky.position.copy(C.position); }
  world.render(); snd.update(R, { on: rp.on && !rp.slow, sd: side, head: above ? 0 : (world.head?.x || 0) * side, wet: world.P?.rain }); if (c.hit && rp.on && t0 < c.hit.t && rp.t >= c.hit.t && !soft(c.hit.kind)) snd.crash(Math.min(1, c.hit.speed / 20) * 0.6, {});
  // a label over whatever is dangerous, once it can be seen
  const q = t >= (c.t0 ?? c.hit?.t - 3) ? R.actors.filter((a) => c.haz.includes(a.id)).sort((a, b) => Math.abs(a.s - e.s) - Math.abs(b.s - e.s))[0] : null, v = q && world.cam.position.clone().set(q.x * side + (world.bend?.(world.cam.position.z, -q.s) ?? 0), (q.y || 0) + (q.l > 6 ? 3.3 : q.l > 1.5 ? 1.75 : q.kind === 'person' || q.kind === 'waver' ? 1.95 : 1.1), -q.s).project(world.cam), seen = v && v.z < 1 && Math.abs(v.x) < 0.97 && v.y < 0.95 && v.y > -0.6; $('rp-tag').hidden = !seen; if (seen) $('rp-tag').style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  const m = c.marks.findLast((k) => k.t <= t + 0.02 && t - k.t < 1.6), cap = $('rp-cap'); cap.hidden = !m; if (m) { const w = m.name + (m.kind === 'see' && c.rear ? '（看后视镜）' : ''); if (cap.textContent !== w) cap.textContent = w; cap.className = m.kind; }
  $('rp-v').textContent = `${kmh(e.v)} km/h${e.p > 0.05 ? '　刹车' : e.th > 0.1 ? '　油门' : ''}`; $('rp-head').style.left = ((clamp(t, c.from, c.end) - c.from) / (c.end - c.from)) * 100 + '%';
}

// ======== panels ========""")
# frame
G("const i = input(dt); if (mode === 'pause') return;","const i = input(dt); if (mode === 'replay') { play(dt); think(4); return; } if (mode === 'pause' || mode === 'summary' || mode === 'debrief') think(10); if (mode === 'pause') return;")
G("hud(dt); journey(dt); if (S.state","hud(dt); journey(dt); if (S.hit) think(7); if (S.state")
G("const LOOK = 1.15;","const LOOK = 1.15;")
G("menu: $('go'), debrief: $('next'),","menu: $('go'), replay: $('rp-x'), debrief: $('next'),")
G("  if (e.repeat) return;\n","  if (mode === 'replay') { const f = { Space: playOn, KeyV: () => view(rp.view === 'seat' ? 'above' : 'seat'), ArrowLeft: () => seek(rp.t - 1), ArrowRight: () => seek(rp.t + 1), Escape: closeReplay }[e.code]; if (f) { e.preventDefault(); document.activeElement?.blur?.(); f(); } return; }\n  if (e.repeat) return;\n  if (e.code === 'KeyR' && mode === 'run' && !S.hit && lastClip()) { pause(); replay(lastClip(), 'pause'); }\n")
G("const PANELS = ['load', 'menu',","const PANELS = ['load', 'replay', 'menu',")
G("function pause() { mode = 'pause'; letGo();","function pause() { mode = 'pause'; letGo(); $('p-re').hidden = !lastClip();")
G("$('next').onclick = () => go(S.env, S.look);","""$('next').onclick = () => go(S.env, S.look); $('d-re-play').onclick = () => replay(trip.done.at(-1), 'debrief'); $('p-re').onclick = () => replay(lastClip(), 'pause'); $('t-re').onclick = () => { if (mode === 'run' && !S.hit) { pause(); replay(lastClip(), 'pause'); } };
$('rp-seat').onclick = () => view('seat'); $('rp-above').onclick = () => view('above'); $('rp-on').onclick = playOn; $('rp-slow').onclick = () => { rp.slow = !rp.slow; rp.first = false; paintReplay(); }; $('rp-x').onclick = closeReplay; $('rp-marks').addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (b) seek(rp.c.marks[b.dataset.at].t, true); });
{ const el = $('rp-line'), to = (e) => { const r = el.getBoundingClientRect(); seek(rp.c.from + clamp((e.clientX - r.left) / r.width, 0, 1) * (rp.c.end - rp.c.from), true); }; el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); to(e); }); el.addEventListener('pointermove', (e) => el.hasPointerCapture(e.pointerId) && to(e)); }
$('s-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-play]'); if (b) replay(trip.done[b.dataset.play], 'summary'); });
""")
# results
a=g.index("function finish() {"); b=g.index("function list() {")
g=g[:a]+"""const noticed = (r) => (r.react === null || r.react === undefined ? null : r.lift > 0.1 ? Math.min(r.lift, r.react) : r.react); // the first sign of having seen it: off the throttle, or else brake or wheel
function finish() { // reaction times count dangers ahead only: with a fast car behind there is nothing to stamp on
  tally(); const ev = trip.done.filter((r) => r.id), med = median(ev.filter((r) => r.react !== null && !r.rear).map((r) => r.react)), safe = ev.filter((r) => r.how !== 'crash').length, old = (store.trips || []).at(-1); trip.prev = old;
  if (trip.dist > 300) { (store.trips ??= []).push({ t: Date.now(), km: trip.dist / 1000, med, crash: trip.crashes, safe, n: ev.length }); store.trips = store.trips.slice(-30); save(); }
  $('s-safe').textContent = `${safe}/${ev.length}`; $('s-crash').textContent = trip.crashes; $('s-top').textContent = (trip.best / 1000).toFixed(1); rows(); mode = 'summary'; show('summary');
}
function rows() { // painted again as the latest braking points come in
  const ahead = trip.done.filter((r) => r.id && !r.rear), med = median(ahead.filter((r) => r.react !== null).map((r) => r.react)), saw = median(ahead.map(noticed).filter((t) => t !== null)), left = median(ahead.map(spare).filter((t) => t !== null)), n = (v) => (v === null ? '无' : v.toFixed(2)), prev = trip.prev;
  $('s-saw').textContent = n(saw); $('s-med').textContent = n(med); $('s-left').textContent = left === null ? '无' : left.toFixed(1); $('s-left').dataset.bad = left !== null && left < 0 ? 1 : 0;
  $('s-line').textContent = `一共开了 ${(trip.dist / 1000).toFixed(1)} 公里，平均 ${trip.time > 1 ? kmh(trip.dist / trip.time) : 0} km/h，最快 ${kmh(trip.top)} km/h。` + (med === null ? '这次还没有可以统计的反应时间。' : `按你的反应时间，时速 ${ENVS.hwy.limit} 公里时，车会先开出 ${((med * ENVS.hwy.limit) / 3.6).toFixed(0)} 米才开始减速。${prev?.med ? (Math.abs(prev.med - med) < 0.02 ? '和上次基本持平。' : `比上次${med < prev.med ? '快' : '慢'} ${Math.abs(prev.med - med).toFixed(2)} 秒。`) : ''}`);
  const x = (t) => (clamp(t, 0, 3) / 3) * 100, did = (r) => (!r.id ? '' : r.rear ? (r.how === 'crash' ? '' : r.moved ? '让开了' : '稳住了') : r.early ? '提前减速' : r.react === null ? '没有操作' : r.react.toFixed(2) + ' 秒');
  const room = (r) => { const k = kept.get(r), s = spare(r), g = r.how !== 'crash' && r.minGap !== null && r.minGap !== undefined && r.minGap < 100 ? `最近 ${r.minGap.toFixed(0)} 米` : ''; return s === null ? (k?.gen ? '正在计算' : g) : s < -0.04 ? `晚了 ${(-s).toFixed(1)} 秒` : `早了 ${s.toFixed(1)} 秒${k.last > 2.95 ? '以上' : ''}`; };
  const bar = (r) => { if (!r.id || r.rear) return ''; const l = kept.get(r)?.last, s = noticed(r); return (r.react !== null ? `<i style="width:${x(r.react)}%"></i>` : '') + (s !== null && s < r.react - 0.04 ? `<b style="left:${x(s)}%"></b>` : '') + (l !== undefined && l !== null && l < 2.95 ? `<u style="left:${x(l)}%"></u>` : ''); };
  $('s-key').hidden = !ahead.length; $('s-rows').innerHTML = trip.done.map((r, i) => { const own = r.title && r.title.startsWith('被') && !r.rear, name = r.id && !own ? lr(r.name) : r.title || r.name; return `<li class="${r.how === 'crash' ? 'bad' : 'good'}"><span class="n">${name}<small>${kmh(r.v0)} km/h</small></span><span class="t">${bar(r)}</span><b>${did(r)}<small>${room(r)}</small></b><em>${r.how === 'crash' ? '碰撞' : '避开'}</em>${kept.get(r)?.clip ? `<button data-play="${i}">回放</button>` : '<span></span>'}</li>`; }).join('');
}
"""+g[b:]
G("<span>${b}</span></li>`","<span>${b.replace(/ km/g, '&nbsp;km')}</span></li>`")
G("journey, hud, crashed };","journey, hud, crashed, replay, play, think, kept, film, get rp() { return rp; }, get land() { return land; } };")
# --- html
H('''<main id="menu" class="panel" hidden>''','''<main id="menu" class="panel" hidden>''')
H('''<div class="set"><span>道路</span>''','''<div class="set land" id="o-land" hidden><span>地区</span><div class="row"><button data-set="country:cn">中国</button><button data-set="country:ph">菲律宾</button><small id="o-load" role="status"></small></div></div>
<div class="set"><span>道路</span>''')
H(".set.side{margin-top:-8px}",".set.side{margin-top:-8px}.set.land{margin-bottom:-8px}"); H(".set.side{margin-top:-5px}",".set.side{margin-top:-5px}.set.land{margin-bottom:-5px}")
H('<dd>定速、喇叭、后视镜、暂停</dd>','<dd>定速、喇叭、后视镜、暂停</dd><dt><kbd>R</kbd></dt><dd>回放刚才的危险</dd>')
H('<span id="t-g"></span></div></div>','<span id="t-g"></span><button id="t-re">回放</button></div></div>')
H("#t-n{font-size:15px;color:var(--dim)}","#t-n{font-size:15px;color:var(--dim)}#t-re{pointer-events:auto;min-height:0;padding:1px 10px;font-size:14px;font-weight:400}@media(pointer:coarse){#t-re{min-height:36px;padding:4px 14px}}")
H('<button id="next" class="main">继续开</button>','<button id="next" class="main">继续开</button><button id="d-re-play">看回放</button>')
H('<button id="resume" class="main">继续</button>','<button id="resume" class="main">继续</button><button id="p-re">回放刚才的危险</button>')
H('<div><dd id="s-med"></dd><dt>反应时间中位数（秒）</dt></div>','<div><dd id="s-saw"></dd><dt>发现危险（秒）</dt></div><div><dd id="s-med"></dd><dt>刹车或躲避（秒）</dt></div><div><dd id="s-left"></dd><dt>比最晚时机早（秒）</dt></div>')
H('<dt>成功避开危险</dt>','<dt>避开危险</dt>')
H('<p id="s-line"></p>','<p id="s-line"></p><p id="s-key"><i></i>从危险出现到你刹车或躲避　<b></b>松开油门　<u></u>最晚该刹车　（整条是 3 秒）</p>')
H("#s-fig{display:grid;grid-template-columns:repeat(4,1fr)","#s-fig{display:grid;grid-template-columns:repeat(6,1fr)")
H("#s-fig dt{font-size:14px;color:var(--dim)}","#s-fig dt{font-size:14px;color:var(--dim)}#s-left[data-bad=\"1\"]{color:#ff8a86}#s-key{font-size:13px;color:var(--dim);margin-top:14px}#s-key>*{display:inline-block;vertical-align:middle;margin-right:6px}#s-key i{width:24px;height:8px;background:#dfe5e6;border-radius:2px}#s-key b{width:8px;height:8px;border-radius:50%;background:#4aa3ff}#s-key u{width:3px;height:16px;background:var(--amber)}")
H("minmax(0,1.5fr) minmax(0,2fr) 5em 3em;gap:14px","minmax(0,1.6fr) minmax(0,1.5fr) 5.6em 2.4em 62px;gap:14px"); H("#s-rows{list-style:none;margin:20px 0 24px}","#s-rows{list-style:none;margin:10px 0 24px}")
H("#s-rows .t{height:10px}#s-rows i{display:block;height:100%;background:#dfe5e6;border-radius:2px}","#s-rows .t{height:10px;position:relative;border-radius:2px}#s-rows .t:not(:empty){background:rgba(255,255,255,.1)}#s-rows i{display:block;height:100%;background:#dfe5e6;border-radius:2px}#s-rows .t b{position:absolute;top:1px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:#2f8df0}#s-rows .t u{position:absolute;top:-4px;width:3px;height:18px;margin-left:-1px;background:var(--amber)}#s-rows button{min-height:36px;padding:3px 12px;font-size:14px}#s-rows>li>b small{display:block;margin:0;font-weight:400}")
H("@media(max-width:700px){#s-fig{grid-template-columns:1fr 1fr}#s-rows li{grid-template-columns:minmax(0,1fr) auto auto}","@media(max-width:900px){#s-fig{grid-template-columns:repeat(3,1fr)}}@media(max-width:700px){#s-rows li{grid-template-columns:minmax(0,1fr) auto auto auto;gap:10px}")
H('''<section id="pause" class="panel" hidden>''','''<style>
#replay{inset:0;overflow:hidden;pointer-events:none}#replay>*{pointer-events:auto}
#rp-cap{position:absolute;left:50%;top:max(16px,5vh);transform:translateX(-50%);font-size:clamp(22px,3.4vw,34px);font-weight:700;line-height:1.2;padding:8px 24px;border-radius:10px;background:rgba(15,19,22,.82);white-space:nowrap;pointer-events:none}#rp-cap.see,#rp-cap.last{color:var(--amber)}#rp-cap.hit{color:#ff8a86}
#rp-tag{position:absolute;left:0;top:0;pointer-events:none}#rp-tag span{position:absolute;bottom:12px;left:0;transform:translateX(-50%);background:var(--amber);color:#1b1400;font-weight:700;font-size:15px;line-height:1.3;border-radius:6px;padding:3px 10px;white-space:nowrap}#rp-tag::after{content:"";position:absolute;left:-7px;bottom:4px;border:7px solid transparent;border-top:9px solid var(--amber);border-bottom:0}
#rp-bar{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(860px,calc(100% - 24px));background:rgba(15,19,22,.86);border-radius:12px;padding:8px 18px 14px;display:grid;gap:8px}
#rp-line{height:30px;position:relative;cursor:pointer;touch-action:none}#rp-line::before{content:"";position:absolute;left:0;right:0;top:13px;height:4px;border-radius:2px;background:rgba(255,255,255,.28)}#rp-ticks i{position:absolute;top:5px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:#e8ecec}#rp-ticks .see,#rp-ticks .last{background:var(--amber)}#rp-ticks .hit{background:var(--red)}#rp-head{position:absolute;top:7px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(0,0,0,.45)}
#rp-marks,#rp-bar .row{align-items:center}#rp-marks{display:flex;flex-wrap:wrap;gap:6px}#rp-marks button{min-height:32px;padding:2px 11px;font-size:14px;border-left-width:4px;border-left-color:#e8ecec}#rp-marks .see,#rp-marks .last{border-left-color:var(--amber)}#rp-marks .hit{border-left-color:var(--red)}#rp-marks small{color:var(--dim);margin-left:7px;font-size:13px}#rp-info{display:flex;justify-content:space-between;gap:16px;font-size:15px;font-variant-numeric:tabular-nums}#rp-say{font-weight:600}#rp-bar .row button{min-height:40px;padding:5px 15px}#rp-x{margin-left:auto}
@media(max-height:480px){#rp-bar{padding:2px 14px 8px;gap:4px;bottom:6px}#rp-bar .row{gap:6px}#rp-bar .row button{min-height:38px;padding:3px 13px;font-size:15px}#rp-line{height:26px}#rp-info{font-size:14px}#rp-cap{top:8px;padding:4px 16px}}
</style>
<section id="replay" class="panel" hidden aria-label="回放"><div id="rp-cap" hidden></div><div id="rp-tag" hidden><span>危险</span></div><div id="rp-bar"><div id="rp-info"><span id="rp-say"></span><span id="rp-v"></span></div><div id="rp-line"><div id="rp-ticks"></div><div id="rp-head"></div></div><div id="rp-marks"></div><div class="row"><button id="rp-seat">驾驶座</button><button id="rp-above">车后上方</button><button id="rp-on">暂停</button><button id="rp-slow">慢放</button><button id="rp-x">跳过</button></div></div></section>
<section id="pause" class="panel" hidden>''')
open(D+'js/game.js','w').write(g); open(D+'index.html','w').write(h)
