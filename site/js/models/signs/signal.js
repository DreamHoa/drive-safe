// Traffic lights that can change.
import * as THREE from '../../../lib/three.module.js';
import { keep, std, sprite } from '../kit/materials.js';
import { mesh } from '../kit/shape.js';

// ---- lights at a junction, laid over the ones of the street that are always green
export default function signal(a) {
  const g = new THREE.Group(), hood = keep('hood', () => std({ color: 0x14100f, roughness: 0.5 })), lit = [[0x23ff90, 0x0c5a36], [0xffb020, 0x5a3a06], [0xff2a18, 0x5a0c08]].map(([e, c], i) => keep('lit' + i, () => std({ color: c, emissive: e, emissiveIntensity: 5 }))), geo = keep('lens', () => new THREE.CylinderGeometry(0.15, 0.15, 0.06, 24).rotateX(Math.PI / 2)), L = [[], [], []]; g.userData.flip = 1;
  for (const [px0, d, z0, s] of [[4.9, -1, -13.4, 1], [-14.8, 1, 13.4, -1]]) for (const k of [3, 5.8]) for (let i = 0; i < 3; i++) { const m = mesh(geo, hood, px0 + d * k - s * (i - 1) * 0.42, 6.2, z0 + s * 0.15, false); g.add(m); L[2 - i].push(m); } // lens i = 2 is the green one
  const sp = s2(L).map((m) => { const q = sprite(g, 0xffffff, m.position.x, 6.2, m.position.z + Math.sign(m.position.z) * -0.12, 0.9); return q; }); let t = 0, was = -1;
  g.userData.pose = (dt) => { t += dt; const on = a.st || 0, blink = !on && a.blink && t % 1 > 0.5; const show = blink ? 3 : on; if (show === was) return; was = show; g.visible = true; L.forEach((l, i) => l.forEach((m) => { m.visible = show > 0; m.material = i === show && show < 3 ? lit[i] : hood; })); sp.forEach((q, i) => { const j = i % 6 < 6 ? Math.floor(i / 4) : 0; q.visible = j === show && show < 3; q.material.color.set([0x23ff90, 0xffa818, 0xff2a18][j]); }); }; g.userData.pose(0); return g;
}
const s2 = (L) => L.flat();
