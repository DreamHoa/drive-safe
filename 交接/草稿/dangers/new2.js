  // ---- city
  {
    id: 'filter_moto', env: ['city'], rear: 1, name: '摩托车从两侧车缝穿过',
    tip: '后视镜里出现单个车灯，就当它马上要从旁边挤过来。稳住方向，走在车道中间；要变道或靠边，动之前再看一次镜子。',
    arm(S, E) {
      const e = S.ego; if (e.v < 5 || Math.abs(e.x) > 0.7 || S.actors.some((a) => a.kind === 'moto' && a.s < e.s + 40)) return false; const bus = S.actors.some((a) => a.role === 'parked' && a.kind === 'bus' && a.s > e.s - 60 && a.s < e.s + 170); E.rear = 1; E.m = []; let s = e.s - 95; const v = Math.max(e.v, 7);
      for (let i = 0, n = 3 + Math.floor(rnd(S) * 3); i < n; i++) { const k = bus || (i ? rnd(S) < 0.55 : rnd(S) < 0.5) ? -1 : 1, u = Math.min(v + range(S, 3.2, 6), 18); E.m.push(put(S, 'moto', k * 1.6, s, { role: 'rider', solid: true, script: 1, fx: 'ride', keep: k, lo: k < 0 ? -1.78 : 1.42, hi: k < 0 ? -1.46 : 1.58, u, v0: u, lamp: 1 }).id); s -= range(S, 7, 15); }
    },
    tick(S, E, tt) {
      const l = E.m.map((i) => byID(S, i)).filter(Boolean); if (!l.length) return cancel(S); if (E.onset === null) { if (gapBehind(S, l[0]) < 24) { live(S, E, ...l); E.t1 = tt; } else if (tt > 20) cancel(S); return; }
      if (l.some((a) => a.s < S.ego.s + 4) && tt - E.t1 < 12) E.calm = 0; // the last of them may still be coming
      if (!E.a && tt - E.t1 > 0.6) { const f = follow(S, 4, 1.2); E.a = 0; if (f && rnd(S) < 0.5) { E.a = scripted(f.a).id; f.a.force = -2.4; later(S, f.a, [2.4, free]); } } // slowing traffic makes moving over tempting
    },
  },
  {
    id: 'amber_stop', sit: 1, env: ['city'], follow: 1, name: '绿灯变黄，前车突然停下',
    tip: '绿灯已经亮了很久或者开始闪，就松开油门，把脚放在刹车上。别指望前车会冲过去，它一停你也得停得下来。',
    arm(S, E) {
      const f = follow(S, 3.6, 1); if (!f || f.a.x < -4) return false; const hs = Math.ceil((f.a.s + 60) / CROSS) * CROSS, D = hs - 14.1 - f.a.s - f.a.l / 2; if (D > 135 || D < f.a.u * 4.4 || S.actors.some((a) => a.kind === 'signal' && a.s >= hs)) return false;
      E.a = scripted(f.a).id; E.fake = rnd(S) < 0.2; E.k = range(S, 3.9, 5.6) * Math.min(1, S.mu + 0.12); E.lag = range(S, 0.3, 0.6); E.g = put(S, 'signal', 0, hs, { fx: 'signal', st: 0, blink: 0, t0: Infinity, dur: 10, lines: [[0, 1], [-3.3, 1], [-6.6, -1], [-9.9, -1]].map((at) => ({ at })) }).id;
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), g = byID(S, E.g); if (!a || !g) return cancel(S); const D = g.s - 14.1 - a.s - a.l / 2 - 1.1, need = (a.u * a.u) / (2 * Math.max(D, 0.3)), off = () => { g.t0 = -1e9; g.fx = undefined; g.st = g.blink = 0; };
      if (E.onset === null) {
        if (Math.abs(a.x - S.ego.x) > 1.9) { off(); return cancel(S); } if (E.fake && need > E.k * 0.6) { off(); return cancel(S); } g.blink = need > E.k * 0.52 && !E.fake ? 1 : 0; if (a.u < 6) { off(); return cancel(S); }
        if (need < E.k) return; g.t0 = S.t; E.t1 = tt; live(S, E, a); return;
      }
      if (tt - E.t1 < E.lag) return; if (a.script) { a.force = -need * 1.02; if (a.u < 0.4) { a.force = undefined; a.script = 0; } } if (g.st === 1) E.calm = Math.min(E.calm, 0.5);
    },
  },
  {
    id: 'bus_pull', sit: 1, env: ['city'], name: '公交或载客车突然靠边、离站',
    tip: '路边有人招手，前面的出租车、小巴随时会一脚刹停靠边。公交车打左灯就是要出站，先减速让它，别从旁边抢。',
    arm(S, E) {
      const e = S.ego; if (e.v < 6 || Math.abs(e.x) > 0.8) return false; E.fake = rnd(S) < 0.22; const R = room(S, E), f = follow(S, 4, 1.2);
      if (f && (rnd(S) < 0.6 || ['taxi', 'mpv', 'bus'].includes(f.a.kind))) { // someone waving at the kerb
        const c = scripted(f.a), s = Math.max(c.s + c.u * 5.5, e.s + 85); if (Math.abs(s - Math.round(s / CROSS) * CROSS) < 32) { c.script = 0; return false; }
        E.c = c.id; c.force = 0; E.p = put(S, 'person', 4.35, s + 1.5, { h: -Math.PI / 2, wave: 1, l: 0.45, w: 0.5 }).id; E.k = range(S, 3.4, 5) * Math.min(1, S.mu + 0.15); E.dive = 1; later(S, c, [25, free]); return;
      }
      const b = S.actors.find((a) => a.role === 'parked' && a.kind === 'bus' && gapTo(S, a) > R + e.v * 2 && gapTo(S, a) < R + e.v * 2 + 70); if (!b) return false; if (f && f.gap > gapTo(S, b) - 5) return false;
      S.actors = S.actors.filter((a) => !(a.role === 'parked' && a.s > b.s && a.s < b.s + 24)); E.c = b.id; b.ind = 0;
    },
    tick(S, E, tt) {
      const c = byID(S, E.c), e = S.ego; if (!c) return cancel(S); if (E.onset !== null) return;
      if (E.dive) {
        const p = byID(S, E.p); if (!p || Math.abs(c.x - e.x) > 2) { later(S, c, [0, free]); return cancel(S); } const D = p.s - 1 - c.s, need = (c.u * c.u) / (2 * Math.max(D, 0.5)); if (need < E.k) return; if (E.fake || slack(S, c) < 0.9) { later(S, c, [0, free]); return cancel(S); }
        const tight = S.actors.some((a) => a.role === 'parked' && Math.abs(a.s - p.s) < 11), to = tight ? 1.0 : c.kind === 'bus' ? 2.7 : 2.95; c.force = -need; c.ind = rnd(S) < 0.5 ? 1 : 0; shift(c, to, 2.3); c.fx = 'kerb'; c.goT = S.t + c.u / need + range(S, 3.5, 5); c.todo = undefined; live(S, E, c); return;
      }
      const g = gapTo(S, c), R = room(S, E, 0.9); if (g < R + e.v * 1.7) c.ind = -1; if (g > R) return; if (E.fake || Math.abs(e.x) > 1.5) { return cancel(S); }
      Object.assign(c, { role: 'traffic', v0: 11, T: 1.3, u: 0.6, big: true, force: 1.15, script: 1, think: 5 }); shift(c, 0, 3.6); later(S, c, [5.5, free]); live(S, E, c);
    },
  },
  {
    id: 'bike_side', sit: 1, env: ['city'], name: '刚超过的自行车又从右侧上来',
    tip: '刚超过的自行车并没有消失。前面一慢下来，它就会从右边追上来；减速、靠右之前先看右后视镜，再转头确认一眼。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 7 || Math.abs(e.x) > 0.8 || !f || f.a.role !== 'traffic' || f.head > 6 || f.a.lat) return false; const old = S.actors.find((a) => ['scooter', 'bicycle'].includes(a.kind) && !a.script && a.x > 1.2 && a.s > e.s - 12 && a.s < e.s + 60);
      if (old) E.b = old.id; else { if (S.actors.some((a) => a.x > 1 && a.x < 2.2 && a.s > e.s && a.s < e.s + 170 && a.role === 'rider')) return false; E.b = put(S, 'bicycle', 1.55, e.s + 85, { role: 'rider', solid: true, u: 5 }).id; } const b = byID(S, E.b); b.script = 1; b.fx = 'ride'; b.v0 = range(S, 5.2, 6.4); b.keep = 1; b.lo = 1.46; b.hi = 1.66; E.fake = rnd(S) < 0.2; E.at = range(S, 3, 9);
    },
    tick(S, E, tt) {
      const b = byID(S, E.b), e = S.ego; if (!b) return cancel(S); const back = e.s - b.s;
      if (E.onset === null) {
        if (Math.abs(e.x) > 1.6 || back > 26 || tt > 34) return cancel(S); if (back < E.at) return; if (E.fake) return cancel(S); const f = follow(S, 6, 1.1); if (!f) return; const c = scripted(f.a); E.c = c.id; c.ind = -1; c.force = -S.mu * G * range(S, 0.3, 0.42);
        const k = c.u / -c.force; later(S, c, [k * 0.8, { force: -1.5 }, [-0.45, 1.6]], [k + 5, { force: 1.2, ind: 0 }, [0, 2]], [k + 7.5, free]); E.t1 = tt; live(S, E, c, b); return;
      }
      if (back > -4 && back < 25 && tt - E.t1 < 10) E.calm = Math.min(E.calm, 0.3); // not over until the bicycle has gone by
    },
  },
  {
    id: 'ambulance', env: ['city', 'hwy'], rear: 1, name: '救护车从后方赶来',
    tip: '听到警笛先看镜子，弄清它在哪条车道，再打灯让开。让之前看清旁边，不要急刹；别的车也会同时乱让，留意它们挤过来。',
    arm(S, E) {
      const e = S.ego, hw = S.env === 'hwy', ls = ENVS[S.env].lanes, y = laneOf(S, e.x); if (e.v < (hw ? 15 : 7) || Math.abs(e.x - y) > 0.8 || S.actors.some((a) => a.kind === 'ambulance')) return false; const i = ls.indexOf(y), o = [ls[i - 1], ls[i + 1]].filter((q) => q !== undefined); E.rear = 1; E.mode = rnd(S) < 0.6 ? 1 : 2; const x = E.mode === 1 ? y : pick(S, o), u = Math.max(hw ? 33 : 17, Math.min(e.v + 8.5, hw ? 40 : 23)) * (S.mu < 0.7 ? 0.9 : 1), back = hw ? 230 : 150;
      drop(S, x, -back - 30, -6); E.a = add(S, { kind: 'ambulance', x, lane: x, s: e.s - back, u, v0: u, T: 0.75, role: 'traffic', script: 1, think: 9, siren: true, rt: 0.6 }).id; E.fake = E.mode === 2 && rnd(S) < 0.35;
    },
    tick(S, E, tt) {
      const a = byID(S, E.a), e = S.ego; if (!a) return cancel(S); const g = gapBehind(S, a);
      if (!(tt < (E.nx || 0))) { E.nx = tt + 0.4; for (const b of S.actors) { if (!plain(b) || b.id === E.a || b.id === E.b || Math.abs(b.x - a.x) > 1.5 || b.s < a.s || b.s - a.s > 90 || b.plan !== undefined) continue; const q = freeSide(S, b, 5, 4); if (q !== undefined) { b.plan = q; b.planT = S.t + range(S, 0.5, 1.4); b.ind = Math.sign(q - b.x); } } } // the others make way
      if (E.onset === null) { if (g < Math.max(45, (a.u - e.v) * 6)) { live(S, E, a); E.t1 = tt; } else if (tt > 25) cancel(S); return; } const k = tt - E.t1;
      if (E.mode === 2 && !E.fake && !E.b && k > 0.8 && k < 7 && Math.abs(laneOf(S, e.x) - a.x) > 2) { const x = laneOf(S, e.x), b = S.actors.find((q) => plain(q) && !q.big && q.id !== E.a && Math.abs(q.x - a.x) < 1 && gapTo(S, q) > berth(S, q) && gapTo(S, q) < berth(S, q) + 26); if (b && laneFree(S, b, x, 6, 0) || b && gapTo(S, b) > berth(S, b)) { E.b = scripted(b).id; b.ind = Math.sign(x - b.x); b.force = -1; later(S, b, [0.8, { force: -1.5 }, [x, 1.7]], [2.8, free]); E.haz.push(b.id); } } // someone dodges into the player's lane
      const mineNow = Math.abs(e.x - a.x) < 1.95 && g > 0; a.horn = mineNow && g < 12 && k % 3 < 1; if (mineNow && g < 16) E.w = (E.w || 0) + 1; if (E.w > 260 && !a.lat && mineNow) { const q = freeSide(S, a, 4, 3); if (q !== undefined) { shift(a, q, 1.8); E.w = 0; } } // no way through: it goes round
      if (g > 0 && k < 14) E.calm = Math.min(E.calm, 0.5);
    },
  },
  // ---- country
  {
    id: 'curve_line', env: ['rural'], name: '弯道上对向车压线过来',
    tip: '进弯之前就把速度降下来，靠自己这边走，不要贴着中线。对方压过来时先减速，再往右让半个车身，方向要稳。',
    arm(S, E) {
      const e = S.ego; if (e.v < 8) return false; const u = range(S, 17, 21), D = 390, sm = e.s + (D * e.v) / (e.v + u); if (Math.abs(curve(sm)) < 0.45 || S.actors.some((a) => a.x < -2 && a.role !== 'works' && a.s > e.s + D - 40 && a.s < e.s + D + 60)) return false;
      S.hold = { x: -3.5 }; E.a = add(S, { kind: pick(S, ['sedan', 'suv', 'hatch', 'mpv']), x: -3.5, lane: -3.5, s: e.s + D, u, h: Math.PI, role: 'crosser' }).id; E.fake = rnd(S) < 0.22; E.to = range(S, -1.35, -0.85); E.back = rnd(S) < 0.4; E.T = range(S, 4.1, 5.2);
    },
    tick(S, E) {
      const c = byID(S, E.a), e = S.ego; if (!c) return cancel(S); const g = gapTo(S, c), T = g / (e.v + c.u); if (E.onset === null && T < E.T + 2 && !E.w) { E.w = 1; c.wob = 0.28; } if (E.onset === null) { if (T > E.T) return; c.wob = 0; if (E.fake) { Object.assign(c, { role: 'traffic', v0: c.u, T: 1.4 }); return cancel(S); } shift(c, E.to, 1.8); live(S, E, c); return; }
      if (!E.done && !c.lat && (g < -c.l || (E.back && T < 1.1))) { E.done = 1; shift(c, -3.4, 1.1); later(S, c, [1.2, { role: 'traffic', v0: c.u, T: 1.4 }]); }
    },
  },
  {
    id: 'slow_farm', clear: 1, env: ['rural'], name: '前面有慢吞吞的农用车',
    tip: '路上有泥、有慢行标志，前面多半有拖拉机。它只有二十来公里的时速，看起来不远，其实接近得很快。先降到它的速度，等视线好、对向没车再超。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 150) || S.actors.some((a) => a.kind === 'tractor')) return false; drop(S, 0, 145); S.hold = { x: 0 }; const u = range(S, 4.2, 6);
      E.a = add(S, { kind: 'tractor', x: 0.15, lane: 0, s: e.s + 245, u, v0: u, T: 1.6, big: true, role: 'traffic', script: 1, think: 9, fx: 'aside', ax: 4.75 }).id; put(S, 'mud', 0.2, e.s + 205, {}); put(S, 'sign', 4.7, e.s + 170, { sign: 'farm' });
    },
    tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null) { const cl = Math.max(0, S.ego.v - a.u); if (gapTo(S, a) < Math.max(cl * 3.4 + (cl * cl) / 14 + 8, 30) * (E.vary ??= range(S, 0.95, 1.3))) { if (cl > 2.5) live(S, E, a); else if (gapTo(S, a) < 25) cancel(S); } else if (tt > 45) { a.fx = undefined; a.ax = 0; cancel(S); } } },
  },
  {
    id: 'pothole_rural', clear: 1, env: ['rural'], name: '乡村路上的坑洼和塌陷',
    tip: '路面颜色突然变深、变花，或者别人都在绕着走，就先减速。看清对面没车再借道绕过去，对面有车就慢慢从坑边压过去。',
    arm(S, E) { const s = S.ego.s + 215, k = pick(S, [1, -1]); if (holes(S, E, s, [[0.5 * k, 0, 1.25, 1.9], [-0.55 * k, 5.5, 0.95, 1.3], [0.75 * k, 10.5, 1.15, 1.6], [-0.9 * k, 14, 0.6, 0.8]], 12.5, 60) === false) return false; put(S, 'patch', 0.1, s + 7, { l: 22 }); if (rnd(S) < 0.5) put(S, 'sign', 4.7, s - 55, { sign: 'bump' }); },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null && gapTo(S, a) < Math.min(room(S, E, 1.05), 100 * near[S.look])) { if (mine(S, a, 2.3)) live(S, E, a, ...S.actors.filter((b) => b.kind === 'pothole' && b.s > a.s && b.s < a.s + 16 && b.w > 0.7)); else cancel(S); } },
  },
  {
    id: 'narrow', clear: 1, env: ['rural'], name: '路变窄，对面正好来车',
    tip: '前面被大车占住半边、对面又有车来，就在宽的地方停下让它先过。别抢着同时挤过去，也不要停得太近，留出绕行的角度。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 9 || (f && f.gap < 120)) return false; drop(S, 0, 115); S.hold = { all: 1 }; E.far = rnd(S) < 0.35; const s = e.s + 235, tp = 235 / e.v; S.actors = S.actors.filter((a) => !(a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + 235));
      const kind = pick(S, ['truck', 'flatbed']); E.b = add(S, { kind, x: E.far ? -4.35 : 0.95, lane: 99, s, h: E.far ? Math.PI : 0, hazard: true, role: 'static' }).id; put(S, 'sign', E.far ? 4.7 : 2.6, s - (E.far ? 60 : 34), { sign: 'narrow' }); if (!E.far) S.actors.at(-1).tri = 1;
      const u = range(S, 14, 18); E.a = add(S, { kind: pick(S, CARS), x: -3.5, lane: -3.5, s: s + (E.far ? 30 : 5) + u * tp * (E.far ? 0.62 : 1), u, v0: u, h: Math.PI, role: 'traffic', T: 1.3, script: 1, think: 9 }).id;
      if (E.far) byID(S, E.a).blind = E.b;
    },
    tick(S, E, tt) {
      const c = byID(S, E.a), b = byID(S, E.b), e = S.ego; if (!c || !b) return cancel(S); const g = gapTo(S, b), d = c.s - b.s;
      if (!E.far) { // the player's side is blocked: the other car has the right of way
        if (d > 12 && g > 5) c.v0 = clamp(d / Math.max(g / Math.max(e.v, 4) + 0.3, 1), 12, 19); if (E.onset === null) { if (g < room(S, E, 1.15)) { if (mine(S, b, 2.6)) live(S, E, b, c); else cancel(S); } return; }
        if (d > -8 && S.t - E.onset < 10.5) E.calm = Math.min(E.calm, 0.4); return;
      }
      if (E.onset === null) { c.v0 = d > 34 ? clamp((d - 26) / Math.max((g - 88) / Math.max(e.v, 4), 0.8), 10, 19) : 13; if (d > 30) return; if (c.s - e.s < 62 + e.v * 2.4 || g < 25) { c.force = -5; later(S, c, [9, { ...free, blind: undefined }]); return cancel(S); } shift(c, -1.15, 1.6); c.force = 1.2; live(S, E, c, b); return; } // it comes round the lorry on the player's side
      if (c.u > 17) c.force = 0; if (d < -8 && !E.back) { E.back = 1; shift(c, -3.5, 1.3); c.force = 0; later(S, c, [1.5, { ...free, blind: undefined }]); }
    },
  },
  {
    id: 'unlit', clear: 1, env: ['rural'], looks: ['night'], name: '夜里没开灯的摩托车或行人',
    tip: '夜里会车时灯光刺眼，对方灯前闪过的黑影可能是人或没开灯的车。会车前就减速，近光只照得到几十米，车速要和它配得上。',
    arm(S, E) {
      const e = S.ego, f = leader(S); if (e.v < 8 || (f && f.gap < 130)) return false; drop(S, 0, 125); S.hold = { x: 0 }; const p = rnd(S) < 0.5, u = p ? 1.3 : range(S, 6, 8);
      E.a = put(S, p ? 'person' : 'moto', p ? 1.05 : 0.75, e.s + (p ? 225 : 175), { role: 'crosser', solid: true, u, dark: true, lamp: 0, fx: 'aside', ax: p ? 3.4 : 2.3, rt: 0.8 }).id;
      if (!S.actors.some((a) => a.role === 'traffic' && dirOf(a) < 0 && a.s > e.s + 330 && a.s < e.s + 430)) add(S, { kind: pick(S, CARS), x: -3.5, lane: -3.5, s: e.s + 400, u: 16, v0: 16, T: 1.4, h: Math.PI, role: 'traffic', think: 9 }); // its headlights show the silhouette
    },
    tick(S, E, tt) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null) { if (gapTo(S, a) < 66 * (E.vary ??= range(S, 0.95, 1.25))) { if (mine(S, a, 2.4)) live(S, E, a); else cancel(S); } else if (tt > 45) cancel(S); } },
  },
  {
    id: 'water_rock', clear: 1, env: ['rural', 'hwy'], name: '积水或落石挡在路上',
    tip: '路面发亮、映出天空，就是积水。提前松油门，握直方向慢慢过，水里不要刹车打方向。看到落石标志就降速，石头后面可能还有。',
    arm(S, E) {
      const e = S.ego, f = leader(S), x = laneOf(S, e.x), hw = S.env === 'hwy', wet = S.look === 'rain' ? rnd(S) < 0.75 : S.look === 'overcast' ? rnd(S) < 0.4 : false; if (e.v < 9 || (hw && !wet) || (f && f.gap < (wet ? 60 : 125))) return false; const s = e.s + 250, sx = hw ? 9.7 : 4.7; if (S.actors.some((a) => ['water', 'rock'].includes(a.kind) && a.s > e.s)) return false; E.wet = wet;
      if (wet) { E.a = put(S, 'water', x + 0.2, s, { l: range(S, 14, 22), fx: 'water' }).id; put(S, 'sign', sx, s - 75, { sign: 'water' }); return; }
      drop(S, x, 125); S.hold = { x }; const k = range(S, -0.5, 0.6); E.a = put(S, 'rock', x + k, s, { solid: true, role: 'debris', size: 1 }).id; put(S, 'rock', x + k + 1.35, s + 2.2, { solid: true, role: 'debris', size: 0.6, l: 0.55, w: 0.55 }); put(S, 'rubble', x + 1.5, s + 1, {}); put(S, 'sign', sx, s - 80, { sign: 'rocks' });
    },
    tick(S, E) { const a = byID(S, E.a); if (!a) return cancel(S); if (E.onset === null && gapTo(S, a) < Math.min(room(S, E, 1.1), (E.wet ? 130 : 115) * near[S.look])) { if (mine(S, a, 2.5)) live(S, E, a); else cancel(S); } },
  },
];

// Holes in the lane the player is in. list: [metres right of the lane centre, metres further on, width, length]
function holes(S, E, s, list, max, clear = 26) {
  const e = S.ego, f = leader(S), x = laneOf(S, e.x); if (e.v < 7 || Math.abs(e.x - x) > 0.8 || (f && f.gap < clear) || S.actors.some((a) => a.kind === 'pothole' && a.s > e.s)) return false;
  list.forEach(([dx, ds, w, l], i) => { const a = put(S, 'pothole', x + dx, s + ds, { w, l, max, fx: 'hole', wet: S.look === 'rain' }); if (!i) E.a = a.id; });
}
