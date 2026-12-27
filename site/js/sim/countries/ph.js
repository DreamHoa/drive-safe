// The Philippines: roads, traffic and bends, numbers only. The pictures are in places/ph/, which vehicles drive here is in models/fleet.json.
//expressway 100; an ordinary street, one narrow lane each way, moves at 20-40; the provincial road has plenty of slow traffic
import { wallsPH } from './ph-plots.js';

export default {
  id: 'ph', name: '菲律宾',
  // ---- traffic: what the roads look like across, and how people drive on them (the fields are explained in ../rules.js)
  // How each country drives: speed limit and the speed a drive starts at, and per lane the desired speed range (km/h),
  // mean spacing (m), share of lorries and, where they are common, of slow vehicles (tricycles, tired old cars).
  road: {
    hwy: { name: '高速公路', width: 3.75, lanes: [-3.75, 0, 3.75], opp: [], mid: null, edges: [-5.625, 5.625], shoulder: 7.6, park: null, rider: null, walk: null, verge: 8.4, minX: -6.7, maxX: 9.0, edge: '护栏' },
    city: { name: '市区街道', width: 3.0, lanes: [0], opp: [-3.0], mid: -1.5, edges: [-4.5, 1.5], shoulder: null, park: { x: 2.42, share: 0.75, zone: true }, rider: 1.0, walk: [4.35, 4.82], verge: 3.7, minX: -4.65, maxX: 3.4, edge: '路沿' },
    rural: { name: '省道', width: 3.05, lanes: [0], opp: [-3.05], mid: -1.525, edges: [-4.575, 1.525], shoulder: 2.7, park: null, rider: null, walk: null, verge: 3.3, minX: -7.0, maxX: 4.0, edge: '路边的墙和树' },
  },
  limit: { hwy: 100, city: 40, rural: 60 }, start: { hwy: 90, city: 30, rural: 50 }, hurry: [130, 150], rush: [130, 150],
  hwy: [{ x: -3.75, v: [95, 112], gap: 86, trucks: 0 }, { x: 0, v: [85, 100], gap: 74, trucks: 0.1, bus: 0.06 }, { x: 3.75, v: [65, 80], gap: 72, trucks: 0.42, bus: 0.08 }],
  city: [{ x: 0, v: [24, 40], gap: 48, trucks: 0, bus: 0.12, slow: 0.22 }, { x: -3.0, v: [24, 40], gap: 52, opp: 1, trucks: 0, bus: 0.12, slow: 0.22 }],
  rural: [{ x: 0, v: [45, 65], gap: 115, trucks: 0.17, bus: 0.07, slow: 0.2 }, { x: -3.05, v: [45, 65], gap: 135, opp: 1, trucks: 0.13, bus: 0.07, slow: 0.2 }],
  // Drivers who catch up from behind: how often, how much faster than the player (m/s), and their top speed (km/h).
  passing: {
    hwy: { every: [2.5, 5.5], dv: [5, 10], cap: 152, fast: 0.35, most: 38 },
    city: { every: [8, 18], dv: [2, 4], cap: 48, most: 60 },
    rural: { every: [12, 26], dv: [3, 8], cap: 90, most: 30 },
  },
  // ---- where the roads go: what each is made of (explained in ../road.js)
  plan: {
    hwy: { seed: 23, max: 58, ease: 0.16, kinds: [{ w: 4, r: [900, 1600], t: [12, 30] }, { w: 2, r: [650, 900], t: [16, 36] }, { w: 2, r: [1500, 2000], t: [10, 22] }], gap: [[2, 80, 260], [3, 300, 800], [1, 900, 1400]] },
    rural: { seed: 8, max: 80, ease: 0.3, kinds: [{ w: 4, r: [140, 320], t: [16, 48] }, { w: 4, r: [90, 150], t: [26, 64] }, { w: 3, r: [60, 90], t: [40, 88] }], gap: [[5, 6, 40], [4, 45, 130], [2, 150, 280]] },
    city: { seed: 17, max: 78, town: true, every: 0.62, kinds: [{ w: 4, r: [110, 200], t: [12, 36] }, { w: 4, r: [60, 110], t: [28, 58] }], corners: [6, 19, 33, 48, 62] },
  },
  // How far from x = 0 the view ends at the roadside: walls, hedges, trees, banks [right side, left side].
  walls: { hwy: [16, 30], rural: [6, 9], city: [5.2, 8.6] },
  // The two narrow roads: what stands beside them decides how far one sees, metre by metre.
  view: { rural: (s) => wallsPH('rural', s), city: (s) => wallsPH('city', s) },
  corner: { city: 5.6 }, // metres from the middle of a junction to its corner houses
};
