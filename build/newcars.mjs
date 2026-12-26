// Packs the cars made by ev.py / old90.py for the game: per-material simplification, far version, WebP textures, meshopt.
// Usage: node newcars.mjs <work dir> [ev|old90]   (needs @gltf-transform/{core,extensions,functions} meshoptimizer sharp)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const WORK = path.resolve(process.argv[2]), only = process.argv[3], req = createRequire(process.env.PKG ? path.resolve(process.env.PKG) + '/' : import.meta.url), imp = (n) => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO, Document } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } = await imp('@gltf-transform/extensions'), { dequantize, prune, dedup, weld, meshopt } = await imp('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await imp('meshoptimizer'), sharp = (await imp('sharp')).default;
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
// keeps shading smooth: normals and texture coordinates count towards the error, not only positions
function simp(p, ratio, error, wn = 0.5, lock = false) {
  const P = p.getAttribute('POSITION').getArray(), N = p.getAttribute('NORMAL').getArray(), U = p.getAttribute('TEXCOORD_0')?.getArray(), n = P.length / 3, k = U ? 5 : 3, A = new Float32Array(n * k); for (let i = 0; i < n; i++) { A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], i * k); if (U) A.set([U[i * 2], U[i * 2 + 1]], i * k + 3); }
  const ix = new Uint32Array(p.getIndices().getArray()), [r] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, A, k, U ? [wn, wn, wn, 0.4, 0.4] : [wn, wn, wn], null, Math.floor((ix.length * ratio) / 3) * 3, error, lock === 2 ? ['Permissive', 'Prune'] : lock ? ['LockBorder'] : []); p.setIndices(p.getIndices().clone().setArray(new Uint32Array(r)));
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site/models/');
const CARS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'newcars.json')));
const metaF = OUT + 'cars.json';
for (const [name, c] of Object.entries(CARS)) {
  if (only && only !== name) continue; const src = await io.read(`${WORK}/${name}_raw.glb`); await src.transform(dequantize());
  const D = new Document(), buf = D.createBuffer(), scene = D.createScene('s'), hiM = D.createMesh('hi'), loM = D.createMesh('lo'), rep = [];
  const tex = {}; for (const [k, t] of Object.entries(c.textures || {})) { let s = sharp(`${WORK}/${t.file}`).resize(t.size, t.size); tex[k] = D.createTexture(k).setMimeType('image/webp').setImage(await s.webp({ quality: t.q || 82, alphaQuality: t.aq || 88 }).toBuffer()); }
  let W = 0, H = 0, Z = [9, -9]; const prim = (P, N, U, ix, m) => { const p = D.createPrimitive().setAttribute('POSITION', D.createAccessor().setType('VEC3').setArray(P).setBuffer(buf)).setAttribute('NORMAL', D.createAccessor().setType('VEC3').setArray(N).setBuffer(buf)).setIndices(D.createAccessor().setType('SCALAR').setArray(ix).setBuffer(buf)); if (U) p.setAttribute('TEXCOORD_0', D.createAccessor().setType('VEC2').setArray(U).setBuffer(buf)); if (m) p.setMaterial(m); return p; };
  for (const n of src.getRoot().listNodes()) {
    if (!n.getMesh()) continue; for (const p of n.getMesh().listPrimitives()) {
      const sm = p.getMaterial(), mn = sm.getName(), P = new Float32Array(p.getAttribute('POSITION').getArray()), N = new Float32Array(p.getAttribute('NORMAL').getArray()), uv = p.getAttribute('TEXCOORD_0'), ix = new Uint32Array(p.getIndices().getArray()), part = n.getName();
      if (part === 'tail' || part === 'head') { scene.addChild(D.createNode(part).setMesh(D.createMesh(part).addPrimitive(prim(P, N, null, ix, D.createMaterial(part))))); rep.push(part + ' ' + ix.length / 3); continue; }
      for (let i = 0; i < P.length; i += 3) { if (P[i + 1] < 0.7) W = Math.max(W, Math.abs(P[i])); H = Math.max(H, P[i + 1]); Z = [Math.min(Z[0], P[i + 2]), Math.max(Z[1], P[i + 2])]; }
      const T = c.maps?.[mn], glass = mn === 'glass' || mn === 'lens', m = D.createMaterial(mn).setBaseColorFactor(T?.base ? [1, 1, 1, 1] : sm.getBaseColorFactor()).setRoughnessFactor(sm.getRoughnessFactor()).setMetallicFactor(sm.getMetallicFactor()).setAlphaMode(glass ? 'BLEND' : 'OPAQUE'); if (T?.ao) m.setOcclusionTexture(tex[T.ao]); if (T?.base) m.setBaseColorTexture(tex[T.base]); if (T?.rough) m.setMetallicRoughnessTexture(tex[T.rough]).setRoughnessFactor(1).setMetallicFactor(1); if (T?.normal) m.setNormalTexture(tex[T.normal]);
      const U = T && uv ? new Float32Array(uv.getArray()) : null, tri = ix.length / 3, a = prim(P, N, U, ix, m), b = prim(P.slice(), N.slice(), U && U.slice(), ix.slice(), m); a._r = Math.min(1, (c.hi[mn] ?? 1e9) / tri); const lo = c.lo[mn] ?? 0; b._r = Math.min(1, lo / tri); hiM.addPrimitive(a); if (lo) loM.addPrimitive(b);
    }
  }
  await D.transform(weld()); let tri = 0, triL = 0; for (const p of hiM.listPrimitives()) { const a = p.getIndices().getCount() / 3; if (p._r < 1) simp(p, p._r, 0.02, 0.5, /paint|gloss|glassd/.test(p.getMaterial().getName())); const b = p.getIndices().getCount() / 3; tri += b; rep.push(`${p.getMaterial().getName()} ${a}>${b}`); } for (const p of loM.listPrimitives()) { simp(p, p._r, 1, 0.02, 2); triL += p.getIndices().getCount() / 3; }
  scene.addChild(D.createNode('hi').setMesh(hiM)); scene.addChild(D.createNode('lo').setMesh(loM));
  const meta = JSON.parse(fs.readFileSync(metaF)); meta[name] = { l: +(Z[1] - Z[0]).toFixed(2), w: +(W * 2).toFixed(2), h: +H.toFixed(2), ...c.meta };
  await D.transform(dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(OUT + name + '.glb', D); fs.writeFileSync(metaF, JSON.stringify(meta));
  console.log(name, 'tris', tri, triL, 'prims', hiM.listPrimitives().length, (fs.statSync(OUT + name + '.glb').size / 1024) | 0, 'KB', JSON.stringify(meta[name]), rep.join(' | '), Object.entries(tex).map(([k, t]) => k + ' ' + (t.getImage().length / 1024 | 0) + 'KB').join(' '));
}
