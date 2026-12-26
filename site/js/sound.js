// Engine, tyre, wind, rain and crash sounds, synthesised with Web Audio.
export class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.c) { this.c.resume?.(); return; }
    try {
      const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()); this.master = c.createGain(); this.master.gain.value = this.on ? 0.55 : 0; const cp = c.createDynamicsCompressor(); this.master.connect(cp).connect(c.destination);
      const b = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(this.master); s.start(); return { l, g }; };
      this.road = loop('lowpass', 260, 0.4); this.wind = loop('bandpass', 900, 0.5); this.rain = loop('highpass', 2600, 0.3); this.skid = loop('bandpass', 1050, 7);
      this.eg = c.createGain(); this.eg.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; this.eg.connect(lp).connect(this.master); this.os = [1, 2, 3.02].map((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'triangle' : 'sawtooth'; g.gain.value = [0.5, 0.35, 0.16][i]; o.connect(g).connect(this.eg); o.start(); return { o, k }; });
    } catch { this.c = null; }
  }
  set(on) { this.on = on; if (this.c) this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.c.currentTime, 0.05); }
  update(S, thr, active) {
    if (!this.c) return; const t = this.c.currentTime, v = active ? S.ego.v : 0, k = v / 33, q = (p, x) => p.setTargetAtTime(x, t, 0.06);
    let n = v * 3.6; for (const top of [34, 62, 96, 134]) if (n > top) n = 26 + (n - top) * 0.55; const f = 26 + n * 0.62; for (const { o, k: h } of this.os) q(o.frequency, f * h);
    q(this.eg.gain, active ? 0.05 + thr * 0.05 : 0); q(this.road.g.gain, 0.5 * k ** 1.2); q(this.road.l.frequency, 170 + 210 * k); q(this.wind.g.gain, 0.1 * k * k); q(this.rain.g.gain, active && S.look === 'rain' ? 0.075 : 0); q(this.skid.g.gain, active && v > 1 && !S.hit ? Math.max(S.scrape * 0.5, S.ego.skid * (S.look === 'rain' ? 0.05 : 0.17)) : 0);
  }
  thud(p) { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; l.type = 'lowpass'; l.frequency.setValueAtTime(3200, t); l.frequency.exponentialRampToValueAtTime(110, t + 0.5); g.gain.setValueAtTime(0.35 + 0.9 * p, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); s.connect(l).connect(g).connect(this.master); s.start(t); s.stop(t + 0.9); }
}
