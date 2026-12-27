// Something carried by somebody else.
import { byID } from '../../sim/around.js';

export function on(S, a) { const b = byID(S, a.on); if (!b) { a.hidden = true; return; } a.hidden = b.hidden; a.s = b.s + a.ds; a.x = b.x + a.dx; a.u = b.u; } // rides along with another vehicle
