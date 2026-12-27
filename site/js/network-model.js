// World-space meshes. Horizontal coordinates are shared with tyre contact;
// the island, tunnel cut and hill physically obscure whatever is behind them.
import * as T from '../lib/three.module.js';
import { along, roads, sections, junctions, lights, locate, surface } from './network.js';
import { bays } from './network-local.js';
import { CROSS, phase } from './signals.js';

const shaded = (color, extra) => new T.MeshStandardMaterial({ color, ...extra });
const inside = (a, lo, hi) => a >= lo && a <= hi;
const both = [-1, 1];
const nearJunction = (x, s, gap) => junctions.some(([a, b]) => Math.hypot(x - a, s - b) < gap);
const offset = (p, l, y = 0) => [p.x + Math.cos(p.h) * l, p.y + y, -p.s + Math.sin(p.h) * l];

export function buildNetwork(w) {
  const root = new T.Group(), m = w.m, ph = w.country === 'ph';
  const u = root.userData = { P: 10000, twin: 1, tiles: [], marks: [], shops: new Set(),
    text: [], side: 1, hall: [12, 12, 15] };
  const batch = new Map(), strips = new Map(), obj = new T.Object3D();
  const boxGeo = new T.BoxGeometry(), round = new T.CylinderGeometry(1, 1, 1, 20);
  const lawn = shaded(0x72834b), water = shaded(0x306d78, { roughness: 0.3 });
  const stone = shaded(0x93918a), blue = shaded(0x13638a), ochre = shaded(0xe7a332);
  const bore = shaded(0x392f2b, { side: T.DoubleSide }), white = shaded(0xf5f1dc, { emissive: 0x383530 });
  const led = shaded(0xfff8da, { emissive: 0xffe7af, emissiveIntensity: 4 });
  const interior = shaded(0x39383a), cabinet = shaded(0x142633);
  // Batch repeating parts with identical geometry. Tiles are spatially
  // partitioned for Three's normal frustum culling, including the mirrors.
  function part(geo, mat, x, y, s, width, height, depth, h = 0, pitch = 0) {
    const key = [geo.id, mat.id, Math.floor(x / 450), Math.floor(s / 450)].join('/');
    if (!batch.has(key)) batch.set(key, { geo, mat, list: [] });
    obj.position.set(x, y, -s); obj.scale.set(width, height, depth);
    obj.rotation.set(pitch, -h, 0, 'YXZ'); obj.updateMatrix();
    batch.get(key).list.push(obj.matrix.clone());
  }
  const box = (...args) => part(boxGeo, ...args);
  function quad(mat, a, b, c, d, width, length, v) {
    if (!strips.has(mat)) strips.set(mat, { pos: [], uv: [] });
    const buf = strips.get(mat);
    buf.pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    buf.uv.push(0, v, width, v, 0, v + length, 0, v + length, width, v, width, v + length);
  }
  const face = (seg, mat, left, right, y1, y2 = y1, farL = left, farR = right) => {
    const { a, b, len } = seg;
    quad(mat, offset(a, left, y1), offset(a, right, y2), offset(b, farL, y1), offset(b, farR, y2),
      Math.hypot(right - left, y2 - y1) / 4, len / 4, a.d / 4);
  };
  // Terrain has a real opening over the depressed carriageway.
  box(lawn, 425, -0.66, 371, 2070, 1, 1330);
  box(lawn, 425, -0.66, -809, 2070, 1, 1006);
  box(lawn, -75, -0.66, -300, 1050, 1, 12);
  box(lawn, 1295, -0.66, -300, 330, 1, 12);
  box(water, 2050, -2.2, 0, 1180, 1, 2100);
  box(lawn, 2320, -0.66, 0, 680, 1, 2100);

  for (const seg of sections) {
    const { a, b, id, len } = seg, r = roads[id], half = a.half, far = b.half;
    const mid = along(id, a.d + len / 2), { x, s, h, y, pitch } = mid;
    const main = id === 'main', inTown = x < 310 && s < 285, ring = id === 'circle';
    const cross = nearJunction(x, s, 9) || Math.hypot(x - 260, s - 240) < 27;
    const ramp = r.oneWay && !ring;
    const join = ramp && (a.d < 68 || r.length - a.d < 68);
    // Slightly separate the surfaces at shared ends to avoid coincident faces.
    const dy = ramp ? 0.009 : ring ? 0.007 : id === 'centre' || id === 'east' ? 0.004 : 0;
    face(seg, a.tunnel ? interior : main ? m.hwy : m.city, -half, half, dy, dy, -far, far);
    if (!cross && !r.oneWay && (half > 7.9 || a.d % 9 < 5 || main)) {
      face(seg, m.yellow, -0.075, 0.075, 0.022);
    }
    if (main && half > 8) {
      box(m.concrete, x, y + 0.36, s, 0.44, 0.72, len + 0.07, h, pitch);
      box(m.yellow, x, y + 0.73, s, 0.33, 0.03, len, h, pitch);
    }
    for (const k of both) {
      const l = k * half, l2 = k * far;
      if (half > 6.4 && a.d % 10 < 4) face(seg, m.white, k * 3.6 - 0.075, k * 3.6 + 0.075, 0.024);
      const margin = ramp ? 0.25 : 0.65;
      const edge = k * (half - margin), edge2 = k * (far - margin);
      const mouth = (id === 'coast' && (x > 995 || inside(x, 690, 805))) ||
        (main && k > 0 && (s > 0 ? inside(x, 965, 1260) : inside(x, 410, 515)));
      if (!cross && !join && !mouth) face(seg, m.white, edge - 0.08, edge + 0.08, 0.022, 0.022, edge2 - 0.08, edge2 + 0.08);
      const [bx, , bz] = offset(mid, l);
      if (inTown && !cross && !ramp && !ring) {
        box(m.curb, bx, 0.07, -bz, 0.18, 0.15, len + 0.03, h);
        const [px, , pz] = offset(mid, l + k * 1.82);
        box(m.pave, px, 0.048, -pz, 3.5, 0.19, len + 0.02, h);
      }
      if (main && !a.bridge && s > 0 && y > 0) {
        // Fill both embankments all the way down to the field.
        const outer = p => [p.x, -0.17, -p.s + k * (p.half + 3 + p.y * 2)];
        const A = offset(a, l), B = offset(b, l2);
        quad(lawn, k > 0 ? A : outer(a), k > 0 ? outer(a) : A,
          k > 0 ? B : outer(b), k > 0 ? outer(b) : B, 1, 1, 0);
      }
      if (main && s < -298 && inside(x, 448, 1135)) {
        const height = Math.max(0, -y) + 1;
        box(stone, bx, y - 0.2 + height / 2, -bz, 0.36, height, len + 0.04, h, pitch);
        box(lawn, bx, -0.63, -bz + k * 1.1, 2.2, 1, len + 0.04, h);
      }
      if (a.bridge || main && !mouth && half > 7.6) {
        box(m.rail, bx, y + 0.75, -bz, 0.15, 0.31, len + 0.06, h, pitch);
        box(m.post, bx, y + 0.41, -bz, 0.11, 0.85, 0.12, h);
        if (a.d % 12 < 3) box(white, bx, y + 0.97, -bz, 0.11, 0.14, 0.09, h);
      }
    }
    // Sound screens on the inside of the viaduct obscure the downstream
    // lanes. Leave windows between stretches for a view over the water.
    if (a.bridge && x > 1560 && (s > 48 || s < -9)) {
      const [wx, , wz] = offset(mid, half - 0.1);
      box(blue, wx, y + 1.6, -wz, 0.14, 2.15, len + 0.06, h);
      box(m.rail, wx, y + 2.7, -wz, 0.19, 0.1, len + 0.06, h);
      box(m.post, wx, y + 1.6, -wz, 0.24, 2.4, 0.13, h);
      if (a.d % 30 < len) box(ochre, wx, y + 1.26, -wz, 0.32, 0.34, 1, h);
    }
    if (a.bridge || main && y > 0.01 && x > 1280) {
      box(stone, x, y - 0.67, s, half * 2, 1.3, len + 0.14, h, pitch);
      if (a.d % 30 < len && y > 3) {
        box(m.concrete, x, y - 1.9, s, 13, 1.5, 2.5, h);
        for (const k of both) {
          const [px, , pz] = offset(mid, 4.4 * k);
          part(round, stone, px, y / 2 - 2.8, -pz, 1.22, y + 1, 1.22);
        }
      }
    }
    if (main && s < -298 && inside(x, 610, 1000)) {
      box(bore, x, 2.5, s, len + 0.1, 1, 12);
      for (const k of both) {
        box(bore, x, -1, s + k * 4.7, len + 0.1, 6.4, 0.62);
        box(ochre, x, -2.82, s + k * 4.36, len, 0.17, 0.04);
        if (a.d % 12 < 3) {
          box(led, x, 1.81, s + k * 2.6, 2.3, 0.17, 0.4);
          box(stone, x, -1, s + k * 4.33, 0.28, 6, 0.16);
          box(white, x, -3.45, s + k * 4.19, 0.19, 0.2, 0.19);
        }
      }
    }
  }
  // Bored section with portal frames, earth above, stepped retaining walls.
  box(lawn, 805, 3.1, -300, 390, 1, 54);
  for (const k of both) {
    box(stone, 805, 1.2, -300 + k * 15.5, 390, 3, 23);
    box(m.concrete, 805 + k * 195, 2.64, -300, 2, 1.7, 15);
    for (const side of both) box(stone, 805 + k * 195, -1, -300 + side * 5.7, 2, 6.5, 2.4);
  }
  for (const [mat, buf] of strips) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(buf.pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(buf.uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat); mesh.receiveShadow = true;
    mesh.layers.set(2); root.add(mesh);
  }

  // The centre island has four open mouths. Yield bars face entering cars.
  part(round, stone, 260, 0.13, 240, 16.38, 0.34, 16.38);
  part(round, lawn, 260, 0.32, 240, 15.96, 0.18, 15.96);
  part(round, stone, 260, 1.4, 240, 3.1, 2.2, 3.1);
  for (let i = 0; i < 4; i++) {
    const h = i * Math.PI / 2;
    for (let j = 0; j < 5; j++) {
      const d = 0.35 + j * 0.78;
      box(m.white, 260 - Math.sin(h) * 26 + d * Math.cos(h), 0.027,
        240 - Math.cos(h) * 26 - d * Math.sin(h), 0.44, 0.02, 0.44, h);
    }
  }
  const lamps = { green: m.green, amber: shaded(0x895412, { emissive: 0xffa007, emissiveIntensity: 4 }),
    red: shaded(0x891111, { emissive: 0xff1808, emissiveIntensity: 4 }) };
  const signals = [];
  const lens = new T.SphereGeometry(0.19, 12, 8);
  for (const [x, s, index] of lights) for (let i = 0; i < 4; i++) {
    const h = i * Math.PI / 2, f = Math.sin(h), n = Math.cos(h);
    function local(mat, lateral, along, y, width, height, depth) {
      box(mat, x + lateral * n + f * along, y, s - lateral * f + n * along, width, height, depth, h);
    }
    local(m.white, 1.9, -11, 0.026, 3.7, 0.014, 0.39);
    for (let j = 0; j < 9; j++) local(m.white, j * 0.91 - 3.6, -8.2, 0.022, 0.46, 0.012, 2.7);
    local(m.dark, 5.1, 6, 2.96, 0.16, 5.92, 0.16);
    local(m.dark, 3.45, 6, 5.7, 3.4, 0.15, 0.15);
    local(cabinet, 1.9, 6, 5.67, 1.67, 0.66, 0.42);
    const bulbs = ['red', 'amber', 'green'].map((colour, j) => {
      const d = 1.9 + (j - 1) * 0.5, bulb = new T.Mesh(lens, m.off);
      bulb.position.set(x + d * n + f * 5.76, 5.67, -s + d * f - n * 5.76);
      bulb.rotation.y = -h; bulb.scale.z = 0.39; root.add(bulb);
      return { bulb, colour };
    });
    signals.push({ index, axis: i % 2 ? 'side' : 'main', bulbs });
  }

  // Street frontage and roofs, pavement awnings, lampposts and shelter bays.
  const facade = new T.BoxGeometry(), tint = [];
  for (let i = 0; i < facade.attributes.position.count; i++) tint.push(0.96, 0.95, 0.91);
  facade.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  let random = 4957;
  const rnd = () => ((random = (Math.imul(1664525, random) + 1013904223) >>> 0) / 4294967296);
  const trees = { oak: [], ash: [], pine: [] };
  function tree(x, s, height, y = 0) {
    const kind = rnd() < 0.5 ? 'ash' : ph || rnd() < 0.6 ? 'oak' : 'pine';
    trees[kind].push([x, -s, height, rnd() * 6, y]);
  }
  for (let a = 0; a < Math.PI * 2; a += 0.58) tree(260 + Math.sin(a) * 10, 240 + Math.cos(a) * 10, 6, 0.35);
  for (const id of ['centre', 'east', 'north', 'market', 'outer', 'coast', 'main', 'service', 'entry', 'exit']) {
    const r = roads[id];
    for (let d = 14; d < r.length; d += 19) {
      const p = along(id, d);
      if (nearJunction(p.x, p.s, 21) || Math.hypot(p.x - 260, p.s - 240) < 47) continue;
      const town = p.x < 315 && p.s < 281 && id !== 'service';
      for (const k of both) {
        const side = (l, a = 0) => along(id, d + a, k * l);
        if (town) {
          const b = side(16), y = ph ? 3.4 : 4;
          const h = 3.1 * Math.floor(1 + rnd() * (ph ? 3 : 9));
          part(facade, w.fac[Math.floor(rnd() * 4)], b.x, h / 2 + y, b.s, 13, h, 18.5, b.h);
          part(facade, w.shop[0], b.x, y / 2, b.s, 13.2, y, 18.7, b.h);
          box(m.concrete, b.x, h + y, b.s, 13.4, 0.35, 19, b.h);
          box(stone, b.x, h + y + 1, b.s, 4, 2, 5, b.h);
          const awning = side(8.8);
          box(rnd() > 0.5 ? blue : ochre, awning.x, y - 0.62, awning.s, 2.1, 0.18, ph ? 7 : 12, b.h);
          const t = side(6.3, 4); tree(t.x, t.s, 6 + rnd() * 4);
          if (ph) {
            const c = side(5.5);
            box(m.dark, c.x, 4, c.s, 0.16, 8, 0.16);
            for (const j of [0, 1, 2]) box(m.dark, c.x, 6.8 + j * 0.35, c.s, 0.032, 0.032, 19, c.h);
          }
        } else if (!p.y && p.x < 1430) {
          const t = side(11 + rnd() * 24), q = locate(t.x, t.s);
          if (!q || q.clearance < -5) tree(t.x, t.s, 6 + rnd() * 10);
        }
        if (d % 38 === 14 && !inside(p.x, 470, 1140) && !r.oneWay) {
          const a = side(town ? 5 : 7.85), b = side(town ? 4.05 : 6.9);
          box(m.post, a.x, p.y + 4.3, a.s, 0.11, 8.6, 0.11);
          box(m.lamp, b.x, p.y + 8.55, b.s, 2.15, 0.14, 0.37, p.h);
        }
      }
    }
  }
  for (const [kind, list] of Object.entries(trees)) {
    if (!list.length) continue;
    w.plant(root, 'atlasTrees', kind, list);
    delete w.trees[kind].lists.atlasTrees;
  }
  // Road signs carry their own text plane, counter-mirrored by setSide().
  function sign(id, d, text, english, side = 1) {
    const { x, s } = along(id, d);
    const q = along(id, d, side * (surface(id, x, s).half + 0.85));
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 224;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = id === 'main' ? '#075541' : '#125186'; ctx.fillRect(0, 0, 768, 224);
    ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, 748, 204);
    ctx.font = 'bold 90px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ph ? english : text, 384, 145, 699);
    const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace;
    const mat = shaded(0xffffff, { map: tex, emissiveMap: tex, emissive: 0xaaaaaa });
    const board = new T.Mesh(new T.PlaneGeometry(4.8, 1.4), mat);
    board.position.set(q.x, q.y + 3.5, -q.s); board.rotation.y = -q.h + (side < 0 ? Math.PI : 0);
    board.userData.text = true; u.text.push(board); root.add(board);
    box(m.post, q.x, q.y + 1.45, q.s, 0.13, 2.95, 0.13);
  }
  sign('centre', 485, '丁字路口  50 m', 'T-JUNCTION');
  sign('north', 412, '前方环岛', 'ROUNDABOUT');
  sign('main', 136, '坡顶减速', 'CREST');
  sign('main', 555, '高速入口', 'EXPRESSWAY');
  sign('main', 785, '出口  100 m', 'EXIT 100 m');
  sign('main', roads.main.length - 1040, '右道收窄', 'LANE ENDS');
  sign('main', roads.main.length - 815, '隧道  390 m', 'TUNNEL');
  sign('main', roads.main.length - 287, '隧道  390 m', 'TUNNEL', -1);
  sign('service', roads.service.length - 68, '汇入主路', 'MERGE');
  sign('entry', roads.entry.length - 110, '让行', 'YIELD');

  if (ph) for (const bay of bays) {
    const h = bay.route === 0 ? 0 : bay.route === 1 ? Math.PI/2 : -Math.PI/2;
    const x = bay.x + 3.7*Math.cos(h), s = bay.s - 3.7*Math.sin(h);
    box(blue, x, 2.94, s, 2.05, 0.22, 5.8, h);
    for (const k of both) box(m.post, x + k*2.5*Math.sin(h), 1.46, s + k*2.5*Math.cos(h), 0.12, 2.92, 0.12);
    box(ochre, x, 0.58, s, 0.58, 0.19, 3.3, h);
  }
  for (const { geo, mat, list } of batch.values()) {
    const mesh = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.receiveShadow = true; mesh.castShadow = mat !== lawn && mat !== water;
    if (mat === lawn || mat === water) mesh.layers.set(2);
    root.add(mesh);
  }
  u.sync = (world, S) => {
    for (const { index, axis, bulbs } of signals) {
      const colour = phase(S, index * CROSS)[axis];
      for (const { bulb, colour: c } of bulbs) bulb.material = colour === c ? lamps[c] : m.off;
    }
    // Adapt to the dark bore, keeping the daylight opening bright on exit.
    const e = S.ego, depth = Math.min(e.x - 610, 1000 - e.x);
    const dark = e.tunnel ? Math.max(0, Math.min(1, depth / 25)) : 0;
    world.r.toneMappingExposure = world.P.exp * (1 + dark * 0.34);
    world.sun.intensity = world.P.sunI * (1 - dark * 0.95);
    for (const light of world.heads) light.intensity = Math.max(world.P.night * 78 + Math.max(0, world.P.lamps - world.P.night) * 14, dark * 68);
  };
  return root;
}
