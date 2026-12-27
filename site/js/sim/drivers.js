// How the other drivers drive: choice of lane, distance, braking.
import { laneFree, dirOf, laneOf, shift, ahead, byID } from './around.js';
import { easySpeed } from './easy-speed.js';
import { G } from './ego.js';
import { transit, round, squeezed } from './jeepney.js';
import { range, rnd, clamp } from './random.js';
import { here, ENVS, LEVELS } from './rules.js';

// ---- how they drive -----------------------------------------------------
// Room in that lane, and no broken-down car standing further along it.
const open = (S, a, x, front, back) => laneFree(S, a, x, front, back) && !S.actors.some((b) => b.role === 'static' && Math.abs(b.x - x) < 2 && b.s > a.s && b.s - a.s < 60 + a.u * 7);
// A narrow street: nobody stays for minutes behind a bicycle or scooter that keeps to the edge, they pass it half a metre to the left, still on their own side.
function skirt(S, a) {
  const b = S.actors.find((q) => q.role === 'rider' && !q.script && q.x > 0.7 && q.u < a.v0 - 1 && q.s > a.s - a.l / 2 - 1.5 && q.s < a.s + 8 + a.u * 2.2); if (a.lat || a.tuck) return false;
  if (b && !a.skirt && a.u > 2 && a.w < 2.05 && Math.abs(a.x - a.lane) < 0.3) { a.skirt = 1; a.lat = { x0: a.x, x1: b.x - (b.w + a.w) / 2 - 0.35, t: 0, d: 1.8 }; } else if (!b && a.skirt) { a.skirt = 0; a.lat = { x0: a.x, x1: a.lane, t: 0, d: 2.2 }; }
  return !!a.skirt;
}
export function think(S, a) { // lane choice of an ordinary driver
  if (a.kind === 'jeepney') transit(S, a); if (a.kerb) return; if (a.squeeze) return squeezed(S, a);
  if (here === 'ph' && !a.script && a.role === 'traffic' && dirOf(a) > 0 && ENVS[S.env].lanes.length < 2) { round(S, a); if (a.round || skirt(S, a)) return; }
  if (a.lat || a.script || a.role !== 'traffic' || dirOf(a) < 0) return;
  const lanes = ENVS[S.env].lanes, mid = laneOf(S, a.x); if (a.u > 3 && !a.wob && !a.off && Math.abs(a.x - mid) > 0.3) return shift(a, mid, 2.5); // ended up off centre after swerving: ease back
  if (lanes.length < 2) return;
  if (a.plan !== undefined) { if (S.t > a.planT) { if (open(S, a, a.plan, a.u < 4 ? 5 : 10, a.u < 4 ? 3 : 6)) shift(a, a.plan, range(S, 2.2, 3.4)); else a.ind = 0; a.plan = undefined; } return; }
  if (S.env === 'hwy' && !a.quick && S.actors.some((b) => b.quick && Math.abs(b.x - a.x) < 1.5 && b.v0 > a.v0 + 4 && a.s > b.s && a.s - b.s < Math.max(0, b.u - a.u) * 10 + 85)) { // someone in a great hurry behind: most let them by
    const n = lanes.indexOf(mid), y = [lanes[n + 1], lanes[n - 1]].find((x) => x !== undefined && open(S, a, x, 8, 5)); if (a.pace > 0 && Math.abs(a.s - S.ego.s) < 30) a.pace = 0; if (y !== undefined) { a.plan = y; a.planT = S.t + range(S, 0.3, 0.8); a.ind = Math.sign(y - a.x); return; }
  }
  // someone standing in the next lane wants in: whoever can slow down comfortably leaves them a gap
  // Once they have made up their mind they wait for up to seven seconds, instead of driving on as soon as they have slowed down.
  const was = a.yield; a.yT = was === undefined ? 0 : (a.yT || 0) + 0.25; if (a.yT > 7) a.noY = S.t + 6; const may = (id) => !(a.noY > S.t) && (a.u > 5 || was === id), room = (id) => (was === id ? 10 : 14);
  a.yield = undefined; const e = S.ego, L0 = e.v < 4 && S.t > 3 ? ahead(S, null, e.s, e.x, 1, true) : null; // the player too, when stuck behind something
  if (L0 && L0.v < 1 && L0.g < 30 && may('ego') && !a.big && Math.abs(a.x - e.x) > 2.4 && Math.abs(a.x - e.x) < 4.6 && e.s - a.s > room('ego') && e.s - a.s < 140 && (a.u * a.u - 16) / (2 * (e.s - a.s - 10)) < 2.4) a.yield = 'ego';
  else if (!a.big) for (const b of S.actors) if (b.beg !== undefined && may(b.id) && Math.abs(b.beg - a.x) < 1 && b.s - a.s > room(b.id) && (a.u * a.u - 16) / (2 * (b.s - a.s - 10)) < 2.4 && b.s - a.s < 140) { a.yield = b.id; break; }
  if (a.beg === undefined) a.ind = 0; a.think -= 0.25; if (a.think > 0) return; a.think = (a.quick ? 0.6 : range(S, 1.2, 3)) * LEVELS[S.level].busy;
  const f = ahead(S, a, a.s, a.x, 1), i = lanes.indexOf(laneOf(S, a.x)); let to;
  // something slow ahead: look for a way past, the earlier the slower it is; whoever is stuck takes a smaller gap
  const still = f && f.v < 3, stuck = a.u < 4;
  if (a.quick && !still) { const way = (x) => { const q = ahead(S, a, a.s, x, 1); return q ? Math.min(a.v0, q.v + Math.max(0, q.g - a.l / 2 - 15) / 6) : a.v0; }, now = way(a.x); // in a hurry: whichever lane moves best
    to = [lanes[i - 1], lanes[i + 1]].filter((x) => x !== undefined && way(x) > now + 2.5 && open(S, a, x, 8, 5)).sort((p, q) => way(q) - way(p))[0]; }
  else if (f && f.g - a.l / 2 < 16 + a.u * (still ? 4 : a.quick ? 3 : 1.6) && f.v < a.v0 - 2 && (!a.big || f.v < 5)) to = [lanes[i - 1], lanes[i + 1]].find((x) => x !== undefined && open(S, a, x, stuck ? 6 : 14, stuck ? 4 : 9));
  a.beg = undefined; if (still && stuck) { if (to !== undefined) return shift(a, to, 2.4); a.beg = lanes[i - 1] ?? lanes[i + 1]; if (rnd(S) < 0.5 && lanes[i + 1] !== undefined) a.beg = lanes[i + 1]; a.ind = Math.sign(a.beg - a.x); a.think = 0.5; return; }
  else if (S.env === 'hwy' && S.actors.some((b) => b.role === 'traffic' && Math.abs(b.x - a.x) < 1.5 && b.u > a.u + 5 && a.s - b.s > 0 && a.s - b.s < (b.u - a.u) * 7 + 15)) to = [lanes[i + 1], lanes[i - 1]].find((x) => x !== undefined && open(S, a, x, 10, 6)); // lets someone much faster by
  else if (S.env === 'hwy' && i === 0) { const d = a.s - S.ego.s; if (d > 0 && Math.abs(S.ego.x - a.x) < 1.5 && d / Math.max(S.ego.v, 1) < 1.8 && S.ego.v > a.u - 1 && rnd(S) < 0.3 && open(S, a, lanes[1], 14, 9)) to = lanes[1]; }
  if (to !== undefined) { a.plan = to; a.planT = S.t + (a.quick ? 0.4 : range(S, 0.7, 1.6)); a.ind = to > a.x ? 1 : -1; }
}
export function drive(S, a, dt) { // intelligent-driver model: real closing speeds, real braking
  if (a.force === 0 && a.u > 3) { const q = ahead(S, a, a.s, a.x, dirOf(a), true); if (q && q.g - a.l / 2 < 3 + Math.max(0, a.u - q.v) * 1.2) { a.a = -6; a.brake = true; return; } }
  if (a.force !== undefined) { a.a = a.force; a.brake = a.force < -0.7; if (a.u <= 0 && a.force < 0) a.a = 0; return; }
  const d = dirOf(a); let f = ahead(S, a, a.s, a.x, d); if (f && f.a && f.a.kind === 'block' && a.lat && a.u < 6) f = ahead(S, a, a.s, a.lat.x1, d); if (a.round || a.tuck) f = ahead(S, a, a.s, a.lat ? a.lat.x1 : a.x, d); // the marker of a closed lane: whoever is already pulling out rolls past it
  let g = f ? f.g - a.l / 2 : 400, v = f ? f.v : 99;
  if (a.lat) { const q = ahead(S, a, a.s, a.lat.x1, d); if (q && q.g - a.l / 2 < g) { g = q.g - a.l / 2; v = q.v; } }
  const mine = f && !f.a, wary = a.wary > S.t, T = wary ? Math.max(a.T, S.mu < 0.7 ? 1.9 : 1.4) : a.close && mine ? 0.42 : a.T; let v0 = a.v0; // some people sit on your bumper
  // people alongside often keep level with the player for a while, right where the mirrors do not reach
  if (S.env === 'hwy' && a.pace === undefined && !a.big) { const d = a.s - S.ego.s, side = Math.abs(a.x - S.ego.x); if (side > 2.4 && side < 4.6 && d > -30 && d < 9 && Math.abs(a.u - S.ego.v) < 12 && S.ego.v > 19) a.pace = rnd(S) < 0.95 && !S.actors.some((b) => b.pace > 0 && Math.abs(b.s - S.ego.s) < 12 && Math.abs(b.x - a.x) < 2) ? range(S, 6, 14) : 0; }
  else if (a.pace === 0 && Math.abs(a.s - S.ego.s) > 40) a.pace = undefined;
  if (a.pace > 0 && S.ego.v > 19) { const back = S.ego.s - a.s, side = Math.abs(a.x - S.ego.x); if (side > 2.4 && side < 4.6 && back > -5 && back < 28) { if (back < 9) a.pace = Math.max(0, a.pace - dt); v0 = Math.min(Math.max(4, S.ego.v + clamp((back - 1.8) * 0.4, -1.5, 7)), easySpeed(S, a.s) * 1.1); if ((a.u > v0 || g > a.u + 12) && g > a.u * 0.6 + Math.max(0, a.u - v) * 4) { a.a = clamp((v0 - a.u) * 1.5, -2.5, 1.8); a.brake = false; return; } } }
  v0 = Math.min(v0, easySpeed(S, a.s, d) * (a.big ? 0.82 : a.quick ? 1.18 : 0.93 + (a.id % 7) * 0.025)); // everybody slows down for a bend, lorries most
  if (a.round) v0 = Math.min(v0, a.lat && a.lat.t < a.lat.d * 0.7 ? 1.4 : 6); if (a.squeeze) v0 = Math.min(v0, 1.3); if (a.tuck) { const q = ahead(S, a, a.s, a.x, d); if (q && q.g - a.l / 2 < 8) v0 = Math.min(v0, 1.6); } // back in just before somebody coming the other way
  const out = a.lat && d > 0 && f && f.v < 1 && a.u < 3 && Math.abs(a.lat.x1 - f.a?.x) > 2.4 && g > 3; if (out) v0 = Math.min(v0, 2.2); // stopped behind something and now pulling out past it: creeps up to it
  const want = out ? 0.8 + a.u * 0.4 : (d < 0 && f && f.a && f.a.round ? 7 : f && f.a && f.v < 0.5 && f.a.role !== 'traffic' && ENVS[S.env].lanes.length > 1 ? 6 : f && f.a && f.a.kerb ? 4.5 : 2.2) + a.u * T + Math.max(0, (a.u * (a.u - v)) / (2 * Math.sqrt((a.big ? 0.8 : 1.6) * (a.quick ? 9 : 3)))), A = (a.big ? 0.9 : a.quick ? 2.6 : 1.8) * (a.u < v0 * 0.65 ? 1.65 : 1); // people pull away briskly after a hold-up
  let acc = A * Math.min(1 - (a.u / v0) ** 4, g < 250 ? 1 - (want / Math.max(g, 0.4)) ** 2 : 1); // whichever holds them back more: the speed they like or the car in front
  if (f && g > 4 && !(f.a ? f.a.a < -2.5 : f.dec)) acc = Math.max(acc, -(1 + (Math.max(0, a.u - v) ** 2 / (2 * Math.max(g - 3, 1))) * 1.7 + Math.max(0, 0.5 - g / Math.max(a.u, 1)) * 5)); // someone merged in close but is not slowing: just ease off until the gap is back
  if (f && g < 120 && (f.a ? f.a.a < -2.5 : f.dec)) { const b = S.mu * G * 0.9, need = (a.u * a.u) / (2 * Math.max(g - 2 + (v * v) / (2 * b), 1)); if (need > 2.2) acc = Math.min(acc, -need * 1.15); } // brake lights and a dipping nose: brakes just as hard
  if (v < a.u && g < 140) { const need = (a.u - v) ** 2 / (2 * Math.max(g - 1.5, 0.3)); if (need > 2.6) acc = Math.min(acc, -need * 1.15); }
  const w = a.yield === 'ego' ? S.ego : a.yield && byID(S, a.yield); if (w && w.s > a.s + 8) acc = Math.min(acc, clamp(((w.s - a.s < 24 ? 2 : 16) - a.u * a.u) / (2 * Math.max(w.s - a.s - 12, 2)), -2.5, 0.5)); // nearly stops right behind, or it would be alongside again before the other has moved
  if (a.kerb && !a.kerb.out) { const left = (a.kerb.at - a.s) * d; acc = a.kerb.on ? -3 : Math.min(acc, left < 0.6 ? -2.5 : clamp((Math.sqrt(2 * 1.2 * left) - a.u) * 2, -3, A)); } // rolls gently to where it means to stop
  a.a = clamp(acc, -S.mu * G * 0.94, A); a.brake = a.a < -0.9 || a.u < 0.3;
  if (mine && a.role === 'traffic' && S.env !== 'city') { a.push = a.v0 > S.ego.v + 3 && g < 9 + a.u * 0.6 ? (a.push || 0) + dt : 0; a.flash = a.push > 2 && (a.push % 5) < 1.1; } else if (!a.rush) a.flash = false;
}
