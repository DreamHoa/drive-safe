// What things on the road do by themselves, danger or not: an actor with fx: 'name' runs the function of that name every step.
// A new one: a file here and its name in the list.
import { shift } from '../../sim/around.js';
import { hole, hop } from './hole.js';
import { water } from './water.js';
import { cones } from './cones.js';
import { signal } from './signal.js';
import { on } from './on.js';
import { uturn } from './uturn.js';
import { kerb } from './kerb.js';
import { lorry } from './lorry.js';
import { dodge } from './dodge.js';
import { aside, verge } from './aside.js';
import { stroll } from './stroll.js';
import { ride } from './ride.js';
import { round } from './round.js';

const FX = { hole, hop, water, cones, signal, on, uturn, kerb, lorry, dodge, aside, stroll, verge, ride, round };
// ---- things that work at any time ---------------------------------------
export function always(S, dt) {
  const e = S.ego;
  for (const a of S.actors) {
    if (a.todo) { while (a.todo.length && S.t >= a.todo[0].t) { const q = a.todo.shift(); if (q.set) Object.assign(a, q.set); if (q.to) shift(a, ...q.to); } if (!a.todo.length) a.todo = undefined; }
    if (a.fx) FX[a.fx](S, a, dt, e);
  }
}
