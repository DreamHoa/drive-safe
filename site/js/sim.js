// Free-drive simulation: ties together the player's car, the traffic and the dangers.
// Pure data and maths, no graphics, so it can be tested on its own.
import { G, KMH, VMAX, EGO, newEgo, stepEgo, thrust, drag } from './ego.js';
import { WRAP, CROSS, ENVS, LOOKS, LEVELS, FAR, BACK, rnd, range, byID, gapTo, gapBehind, dirOf, leader, chaser, laneFree, laneOf, halfW, freeSide, me, populate, stepActors, setCountry, easySpeed } from './traffic.js';
import { EVENTS, byId, cancel } from './events.js';
import { always } from './events-more.js';
import { atJunction, isCity, phase, stopLine, upcoming } from './signals.js';
import { approach, turnStep } from './routes.js';
import { crossTraffic } from './cross-traffic.js';
import { startNetwork, driveNetwork } from './network-drive.js';
import { seedNetwork, flow, signalAhead } from './network-traffic.js';
import { localTransport } from './ph-life.js';
import { streetLife, neighbours } from './street.js';
export { G, KMH, VMAX, EGO, thrust, drag, WRAP, CROSS, ENVS, LOOKS, LEVELS, EVENTS, byId, rnd, gapTo, gapBehind, leader, chaser, laneFree, laneOf, halfW, freeSide, me, easySpeed };

// ---- which danger comes next --------------------------------------------
function watch(S, E, dt) { // follow a danger that is under way until it is over
  const tt = S.t - E.onset, e = S.ego; let risk = false;
  for (const id of E.haz) {
    const a = byID(S, id); if (!a || a.hidden) continue; const dx = a.x - e.x, near = Math.abs(dx) < Math.max(a.w / 2, a.u < 1 && a.l < 6 ? halfW(a) : 0) + EGO.w / 2 + 0.35;
    if (E.rear) { const g = gapBehind(S, a), cl = a.u - e.v; if (near && g > -1 && g < E.minGap) { E.minGap = Math.max(0, g); E.minKind = a.kind; } if (g > -EGO.l - a.l && (near || g < 1) && (cl > 0.5 || g < 0)) risk = true; if (g > 0 && cl > 1 && g / cl < 5) risk = true; continue; }
    const g = gapTo(S, a), side = a.u * Math.sin(a.h); if (g < -EGO.l - a.l - 1) continue; const cl = e.v - a.u * Math.cos(a.h);
    if (near && g > -1) { if (g < E.minGap) { E.minGap = Math.max(0, g); E.minKind = a.kind; } if (cl > 0.5) E.minTTC = Math.min(E.minTTC, g / cl); }
    if ((near || Math.sign(side) === -Math.sign(dx) || (a.lat && Math.abs(a.lat.x1 - e.x) < 2)) && cl > 0.6 && g / cl < 4.5) risk = true; if (g < 1 && g > -EGO.l - a.l && Math.abs(dx) < 3.2) risk = true;
  }
  E.calm = risk ? 0 : E.calm + dt; if ((E.calm > 1.1 && tt > 1.6) || tt > (E.rear ? 16 : 11)) resolve(S, 'avoid');
}
const pool = (S) => EVENTS.filter((d) => (!isCity(S) || !['amber_stop', 'red_runner', 'left_turn'].includes(d.id)) && d.env.includes(S.env) && (!d.looks || d.looks.includes(S.look)) && (!d.fits || d.fits(ENVS[S.env])) && (!S.only || d.id === S.only));
const seenBy = (S) => (d) => (S.used[d.id] || 0) + (S.tries[d.id] || 0) * 0.4;
// Between dangers the traffic quietly moves towards the scenes that have come up least: a lorry turns up
// further on, a car merges in front. All of it is ordinary driving and none of it is a danger by itself.
function stage(S, dt) {
  S.cruise = Math.max(S.ego.v, ENVS[S.env].limit * KMH * 0.75, (S.cruise || 0) - dt * 0.1); // the speed the player has been driving at lately
  S.stT = (S.stT || 0) + dt; if (S.stT < 0.4 || S.ev || S.next > S.t + (S.level === 'natural' ? 6 : 30) || (S.env === 'hwy' && S.ego.v < 17)) return; // let a hold-up dissolve first
  S.stT = 0; const n = seenBy(S);
  const L = pool(S).filter((d) => d.stage).sort((a, b) => n(a) - n(b)); for (const d of L.slice(0, 2)) if (n(d) <= n(L[0]) + 1) d.stage(S);
}
function director(S, dt) {
  if (S.ev) {
    const E = S.ev; byId[E.id].tick(S, E, S.t - E.t0); if (S.ev !== E) return;
    if (E.onset === null) { if (S.t - E.t0 > (byId[E.id].patience ?? 50) || (byId[E.id].patience && S.ego.v < 4)) cancel(S); } // the moment has passed
    else watch(S, E, dt); return;
  }
  // Waiting in a queue should not use up the entire quiet stretch.
  if (S.level === 'natural' && S.ego.v < 2) {
    S.next = Math.max(S.t + 3, S.next + dt);
    return;
  }
  if (S.t < S.next) return; S.tick += dt; if (S.tick < 0.1) return; S.tick = 0;
  const all = pool(S); if (!all.length) return;
  // Read the situation first: dangers that need what the player is doing right now (following,
  // overtaking a lorry, reaching a junction) get a head start; whatever has come up least goes first,
  // so a long drive meets every kind.
  if (S.waitT === null) S.waitT = S.t; const waited = S.t - S.waitT, seen = seenBy(S), f = leader(S), open = !f || f.gap > 90, least = Math.min(...all.map(seen)), W = LEVELS[S.level].wait;
  const list = all.filter((d) => S.only || seen(d) <= least + (waited > 20 ? 99 : waited > W ? 1.5 : 0.5) + (d.sit && waited > W * 0.5 ? 1 : 0)).map((d) => [d, seen(d) + rnd(S) * 0.6 - (d.sit ? 0.9 : 0) - (d.clear && open ? 0.7 : 0)]).sort((a, b) => a[1] - b[1]);
  for (const [d] of list) { const E = { id: d.id, t0: S.t, onset: null, haz: [], minGap: 1e9, minTTC: 1e9, calm: 0, brake: null, steer: null, lift: null }; S.ev = E; if (d.arm(S, E) !== false) {
    // whoever follows the player usually has their eyes on the road as well and drops back a little
    if (!d.rear) for (const a of S.actors) if (a.role === 'traffic' && Math.abs(a.x - S.ego.x) < 2 && gapBehind(S, a) > -2 && gapBehind(S, a) < 70 && rnd(S) < 0.75) a.wary = S.t + 14;
    S.tries[d.id] = (S.tries[d.id] || 0) + 1; return; } S.ev = null; }
}
function resolve(S, how) {
  const E = S.ev, acts = [E.brake, E.steer].filter((v) => v !== null), first = acts.length ? Math.min(...acts) : null, early = E.preBrk || (first !== null && first < 0.12); S.tries[E.id] = 0;
  S.done.push({ id: E.id, name: byId[E.id].name, how, rear: !!E.rear, react: early ? null : first, early, brake: E.brake, steer: E.steer, lift: E.lift, v0: E.v0, gap0: E.gap0, rel0: E.rel0, minGap: E.minGap < 1e8 ? E.minGap : null, minKind: E.minKind, brakeM: E.brakeM ?? null, dist: S.dist - E.dist0, t: S.t });
  for (const a of S.actors) if ([E.a, E.b].includes(a.id) && a.role === 'traffic') { if (a.force !== undefined && a.force < 0) a.release = S.t + 0.8; else { a.force = undefined; a.script = 0; } a.blind = undefined; a.flash = a.horn = false; a.rush = 0; }
  if (E.ids) for (const a of S.actors) if (E.ids.includes(a.id)) a.release = S.t + 1; // the queue starts moving again
  for (const a of S.actors) if (a.role === 'static' || a.role === 'debris') a.leave ??= S.t + (a.role === 'debris' ? 4 : 5); // broken-down cars get going again, debris is cleared
  if (how === 'avoid') for (const a of S.actors) if (a.role === 'crosser' && (E.haz.includes(a.id) || a.id === E.p)) a.go = S.t + 0.9; // whoever froze now clears the road
  S.ev = null; S.hold = null; S.waitT = null;
  S.next = S.t + restTime(S);
}

// These are minimum gaps. A suitable traffic situation still has to arise.
// Short pairs are possible, but never three in a row or two long lulls in a row.
function restTime(S) {
  const R = LEVELS[S.level];
  if (S.level !== 'natural') return rnd(S) < R.chain ? range(S, 0.4, 1) : range(S, ...R.rest);
  const roll = rnd(S);
  const gap = roll < 0.2 && S.lastGap !== 'short' ? 'short'
    : roll > 0.74 && S.lastGap !== 'long' ? 'long' : 'normal';
  S.lastGap = gap;
  if (gap === 'short') return range(S, 9, 16);
  if (gap === 'long') return range(S, 54, 82);
  return range(S, ...R.rest);
}

// ---- drive --------------------------------------------------------------
export function createDrive({ env, look = 'day', level = 'max', only = null, seed = 1, used = {}, side = 'R', country = 'cn', at = null }) { // at: start at this s instead of somewhere along the road
  // A targeted exercise should not make the driver wait for a quiet stretch.
  if (only && level === 'natural') level = 'max';
  setCountry(country);
  const V = ENVS[env].start * KMH, S = { env, look, level, only, side, country, seed: seed | 0, lightOffset: (seed >>> 0) % 46, linkAt: env === 'hwy' ? 1100 : 650, t: 0, dist: 0, actors: [], hist: [], nextId: 1, want: {}, used, tries: {}, done: [], ev: null, hold: null, next: 0, tick: 0, waitT: null, hit: null, scrape: 0, state: 'drive', inp: { thr: 0, brk: 0, steer: 0 }, mu: LOOKS[look].mu, set: null, ego: newEgo(V) };
  if (env === 'network') { startNetwork(S); seedNetwork(S); return S; }
  rnd(S); const r = rnd(S); S.ego.s = env === 'city' ? -WRAP + CROSS * Math.floor(r * 65) + 20 : 600 + Math.floor(r * (env === 'hwy' ? 20 : 38)) * 420; // in town just past a junction
  if (at !== null) S.ego.s = at; else for (let i = 0; i < 20 && env !== 'city' && easySpeed(S, S.ego.s) < V; i++) S.ego.s += 20; S.ego.v = Math.min(V, easySpeed(S, S.ego.s)); // not in the middle of a sharp bend
  S.next = only ? 3 : level === 'natural' ? range(S, 16, 35) : range(S, 4, 8); populate(S, true); neighbours(S); return S;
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
    if (!a.solid || a.hidden || Math.abs(a.y - (e.y || 0)) > 1.3 || Math.abs(a.s - e.s) > 13 || Math.abs(a.x - e.x) > 9 || !overlap(box, corners(a.s, a.x, a.l, a.w, a.h + a.sway))) continue;
    if (S.env === 'network') {
      const relative = a.h - e.psi, dx = a.x-e.x, ds = a.s-e.s;
      const forward = dx * Math.sin(e.psi) + ds * Math.cos(e.psi);
      const speed = Math.hypot(e.v - a.u*Math.cos(relative), e.vy - a.u*Math.sin(relative));
      const side = Math.abs(forward) < (a.l + EGO.l)/2 - 1;
      const rear = !side && forward < 0 && Math.cos(relative) > 0;
      S.hit = { t: S.t, kind: a.kind, id: a.id, v: e.v, speed, side, rear, push: -12 };
      e.v *= 0.3; break;
    }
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
function recordHit(S) {
  if (S.hit && !S.hit.logged) { S.hit.logged = 1; const own = S.ev && S.ev.onset !== null && (!S.hit.id || S.ev.haz.includes(S.hit.id) || !S.hit.lane); if (own) { resolve(S, 'crash'); S.hit.event = 1; } else S.done.push({ id: null, name: S.hit.kind === 'edge' ? '撞上路边' : S.hit.rear ? '被后车追尾' : S.hit.lane ? '变道时撞上旁边的车' : '正常行驶中碰撞', how: 'crash', react: null, v0: e.v, t: S.t }); }
  if (S.hit && S.t - S.hit.t > 1.1) S.state = 'done';
}

function stepNetwork(S, inp, dt) {
  const light = signalAhead(S);
  driveNetwork(S, inp, dt);
  if (light?.colour === 'red' && light.dist >= 0 && signalAhead(S)?.dist < 0) S.redUntil = S.t + 3;
  flow(S, dt);
  if (!S.hit) collide(S);
  recordHit(S);
}

export function step(S, inp, dt) {
  if (S.state === 'done') return; setCountry(S.country); const e = S.ego; S.t += dt; S.inp = inp; S.mu += (LOOKS[S.look].mu - S.mu) * Math.min(1, dt / 5);
  if (S.env === 'network') return stepNetwork(S, inp, dt);
  const H = S.hist; if (!H.length || S.t - H.at(-1).t > 0.05) { H.push({ t: S.t, v: e.v, x: e.x, a: e.a }); if (H.length > 60) H.shift(); }
  if (S.level === 'natural' && !S.hit) approach(S);
  const city = isCity(S), junction = city && atJunction(S);
  if (!S.hit && S.level === 'natural' && S.country === 'ph' && S.env !== 'hwy') localTransport(S);
  if (!S.hit && !S.frozen && city) { streetLife(S); crossTraffic(S); }
  if (!S.hit) {
    if ((junction || S.route || S.exitTo || S.actors.some(a => a.service != null)) && !S.ev) S.next = Math.max(S.next, S.t + 3);
    else { director(S, dt); stage(S, dt); }
    always(S, dt);
  }
  const bumper = e.s + EGO.l / 2;
  if (S.turn) turnStep(S, inp, dt);
  else stepEgo(S, inp, ENVS[S.env], dt, easySpeed(S, S.ego.s));
  if (junction && !S.hit) {
    const c = upcoming(bumper), line = c - stopLine(S);
    if (bumper < line && e.s + EGO.l / 2 >= line && phase(S, c).main === 'red') S.redUntil = S.t + 3;
  }
  stepActors(S, dt);
  const E = S.ev; if (E && E.onset !== null && !S.hit) { const tt = S.t - E.onset; if (E.lift === null && inp.thr <= 0) E.lift = tt; if (E.brake === null && inp.brk > 0.1 && !E.preBrk) { E.brake = tt; E.brakeM = S.dist - E.dist0; } if (E.steer === null && Math.abs(inp.steer) > 0.25 && Math.sign(inp.steer) !== E.preSt) E.steer = tt; }
  if (!S.hit) collide(S);
  recordHit(S);
  // recycle what is out of sight, keep the road populated
  S.pop = (S.pop || 0) + dt; if (S.pop > 0.2 && !S.frozen) { S.pop = 0; const F = FAR[S.env], B = BACK[S.env]; S.actors = S.actors.filter((a) => !(a.role === 'cross' && a.hidden) && a.s > e.s - (B + 40) && a.s < e.s + F + 160); populate(S, false); neighbours(S); }
  if (e.s > (S.env === 'city' ? -900 : WRAP + 600)) { const d = WRAP; e.s -= d; for (const a of S.actors) { a.s -= d; if (a.service != null) a.service -= d; if (a.served != null) a.served -= d; } if (S.pk) S.pk -= d; if (S.lastBlock !== undefined) S.lastBlock -= d / CROSS; if (S.ev && S.ev.hs) S.ev.hs -= d; }
}
// Replay from the moment the danger showed: how late could a full brake have started?
export function latestBrake(snap, max = 3) {
  const ok = (r) => { const S = structuredClone(snap); S.frozen = 1; const t0 = S.t; while (S.t - t0 < 7 && !S.hit && S.ego.v > 0.1) { const b = S.t - t0 >= r; S.set = b ? null : S.ego.v; step(S, { thr: 0, brk: b ? 1 : 0, steer: 0, hard: true }, 1 / 60); } return !S.hit || S.hit.rear; };
  let best = null; for (let i = 0; i / 10 <= max; i++) { const r = i / 10; if (ok(r)) best = r; else break; } return best;
}
