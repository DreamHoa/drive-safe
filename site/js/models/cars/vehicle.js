// A vehicle on the road from a prepared file: paint, turning wheels, lamps, plates, spray, three levels of detail.
import * as THREE from '../../../lib/three.module.js';
import { plateType } from '../../core/fleet.js';
import { M, blob, sprite } from '../kit/materials.js';
import { carPaint, finish, mixMat, withDirt } from '../kit/paint.js';
import { mesh } from '../kit/shape.js';
import * as T from '../kit/tex.js';
import { CAR, LAMPS } from './files.js';
import { plateMat, plateSize } from './plates.js';

let PLATES = 'cn';
export const setPlates = (c) => { PLATES = c; };
const DIRTY = [0.1, 0.22, 0.4, 0.75];

export function vehicle(file, color, id = Math.floor(T.rand() * 1e4)) {
  const c = CAR[file], g = new THREE.Group(), hi = new THREE.Group(), md = new THREE.Group(), lo = new THREE.Group(), m = c.meta, [r, f, big] = c.pl, S = [-1, 1]; g.add(hi, md, lo); md.visible = lo.visible = false;
  const vr = (id * 7 + 3) % 4, look = { file, variant: vr, seed: vr * 0.37 + 0.1, dirt: DIRTY[vr], l: m.l, fz: m.wheels ? m.wheels[0][2] : -m.l * 0.29, rz: m.wheels ? m.wheels[2][2] : m.l * 0.29, ao: c.ao, wear: c.wear, vao: !!m.gen }, P = carPaint(color, { ...look, kind: finish(color) });
  const skin = (q, w) => (q === 'paint' ? P : q === 'mix' ? mixMat({ ...look, wheel: w }) : q.transparent || q.userData.clean || q === M.led ? q : withDirt(q, look)), fill = (list, to, sh, w) => { for (const e of list) { const q = mesh(e.g, skin(e.m, w), 0, 0, 0, sh && !e.m.transparent); if (q.material.transparent) q.renderOrder = 2; q.receiveShadow = sh; to.add(q); } };
  fill(c.hi, hi, true); if (c.mid) fill(c.mid, md, true); fill(c.lo, lo, false);
  // wheels turn; at speed the spokes smear into a disc
  const wheels = []; if (c.wheel.length) for (const [x, y, z] of m.wheels) { const pivot = new THREE.Group(), spin = new THREE.Group(); fill(c.wheel, spin, true, true); pivot.position.set(x, y, z); if (x > 0) pivot.rotation.y = Math.PI; pivot.add(spin); g.add(pivot); wheels.push([spin, x > 0 ? 1 : -1, pivot]); }
  const type = plateType(PLATES, m), pm = plateMat(type), ps = plateSize[type === 'yellow' ? 'big' : type], pg = new THREE.PlaneGeometry(...ps), pr = mesh(pg, pm, 0, r[0], r[1], false), pf = mesh(pg, pm, 0, f[0], f[1], false); pf.rotation.y = Math.PI; pr.rotation.x = -(m.plate?.[3] ?? r[2] ?? 0); if (f[2]) pf.rotation.x = f[2]; hi.add(pr, pf); if (c.mid) { md.add(pr.clone(), pf.clone()); lo.add(pr.clone(), pf.clone()); }
  const gen = !!m.gen, L = gen ? M.lamp : { tail: M.tail, head: M.head }, lamp = {}; for (const k of LAMPS) if (c[k]) { const q = lamp[k] = mesh(c[k], L[k][0], 0, 0, 0, false); q.renderOrder = gen ? 0 : 3; g.add(q); }
  const t = c.tp, h = c.hp, TS = S.map((s) => sprite(g, 0xff2412, s * t[0], t[1], t[2] + 0.015, 1)), HS = S.map((s) => sprite(g, 0xfff0d8, s * h[0], h[1], h[2] - 0.015, 1)), IS = S.map((s) => sprite(g, 0xff9418, s * (t[0] + 0.1), t[1], t[2] + 0.01, 0.8)), IL = lamp.ind ? null : S.map((s) => { const q = mesh(new THREE.SphereGeometry(0.045, 10, 8), M.amber, s * (t[0] + 0.1), t[1], t[2] + 0.02, false); q.visible = false; g.add(q); return q; });
  if (lamp.ind) { g.remove(lamp.ind); const src = c.ind, side = (s) => { const p = src.attributes.position, ix = src.index, l = []; for (let i = 0; i < ix.count; i += 3) if (p.getX(ix.getX(i)) * s > 0) l.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); const q = src.clone(); q.setIndex(l); return q; }; c.indS ??= S.map(side); lamp.ind = S.map((s, i) => { const q = mesh(c.indS[i], M.lamp.ind[0], 0, 0, 0, false); g.add(q); return q; }); }
  const mist = [0, 1, 2].map((i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.mist, color: 0xc4ccd1, transparent: true, depthWrite: false, opacity: 0 })); o.visible = false; g.add(o); return o; });
  if (c.backZ) hi.add(mesh(new THREE.PlaneGeometry(2.2, 2.2), M.truckBack, 0, 2.02, c.backZ, false));
  const u = g.userData; u.level = -1;
  // far, sh: old switch; dz: distance in metres, picks one of three levels where the car has them
  u.lod = (far, sh, dz) => {
    const d = Math.abs(dz ?? (far ? 99 : 0)), lv = far && !(c.mid && dz > 0 && dz < 62) ? 2 : c.mid && d > 26 ? 1 : 0; if (u.level !== lv) { u.level = lv; hi.visible = lv === 0; md.visible = lv === 1; lo.visible = lv === 2; for (const w of wheels) w[2].visible = lv === 0; } if (u.sh !== sh) { u.sh = sh; for (const G of [hi, md]) for (const q of G.children) if (q.material !== M.truckBack && q.material !== pm && !q.material.transparent) q.castShadow = sh; }
  };
  // o: night, wet, blink, time, brake, ind, hazard, v; flash: high beam blinking at the player; front, back: which end the
  // player can see (left out: both); drl: daytime running lamps; dim: how much of a lamp gets through the fog
  u.lights = (o) => {
    if (!u.aim) { u.aim = 1; for (const s of HS) s.material.defines = { FACING: '-1.0' }; for (const s of TS) s.material.defines = { FACING: '1.0' }; for (const s of IS) s.material.color.setRGB(2.4, 1.05, 0.1); } // sprite shader in world.js
    if (o.time !== undefined) { const dt = Math.min(0.1, Math.max(0, o.time - (u.time ?? o.time))); u.time = o.time; if (dt) for (const [w, s] of wheels) w.rotation.x += s * (o.v || 0) * dt / m.wheels[0][1]; }
    const on = o.night || 0, dim = o.dim ?? 1, front = o.front !== false, back = o.back !== false, fl = !!o.flash && (o.time * 3) % 1 < 0.55; if (lamp.tail) lamp.tail.material = L.tail[o.brake && !(gen && lamp.brake) ? 2 : on ? 1 : gen && m.drlTail ? 1 : 0]; if (lamp.brake) lamp.brake.material = L.brake[o.brake ? 1 : 0]; if (m.glow) for (const q of u.lens ??= (() => { const l = []; g.traverse((e) => e.material === M.coverL && l.push(e)); return l; })()) q.material = M.coverLit[o.brake ? 2 : on ? 1 : 0]; if (lamp.head) lamp.head.material = L.head[on || fl ? 1 : 0]; if (lamp.drl) lamp.drl.material = L.drl[on ? 2 : 1];
    for (const s of TS) { s.visible = back && (!!o.brake || on > 0); s.scale.setScalar((big ? 1.1 : 1) * (o.brake ? 0.9 + on * 1.1 : 0.7)); s.material.opacity = (o.brake ? 0.45 + on * 0.5 : 0.5 * on) * dim * (gen ? 0.75 : 1); }
    for (const s of HS) { s.visible = front && (on > 0 || fl || (!!o.drl && !lamp.drl)); s.scale.setScalar(fl ? 2.4 + on * 2 : on > 0 ? 0.8 + on * 0.7 : 0.55); s.material.opacity = (fl ? 1 : on > 0 ? 0.4 + 0.6 * on : 0.6) * dim; const k = fl ? 4 + on * 4 : 1 + on * 0.8; s.material.color.setRGB(k, k * (fl ? 0.95 : 0.86), k * (fl ? 0.86 : 0.7)); }
    const nose = front && !back; S.forEach((s, i) => { const v = !!((o.hazard || o.ind * s > 0) && o.blink); IS[i].visible = v; if (lamp.ind) lamp.ind[i].material = M.lamp.ind[v ? 1 : 0]; else IL[i].visible = v; IS[i].scale.setScalar((nose ? 1.1 : 0.8) * (gen ? 0.5 + on * 0.4 : 1)); if (v) for (const q of IL ? [IS[i], IL[i]] : [IS[i]]) q.position.set(s * ((nose ? h : t)[0] + 0.1), (nose ? h : t)[1], nose ? h[2] - 0.02 : t[2] + 0.02); }); // indicators move to the end in view
    const sp = o.wet && o.v > 9 ? Math.min(1, (o.v - 8) / 24) * o.wet : 0; mist.forEach((q, i) => { q.visible = sp > 0.02 && u.level < 2; if (!q.visible) return; const k = (o.time * 2.3 + i / 3 + g.id * 0.37) % 1, w = (big ? 1.9 : 1.15); q.position.set(Math.sin(g.id + i * 2.1) * 0.35, 0.35 + k * 0.75 * w, m.l / 2 + 0.4 + k * 5.5 * w); q.scale.set((1.6 + k * 2.6) * w, (0.8 + k * 1.8) * w, 1); q.material.rotation = g.id + i + k; q.material.opacity = sp * 0.34 * Math.sin(k * Math.PI) * (big ? 1.25 : 1); });
  };
  u.lod(false, true, 0); u.lights({}); if (c.shadow) { const q = c.shadow.clone(); q.renderOrder = 1; g.add(q); return g; } return blob(g, m.l, m.w);
}
