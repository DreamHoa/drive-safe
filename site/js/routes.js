// The simulation always drives on the right. Buttons are mirrored in game.js.
import { EGO, forward } from './ego.js';
import { clamp, ENVS } from './traffic.js';
import { CROSS, phase, stopLine, upcoming } from './signals.js';

export const distanceToLine = S => upcoming(S.ego.s) - S.ego.s - stopLine(S) - EGO.l / 2;
export function destination(S, dir) {
  if (!dir) return S.env;
  if (S.env !== 'city') return 'city';
  const block = Math.abs(upcoming(S.ego.s) / CROSS);
  return (block % 2 ? -1 : 1) === dir ? 'rural' : 'city';
}

export function optionsOpen(S) {
  if (S.env === 'network' || S.level !== 'natural' || S.only || S.ev || S.hit || S.turn || S.exitTo) return false;
  if (S.env !== 'city') return S.linkAt - S.dist <= (S.env === 'hwy' ? 320 : 180);
  const d = distanceToLine(S);
  return d >= 0 && d <= 105;
}

export function selectRoute(S, dir) {
  if (!optionsOpen(S) || (S.env !== 'city' && dir < 0)) return;
  S.route = dir;
  if (dir && S.env === 'city') S.set = null;
  S.routeNote = '';
}

function priority(S, dir, c) {
  const ph = S.country === 'ph', road = ENVS.city;
  for (const a of S.actors) {
    if (!a.solid || a.hidden || a.role === 'parked') continue;
    const ds = a.s - c;
    if (a.role === 'cross') {
      if (!a.waitSide && Math.abs(ds) < 6 && (a.x - road.mid) * Math.sign(a.h) < 12) return '等横向来车通过';
    } else if (dir < 0 && Math.cos(a.h) < 0 && ds > -4 - a.l / 2 &&
        ds < a.l / 2 + Math.max(ph ? 14 : 21, a.u * (ph ? 4.5 : 5.6))) return '让对向车先行';
    else if (dir > 0 && a.role === 'rider' && a.u > 0.5 && a.x > S.ego.x &&
        ds > -stopLine(S) - 7 && ds < 1) return S.side === 'L' ? '让左侧骑手先行' : '让右侧骑手先行';
    else if (Math.abs(a.x - S.ego.x) < 1.6 && a.s > S.ego.s && ds < 3 && a.u < 2) return '等前车驶离';
  }
  return '';
}

// A chosen turn provides speed assistance only in the correct lane. The
// driver still has to brake for the queue and press the accelerator to go.
export function approach(S) {
  const e = S.ego, dir = S.route;
  S.turnLimit = undefined;
  if (S.env !== 'city') {
    if (S.dist < S.linkAt) return;
    if (dir && !S.ev && !S.hit && (S.env !== 'hwy' || Math.abs(e.x - 3.75) < 1.35)) S.exitTo = 'city';
    if (dir && !S.exitTo) S.missedUntil = S.t + 2.5;
    S.linkAt += S.env === 'hwy' ? 2100 : 1200;
    S.route = 0;
    return;
  }
  if (!dir || S.hit || S.turn) return;
  const c = upcoming(e.s), d = distanceToLine(S);
  const x = dir < 0 ? ENVS.city.lanes[0] : 0;
  const ph = S.country === 'ph', speed = ph && dir > 0 ? 3.8 : 5.3;
  const aligned = Math.abs(x - e.x) < 0.85 && Math.abs(e.psi) < 0.22;
  if (d < -0.1 || S.ev) { S.missedUntil = S.t + 2.5; S.route = 0; S.routeNote = ''; return; }
  if (!aligned) { S.routeNote = ph ? '请回到本车道' : '请进入转弯侧车道'; return; }
  const wait = phase(S, c).main !== 'green' ? '等绿灯' : priority(S, dir, c);
  const target = wait ? 0 : speed;
  S.routeNote = d > 35 ? '提前减速，在线前确认方向' : wait || '踩油门通过，辅助转向';
  if (d > 42) return;
  // A safe approach envelope, including stopping short of the line. No
  // teleport or late turn if the driver changes lanes too late at high speed.
  const limit = Math.sqrt(target ** 2 + 4.6 * Math.max(0, d - 1));
  S.turnLimit = clamp((limit - e.v) * 3, -4.2, 4);
  if (wait || d > 0.6 || e.v < 0.1 || e.v > speed + 1.5) return;
  const radius = dir > 0 ? (ph ? 4.5 : 6.6) : (ph ? 7.4 : 12.5);
  const start = c - dir * (ph ? 1.58 : 2.15) - radius;
  S.turn = { dir, speed, radius, start, x: e.x, progress: e.s - start, dest: destination(S, dir) };
  S.set = null;
}

// Straight lead-in, a quarter-circle tangent to both roads, then enough
// straight side street to see the new heading before the segment changes.
export function turnStep(S, inp, dt) {
  const e = S.ego, q = S.turn;
  S.set = null;
  const power = forward(S, inp, dt, q.speed);
  const accel = Math.min(power, Math.max(-3.5, (q.speed - e.v) * 2));
  const old = e.v;
  e.v = Math.max(0, old + accel * dt);
  const ds = (old + e.v) * dt / 2;
  S.dist += ds; q.progress += ds;
  const angle = clamp(q.progress / q.radius, 0, Math.PI / 2);
  const out = Math.max(0, q.progress - q.radius * Math.PI / 2);
  const k = angle > 0 && out === 0 ? q.dir / q.radius : 0;
  e.s = q.start + Math.min(q.progress, 0) + q.radius * Math.sin(angle);
  e.x = q.x + q.dir * (q.radius * (1 - Math.cos(angle)) + out);
  e.psi = q.dir * angle; e.r = k * e.v; e.vy = e.beta = e.skid = 0;
  e.a = (e.v - old) / Math.max(dt, 1e-6); e.ay = e.r * e.v;
  e.dl += (Math.atan(2.7 * k) - e.dl) * Math.min(1, dt * 8);
  e.st = e.dl / 0.52;
  if (out > 8) S.exitTo = q.dest;
}
