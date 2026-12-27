import { along, locate, roads, surface } from './network.js';
import { EGO, stepEgo } from './ego.js';

export function roadHere(e) {
  const p = locate(e.x, e.s);
  return p && { ...p, ...surface(p.id, e.x, e.s) };
}

export function settle(e, p) {
  const angle = e.psi - p.h;
  e.y = p.y;
  e.pitch = Math.atan(p.grade * Math.cos(angle));
  e.bank = Math.atan(p.grade * Math.sin(angle));
  e.tunnel = !!p.tunnel;
}

export function startNetwork(S) {
  S.level = 'natural'; S.next = Infinity;
  Object.assign(S.ego, { x: 1.8, s: -156 });
  settle(S.ego, roadHere(S.ego));
  return S;
}

// Explicit recovery, including when the car is pointing at the end of a T.
// Never pull a moving car back to the centre line on release of the wheel.
export function recover(S, retry = false) {
  if (S.env !== 'network' || (S.hit && !retry)) return false;
  const e = S.ego, p = locate(e.x, e.s);
  if (!p) return;
  const dir = roads[p.id].oneWay || Math.cos(e.psi - p.h) >= 0 ? 1 : -1;
  const choices = retry ? [-30, -45, -60, -15, 15, 30, 45] : [0, -12, 12, -24, 24, -36, 36];
  for (const move of choices) {
    const q = along(p.id, p.d + dir * move, roads[p.id].oneWay ? 0 : dir * 1.8);
    if (S.actors.some(a => a.solid && Math.hypot(a.x - q.x, a.s - q.s) < a.l / 2 + 5)) continue;
    Object.assign(e, { x: q.x, s: q.s, psi: q.h + (dir < 0 ? Math.PI : 0),
      v: 0, r: 0, dl: 0, vy: 0, th: 0, beta: 0, a: 0, ay: 0 });
    S.set = null; S.scrape = 0; S.redUntil = 0;
    S.hit = null; S.state = 'drive'; S.planAt = 0;
    settle(e, roadHere(e)); return true;
  }
}

export function driveNetwork(S, inp, dt) {
  const e = S.ego, x = e.x, s = e.s;
  stepEgo(S, inp, null, dt);
  const p = roadHere(e);
  S.scrape = Math.max(0, S.scrape - dt * 3);
  // The same boundary encloses the outer parapet and the central reservation.
  const median = p?.id === 'main' && p.half > 8 && Math.abs(p.lateral) < EGO.w / 2 + 0.23;
  if (!p || p.clearance < EGO.w / 2 || median) {
    e.x = x; e.s = s;
    const impact = p ? Math.abs(e.v * Math.sin(e.psi - p.h)) : e.v;
    if (!S.hit && (impact > 3.2 || e.v > 10)) {
      S.hit = { t: S.t, kind: 'edge', v: e.v, speed: Math.max(impact, e.v * 0.4) };
    }
    e.v = e.vy = e.r = 0; S.scrape = 1; S.set = null;
    return;
  }
  settle(e, p);
}
