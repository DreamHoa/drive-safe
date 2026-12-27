// One drive: ties together the player's car, the traffic and the dangers.
// Pure data and maths, no graphics, so it can be tested on its own.
import { always } from '../dangers/moves/index.js';
import { stepActors } from '../sim/actors.js';
import { dirOf } from '../sim/around.js';
import { easySpeed } from '../sim/easy-speed.js';
import { KMH, newEgo, EGO, stepEgo } from '../sim/ego.js';
import { rnd, range } from '../sim/random.js';
import { WRAP, CROSS } from '../sim/road.js';
import { setCountry, ENVS, LOOKS, FAR, BACK } from '../sim/rules.js';
import { populate } from '../sim/spawn.js';
import { director, stage, resolve } from './director.js';

// ---- drive --------------------------------------------------------------
export function createDrive({ env, look = 'day', level = 'max', only = null, seed = 1, used = {}, side = 'R', country = 'cn', at = null }) { // at: start at this s instead of somewhere along the road
  setCountry(country);
  const V = ENVS[env].start * KMH, S = { env, look, level, only, side, country, seed: seed | 0, t: 0, dist: 0, actors: [], hist: [], nextId: 1, want: {}, used, tries: {}, done: [], ev: null, hold: null, next: 0, tick: 0, waitT: null, hit: null, scrape: 0, state: 'drive', inp: { thr: 0, brk: 0, steer: 0 }, mu: LOOKS[look].mu, set: null, ego: newEgo(V) };
  rnd(S); const r = rnd(S); S.ego.s = env === 'city' ? -WRAP + CROSS * Math.floor(r * 65) + 20 : 600 + Math.floor(r * (env === 'hwy' ? 20 : 38)) * 420; // in town just past a junction
  if (at !== null) S.ego.s = at; else for (let i = 0; i < 20 && env !== 'city' && easySpeed(S, S.ego.s) < V; i++) S.ego.s += 20; S.ego.v = Math.min(V, easySpeed(S, S.ego.s)); // not in the middle of a sharp bend
  S.next = only ? 3 : range(S, 4, 8); populate(S, true); return S;
}
function corners(s, x, l, w, h) { const c = Math.cos(h), n = Math.sin(h), o = []; for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const f = (i * l) / 2, r = (j * w) / 2; o.push([s + f * c - r * n, x + f * n + r * c]); } return o; }
export function overlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const c of A) { const d = c[0] * nx + c[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const c of B) { const d = c[0] * nx + c[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a1 < b0 || b1 < a0) return false;
  } return true;
}
function collide(S) {
  const e = S.ego, box = corners(e.s, e.x, EGO.l, EGO.w, e.psi);
  for (const a of S.actors) {
    if (!a.solid || a.hidden || a.y > 1.3 || Math.abs(a.s - e.s) > 13 || Math.abs(a.x - e.x) > 9 || !overlap(box, corners(a.s, a.x, a.l, a.w, a.h + a.sway))) continue;
    const rs = e.v * Math.cos(e.psi) - a.u * Math.cos(a.h), rx = e.v * Math.sin(e.psi) + e.vy - a.u * Math.sin(a.h), side = Math.abs(a.s - e.s) < (EGO.l + a.l) / 2 - 0.8, rear = !side && a.s < e.s && dirOf(a) > 0;
    S.hit = { t: S.t, kind: a.kind, id: a.id, v: e.v, speed: Math.hypot(rs, rx * 0.6), side, rear, push: rear ? -4 : -14 };
    // changing lanes into someone, as opposed to being run into from behind
    S.hit.lane = side && Math.abs(e.v * Math.sin(e.psi)) > 0.4 && !a.lat && a.role === 'traffic' && Math.sign(a.x - e.x) === Math.sign(e.psi); a.a = 0; a.force = 0;
    // both cars carry on together after the impact instead of passing through each other
    const along = a.u * Math.cos(a.h), heavy = a.l > 2.4 && a.kind !== 'cow';
    if (heavy && !side) { const m = a.big || a.kind === 'bus' ? 0.85 : 0.5, vc = Math.max(0, e.v + (along - e.v) * m); e.v = vc; if (Math.abs(Math.sin(a.h)) < 0.6) { a.u = along < 0 ? 0 : vc; a.force = a.u ? S.hit.push = -4 : 0; } }
    break;
  }
}
export function step(S, inp, dt) {
  if (S.state === 'done') return; setCountry(S.country); const e = S.ego; S.t += dt; S.inp = inp; S.mu += (LOOKS[S.look].mu - S.mu) * Math.min(1, dt / 5);
  const H = S.hist; if (!H.length || S.t - H.at(-1).t > 0.05) { H.push({ t: S.t, v: e.v, x: e.x, a: e.a }); if (H.length > 60) H.shift(); }
  if (!S.hit) { director(S, dt); stage(S, dt); } if (!S.hit) always(S, dt);
  stepEgo(S, inp, ENVS[S.env], dt, easySpeed(S, S.ego.s)); stepActors(S, dt);
  const E = S.ev; if (E && E.onset !== null && !S.hit) { const tt = S.t - E.onset; if (E.lift === null && inp.thr <= 0) E.lift = tt; if (E.brake === null && inp.brk > 0.1 && !E.preBrk) { E.brake = tt; E.brakeM = S.dist - E.dist0; } if (E.steer === null && Math.abs(inp.steer) > 0.25 && Math.sign(inp.steer) !== E.preSt) E.steer = tt; }
  if (!S.hit) collide(S);
  if (S.hit && !S.hit.logged) { S.hit.logged = 1; const own = S.ev && S.ev.onset !== null && (!S.hit.id || S.ev.haz.includes(S.hit.id) || !S.hit.lane); if (own) { resolve(S, 'crash'); S.hit.event = 1; } else S.done.push({ id: null, name: S.hit.kind === 'edge' ? '撞上路边' : S.hit.rear ? '被后车追尾' : S.hit.lane ? '变道时撞上旁边的车' : '正常行驶中碰撞', how: 'crash', react: null, v0: e.v, t: S.t }); }
  if (S.hit && S.t - S.hit.t > 1.1) S.state = 'done';
  // recycle what is out of sight, keep the road populated
  S.pop = (S.pop || 0) + dt; if (S.pop > 0.2 && !S.frozen) { S.pop = 0; const F = FAR[S.env], B = BACK[S.env]; S.actors = S.actors.filter((a) => a.s > e.s - (B + 40) && a.s < e.s + F + 160 && !(a.role === 'crosser' && Math.abs(a.x) > 45)); populate(S, false); }
  if (e.s > (S.env === 'city' ? -900 : WRAP + 600)) { const d = WRAP; e.s -= d; for (const a of S.actors) a.s -= d; if (S.pk) S.pk -= d; if (S.ev && S.ev.hs) S.ev.hs -= d; }
}
// Replay from the moment the danger showed: how late could a full brake have started?
export function latestBrake(snap, max = 3) {
  const ok = (r) => { const S = structuredClone(snap); S.frozen = 1; const t0 = S.t; while (S.t - t0 < 7 && !S.hit && S.ego.v > 0.1) { const b = S.t - t0 >= r; S.set = b ? null : S.ego.v; step(S, { thr: 0, brk: b ? 1 : 0, steer: 0, hard: true }, 1 / 60); } return !S.hit || S.hit.rear; };
  let best = null; for (let i = 0; i / 10 <= max; i++) { const r = i / 10; if (ok(r)) best = r; else break; } return best;
}
