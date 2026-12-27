// Everything the simulation has on the road gets its model (models/index.js), its place, its lamps and its movements.
import { build } from '../models/index.js';
import { loose, putAt } from './course.js';

export function showActors(view, S, dt, time) {
  const sd = view.sd, e = S.ego, P = view.P, z = -e.s;
  const blink = (time * 1.45) % 1 < 0.52, seen = new Set(), lo = { night: P.lamps > 0.25 ? P.lamps : 0, wet: P.wet > 0.3 ? P.wet : 0, blink, time }, dens = view.scene.fog.density * 0.5, dim = (dz) => Math.exp(-((dens * dz) ** 2)); view.things.length = 0; // lamps carry about twice as far through fog as bodywork
  for (const a of S.actors) {
    let g = view.models.get(a.id); if (!g) { g = loose(build(a)); view.models.set(a.id, g); view.scene.add(g); if (g.userData.hinge || g.userData.flip) g.scale.x = sd; } seen.add(a.id); const dz = a.s - e.s; g.visible = !a.hidden && dz > -330 && dz < 620 && !(a.role === 'walker' && Math.abs(dz) > 110); if (!g.visible) continue;
    putAt(view, g, a.s, a.x, a.y + (view.env === 'city' && (a.x > 4.2 || a.x < -14) ? 0.15 : 0), a.h + a.sway); const u = g.userData, ch = Math.cos(a.h) * (dz < -1 ? -1 : 1); if (u.lod) u.lod(dz > 46 || dz < -40, dz > -16 && dz < 55, dz); if (u.lights) u.lights({ ...lo, brake: a.brake, ind: a.ind * sd, hazard: a.hazard, v: a.u, flash: a.flash, front: ch < 0.5, back: ch > -0.5, drl: dz < 0 && dz > -200 && a.role !== 'parked', dim: dim(dz) }); // front, back: which end the player can see
    if (u.pose) u.pose(dt, a.u, a.scared); if (u.roll) { if (u.roll.tumble) u.roll.rotation.set(-a.spin * 1.4, a.spin * 0.3, 0); else u.roll.rotation.x -= (a.u / 0.12) * dt; } if (u.hinge) { u.hinge.rotation.y = a.open * 1.15; putAt(view, g, a.s + 0.05, a.hx, 0, a.h + a.sway); }
    view.things.push({ g, r: (a.l || 5) / 2 + 0.6, small: !u.lights });
  }
  for (const [id, g] of view.models) if (!seen.has(id)) { view.scene.remove(g); view.models.delete(id); } for (const o of view.opp) { o.z -= (o.v + e.v) * dt; if (o.z < -240) o.z += 855; putAt(view, o.g, e.s + o.z, o.x, 0, Math.PI); o.g.userData.lod(o.z > 80 || o.z < -10, false, o.z); o.g.userData.lights({ ...lo, v: o.v, front: o.z > -1, back: o.z < 1, dim: dim(o.z) }); view.things.push({ g: o.g, r: 5.5 }); }
}
