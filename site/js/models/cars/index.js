// One vehicle of a kind from models/fleet.json: which file, which colour, what it carries.
import { KINDS, modelOf, colorsOf } from '../../core/fleet.js';
import * as T from '../kit/tex.js';
import { crates } from './crates.js';
import { CAR } from './files.js';
import { taxiSign } from './taxi-sign.js';
import { vehicle } from './vehicle.js';

const EXTRA = { taxiSign, crates }; // what a kind carries on top of its model ("extra" in fleet.json)
export function drivable(kind, a) {
  const k = KINDS[kind], q = modelOf(kind, a.id, (f) => !!CAR[f]); if (!q) throw new Error('no vehicles'); const c = colorsOf(kind), swap = !k.models?.includes(q);
  const g = vehicle(q.file, k.colors && !c.includes(a.color) ? T.choose(c) : a.color ?? c[0]); if (q.scale) g.scale.setScalar(q.scale); if (EXTRA[k.extra] && !swap) EXTRA[k.extra](g); return g;
}
