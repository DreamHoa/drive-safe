// Stills of the game's roads without a browser: the game's own World draws them, only the browser around it is replaced (dom.mjs).
//   RIG=folder node test/still/still.mjs out-folder [names, comma separated | all]     SCENES='{"name":{...}}' for scenes by hand     WxH=1600x900
// country cn|ph, env hwy|city|rural, look day|overcast|rain|dusk|night|fog, s metres along the road, cars [[kind, x, metres ahead, extra]], side L|R, free [x, y, metres ahead, yaw, pitch, fov]
import { screen, save } from './dom.mjs'; import fs from 'fs'; import path from 'path'; import * as THREE from '../../site/lib/three.module.js';
const { World } = await import('../../site/js/view/world.js'), { reseed } = await import('../../site/js/models/kit/tex.js'), [W, H] = (process.env.WxH || '1600x900').split('x').map(Number), out = process.argv[2] || '/tmp/still', only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null; fs.mkdirSync(out, { recursive: true });
globalThis.innerWidth = W; globalThis.innerHeight = H;
const t0 = Date.now(), lap = () => ((Date.now() - t0) / 1000).toFixed(0) + 's', w = new World(screen(W, H)); await w.load(() => {}); console.log('loaded', lap());
const L = { sedan: 4.7, sedanL: 4.95, suv: 4.6, evsuv: 5.05, ev: 4.95, hatch: 4.2, mpv: 4.5, wagon: 4.6, taxi: 4.55, truck: 9.6, flatbed: 9.6, bus: 11.5, jeepney: 6.4 }, COL = [0xe9eaeb, 0x23262b, 0x8d9297, 0x1f3a63, 0xe4e6e7, 0x5a5e63, 0x7a1518]; let id = 0;
const lane = [['sedanL', 0, 24], ['truck', -3.05, 95, { h: Math.PI }], ['hatch', -3.05, 48, { h: Math.PI }]], street = [['evsuv', 0, 17], ['suv', 2.42, 9.5, { role: 'parked' }], ['sedan', 2.42, 24, { role: 'parked' }], ['ev', -3, 21, { h: Math.PI }], ['suv', -3, 47, { h: Math.PI }], ['taxi', 0, 40]], three = [['sedanL', 0, 30], ['truck', 3.75, 45], ['suv', -3.75, 18]];
const scenes = {
  hwy: { env: 'hwy', cars: three }, hwyrain: { env: 'hwy', look: 'rain', cars: three }, hwydusk: { env: 'hwy', look: 'dusk', cars: three }, hwynight: { env: 'hwy', look: 'night', cars: three }, hwyover: { env: 'hwy', look: 'overcast', s: 2600 },
  city: { env: 'city', cars: street }, city2: { env: 'city', s: 2300 }, cityrain: { env: 'city', look: 'rain', cars: street }, citydusk: { env: 'city', look: 'dusk', cars: street }, citynight: { env: 'city', look: 'night', cars: street }, cityover: { env: 'city', look: 'overcast', cars: street },
  rural: { env: 'rural', cars: lane }, rural2: { env: 'rural', s: 2600 }, ruralrain: { env: 'rural', look: 'rain', cars: lane }, ruraldusk: { env: 'rural', look: 'dusk', cars: lane }, ruralnight: { env: 'rural', look: 'night', cars: lane }, ruralover: { env: 'rural', look: 'overcast', s: 2450 },
  phrural: { country: 'ph', env: 'rural', cars: lane }, phcity: { country: 'ph', env: 'city', s: -4960, cars: street }, phhwy: { country: 'ph', env: 'hwy', cars: three },
};
export async function shot(name, o) {
  const env = o.env || 'rural', look = o.look || 'day', cty = o.country || 'cn'; if (cty !== 'cn') await w.loadCountry(cty, () => {});
  const s0 = o.s ?? 2130, ego = { s: s0, x: o.x || 0, v: o.v ?? 16, psi: 0, st: 0, p: 0, a: 0, ay: 0, skid: 0 };
  const actors = (o.cars || []).map(([kind, x, ds, more], i) => ({ id: ++id, kind, x, y: 0, s: s0 + ds, u: 14, h: 0, sway: 0, l: L[kind] || 1, w: 1.85, color: COL[i % COL.length], brake: false, ind: 0, hazard: false, role: 'traffic', ...more }));
  const S = { env, look, side: o.side || 'R', ego, actors, t: 20, hit: null }; w.mirrorOn = o.mirror !== false; w.calm = true; w.resize(W, H); reseed(env.length * 1000 + 7); w.setScene(env, look, o.side || 'R', cty); w.headTarget = o.head || 0;
  for (let k = 0; k < 40; k++) w.sync(S, 1 / 60, 20 + k / 60); let calls = [], tris = [];
  if (o.free) { const [x, y, a, yaw = 0, pitch = 0, fov = 50] = o.free, C = w.cam; w.render(); w.sync(S, 1 / 60, 21); w.mirrorOn = false; C.position.set(x, y, -s0 - a); C.rotation.set(pitch, yaw, 0); C.fov = fov; C.updateProjectionMatrix(); w.carG.scale.setScalar(0.0001); w.fx.uReflOn.value = 0; w.draw(C, w.rt, 0); w.shade?.(true); w.r.setRenderTarget(null); w.r.render(w.pscene, w.pcam); w.carG.scale.setScalar(1); }
  else for (let k = 0; k < (o.frames || 3); k++) { w.render(); calls.push(w.r.info.render.calls); tris.push(w.r.info.render.triangles); }
  await save(w.r, W, H, path.join(out, name + (process.env.EXT || '.png'))); for (const [k, js] of Object.entries(JSON.parse(process.env.TRY || '{}'))) { new Function('w', 'THREE', js)(w, THREE); w.render(); await save(w.r, W, H, path.join(out, name + '-' + k + (process.env.EXT || '.png'))); } // TRY='{"name":"javascript with w, THREE"}': the same picture again after a change, one on top of the other
  console.log(name.padEnd(12), lap(), 'calls', calls.join(' '), 'tris', tris.join(' '));
}
const list = process.env.SCENES ? JSON.parse(process.env.SCENES) : scenes; for (const [n, o] of Object.entries(list)) if (!only || only.includes(n)) await shot(n, o); process.exit(0);
