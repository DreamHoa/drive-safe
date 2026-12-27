// East (x), north (s), height (y), in metres. Meshes, navigation, traffic
// and tyre contact all sample these same centre lines. No scene boundaries.
export const TAU = Math.PI * 2;
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const roads = {}, sections = [];
const grid = new Map();
const cell = (x, s) => Math.floor(x / 32) + 1000 * Math.floor(s / 32);
export const lights = [[0, 0, 0], [260, 0, 5], [260, -300, 9]];
export const junctions = [...lights, [0, 240], [0, -300], [-240, 0], [-240, 240]];
export const island = [260, 240];
export const district = (x, s) => Math.hypot(x - 260, s - 240) < 30;
export function surface(id, x, s) {
  let y = 0, half = 4.45, limit = 40, name = '城区', tunnel = false, bridge = false;
  if (id === 'main') {
    const out = s > 0, a = out ? 748 : 1070;
    half = 4.45 + 3.8 * smooth((x - a) / 130);
    if (x >= 1480) {
      bridge = true; y = 10; name = '跨河高架'; limit = 80;
    } else if (x >= 850 && (out || x >= 1140)) {
      y = 10 * smooth((x - 1280) / 200); bridge = x > 1330;
      name = bridge ? '高架引道' : out ? '东行高速' : '回城高速'; limit = out || x > 1200 ? 90 : 60;
    } else if (out) {
      y = 10.5 * smooth((x - 320) / 200) * smooth((740 - x) / 220);
      name = x < 350 ? '环岛东路' : '山脊公路'; limit = 60;
    } else {
      y = -4 * smooth((x - 465) / 145) * smooth((1120 - x) / 120);
      tunnel = x >= 610 && x <= 1000;
      name = tunnel ? '南岭隧道' : x > 470 ? '隧道引道' : '南城路'; limit = x > 470 ? 60 : 40;
    }
  } else if (id === 'circle') { half = 4.6; name = '中央环岛'; limit = 25; }
  else if (id === 'entry' || id === 'exit' || id === 'service') {
    half = 2.8; name = { entry: '高速入口', exit: '高速出口', service: '滨河辅路' }[id]; limit = 40;
  } else if (id === 'coast') { name = '滨河大道'; limit = 50; }
  else if (id === 'outer') { name = s > 270 ? '北郊林道' : '西环路'; limit = 50; }
  return { y, half, limit, name, tunnel, bridge };
}

function road(id, x, s, oneWay = false) {
  const points = [], r = roads[id] = { id, points, oneWay, length: 0 };
  function push(x, s) {
    const last = points.at(-1);
    if (last) r.length += Math.hypot(x - last.x, s - last.s);
    points.push({ x, s, d: r.length, ...surface(id, x, s) });
  }
  push(x, s);
  const path = {
    line(x, s) {
      const a = points.at(-1), n = Math.ceil(Math.hypot(x - a.x, s - a.s) / 3);
      for (let i = 1; i <= n; i++) push(a.x + (x - a.x) * i / n, a.s + (s - a.s) * i / n);
      return path;
    },
    // Angles are measured anticlockwise from east.
    arc(cx, cs, radius, from, to) {
      const n = Math.ceil(Math.abs(to - from) * Math.PI / 180 * Math.max(radius / 3, 18));
      for (let i = 1; i <= n; i++) {
        const a = (from + (to - from) * i / n) * Math.PI / 180;
        push(cx + radius * Math.cos(a), cs + radius * Math.sin(a));
      }
      return path;
    },
    sweep(x, s, handle) {
      const a = points.at(-1);
      for (let i = 1; i <= 96; i++) {
        const t = i / 96, k = smooth(t);
        push(a.x + (x - a.x) * k + 3 * handle * t * (1 - t) * (1 - 2 * t), a.s + (s - a.s) * k);
      }
      return path;
    },
  };
  return path;
}

road('centre', 0, -300).line(0, 240);
road('east', 260, -300).line(260, 222);
road('market', -240, 0).line(260, 0);
road('north', -240, 240).line(242, 240);
road('outer', 260, 258).line(260, 400).arc(190, 400, 70, 0, 90)
  .line(-150, 470).arc(-150, 380, 90, 90, 180).line(-240, -230)
  .arc(-170, -230, 70, 180, 270).line(260, -300);
road('circle', 281, 240, true).arc(260, 240, 21, 0, 360);
road('main', 278, 240).line(1500, 240).arc(1500, -30, 270, 90, -90).line(260, -300);
road('coast', 260, 0).line(1200, 0);
road('entry', 1080, 1.8, true).sweep(943, 28, -82).arc(943, 131.3, 103.3, -90, -270)
  .sweep(1090, 234.6, 95);
road('exit', 1170, 234.6, true).sweep(1300, 212, 78).arc(1300, 106.9, 105.1, 90, -90)
  .line(1200, 1.8);
road('service', 420, -301.8, true).sweep(795, -1.8, 210);

for (const r of Object.values(roads)) {
  const p = r.points;
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    p[i].h = Math.atan2(b.x - a.x, b.s - a.s);
    if (i === 0) continue;
    const end = p[i], len = end.d - a.d;
    const seg = { a, b: end, id: r.id, len, dx: (end.x - a.x) / len, ds: (end.s - a.s) / len };
    sections.push(seg);
    for (let x = Math.floor((a.x - 16) / 32); x <= Math.floor((a.x + 16) / 32); x++)
      for (let s = Math.floor((a.s - 16) / 32); s <= Math.floor((a.s + 16) / 32); s++) {
        const key = x + 1000 * s;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(seg);
      }
  }
}

export function along(id, distance, right = 0) {
  const r = roads[id], p = r.points, d = Math.min(r.length, Math.max(0, distance));
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) { const i = (lo + hi) >> 1; if (p[i].d < d) lo = i; else hi = i; }
  const a = p[lo], b = p[hi], t = (d - a.d) / (b.d - a.d);
  const h = a.h + Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)) * t;
  return { x: a.x + (b.x - a.x) * t + right * Math.cos(h),
    s: a.s + (b.s - a.s) * t - right * Math.sin(h), y: a.y + (b.y - a.y) * t, h,
    pitch: Math.atan2(b.y - a.y, b.d - a.d) };
}

// Signed lateral offset, and clearance from the union of all road ribbons.
// Round end caps leave space to turn at a junction without snapping to an arm.
export function locate(x, s) {
  let best, clearance = -Infinity;
  for (const seg of grid.get(cell(x, s)) ?? []) {
    const { a, b, dx, ds, len } = seg;
    const t = clamp(((x - a.x) * dx + (s - a.s) * ds) / len);
    const ex = x - a.x - dx * len * t, es = s - a.s - ds * len * t;
    const half = a.half + (b.half - a.half) * t, free = half - Math.hypot(ex, es);
    if (free <= clearance) continue;
    clearance = free;
    best = { id: seg.id, d: a.d + t * len, lateral: ex * ds - es * dx, clearance,
      half, y: a.y + (b.y - a.y) * t, h: Math.atan2(dx, ds), grade: (b.y - a.y) / len };
  }
  return best;
}
