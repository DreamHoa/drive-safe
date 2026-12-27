// Scenery out of .glb files: houses, poles, stalls ... Which there are is written in models/places.json, one line per model.
//   ph    a name that places/ph already puts somewhere (c1 .. c7, r1 .. r5, stall, poleA ...): the file takes the place of the old one
//   cn    any name; the file that wants it calls model(name) and stand()
// Metres, on the ground, front towards +z in three.js (in Blender: front towards -y), origin where the old one has it.
// A file that does not arrive: a warning, and the old one stays.
import * as THREE from '../../../lib/three.module.js';
import { readTable } from '../../core/table.js';
import { glb } from '../../models/kit/files.js';
import { piece, pinAt } from './ground.js';

const LIST = await readTable('places.json'), GOT = {};
export const FILES = (country) => Object.keys(LIST[country]).length; // how often tick is called
export const loadOwn = (country, tick) => Object.entries(LIST[country]).map(async ([n, file]) => { try { const { scene } = await glb(file.replace(/\.glb$/, '')); scene.updateMatrixWorld(true); GOT[n] = scene; } catch (e) { console.warn(`model ${file}: ${e?.message || e}; the old one stays`); } tick(); });
export const model = (n) => GOT[n];
export function forget(country) { for (const n in LIST[country]) { GOT[n]?.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); delete GOT[n]; } }

const plain = (g) => { const q = new THREE.BufferGeometry(); q.setIndex(g.index); for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } return q; };
// puts it into the tile g; pin: [x, z, half its length along the road], about which it is turned as a stiff whole on a bend
export function stand(view, g, scene, at, pin) { const out = []; scene.traverse((o) => { if (!o.isMesh) return; const q = plain(o.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(at, o.matrixWorld)); out.push(piece(view, g, pin ? pinAt(q, ...pin) : q, o.material, true)); }); return out; }
