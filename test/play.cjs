// Opens the real page and plays it: keys, touch, gamepad, pause, forced crashes and their explanations, results, layout.
//   node test/play.cjs [folder for screenshots] [parts, comma separated: keys,crash,event,trip,end,phone,left,practice,country]
// Set CHROMIUM_PATH for system Chromium. UI_ONLY=1 skips GPU draws for control and flow tests.
// Needs only node with playwright; starts its own server on port 8133 (or the next free one). The simulation is stepped by hand, so a slow computer is fine.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const out = process.argv[2] || path.join(os.tmpdir(), 'drive-safe-play'), only = process.argv[3]?.split(','), root = path.resolve(process.env.SITE || path.join(__dirname, '../site')), PORT0 = +(process.env.PORT || 8133); let PORT = PORT0;
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', json: 'application/json', txt: 'text/plain' };
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self'; font-src 'self' data:"; // as strict as the published page
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p); fs.readFile(f, (e, d) => { if (e || !f.startsWith(root)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'Content-Security-Policy': CSP }); r.end(d); }); });
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? '  ok  ' : ' FAIL ', name, info === '' ? '' : typeof info === 'string' ? info : JSON.stringify(info)); };
const wants = (n) => !only || only.includes(n);

// Runs inside the page.
const HELP = `(async () => {
  const d = (await import('./js/game.js')).debug, T = await import('./js/traffic.js'), M = await import('./js/sim.js'); window.d = d; window.T = T; window.M = M; const draw = d.world.render.bind(d.world);
  window.draw = (on) => { d.world.render = on ? draw : () => {}; };
  window.run = (secs, i = {}, until) => { const n = Math.round(secs * 60); for (let k = 0; k < n && d.S.state !== 'done'; k++) { d.advance(1 / 60, { thr: 0, brk: 0, steer: 0, ...(typeof i === 'function' ? i(d.S) : i) }); if (until && until(d.S)) break; } return d.S; };
  window.empty = (env = 'hwy', look = 'day', v = 28) => { if (!d.trip) d.startTrip(); d.go(env, look); const S = d.S; S.actors = []; S.frozen = 1; S.next = 1e9; S.ego.v = v; S.set = v; return S; };
  window.car = (kind, x, ds, u, o = {}) => T.add(d.S, { kind, x, lane: x, s: d.S.ego.s + ds, u, v0: u, T: 1.2, role: 'traffic', think: 1e9, ...o });
  window.stage = {
    rear() { empty(); car('sedan', 0, -11, 28, { T: 0.35, close: true, rt: 1.1 }); d.S.actors[0].v0 = 29; run(1); run(8, { brk: 1, hard: true }); },
    rearcalm() { empty(); car('suv', 0, -40, 36, { script: 1, force: 0 }); run(9); },
    cutin() { empty(); car('sedan', -3.75, -22, 37, { script: 1, force: 0 }); run(9, (S) => ({ steer: S.ego.x > -2.6 ? -0.7 : 0, analog: true })); },
    lane() { empty(); car('sedan', -3.75, -5, 28, { script: 1, force: 0 }); run(1); run(9, { steer: -0.5, analog: true }); },
    lanelook() { empty(); car('suv', 3.75, -4, 28, { script: 1, force: 0 }); run(1, { look: 1 }); run(9, { steer: 0.5, analog: true }); },
    edge() { empty(); run(9, { steer: 1 }); },
    follow() { empty(); car('hatch', 0, 42, 14, { script: 1, force: 0 }); run(9); },
    pushed() { empty(); car('truck', 3.75, 0, 28, { script: 1, force: 0, big: true }); run(0.5); T.shift(d.S.actors[0], 0, 2.2); run(9); },
    pothole() { empty(); T.add(d.S, { kind: 'pothole', x: 0.8, lane: 99, s: d.S.ego.s + 60, role: 'works', solid: false, fx: 'hole', w: 1.1, l: 1.6 }); run(5); },
    oncoming() { empty('rural', 'day', 18); car('sedan', -3.5, 180, 18, { h: Math.PI, script: 1, force: 0 }); run(9, (S) => ({ steer: Math.max(-1, Math.min(1, (-3.5 - S.ego.x) * 0.3 - S.ego.psi * S.ego.v * 0.3)), analog: true })); },
  };
  // drive normally until a danger of this kind shows, then do as told; tries again until it ends in a crash
  window.danger = (id, act, opts = {}) => { for (let k = 0; k < (opts.tries || 12); k++) { d.startTrip(id); if (opts.look) d.S.look = opts.look; const v = opts.v || M.ENVS[d.S.env].limit / 3.6, follow = (S) => { const f = M.leader(S), e = S.ego; if (f && f.gap < e.v * (opts.head || 1.1) + 2 + Math.max(0, f.rel) * 2.5) return { brk: f.gap < e.v * 0.8 + Math.max(0, f.rel) * 2 ? 0.3 : 0.08, analog: true }; return { thr: e.v < v ? 0.7 : 0, analog: true }; };
      run(150, follow, (S) => S.ev && S.ev.onset !== null); if (!d.S.ev || d.S.state === 'done') continue; const t0 = d.S.t; run(14, (S) => act(S, S.t - t0), (S) => !S.ev && !S.hit); run(1.4); if (d.S.hit && d.S.done.at(-1).id === id && (!opts.kind || opts.kind === d.S.hit.kind)) return k + 1; } return 0; };
})()`;
const DEB = `(() => { const q = (i) => document.getElementById(i), v = (i) => q(i).closest('[hidden]') ? '' : q(i).textContent; return { h: v('d-h'), sub: v('d-sub'), name: v('d-name'), react: v('d-re').trim(), list: q('d-list').hidden ? [] : [...q('d-list').children].map((l) => [...l.children].map((c) => c.textContent).join(' ')), why: v('d-why'), tip: v('d-tip'), state: q('debrief').dataset.state }; })()`;
// Text that sticks out of its box or off the screen, buttons that cannot be reached.
const SPILL = `(() => { const l = [], W = innerWidth, H = innerHeight; for (const e of document.querySelectorAll('body *')) { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; if (['CANVAS', 'STYLE', 'SCRIPT'].includes(e.tagName)) continue; const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()), box = e.closest('.panel,.scroll'), inScroll = box && [...document.querySelectorAll('.panel,.scroll')].some((p) => p.contains(e) && p.scrollHeight > p.clientHeight + 1); if (own && (r.left < -1 || r.right > W + 1 || (!inScroll && (r.top < -1 || r.bottom > H + 1)))) l.push(['off', e.id || e.className || e.tagName, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]); if (own && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') l.push(['wide', e.id || e.textContent.slice(0, 20)]); } return l; })()`;
const CROSSING = `(() => { const ids = ['t-ll', 't-lr', 't-steer', 't-brk', 't-gas', 'b-pause', 'b-cruise', 'b-horn', 'spd', 'gap', 'hint', 'toast'], b = ids.map((i) => [i, document.getElementById(i)]).filter(([, e]) => e && !e.hidden && e.offsetParent && e.textContent).map(([i, e]) => [i, e.getBoundingClientRect()]), l = []; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i][1], q = b[j][1]; if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) l.push(b[i][0] + ' x ' + b[j][0]); } return l; })()`;

(async () => {
  fs.mkdirSync(out, { recursive: true }); await new Promise((r) => { server.on('error', (e) => { if (e.code !== 'EADDRINUSE' || PORT > PORT0 + 20) throw e; server.listen(++PORT); }); server.on('listening', r); server.listen(PORT); }); // somebody else may be using the port
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const open = async (o) => { const c = await b.newContext(o), p = await c.newPage(); p.setDefaultTimeout(90000); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300))); p.on('pageerror', (e) => errs.push(e.stack?.slice(0, 500) || String(e))); if (process.env.UI_ONLY) {
    await p.route('**/js/world.js', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: await response.text() + '\nWorld.prototype.render = () => {};\n' });
    });
  }
  if (o.old) await p.addInitScript((v) => { if (!localStorage.getItem('drive-safe-v3')) localStorage.setItem('drive-safe-v3', JSON.stringify(v)); }, o.old); await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForSelector('#menu:not([hidden])'); await p.evaluate(HELP); return p; };
  const told = async (p) => { for (let i = 0; i < 75 && (await p.evaluate('d.mode')) !== 'debrief'; i++) await p.waitForTimeout(200); };
  const shot = async (p, n) => { await p.evaluate(`draw(true)`); await p.waitForTimeout(process.env.UI_ONLY ? 30 : 1300); await p.screenshot({ path: path.join(out, n + '.png') }); await p.evaluate(`draw(false)`); }, spill = async (p, n) => { const l = await p.evaluate(SPILL); ok('text fits: ' + n, !l.length, l.length ? l.slice(0, 5) : ''); };
  try {
    if (wants('country') || wants('practice')) {
      const p = await open({ viewport: {width: 960, height: 600}, old: {opt: {lite: true, look: 'day'}} });
      const ev = s => p.evaluate(s);
      if (wants('country')) {
        await p.click('[data-set="side:L"]');
        await p.click('[data-set="country:ph"]');
        await p.waitForSelector('#menu:not([hidden])');
        for (const road of ['hwy', 'rural', 'city']) {
          await p.click('[data-set="env:' + road + '"]');
          ok('Philippines: ' + road, await ev(`d.world.grove === '${road}@ph' && d.S.side === 'R'`));
          await shot(p, 'ph-' + road);
        }
        await p.click('[data-set="country:cn"]');
        ok('China: left-hand preference restored', await ev("d.world.grove === 'city' && d.S.side === 'L'"));
        await p.click('[data-set="side:R"]');
      }
      if (wants('practice')) {
        await ev("draw(false); d.setOpt('env','hwy'); danger('lead_brake', () => ({thr: .6}), {head: 1.1})");
        await told(p);
        await p.click('#replay summary');
        await p.click('#onset');
        ok('review: seek to hazard', (await p.textContent('#readout')).includes('碰撞前'));
        await p.screenshot({path:path.join(out, 'review.png')});
        const dist = await ev('d.trip.dist');
        await p.click('#retry');
        ok('retry: frozen at onset', await ev("d.mode==='retry-ready' && d.S.t === d.S.ev.onset && !d.S.hit"));
        await p.click('#takeover');
        ok('retry: same trip, no duplicate distance', await ev(`d.mode==='run' && d.trip.dist===${dist} && d.S.counted>0 && d.trip.crashes===1`));
        await p.keyboard.press('Escape'); await p.click('#quit'); await p.click('#home');
        await p.reload(); await p.click('#pickone'); await p.click('[data-filter="retry"]');
        ok('practice survives reload', await p.isVisible('[data-run="lead_brake"][data-missed]'));
        await p.click('[data-filter="new"]');
        ok('unseen hazards', !(await p.isVisible('[data-run="lead_brake"]')) && await p.isVisible('[data-run="jam"]'));
      }
      await p.context().close();
    }
    if (['keys', 'crash', 'event', 'trip', 'end', 'left'].some(wants)) {
      const p = await open({ viewport: { width: 1280, height: 720 }, old: { opt: { level: 'nightmare', look: 'rain', gap: false }, trips: [] } }), ev = (s) => p.evaluate(s);
      if (wants('keys')) {
        ok('old options: unknown value replaced, the rest kept', await ev(`d.opt.level === 'max' && d.opt.look === 'rain' && d.opt.gap === false`)); await ev(`d.setOpt('look','any'); d.setOpt('gap', true)`); await spill(p, 'menu'); await shot(p, 'menu');
        await p.click('#go'); ok('trip starts', (await ev('d.mode')) === 'run'); ok('no danger in the first 6 s', await ev('d.S.next >= 6')); ok('controls hint', (await p.textContent('#hint')).includes('空格')); await ev(`run(2,{thr:1}); empty(); 1`);
        const v0 = await ev('d.S.set = null, d.S.ego.v'); await p.keyboard.down('ArrowUp'); await ev(`run(3, d.input())`); const v1 = await ev('d.S.ego.v'); await p.keyboard.up('ArrowUp'); ok('↑ speeds up', v1 > v0 + 2, [v0, v1]);
        await p.keyboard.down('ArrowLeft'); await ev(`run(.5, d.input())`); await p.keyboard.up('ArrowLeft'); await ev(`run(1, d.input())`); const x = await ev('d.S.ego.x'); ok('← goes left', x < -0.1 && x > -3, x);
        const brake = async (f) => { await ev('d.S.ego.v = 30; d.S.ego.p = 0; run(.3, d.input())'); await f(); return ev(`d.S.ego.bt = 0, run(.25, d.input()), [d.S.ego.p, d.input().hard]`); };
        const soft = await brake(() => p.keyboard.down('ArrowDown')); await p.keyboard.up('ArrowDown'); const space = await brake(() => p.keyboard.down('Space')); await p.keyboard.up('Space'); await p.waitForTimeout(500); const twice = await brake(async () => { await p.evaluate(`for (const t of ['keydown','keyup','keydown']) dispatchEvent(new KeyboardEvent(t, { code: 'ArrowDown', cancelable: true }))`); }); await p.evaluate(`dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowDown' }))`);
        ok('↓ is light at first', soft[0] < 0.6 && !soft[1], soft); ok('space is an emergency stop', space[0] > 0.95 && space[1], space); ok('two quick taps too', twice[0] > 0.95 && twice[1], twice);
        await p.keyboard.down('q'); await ev('d.input()'); const ql = await ev('d.world.headTarget'); await p.keyboard.up('q'); await p.keyboard.down('e'); await ev('d.input()'); const qr = await ev('d.world.headTarget'); await p.keyboard.up('e'); await ev('d.input()'); ok('Q and E turn the head', ql < -1 && qr > 1 && (await ev('d.world.headTarget')) === 0, [ql, qr]);
        await p.keyboard.down('h'); ok('H is the horn', await ev('d.input().horn')); await p.keyboard.up('h'); await ev('empty()'); await ev('d.S.set = null'); await p.keyboard.press('c'); ok('C sets the cruise speed', (await ev('d.S.set')) > 10);
        await p.keyboard.press('m'); ok('M hides the mirrors', !(await ev('d.world.mirrorOn'))); await p.keyboard.press('m');
        await p.keyboard.press('Escape'); const t = await ev('[d.mode, d.S.t]'); await p.waitForTimeout(400); ok('Esc pauses', t[0] === 'pause' && (await ev('d.S.t')) === t[1]); await spill(p, 'pause'); await p.keyboard.press('Escape'); await p.waitForTimeout(600); ok('and resumes', (await ev('d.mode')) === 'run' && (await ev('d.S.t')) > t[1]);
        ok('gamepad: triggers, stick and bumpers', await ev(`(() => { const B = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), g = { id: 'x', index: 0, connected: true, mapping: 'standard', axes: [0.05, 0, 0, 0], buttons: B }; const set = (i, v) => { B[i] = { value: v, pressed: v > 0.3 }; }; navigator.getGamepads = () => [g]; const rest = d.input(); set(6, 0.5); g.axes[0] = -0.8; set(5, 1); const a = d.input(); set(6, 0); set(5, 0); set(7, 1); g.axes[0] = 0; const c = d.input(); g.mapping = ''; const w = d.input(); delete navigator.getGamepads; navigator.getGamepads = () => []; return !rest.analog && rest.steer === 0 && a.analog && a.brk > 0.4 && a.brk < 0.55 && a.steer < -0.4 && a.look > 0 && c.thr === 1 && !w.analog; })()`));
        await ev(`empty('hwy','rain',30); car('sedan',0,28,30); car('truck',3.75,60,24); car('suv',-3.75,-30,33); d.S.set=null; run(1.2,{brk:1,hard:true}); 1`); await shot(p, 'driving'); await spill(p, 'driving');
        await ev(`empty(); d.S.ev = { id: 'jam', onset: 1, haz: [], ids: [] }; 1`); ok('weather and road wait for a danger to end', await ev(`(() => { const l = d.S.look; return new Promise((r) => setTimeout(() => r(d.S.look === l && d.mode === 'run'), 300)); })()`)); await ev('d.S.ev = null; 1');
      }
      const crash = async (n, title, why, tip, sh) => { await ev(`draw(false); stage['${n}']()`); await told(p); const r = await p.evaluate(DEB); ok('crash: ' + n, title.test(r.h) && why.test(r.why) && tip.test(r.tip), [r.h, r.sub, r.why, r.tip, r.state].join(' | ')); await spill(p, n); if (sh) await shot(p, 'crash-' + n); };
      if (wants('crash')) {
        if (!(await ev('!!d.trip'))) await p.click('#go');
        await crash('rear', /被后车追尾/, /刹得太急.*太近/, /后视镜.*早刹/, 1); await crash('rearcalm', /被后车追尾/, /不怪你/, /让它先走/); await crash('cutin', /被后车追尾/, /并到它前面/, /转头/); await crash('lane', /变道撞上/, /左.*盲区.*没有转头/, /变道三步/, 1); await crash('lanelook', /变道撞上/, /右.*转头看过/, /变道三步/); await crash('edge', /护栏/, /方向/, /要轻/, 1); await crash('follow', /撞上前车/, /刹车/, /3 秒/); await crash('pushed', /货车相撞/, /靠了过来/, /并排/); await crash('oncoming', /对向/, /左边的对向/, /超车/); await crash('pothole', /大坑/, /坑很深/, /减速/);
      }
      if (wants('event')) {
        if (!(await ev('!!d.trip'))) await p.click('#go');
        const danger = async (id, act, o, test, sh) => { const k = await ev(`draw(false); danger('${id}', ${act}, ${JSON.stringify(o)})`); await told(p); const r = await p.evaluate(DEB); ok('danger: ' + id, k > 0 && test(r), [`try ${k}`, r.h, r.name, r.react, r.list.join(' / '), r.why, r.state].join(' | ')); await spill(p, id); if (sh) await shot(p, 'danger-' + id); };
        const late = '(S, t) => ({ thr: t < 0.8 ? 0.6 : 0, brk: t > 1.9 ? 0.6 : 0, analog: true })';
        await danger('lead_brake', '(S, t) => ({ thr: t < 0.6 ? 0.5 : 0, brk: t > 1.6 ? 0.7 : 0, analog: true })', { head: 1.1 }, (r) => r.list[0].includes('危险出现') && r.list.at(-1).includes('相撞') && /1\.\d/.test(r.react), 1);
        await danger('runner', late, { v: 33, kind: 'person' }, (r) => /行人/.test(r.h) && r.list.some((l) => l.includes('最晚时机')), 1); await danger('debris', '() => ({ thr: 0.4, analog: true })', { v: 32, kind: 'tyre' }, (r) => /异物/.test(r.h) && /没有操作/.test(r.react) && /没有刹车/.test(r.why)); await danger('rush', '() => ({ brk: 0.5, analog: true })', { v: 27, tries: 25 }, (r) => /后/.test(r.h) && !r.react && !r.list.some((l) => l.includes('最晚')), 1);
        ok('avoided from behind: no reaction time, warns against braking', await ev(`(() => { for (let k = 0; k < 25; k++) { d.startTrip('rush'); run(100, (S) => ({ thr: S.ego.v < 27 ? 0.6 : 0, analog: true }), (S) => S.ev && S.ev.onset !== null); if (!d.S.ev) continue; run(17, (S) => ({ thr: S.ego.v < 27 ? 0.5 : 0, analog: true }), (S) => !S.ev || S.hit); if (d.S.hit) continue; const t = document.getElementById('toast').textContent; return !t.includes('反应') && t.includes('后车'); } return false; })()`), await p.textContent('#toast'));
      }
      if (wants('trip')) { // a long drive by somebody careless: roads and weather change, every crash gets its explanation
        const r = await ev(`(() => { draw(false); d.setOpt('look', 'any'); d.setOpt('env', 'any'); d.startTrip(); const roads = new Set([d.S.env]), looks = new Set(), told = new Map(); let still = 0, early = 0, cut = 0, blank = 0, last = d.S.look, first = true;
          for (let k = 0; k < 60 * 60 * ${process.env.MIN || 15}; k++) { const f = M.leader(d.S), e = d.S.ego, E = d.S.ev, seen = E && E.onset !== null ? d.S.t - E.onset : 0, V = M.ENVS[d.S.env].limit / 3.6, mood = Math.floor(d.S.t / 40) % 3; let i = { thr: e.v < V ? 0.6 : 0, brk: 0, steer: Math.max(-1, Math.min(1, (M.laneOf(d.S, e.x) - e.x) * 0.25 - e.psi * e.v * 0.25)), analog: true };
            if (f && f.gap < e.v * 1.2 + 3 + Math.max(0, f.rel) * 2.5) i = { ...i, thr: 0, brk: f.gap < e.v * 0.7 + 2 + Math.max(0, f.rel) * 1.8 ? 0.5 : 0.05 }; if (seen) i = { ...i, thr: 0, brk: mood === 0 ? (seen > 1.6 ? 1 : 0) : mood === 1 ? (seen > 0.9 ? 0.5 : 0) : 0, steer: mood === 2 && seen > 0.8 && seen < 1.6 ? -0.8 : i.steer };
            if (Math.floor(d.S.t * 60) % 2400 < 45 && !seen) i.steer = d.S.t % 80 < 40 ? -0.6 : 0.6; const before = d.S, ev0 = !!d.S.ev; d.advance(1 / 60, i); if (d.S.ev && !ev0 && d.S.t < 6) early++; d.journey(1 / 60); if (d.S !== before) { roads.add(d.S.env); if (ev0) cut++; } if (d.S.look !== last) { last = d.S.look; looks.add(last); } if (k % 10 === 0) d.hud(1 / 6); still = d.S.ego.v < 1 ? still + 1 : 0; if (still > 900) { still = 0; d.go(d.S.env, d.S.look); } // this driver does not think of going round a closed lane
           
            if (d.S.state === 'done' && d.mode === 'run') { d.crashed(); const q = (n) => document.getElementById(n).textContent, id = d.S.done.at(-1).id || '-'; if (!q('d-h') || !q('d-why') || !q('d-tip') || /undefined|NaN|null/.test(document.getElementById('debrief').textContent)) blank++; told.set(id + ' ' + q('d-h'), q('d-why') + ' > ' + [...document.getElementById('d-list').children].map((l) => l.textContent).join('/')); document.getElementById('next').click(); } }
          return { roads: [...roads], looks: [...looks], early, cut, blank, met: Object.keys(d.trip.used).length, crashes: d.trip.crashes, km: d.trip.dist / 1000, told: [...told] }; })()`);
        ok('long trip: road and weather change', r.roads.length > 1 && r.looks.length > 1, [r.roads, r.looks]); ok('nothing in the first 6 s, no danger cut short by a change of road', !r.early && !r.cut); ok('every crash explained', !r.blank, `${r.crashes} crashes, ${r.met} kinds met, ${r.km.toFixed(1)} km`); if (process.env.TELL) for (const [a, b] of r.told) console.log('      ', a, '|', b);
      }
      if (wants('end')) {
        if (!(await ev('!!d.trip'))) await p.click('#go'); await ev(`empty(); d.trip.dist += 5200; d.trip.time += 300; d.trip.used.jam = 1; d.trip.done.push({ id: 'jam', name: '前方突然堵死', how: 'avoid', react: 0.7, v0: 30, minGap: 8 }, { id: 'rush', name: '后方快车高速冲上来', how: 'avoid', rear: true, react: 1.2, v0: 28, minGap: 12, moved: true }); 1`);
        await ev(`stage.rear()`); await told(p); await p.click('#d-end'); ok('results', (await ev('d.mode')) === 'summary' && /\d/.test(await p.textContent('#s-med')) && /让开了/.test(await p.textContent('#s-rows'))); await spill(p, 'results'); await shot(p, 'summary'); await p.click('#home'); await p.click('#pickone'); await spill(p, 'list'); await shot(p, 'list'); await p.click('#l-back'); await p.click('#cr'); await spill(p, 'credits'); await p.click('#cr-back');
      }
      if (wants('left') && (await ev(`!document.getElementById('o-side').hidden`))) {
        await ev('draw(false); document.getElementById("home").click()'); await p.click('[data-set="side:L"]'); await p.click('#go'); await ev('empty()'); await p.keyboard.down('ArrowLeft'); await ev('run(.6, d.input())'); await p.keyboard.up('ArrowLeft'); ok('left-hand traffic: ← still goes left on screen', (await ev('d.S.ego.x')) > 0.05 && (await ev('d.world.side')) === 'L'); await p.keyboard.down('q'); await ev('d.input()'); ok('Q looks left on screen', (await ev('d.world.headTarget')) > 1); await p.keyboard.up('q');
        const pan = async (s) => ev(`(() => { d.setOpt('side', '${s}'); empty(); car('sedan', -3.75, 0, 30); d.snd.update(d.S, { on: true, sd: ${s === 'L' ? -1 : 1}, head: 0 }); return d.snd.heard[0]?.pan; })()`), R = await pan('R'), L = await pan('L'); ok('sound comes from the side where the car is', R < -0.5 && L > 0.5, [R, L]); await ev(`d.setOpt('side','L')`); await ev(`stage.lane()`); await told(p); const r = await p.evaluate(DEB); ok('words are swapped too', /右/.test(r.why) && !/左/.test(r.why), r.why); await ev(`empty(); car('sedan',0,30,28); car('suv',-3.75,-20,28); 1`); await shot(p, 'left-side'); await ev(`d.setOpt('side','R')`);
      }
      await p.context().close();
    }
    if (wants('phone')) {
      const p = await open({ ...devices['Pixel 7 landscape'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }), ev = (s) => p.evaluate(s); await spill(p, 'phone menu'); await shot(p, 'phone-menu'); await p.tap('#go'); await ev(`d.advance(.02)`); ok('phone: no pads overlap', !(await p.evaluate(CROSSING)).length, await p.evaluate(CROSSING)); await shot(p, 'phone-start');
      const c = await p.context().newCDPSession(p), at = (id) => ev(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), touch = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
      await ev(`empty(); d.S.set = null; 1`); const [sx, sy, sw, sh] = await at('t-steer'), [bx, by, bw, bh] = await at('t-brk'), S1 = [sx + sw * 0.8, sy + sh / 2], B1 = [bx + bw / 2, by + bh * 0.7];
      await touch('touchStart', [S1]); await touch('touchStart', [S1, B1]); await p.waitForTimeout(60); const a = await ev('d.input(.2)'); await touch('touchMove', [S1, [B1[0], B1[1] - 75]]); const h = await ev('d.input(.2)'); ok('two thumbs: steer and brake together', a.steer > 0.3 && a.brk > 0.2 && a.brk < 0.6 && a.analog, a); ok('sliding the finger brakes harder', h.brk > 0.95, h.brk);
      await ev(`car('sedan',0,40,28); car('truck',3.75,30,24); d.S.ego.x = 0; 1`); await shot(p, 'phone-driving'); await touch('touchEnd', []); await ev('d.input(1)'); ok('let go', await ev(`(() => { const i = d.input(1); return i.brk === 0 && Math.abs(i.steer) < 0.01; })()`));
      await p.waitForTimeout(400); for (const t of ['touchStart', 'touchEnd', 'touchStart']) await touch(t, t === 'touchEnd' ? [] : [B1]); ok('two taps on the brake: emergency stop', await ev('d.input().hard')); await touch('touchEnd', []); const l = await at('t-ll'); await touch('touchStart', [[l[0] + 20, l[1] + 20]]); await ev('d.input()'); ok('看左', (await ev('d.world.headTarget')) < -1); await touch('touchEnd', []);
      await ev(`draw(false); if (!d.trip) d.startTrip(); stage.lane()`); await told(p); await spill(p, 'phone debrief'); await shot(p, 'phone-crash'); const k = await ev(`danger('runner', (S, t) => ({ brk: t > 1.9 ? 0.6 : 0, analog: true }), { v: 33 })`); await told(p); ok('phone: danger explained', k > 0); await spill(p, 'phone danger'); await shot(p, 'phone-danger'); await p.tap('#d-end'); await spill(p, 'phone results'); await shot(p, 'phone-summary');
      await p.setViewportSize({ width: 390, height: 780 }); await p.tap('#home'); await spill(p, 'upright menu'); await shot(p, 'upright-menu'); await p.tap('#go'); ok('upright: no pads overlap', !(await p.evaluate(CROSSING)).length, await p.evaluate(CROSSING)); await ev(`empty(); car('sedan',0,30,28); 1`); await shot(p, 'upright-driving'); await ev(`stage.lane()`); await told(p); await spill(p, 'upright debrief'); await shot(p, 'upright-crash'); await p.context().close();
    }
  } catch (e) { ok('run', false, e.stack.slice(0, 600)); }
  ok('no errors in the console', !errs.length, errs.slice(0, 4)); await b.close(); server.close(); console.log(bad ? `${bad} failed` : 'all passed', '· screenshots in', out); process.exit(bad ? 1 : 0);
})();
