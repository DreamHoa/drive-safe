import { GLTFLoader } from '../../../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../../../lib/meshopt_decoder.module.js';
import * as THREE from '../../../lib/three.module.js';
import { asset, data } from '../../core/assets.js';
import { FILES as CARFILES, loadCars, freeCars } from '../../models/cars/jeepney.js';
import { BASE } from '../../models/kit/files.js';
import { FILES as OWN, loadOwn, forget } from '../kit/model.js';
import { trim } from './kit.js';
import { PLANT } from './plants/index.js';

const SHEETS = ['city', 'rural', 'props', 'veh', 'sky'], GLOW = ['city', 'rural', 'sky']; // pictures, and those with lit windows at night
export const PARKED = ['jeepney', 'trike', 'moto', 'stall', 'guard']; // share the picture 'veh'
export const TX = {}, GEO = {};
let SIGN = null, SLOT = null, PLOT = null, ready = null;
export const FILES = SHEETS.length + GLOW.length + 7 + CARFILES + OWN('ph');

export function loadPH(tick = () => {}) {
  return (ready ??= (async () => {
    const TL = new THREE.TextureLoader(), tex = async (n, o = {}) => { const t = await asset(BASE + 'img/ph/' + n + '.webp', (u) => TL.loadAsync(u)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; t.flipY = !o.sheet; TX[n] = t; tick(); }, json = (f) => data(BASE + f);
    const model = async () => { const g = await asset(BASE + 'models/ph/ph.glb', (u) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u)); g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const q = new THREE.BufferGeometry(); q.setIndex(o.geometry.index); for (const k of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } q.applyMatrix4(o.matrixWorld); if (o.name === 'billboard') trim(q, -13); if (PLOT[o.name]) { const [, x, y, turn, W, H] = PLOT[o.name], uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, x + W * (turn ? v : u), y + H * (turn ? 1 - u : v)); } } GEO[o.name] = q; }); tick(); };
    const plan = json('img/ph/atlas.json').then((j) => { PLOT = j; tick(); }); await Promise.all([...loadOwn('ph', tick), loadCars(tick), plan.then(model), json('models/ph/ph.json').then((j) => { SLOT = j; tick(); }), json('img/ph/signs.json').then((j) => { SIGN = j; tick(); }), ...SHEETS.map((n) => tex(n, { sheet: 1 })), ...GLOW.map((n) => tex(n + '_e', { aniso: 2, sheet: 1 })), tex('shop'), tex('road'), tex('leaves', { aniso: 4 })]);
  })());
}
// give everything back. build() may be called again after another load().
export function free(w) {
  for (const n in PLANT) { const t = PLANT[n]; for (const q of t.inst || []) { w.scene.remove(q); q.dispose(); } t.near?.dispose(); t.far.dispose(); delete PLANT[n]; } if (w.phM) for (const n in w.phM) { const m = w.phM[n]; if (!m.isMaterial) continue; w.ground.delete(m); for (const f of ['map', 'normalMap']) if (!(m[f] && (Object.values(TX).includes(m[f]) || m[f] === w.m.tuft.map))) m[f]?.dispose(); // the grass picture belongs to world.js
      m.dispose(); } delete w.phM; for (const n in TX) { TX[n].dispose(); delete TX[n]; } for (const n in GEO) { GEO[n].dispose(); delete GEO[n]; } forget('ph'); freeCars(); ready = null;
}
export { SHEETS, GLOW, SIGN, SLOT, PLOT };
