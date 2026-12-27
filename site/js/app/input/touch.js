// Fingers on the screen: steering on the left, pedals on the right.
import { clamp, $ } from '../state.js';
import { dz } from './pad.js';

export const touch = { steer: 0, to: 0, look: 0, horn: false, thr: null, brk: null, tapAt: -1 }; // thr, brk: { x, y, t, far, hard } while a finger is down
const now = () => performance.now() / 1000;
export function fromTouch(dt) { // brake: a touch is light, holding presses on, sliding the finger presses harder; two quick taps are an emergency stop
  touch.steer += clamp(touch.to - touch.steer, -dt * 6, dt * 6); const g = touch.thr, b = touch.brk, t = now();
  const brk = !b ? 0 : b.hard ? 1 : clamp(Math.max(Math.min(0.62, 0.28 + (t - b.t) * 0.45), 0.28 + b.far / 95), 0, 1), thr = !g || b ? 0 : clamp(0.35 + (t - g.t) * 0.9 + g.far / 90, 0, 1);
  return { thr, brk, steer: touch.steer, look: touch.look, hard: !!b?.hard, horn: touch.horn, analog: true, busy: !!(g || b) || touch.to !== 0 || Math.abs(touch.steer) > 0.01 };
}

function finger(id, down, move, up) {
  const el = $(id); let who = null;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (who !== null) return; who = e.pointerId; try { el.setPointerCapture(who); } catch { /* already gone */ } el.classList.add('on'); down(e, el); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === who && move) move(e, el); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (e.pointerId !== who) return; who = null; el.classList.remove('on'); up(el); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
const turn = (e, el) => { const r = el.getBoundingClientRect(), k = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), q = clamp(dz(k, 0.1), -1, 1); touch.to = Math.sign(q) * Math.abs(q) ** 1.35; el.style.setProperty('--k', k.toFixed(3)); };
const pedal = (n) => [(e) => { const t = now(); touch[n] = { x: e.clientX, y: e.clientY, t, far: 0, hard: n === 'brk' && t - touch.tapAt < 0.3 }; if (n === 'brk') touch.tapAt = t; }, (e) => { const p = touch[n]; if (p) p.far = Math.hypot(e.clientX - p.x, e.clientY - p.y); }, () => { touch[n] = null; }];
finger('t-steer', turn, turn, (el) => { touch.to = 0; el.style.setProperty('--k', 0); });
finger('t-gas', ...pedal('thr'));
finger('t-brk', ...pedal('brk'));
finger('t-ll', () => { touch.look = -1; }, null, () => { touch.look = 0; });
finger('t-lr', () => { touch.look = 1; }, null, () => { touch.look = 0; });
finger('b-horn', () => { touch.horn = true; }, null, () => { touch.horn = false; });
