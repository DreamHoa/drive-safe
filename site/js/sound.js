// Everything you hear, synthesised with Web Audio: the player's engine, road, wind, rain and tyres,
// and the vehicles nearby, each heard from where it is (left or right, near or far, coming or going).
const SPEED = 343; // of sound, m/s
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LOUD = 0.8;
const SILENT = new Set(['person', 'child', 'dog', 'cow', 'ball', 'box', 'tyre', 'plank', 'door', 'bicycle', 'waver']), STILL = new Set(['parked', 'prop', 'works', 'debris', 'static', 'walker']);

export class Sound {
  constructor() { this.on = true; this.honks = new Map(); this.heard = []; }

  // ---- set up on the first tap or key press; ctx can be passed in for tests
  start(ctx) {
    if (this.c) { this.c.resume?.(); return; }
    try {
      const c = (this.c = ctx || new (window.AudioContext || window.webkitAudioContext)());
      this.master = c.createGain(); this.master.gain.value = this.on ? LOUD : 0;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = 0.004; lim.release.value = 0.2; this.master.connect(lim).connect(c.destination);
      this.noise = this.makeNoise(7); this.drops = this.makeDrops(5);
      // the player's car
      this.road = this.bed(this.noise, 'lowpass', 220, 0.3, 0.9); this.hum = this.bed(this.noise, 'bandpass', 520, 0.6, 1.13); this.wind = this.bed(this.noise, 'bandpass', 800, 0.4, 0.83);
      this.spray = this.bed(this.noise, 'highpass', 1700, 0.2, 1.07); this.rain = this.bed(this.drops, 'highpass', 500, 0.2, 1); this.hiss = this.bed(this.noise, 'highpass', 3200, 0.2, 0.95);
      this.squeal = this.bed(this.noise, 'bandpass', 1020, 16, 1.21); this.squeal2 = this.bed(this.noise, 'bandpass', 1560, 20, 0.77); this.slide = this.bed(this.noise, 'bandpass', 640, 0.9, 1.3);
      this.grind = this.bed(this.noise, 'bandpass', 2300, 1.4, 0.7, true); this.grind2 = this.bed(this.noise, 'bandpass', 700, 5, 0.6, true);
      // ABS: the pump and wheels chatter about 14 times a second
      this.abs = this.bed(this.noise, 'lowpass', 190, 2, 0.5); const lfo = c.createOscillator(), depth = c.createGain(), gate = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 14; depth.gain.value = 0.5; gate.gain.value = 0.5; lfo.connect(depth).connect(gate.gain); lfo.start(); this.abs.g.disconnect(); this.abs.g.connect(gate).connect(this.master);
      this.engine = this.makeEngine();
      this.cars = Array.from({ length: 6 }, (_, i) => this.makeCar(i)); this.horns = Array.from({ length: 3 }, () => this.makeHorn()); this.own = this.makeHorn();
    } catch (e) { console.warn('no sound', e); this.c = null; }
  }
  makeNoise(sec) { // the ends are blended so the loop has no click
    const c = this.c, n = Math.floor(c.sampleRate * sec), k = Math.floor(c.sampleRate * 0.25), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), raw = new Float32Array(n + k);
    for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
    for (let i = 0; i < n; i++) { const f = i < k ? i / k : 1; d[i] = raw[i] * Math.sqrt(f) + (i < k ? raw[n + i] * Math.sqrt(1 - f) : 0); } return b;
  }
  makeDrops(sec) { // single raindrops on the roof and glass
    const c = this.c, r = c.sampleRate, n = r * sec, b = c.createBuffer(1, n, r), d = b.getChannelData(0);
    for (let i = 0; i < sec * 170; i++) { const at = Math.floor(Math.random() * n), len = Math.floor(r * (0.004 + Math.random() * 0.012)), a = 0.15 + Math.random() ** 4 * 0.85, w = (900 + Math.random() * 3200) * 6.283 / r; for (let j = 0; j < len; j++) d[(at + j) % n] += a * Math.sin(j * w) * Math.exp((-5 * j) / len); } return b;
  }
  bed(buf, type, f, q, rate, side) { // endless filtered noise
    const c = this.c, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(), p = side ? c.createStereoPanner() : null; s.buffer = buf; s.loop = true; s.playbackRate.value = rate; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0;
    s.connect(l).connect(g); if (p) g.connect(p).connect(this.master); else g.connect(this.master); s.start(0, Math.random() * buf.duration); return { s, l, g, p };
  }
  makeEngine() { // four cylinders: two firings per turn of the crank, plus their overtones
    const c = this.c, o = c.createOscillator(), h = [0, 0.1, 1, 0.12, 0.62, 0.08, 0.4, 0.05, 0.24, 0.04, 0.13, 0.03, 0.08], l = c.createBiquadFilter(), g = c.createGain();
    o.setPeriodicWave(c.createPeriodicWave(new Float32Array(h.length), Float32Array.from(h))); l.type = 'lowpass'; l.frequency.value = 300; l.Q.value = 0.7; g.gain.value = 0; o.connect(l).connect(g).connect(this.master); o.start();
    const air = this.bed(this.noise, 'bandpass', 300, 1.2, 1); return { o, l, g, air, load: 0 };
  }
  makeCar(i) { // somebody else's car: tyre roar and engine through one stereo position
    const c = this.c, s = c.createBufferSource(), nl = c.createBiquadFilter(), ng = c.createGain(), o = c.createOscillator(), og = c.createGain(), l = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.noise; s.loop = true; nl.type = 'bandpass'; nl.frequency.value = 520; nl.Q.value = 0.5; ng.gain.value = 1; o.type = 'sawtooth'; og.gain.value = 0.1; l.type = 'lowpass'; l.frequency.value = 900; g.gain.value = 0;
    s.connect(nl).connect(ng).connect(l); o.connect(og).connect(l); l.connect(g).connect(p).connect(this.master); s.start(0, i * 1.1); o.start(); return { s, nl, ng, o, og, l, g, p, id: null };
  }
  makeHorn() { // two notes together; also used for a siren
    const c = this.c, a = c.createOscillator(), b = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); a.type = b.type = 'sawtooth'; l.type = 'bandpass'; l.frequency.value = 1100; l.Q.value = 0.5; g.gain.value = 0;
    a.connect(l); b.connect(l); l.connect(g).connect(p).connect(this.master); a.start(); b.start(); return { a, b, l, g, p, id: null };
  }
  set(on) { this.on = on; if (this.c) this.master.gain.setTargetAtTime(on ? LOUD : 0, this.c.currentTime, 0.05); }
  honk(id, secs, S) { if (!(this.honks.get(id) > S.t)) this.honks.set(id, S.t + secs); } // another driver complains

  // ---- every frame. o: on, sd (-1 when driving on the left: the picture is mirrored), head (where the eyes point), horn
  update(S, o) {
    if (!this.c) return; const t = this.c.currentTime, e = S.ego, on = !!o.on, v = on ? e.v : 0, k = v / 33.3, to = (p, x, tau = 0.06) => p.setTargetAtTime(x, t, tau), wet = clamp(o.wet ?? (S.look === 'rain' ? 1 : 0), 0, 1), crash = !!S.hit;
    // engine: louder and brighter under load, a dip while the gear changes
    const E = this.engine, load = clamp(e.th || (S.set !== null && e.p < 0.01 ? 0.22 + Math.max(0, e.a) * 0.2 : 0), 0, 1) * (e.shift > 0 ? 0.3 : 1), run = on && !crash; E.load += (load - E.load) * 0.35; const r = clamp(e.rpm / 6000, 0.13, 1.05), L = E.load;
    to(E.o.frequency, (e.rpm / 60) * (1 + Math.sin(t * 5.3) * 0.002 + Math.sin(t * 1.7) * 0.003), 0.03); to(E.l.frequency, 270 + 380 * r + 1500 * L * r, 0.05); to(E.g.gain, run ? 0.035 + 0.03 * r + 0.17 * L * (0.35 + 0.65 * r) : 0, 0.05); to(E.air.l.frequency, 180 + 900 * r); to(E.air.g.gain, run ? 0.12 * L * L * r : 0);
    // road and wind
    to(this.road.g.gain, 0.42 * Math.min(k, 1) ** 1.1 + 0.05 * k); to(this.road.l.frequency, 120 + 150 * k); to(this.hum.g.gain, 0.05 * k * k * (1 - wet * 0.4)); to(this.wind.g.gain, 0.055 * k ** 2.6); to(this.wind.l.frequency, 520 + 330 * k); to(this.spray.g.gain, 0.05 * wet * Math.min(1.3, k) ** 1.3 + (on && S.spray && S.t - S.spray < 0.15 ? 0.35 * Math.min(1, k) : 0)); to(this.rain.g.gain, on ? 0.3 * wet : 0, 0.3); to(this.hiss.g.gain, on ? 0.018 * wet : 0, 0.3);
    // tyres: squeal when sliding, a dull hiss instead on a wet road; chatter while ABS works
    const slip = v > 2 && !crash ? clamp(e.abs ? 0.18 : e.skid, 0, 1) : crash && v > 2 ? 0.7 : 0, sq = slip > 0.06 ? slip : 0, wob = 1 + 0.05 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37.7);
    to(this.squeal.g.gain, sq * 1.5 * (1 - wet * 0.88), 0.03); to(this.squeal.l.frequency, (860 + 260 * sq) * wob, 0.02); to(this.squeal2.g.gain, sq * sq * 0.9 * (1 - wet * 0.9), 0.03); to(this.squeal2.l.frequency, (1430 + 300 * sq) * wob, 0.02); to(this.slide.g.gain, sq * (0.1 + 0.16 * wet), 0.04); to(this.abs.g.gain, run && e.abs && v > 2 ? 0.85 : 0, 0.02);
    // scraping along the barrier or kerb, on the side where it is
    const sc = on && v > 1 ? S.scrape || 0 : 0, side = (e.x > 0 ? 1 : -1) * o.sd; to(this.grind.g.gain, sc * 0.2, 0.02); to(this.grind2.g.gain, sc * 0.5, 0.02); to(this.grind.p.pan, side * 0.75); to(this.grind2.p.pan, side * 0.75);
    this.others(S, o, on, t, to); this.tone(this.own, on && o.horn && !crash ? 0.22 : 0, 405, 510, 0, 1700, to);
  }
  // Where something is heard: pan follows the direction of the head, pitch follows the closing speed.
  place(S, a, o) {
    const e = S.ego, dx = (a.x - e.x) * o.sd, ds = a.s - e.s, gx = Math.max(0, Math.abs(dx) - (a.w || 1.8) / 2), gs = Math.max(0, Math.abs(ds) - (a.l || 4) / 2), d = Math.max(1.6, Math.hypot(gx, gs)), far = Math.max(1, Math.hypot(dx, ds)), n = ds / far, ang = Math.atan2(dx, ds) - e.psi * o.sd - (o.head || 0);
    const away = a.u * Math.cos(a.h) * n + a.u * Math.sin(a.h) * ((a.x - e.x) / far), rate = clamp((SPEED + e.v * (Math.cos(e.psi) * n + Math.sin(e.psi) * dx * o.sd / far)) / Math.max(80, SPEED + away), 0.7, 1.45);
    return { d, pan: clamp(Math.sin(ang), -1, 1) * 0.92, front: Math.cos(ang), rate, rel: Math.abs(e.v - a.u * Math.cos(a.h-e.psi)) };
  }
  others(S, o, on, t, to) {
    const list = []; if (on) for (const a of S.actors) {
      if (a.hidden || SILENT.has(a.kind) || STILL.has(a.role) || a.u < 0.8 || Math.abs(a.s - S.ego.s) > 120) continue; const q = this.place(S, a, o);
      // a car keeping pace is a faint presence; one that rushes past is not
      q.a = a; q.big = a.big || a.l > 6; q.g = Math.min(1, 2.6 / q.d) ** (a.rush ? 1.05 : 1.35) * (0.2 + 0.8 * Math.min(1, a.u / 32)) * (0.4 + 0.6 * Math.min(1, q.rel / 10)) * (q.big ? 1.6 : a.rush ? 1.5 : 1); list.push(q);
    }
    list.sort((p, q) => q.g - p.g); const near = list.slice(0, this.cars.length); this.heard = near.map((q) => ({ id: q.a.id, pan: q.pan, gain: q.g, rate: q.rate }));
    for (const c of this.cars) if (c.id !== null && !near.some((q) => q.a.id === c.id)) { c.id = null; to(c.g.gain, 0, 0.12); }
    for (const q of near) {
      let c = this.cars.find((k) => k.id === q.a.id); const fresh = !c; if (fresh) { c = this.cars.find((k) => k.id === null); c.id = q.a.id; } const u = q.a.u, tone = q.big ? 42 + u * 1.5 : q.a.kind === 'moto' || q.a.kind === 'tricycle' ? 74 + u * 6 : q.a.kind === 'scooter' ? 240 + u * 25 : 52 + u * 2.3 + (q.a.id % 7) * 3, tau = fresh ? 0.01 : 0.05;
      to(c.o.frequency, tone * q.rate, tau); to(c.s.playbackRate, (0.75 + u / 70) * q.rate, tau); to(c.nl.frequency, (q.big ? 330 : 560) + u * 9, tau); to(c.og.gain, q.big || q.a.kind === 'moto' || q.a.kind === 'tricycle' ? 0.3 : q.a.kind === 'scooter' ? 0.03 : q.a.rush ? 0.24 : 0.12); to(c.l.frequency, 700 + 500 * Math.max(0, q.front) + 900 * (1 - Math.abs(q.front)), tau); to(c.p.pan, q.pan, tau); to(c.g.gain, q.g * 0.62, 0.07);
    }
    // horns and sirens carry much further
    const loud = !on ? [] : S.actors.filter((a) => !a.hidden && (a.siren || a.horn || this.honks.get(a.id) > S.t)).map((a) => ({ a, ...this.place(S, a, o) })).sort((p, q) => p.d - q.d).slice(0, this.horns.length); this.blowing = loud.map((q) => ({ id: q.a.id, pan: q.pan }));
    for (const h of this.horns) if (h.id !== null && !loud.some((q) => q.a.id === h.id)) { h.id = null; to(h.g.gain, 0, 0.02); }
    for (const q of loud) { let h = this.horns.find((k) => k.id === q.a.id); if (!h) { h = this.horns.find((k) => k.id === null); h.id = q.a.id; } const w = q.a.siren ? 960 + 380 * Math.sin(S.t * 1.9) : 0, big = q.a.big || q.a.l > 6, f = w || (big ? 233 : 392 + (q.a.id % 5) * 17), vol = 0.42 * Math.min(1, (9 / q.d) ** 0.8) * (w ? 0.9 : 1); h.p.pan.setTargetAtTime(q.pan, t, 0.04); this.tone(h, vol, f * q.rate, (w ? f * 1.006 : f * (big ? 1.19 : 1.26)) * q.rate, null, q.front < 0 ? 1000 : 1500, to); }
    for (const [id, until] of this.honks) if (until < S.t - 1 || until > S.t + 5) this.honks.delete(id);
  }
  tone(h, vol, f1, f2, pan, bright, to) { to(h.a.frequency, f1, 0.015); to(h.b.frequency, f2, 0.015); to(h.l.frequency, bright, 0.03); to(h.g.gain, vol, 0.018); if (pan !== null) to(h.p.pan, pan, 0.03); }

  bump(k) { // a wheel dropping into a hole: a dull double thud, front axle then rear
    if (!this.c) return; const c = this.c; for (const [at, v] of [[0.004, 1], [0.1, 0.6]]) { const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), s = c.createBufferSource(), l = c.createBiquadFilter(), h = c.createGain(); o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12); g.gain.setValueAtTime(0.7 * k * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.2); s.buffer = this.noise; l.type = 'lowpass'; l.frequency.value = 700; h.gain.setValueAtTime(0.5 * k * v, t); h.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); s.connect(l).connect(h).connect(this.master); s.start(t, Math.random() * 5); s.stop(t + 0.1); }
  }

  // ---- crash: a heavy thump, folding metal, then glass. soft: a person or animal, only the thump
  crash(p, { soft = false, pan = 0 } = {}) {
    if (!this.c) return; const c = this.c, t = c.currentTime + 0.005, out = c.createStereoPanner(); out.pan.value = pan; out.connect(this.master);
    const burst = (type, f0, f1, q, at, len, vol) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f0, t + at); l.frequency.exponentialRampToValueAtTime(f1, t + at + len); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.8, t + at + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + at + len); s.connect(l).connect(g).connect(out); s.start(t + at, Math.random() * 5); s.stop(t + at + len + 0.05); };
    const boom = c.createOscillator(), bg = c.createGain(); boom.frequency.setValueAtTime(95, t); boom.frequency.exponentialRampToValueAtTime(34, t + 0.28); bg.gain.setValueAtTime(0.5 + 0.7 * p, t); bg.gain.exponentialRampToValueAtTime(0.0005, t + 0.42); boom.connect(bg).connect(out); boom.start(t); boom.stop(t + 0.45);
    burst('lowpass', 900, 90, 0.7, 0, 0.45, 0.6 + 0.8 * p); if (soft) return;
    burst('lowpass', 5200, 300, 0.6, 0, 0.32 + 0.3 * p, 0.5 + 0.8 * p); for (let i = 0; i < 5; i++) burst('bandpass', 500 + Math.random() * 2300, 300 + Math.random() * 900, 14, 0.02 + Math.random() * 0.3 * p, 0.2 + Math.random() * 0.35, 0.9 * p + 0.2);
    if (p > 0.3) for (let i = 0; i < 9; i++) burst('bandpass', 4200 + Math.random() * 4500, 3500 + Math.random() * 4000, 9, 0.06 + Math.random() * 0.6, 0.05 + Math.random() * 0.1, 0.35 * p);
  }
}
