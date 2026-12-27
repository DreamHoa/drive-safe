// Traffic on the other side of the motorway. Only to be seen, the simulation does not know it.
import { build } from '../models/index.js';
import * as T from '../models/kit/tex.js';
import { loose } from './course.js';

export function setOpposite(view) { for (const o of view.opp) view.scene.remove(o.g); view.opp = []; if (view.env !== 'hwy') return; for (let i = 0; i < 9; i++) { const kind = ['sedan', 'truck', 'suv', 'hatch', 'sedan', 'truck', 'mpv', 'suv', 'sedan'][i], g = loose(build({ id: i, kind, color: T.choose([0xe9eaeb, 0x1a1c20, 0x8d9297, 0x7a1518, 0x1f3a63]) })); g.rotation.y = Math.PI; const x = kind === 'truck' ? -21.2 : T.choose([-13.7, -17.5]); view.scene.add(g); view.opp.push({ g, x, z: i * 95 - 190 + T.rr(0, 50), v: kind === 'truck' ? 24 : x > -15 ? 33 : 29 }); } }
