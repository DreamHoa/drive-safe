// The keyboard.
export const MAP = { ArrowUp: 'thr', KeyW: 'thr', ArrowDown: 'brk', KeyS: 'brk', Space: 'hard', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', KeyQ: 'lookL', KeyE: 'lookR', KeyH: 'horn' };
export const keys = {}, tap = { at: -1, hard: false }, held = (n) => Object.keys(keys).some((k) => MAP[k] === n);

export function fromKeys() {
  const brk = held('brk'), hard = held('hard') || (brk && tap.hard), steer = held('R') - held('L'), thr = held('thr');
  return { thr: thr ? 1 : 0, brk: brk || hard ? 1 : 0, steer, look: held('lookR') - held('lookL'), hard, horn: held('horn'), analog: false, busy: thr || brk || hard || steer !== 0 };
}
