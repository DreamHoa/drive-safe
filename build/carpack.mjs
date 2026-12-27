// Packs a car written by carkit.py: three levels of detail, all plain parts merged into one material "mix", meshopt.
// Usage: PKG=<folder with node_modules> node build/carpack.mjs <work dir> <name>   reads <work>/<name>_raw.glb, <name>.json, <name>_shadow.png
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const [WORK, NAME] = [path.resolve(process.argv[2]), process.argv[3]], req = createRequire(path.resolve(process.env.PKG) + '/'), imp = (n) => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO, Document } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions'), { prune, dedup, meshopt } = await imp('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier: S } = await imp('meshoptimizer'), sharp = (await imp('sharp')).default;
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await S.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site/models/');
const C = JSON.parse(fs.readFileSync(`${WORK}/${NAME}.json`)), src = await io.read(`${WORK}/${NAME}_raw.glb`);
// how each plain part looks: colour (linear), roughness, metal
const LOOK = { tyre: [.012, .012, .0125, .88, 0], rim: [.42, .43, .45, .30, .95], rimdark: [.022, .022, .025, .32, .5], trim: [.012, .012, .013, .62, 0], gloss: [.004, .004, .0045, .10, 0], chrome: [.62, .63, .66, .16, 1], steel: [.12, .12, .125, .5, .8], disc: [.30, .30, .31, .34, .95], caliper: [.10, .10, .105, .45, .5], seat: [.020, .018, .017, .75, 0], seatl: [.16, .12, .09, .7, 0], int: [.010, .010, .011, .85, 0], under: [.005, .005, .005, .95, 0], driver: [.03, .045, .07, .9, 0], skin: [.42, .24, .16, .6, 0], hair: [.006, .005, .005, .7, 0], refl: [.55, .56, .58, .22, .95], lampin: [.012, .012, .014, .3, .2], redin: [.05, .003, .003, .25, 0], redrefl: [.35, .008, .006, .22, 0], silver: [.36, .37, .39, .35, .9], ...(C.look || {}) };
const LV = { hi: { r: C.hi || {}, w: .6, lock: 1 }, mid: { r: C.mid || {}, w: .25 }, lo: { r: C.lo || {}, w: .04, rough: 1 } };
function simp(q, tris, w, rough) { // fewest triangles that keep place, shading direction and darkness
  const n = q.P.length / 3, A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([q.N[i * 3], q.N[i * 3 + 1], q.N[i * 3 + 2], q.A[i]], i * 4); if (q.I.length / 3 <= tris) return q;
  const [I] = S.simplifyWithAttributes(q.I, q.P, 3, A, 4, [w, w, w, w * .5], null, Math.max(1, Math.floor(tris)) * 3, 1, rough ? ['Permissive', 'Prune'] : ['Prune']); return pack({ ...q, I });
}
function pack(q) { const m = new Map(), P = [], N = [], A = [], K = [], I = new Uint32Array(q.I.length); for (let i = 0; i < q.I.length; i++) { const v = q.I[i]; let k = m.get(v); if (k === undefined) { k = m.size; m.set(v, k); P.push(...q.P.subarray(v * 3, v * 3 + 3)); N.push(...q.N.subarray(v * 3, v * 3 + 3)); A.push(q.A[v]); if (q.C) K.push(...q.C.subarray(v * 5, v * 5 + 5)); } I[i] = k; } return { ...q, P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), C: q.C && new Float32Array(K), I }; }
const parts = src.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => { const [g, mat] = n.getName().split('|'), p = n.getMesh().listPrimitives()[0]; return { g, mat, P: new Float32Array(p.getAttribute('POSITION').getArray()), N: new Float32Array(p.getAttribute('NORMAL').getArray()), A: new Float32Array(p.getAttribute('_AO').getArray()), I: new Uint32Array(p.getIndices().getArray()) }; });
const D = new Document(), buf = D.createBuffer(), scene = D.createScene('s'), rep = [], sum = {}, acc = (a, t) => D.createAccessor().setType(t).setArray(a).setBuffer(buf), mats = {};
const merge = (l) => { let n = 0, k = 0; for (const q of l) { n += q.P.length / 3; k += q.I.length; } const r = { P: new Float32Array(n * 3), N: new Float32Array(n * 3), A: new Float32Array(n), C: new Float32Array(n * 5), I: new Uint32Array(k) }; n = k = 0; for (const q of l) { const m = q.P.length / 3; r.P.set(q.P, n * 3); r.N.set(q.N, n * 3); r.A.set(q.A, n); const c = LOOK[q.mat] || [1, 0, 1, .5, 0]; for (let i = 0; i < m; i++) r.C.set(c, (n + i) * 5); for (let i = 0; i < q.I.length; i++) r.I[k + i] = q.I[i] + n; n += m; k += q.I.length; } return r; };
function emit(node, list) { // list of {mat, ...}; plain materials become one
  const M = D.createMesh(node), own = list.filter((q) => /^(paint|glass|cover)/.test(q.mat)), rest = list.filter((q) => !own.includes(q)), out = own.map((q) => [q.mat, q]); if (rest.length) out.push(['mix', merge(rest)]);
  for (const [name, q] of out) {
    const n = q.P.length / 3, a = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = Math.round(Math.min(1, Math.max(0, q.A[i])) * 255); a[i * 2 + 1] = q.C ? Math.round(q.C[i * 5 + 4] * 255) : 0; }
    const p = D.createPrimitive().setAttribute('POSITION', acc(q.P, 'VEC3')).setAttribute('NORMAL', acc(q.N, 'VEC3')).setIndices(acc(q.I, 'SCALAR')); if (!/^(tail|brake|ind|head|drl)$/.test(node) && !/^(glass|cover)/.test(name)) p.setAttribute('_AO', acc(a, 'VEC2').setNormalized(true));
    if (q.C && !/^(tail|brake|ind|head|drl)$/.test(node)) { const c = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) c[i * 4 + j] = Math.round(q.C[i * 5 + j] * 65535); p.setAttribute('COLOR_0', acc(c, 'VEC4').setNormalized(true)); }
    const alpha = /^(glass|cover)/.test(name); mats[name] ??= D.createMaterial(name).setAlphaMode(alpha ? 'BLEND' : 'OPAQUE'); p.setMaterial(mats[name]); M.addPrimitive(p); sum[node] = (sum[node] || 0) + q.I.length / 3;
  }
  scene.addChild(D.createNode(node).setMesh(M));
}
const wheels = parts.filter((q) => q.g === 'wheel'), body = parts.filter((q) => q.g === 'body'), W = C.meta.wheels;
const mirrorTurn = (q, [x, y, z]) => { const s = x > 0 ? -1 : 1, r = { ...q, P: new Float32Array(q.P), N: new Float32Array(q.N) }; for (let i = 0; i < r.P.length; i += 3) { r.P[i] = q.P[i] * s + x; r.P[i + 1] = q.P[i + 1] + y; r.P[i + 2] = q.P[i + 2] * s + z; r.N[i] = q.N[i] * s; r.N[i + 2] = q.N[i + 2] * s; } return r; };
for (const lv of ['hi', 'mid', 'lo']) {
  const { r, w, rough } = LV[lv], l = []; for (const q of body) { const t = r[q.mat] ?? r['*']; if (!t) continue; const s = simp(q, t, w, rough); rep.push(`${lv}/${q.mat} ${q.I.length / 3}>${s.I.length / 3}`); l.push(s); }
  if (lv !== 'hi') for (const q of wheels) { const t = r['w:' + q.mat] ?? 0; if (!t) continue; const s = simp(q, t, w, rough); for (const at of W) l.push(mirrorTurn(s, at)); }
  emit(lv, l);
}
{ const l = wheels.map((q) => simp(q, (C.hi || {})['w:' + q.mat] ?? 1e9, .5)); emit('wheel', l); }
for (const k of ['tail', 'brake', 'ind', 'head', 'drl']) { const l = parts.filter((q) => q.g === k).map((q) => simp(q, (C.lamps || {})[k] ?? 900, .3)); if (l.length) emit(k, l); }
{ const [w, l] = C.shadow, png = `${WORK}/${NAME}_shadow.png`, t = D.createTexture('shadow').setMimeType('image/webp').setImage(await sharp(png).webp({ quality: 70 }).toBuffer()), m = D.createMaterial('shadow').setBaseColorTexture(t); const p = D.createPrimitive().setAttribute('POSITION', acc(new Float32Array([-w / 2, .012, -l / 2, w / 2, .012, -l / 2, w / 2, .012, l / 2, -w / 2, .012, l / 2]), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 'VEC2')).setIndices(acc(new Uint16Array([0, 2, 1, 0, 3, 2]), 'SCALAR')).setMaterial(m); scene.addChild(D.createNode('shadow').setMesh(D.createMesh('shadow').addPrimitive(p))); }
await D.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10 })); await io.write(OUT + NAME + '.glb', D);
const F = OUT + 'cars.json', meta = JSON.parse(fs.readFileSync(F)); meta[NAME] = { ...C.meta, gen: 1 }; fs.writeFileSync(F, JSON.stringify(meta));
console.log(rep.join('\n')); console.log(NAME, JSON.stringify(sum), 'near', sum.hi + 4 * sum.wheel, (fs.statSync(OUT + NAME + '.glb').size / 1024) | 0, 'KB');
