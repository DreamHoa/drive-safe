// Somebody has had this accident already and stands on the hard shoulder.
import { pick, range } from '../../sim/random.js';
import { CARS } from '../../sim/rules.js';
import { put } from './put.js';
import { way } from './scene.js';

// On a motorway in the dark or in rain a hole or a rock shows only when it is too late to stop from the speed limit. As in life,
// somebody has hit it already: they stand on the hard shoulder with the hazard lights on, their triangle by the line further back.
export const victim = (S, E, x, s) => { if (S.env !== 'hwy' || ['day', 'overcast'].includes(S.look)) return; put(S, pick(S, CARS), way(S).shoulder - 0.1, s + range(S, 14, 30), { solid: true, hazard: true, brake: false }); put(S, 'triangle', x + 1.62, s - 95); if (S.look !== 'fog') E.lit = S.look === 'rain' ? 125 : 165; };
