// People with bones: the files, how they stand, walk, run and sit. person({ who, child, dark, seated }) makes one.
import { clone as cloneSkinned } from '../../../lib/SkeletonUtils.js';
import * as THREE from '../../../lib/three.module.js';
import { data } from '../../core/assets.js';
import { glb, BASE } from '../kit/files.js';
import { blob } from '../kit/materials.js';
import * as T from '../kit/tex.js';

export const WHO = {};
const CLIPS = {};
export const PEOPLE = ['people/m1', 'people/m2', 'people/m3', 'people/m4', 'people/f1', 'people/f2', 'people/k1', 'people/k2', 'animals/cow', 'animals/cow2', 'animals/dog'];
export const loadBodies = (tick) => PEOPLE.map((n) => glb(n).then((g) => { WHO[n.split('/')[1]] = prepBody(n, g.scene); tick(); })); // -> one promise per file
export async function loadClips() { const clips = await data(BASE + 'models/people/clips.json'); return () => { for (const k in clips) CLIPS[k] = clips[k]; }; } // -> call it when all bodies are there

// ---- people and animals
function prepBody(name, scene) {
  let root = null, hip = 0; scene.traverse((o) => { if (/^Bip0\d$/.test(o.name)) { root = o.name; hip = o.position.y; } if (o.isMesh) { o.frustumCulled = false; const m = o.material; m.roughness = 0.85; m.metalness = 0; if (m.map) m.map.anisotropy = 4; if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.45; m.side = THREE.DoubleSide; } } }); return { scene, root, hip };
}
const clipCache = {};
function clipFor(n, who) {
  const key = n + who.root + who.hip.toFixed(3); if (clipCache[key]) return clipCache[key]; const c = CLIPS[n], k = who.hip / 0.895, tr = [];
  for (const [bone, kind, t, v] of c.tr) { const node = THREE.PropertyBinding.sanitizeNodeName(who.root + bone); if (kind === 't') { if (bone) continue; const p = v.slice(); for (let i = 0; i < p.length; i += 3) { p[i] = 0; p[i + 1] *= k; p[i + 2] = 0; } tr.push(new THREE.VectorKeyframeTrack(node + '.position', t, p)); } else tr.push(new THREE.QuaternionKeyframeTrack(node + '.quaternion', t, v)); }
  return (clipCache[key] = new THREE.AnimationClip(key, c.dur, tr));
}
const STRIDE = { walk: 1.214, fwalk: 1.4565, run: 3.5037, frun: 2.12 };
export function person(o = {}) {
  const id = o.who || (o.child ? T.choose(['k1', 'k2']) : o.dark ? 'm3' : T.choose(['m1', 'm2', 'm3', 'm4', 'f1', 'f2'])), who = WHO[id], g = new THREE.Group(), b = cloneSkinned(who.scene); b.rotation.y = Math.PI; g.add(b); b.traverse((q) => { if (q.isMesh) q.castShadow = true; });
  if (o.dark) b.traverse((q) => { if (q.isMesh) { q.material = q.material.clone(); q.material.color.setScalar(0.5); } });
  const mx = new THREE.AnimationMixer(b), f = id[0] === 'f', names = o.seated ? ['sit'] : ['idle', f ? 'fwalk' : 'walk', f ? 'frun' : 'run'], ac = names.map((n) => { const a = mx.clipAction(clipFor(n, who)); a.play(); a.weight = 0; return a; }); let dist = T.rr(0, 2), t = T.rr(0, 1); const w = [0, 0, 0], sc = who.hip / 0.895;
  if (o.seated) { ac[0].weight = 1; mx.update(0.01); const arm = (n, x, y, z) => { const q = b.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(who.root + ' ' + n)); if (q) q.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); }; arm('L UpperArm', 0, 0, -0.75); arm('R UpperArm', 0, 0, -0.75); arm('L Forearm', 0, 0, 0.45); arm('R Forearm', 0, 0, 0.45); }
  else g.userData.pose = (dt, u, scared) => { dist += u * dt; t += dt; const k = u < 0.15 ? 0 : u < 2.3 ? 1 : 2; for (let i = 0; i < 3; i++) { w[i] += ((i === k ? 1 : 0) - w[i]) * Math.min(1, dt * 12 + 0.02); ac[i].weight = w[i]; } if (dt > 0.5) for (let i = 0; i < 3; i++) ac[i].weight = w[i] = i === k ? 1 : 0; ac[0].time = t % ac[0].getClip().duration; for (const i of [1, 2]) { const c = ac[i].getClip().duration, s = STRIDE[names[i]] * sc; ac[i].time = ((dist / s) * c) % c; } mx.update(0); b.rotation.y = Math.PI + (scared ? 1.1 : 0); };
  if (!o.seated) g.userData.pose(1, 0); return o.seated ? g : blob(g, 0.6, 0.55);
}
