// What things on the road do by themselves, danger or not: an actor with fx: 'name' runs the function of that name every step.
// A new one: a file here and its name in the list.
import { shift } from '../../sim/around.js';
import { clash, heed } from '../kit/cross.js';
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
import { left } from './left.js';

const FX = { hole, hop, water, cones, signal, on, uturn, kerb, lorry, dodge, aside, stroll, verge, ride, round, left };
// ---- things that work at any time ---------------------------------------
export function always(S, dt) {
  const e = S.ego;
  for (const a of S.actors) {
    if (a.todo) { while (a.todo.length && S.t >= a.todo[0].t) { const q = a.todo.shift(); if (q.set) Object.assign(a, q.set); if (q.to) shift(a, ...q.to); } if (!a.todo.length) a.todo = undefined; }
    if (a.go && S.t > a.go && a.h < 0 && (a.goN = (a.goN || 0) + 1) < 24 && clash(S, a.s, a.x - a.l / 2, { person: 2, child: 3, tricycle: 3, cow: 1.6, dog: 6 }[a.kind] || 3.5)) { a.go = S.t + 0.25; if (a.u < 1) a.u = 0; } // whoever froze in front of the player waits for the oncoming cars, too, before running on
    if (a.go && !a.fx && a.role === 'crosser') { if (a.u > 3 && a.a > 0) a.a = 0; if (a.yaw && Math.abs(Math.sin(a.h)) > 0.9) a.yaw = 0; } // the danger ended while it was still turning or gathering speed
    if (a.fx) FX[a.fx](S, a, dt, e);
  }
  heed(S);
}
