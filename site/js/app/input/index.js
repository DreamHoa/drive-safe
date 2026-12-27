// Every device is one source with the same shape: { thr, brk, steer, look, hard, horn, analog, busy }, right = +1 as seen on screen.
// The first busy one drives; looking round and the horn work from any of them. A new device: a file here and its line in input().
import { clamp, game, $ } from '../state.js';
import { sd } from '../words.js';
import { fromKeys, tap, keys } from './keys.js';
import { pads } from './pad.js';
import { fromTouch, touch } from './touch.js';

// ======== input ========
// Every device is one source with the same shape: { thr, brk, steer, look, hard, horn, analog, busy }, right = +1 as seen on screen.
// The first busy one drives; looking round and the horn work from any of them.
export const LOOK = 1.15; // how far the head turns, radians
export function input(dt = 0.016) {
  const all = [...pads(), fromTouch(dt), fromKeys()], a = all.find((s) => s.busy) ?? all.at(-1), look = clamp(all.reduce((n, s) => n + s.look, 0), -1, 1);
  if (game.world) game.world.headTarget = game.mode === 'run' ? look * LOOK * sd() : 0;
  return { thr: a.thr, brk: a.brk, steer: a.steer * sd(), hard: a.hard, analog: a.analog, look: look * sd(), horn: all.some((s) => s.horn) };
}
export function letGo() { for (const k in keys) delete keys[k]; tap.hard = false; Object.assign(touch, { to: 0, steer: 0, look: 0, horn: false, thr: null, brk: null }); for (const b of document.querySelectorAll('#pads .on,#b-horn.on')) b.classList.remove('on'); $('t-steer').style.setProperty('--k', 0); }
