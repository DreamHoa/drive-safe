import { spots, LIFT } from './course.js';

// ---- Road alignment -------------------------------------------------------
// Everything is modelled along a straight axis (x across, z = -s) and turned onto the real centre line of road.js by the vertex
// shader: place, direction and normals. The picture's origin is the player's spot on that line, looking along the road there, so
// nothing near the car moves and all cameras, lamps and shadows share one space. The line is handed over as NODES points
// around the player: x, z (relative), heading, and packed the reach of the land to the right and to the left.
// Three kinds of object: scenery is bent point by point; what carries the attribute pin (x, z, half its length) is turned as one
// stiff piece about that spot (houses); what stands LIFT metres up has been put in its true place by World.put() (traffic).
const WIDE = [-120, -60, -24, 0, 24, 60, 120]; // m to the side: where scenery is tested for being in the picture
// One picture. kind: 0 the driver's eyes, 1 the wet-road reflection, 2 a mirror. Objects are not culled by three.js because
// the road is bent in the vertex shader, so everything this camera cannot see is left out here.
export function drawPicture(view, cam, rt, kind, face = 0) {
  cam.updateMatrixWorld(); const r = view.r, m = cam.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1, flat = kind === 3 && (face === 2 || face === 3), fx = -m[8] / l, fz = -m[10] / l, X = m[12], Z = m[14], th = flat ? 9 : Math.abs(1 / cam.projectionMatrix.elements[0]), slim = kind === 2 && view.lite, inView = (l, q) => { for (let i = 0; i < l.length; i += 2) { const dx = l[i] - X, dz = l[i + 1] - Z, f = dx * fx + dz * fz; if (f > -q && Math.abs(dz * fx - dx * fz) < Math.max(f, 0) * th + q * 1.5) return true; } return false; };
  for (const o of view.things) { // widened for the shadow it may throw into view
    const dx = o.g.position.x - X, dz = o.g.position.z - Z, f = dx * fx + dz * fz, s = Math.abs(dz * fx - dx * fz), q = o.r + (kind ? 0 : 3); o.g.visible = kind !== 3 && f > -q && s < Math.max(f, 0) * th + q * 1.5 && !(kind === 2 && (o.small ? f > 60 : slim && f > 170)) && !(kind === 1 && f > 82);
  }
  const u = view.root.userData; for (const t of u.tiles) { const z0 = t.position.z - u.P / 2 - Z, z1 = z0 + u.P; t.visible = z0 < (kind && !slim ? 700 : 170) && (flat || (z0 < 6 && z1 > -6) || inView(spots(view, t, -t.position.z - u.P / 2, -t.position.z + u.P / 2, WIDE), 24)); if (!kind) { const near = z1 > -90 && z0 < 30; if (t.userData.lit !== near) { t.userData.lit = near; for (const q of t.userData.cast) q.castShadow = near; } } }
  for (const k of u.marks) { k.g.visible = flat || inView(spots(view, k.g, -k.g.position.z, -k.g.position.z, WIDE), 24); }
  u.draw?.(view, cam, kind); const left = kind === 1 ? spare(view, Z) : null; const eye = kind === 0, shot = kind === 3; view.carG.visible = eye && view.cab; view.body.visible = false; for (const k in view.trees) for (const q of view.trees[k].inst) q.visible = (eye || shot) && q.count > 0; view.rain.visible = view.splash.visible = eye && view.P.rain > 0.02;
  r.shadowMap.autoUpdate = eye; const on = view.fx.uReflOn.value; if (!eye) view.fx.uReflOn.value = 0; if (kind === 2 && cam.userData.door) { view.body.visible = true; view.body.position.copy(view.carG.position); view.body.position.y += LIFT; view.body.rotation.copy(view.carG.rotation); }
  if (!shot) r.setRenderTarget(rt); r.render(view.scene, cam); view.fx.uReflOn.value = on; if (left) for (const q of left) q.visible = true;
}
// What a wet road cannot show: flat things seen from below, plates and thin trim, cabins further off, tiles deep in the haze.
export function spare(view, Z) {
  const out = [], hide = (q) => { if (q.visible) { q.visible = false; out.push(q); } }, box = (q) => { const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
  for (const o of view.things) if (o.g.visible) { const far = Math.hypot(Z - o.g.position.z, o.g.position.x) > 30, l = (o.g.userData.spare ??= (() => { const l = [[], []]; o.g.traverse((q) => { if (!q.isMesh || q.isSkinnedMesh) return; const b = box(q), n = (q.geometry.index || q.geometry.attributes.position).count / 3, h = b.max.y - b.min.y; if (h < 0.1 || (n <= 2 && h < 0.3)) l[0].push(q); else if (/interior/i.test(q.material.name)) l[1].push(q); }); return l; })()); l[0].forEach(hide); if (far) l[1].forEach(hide); }
  const u = view.root.userData; for (const t of u.tiles) { if (!t.visible) continue; if (t.position.z + u.P / 2 - Z < -200) { hide(t); continue; } (t.userData.spare ??= t.children.filter((q) => { if (!q.isMesh || q.isInstancedMesh) return false; const b = box(q); return b.max.y + q.position.y < 0.2 || (b.max.x - b.min.x < 0.03 && b.max.y < 1); })).forEach(hide); }
  return out;
}
