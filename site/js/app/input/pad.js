// Game pads and steering wheels.
import { game, $, clamp, store } from '../state.js';

export const does = { pause() {}, resume() {}, cruise() {} }; // what its buttons set off, filled in by main.js
const dz = (v, d = 0.12) => (Math.abs(v) < d ? 0 : (Math.sign(v) * (Math.abs(v) - d)) / (1 - d)), was = {};
const press = (gp, i, id = gp.index + ':' + i) => { const p = !!gp.buttons[i]?.pressed, e = p && !was[id]; was[id] = p; return e; };
function fromPad(gp) {
  const x = dz(gp.axes[0] ?? 0), b = (i) => gp.buttons[i]?.value ?? 0, thr = dz(b(7), 0.04), brk = dz(b(6), 0.04), rx = dz(gp.axes[2] ?? 0, 0.3);
  if (press(gp, 9)) game.mode === 'run' ? does.pause() : game.mode === 'pause' && does.resume(); if (press(gp, 2) && game.mode === 'run') does.cruise(); if (press(gp, 0) && game.mode !== 'run') ({ menu: $('go'), replay: $('rp-x'), debrief: $('next'), 'retry-ready': $('takeover'), pause: $('resume'), summary: $('again') })[game.mode]?.click();
  return { thr: brk ? 0 : thr, brk, steer: Math.sign(x) * Math.abs(x) ** 1.5, look: b(5) - b(4) || rx, hard: brk > 0.97, horn: game.mode === 'run' && b(0) > 0.5, analog: true, busy: thr > 0 || brk > 0 || x !== 0 };
}
// Steering wheels report through the same browser interface but every model numbers its axes differently, so they need a map
// saved under store.wheels[gamepad.id]: { steer: { axis, left, right }, thr: { axis, up, down }, brk: { axis, up, down }, lookL, lookR, horn } (the last three are buttons).
function fromWheel(gp, m) {
  const ax = (q, a, b) => (q ? ((gp.axes[q.axis] ?? a) - a) / (b - a) : 0), s = m.steer ? ax(m.steer, m.steer.left, m.steer.right) * 2 - 1 : 0, thr = clamp(dz(ax(m.thr, m.thr?.up, m.thr?.down), 0.03), 0, 1), brk = clamp(dz(ax(m.brk, m.brk?.up, m.brk?.down), 0.03), 0, 1), on = (i) => (i !== undefined && gp.buttons[i]?.pressed ? 1 : 0), x = clamp(dz(s, 0.01), -1, 1);
  return { thr: brk ? 0 : thr, brk, steer: x, look: on(m.lookR) - on(m.lookL), hard: brk > 0.97, horn: !!on(m.horn), analog: true, busy: thr > 0 || brk > 0 || Math.abs(x) > 0.02 };
}
export function pads() { let l = []; try { l = [...(navigator.getGamepads?.() ?? [])]; } catch { /* blocked here */ } return l.filter((g) => g?.connected).map((g) => { const m = store.wheels?.[g.id]; return m ? fromWheel(g, m) : g.mapping === 'standard' ? fromPad(g) : null; }).filter(Boolean); }
export { dz };
