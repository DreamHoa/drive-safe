// Vehicles that only drive in the Philippines. ph.js loads this file with its roads; free() takes everything back.
// Models are made by build/ph/cars.py + carspack.mjs in the same format as the project's cars, so vehicle() of models.js gives
// them lamps, turning wheels, plates and three levels of detail. Two more materials: "art" (painted panels), "folk" (people).
import { asset, data } from './core/assets.js';
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { BASE, CAR, LOCAL, prepCar } from './models.js';

const MODELS = ['jeepney'], PICS = ['jeep0', 'jeep1', 'jeep2', 'folk'];
export const FILES = MODELS.length + PICS.length + 1;
const TX = {}, MAT = {}, mine = []; let ready = null;

export function loadCars(tick = () => {}) {
  return (ready ??= (async () => {
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), TL = new THREE.TextureLoader(), meta = await data(BASE + 'models/ph/cars.json'); tick();
    await Promise.all(PICS.map(async (n) => { const t = await asset(BASE + 'img/ph/' + n + '.webp', (u) => TL.loadAsync(u)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; TX[n] = t; tick(); }));
    for (let i = 0; i < 3; i++) MAT['jeep' + i] = new THREE.MeshStandardMaterial({ map: TX['jeep' + i], vertexColors: true, roughness: i ? 0.38 : 0.34, metalness: i ? 0.05 : 0.62 }); // the first one is bare stainless steel
    MAT.folk = new THREE.MeshStandardMaterial({ map: TX.folk, vertexColors: true, roughness: 0.9, alphaTest: 0.4, side: THREE.DoubleSide }); MAT.folk.userData.clean = 1;
    const cib = self.createImageBitmap; try { self.createImageBitmap = undefined; } catch { /* read-only here */ } // the published page may not fetch blob: pictures, so they have to go through <img> (as in models.js)
    try { await Promise.all(MODELS.map(async (n) => { const g = await asset(BASE + `models/ph/${n}.glb`, (u) => L.loadAsync(u)), c = prepCar(n, g.scene, meta[n]); for (const k of ['hi', 'mid', 'lo']) for (const e of c[k] || []) { if (e.m.name === 'folk') e.m = MAT.folk; } put(n, c); tick(); })); } finally { try { self.createImageBitmap = cib; } catch { /* same */ } }
    for (let i = 0; i < 3; i++) { const c = { ...CAR.jeepney, name: 'jeepney' + i }; for (const k of ['hi', 'mid', 'lo']) c[k] = c[k].map((e) => (e.m.name === 'art' ? { ...e, m: MAT['jeep' + i] } : e)); put(c.name, c); }
    Object.assign(LOCAL, { jeepney: (a, K) => K.vehicle('jeepney' + (a.id % 3), 0xffffff) });
  })());
}
const put = (n, c) => { CAR[n] = c; mine.push(n); };
export function freeCars() {
  for (const k in LOCAL) delete LOCAL[k]; const seen = new Set();
  for (const n of mine) { const c = CAR[n]; if (c) for (const k of ['hi', 'mid', 'lo', 'wheel']) for (const e of c[k] || []) seen.add(e.g); for (const k of ['tail', 'brake', 'ind', 'head', 'drl']) if (c?.[k]) seen.add(c[k]); delete CAR[n]; }
  for (const g of seen) g.dispose(); mine.length = 0; for (const n in MAT) { MAT[n].dispose(); delete MAT[n]; } for (const n in TX) { TX[n].dispose(); delete TX[n]; } ready = null;
}
