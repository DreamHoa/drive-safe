// China: roads, traffic and bends, numbers only. The pictures are in places/cn/, which vehicles drive here is in models/fleet.json.

export default {
  id: 'cn', name: '中国',
  // ---- traffic: what the roads look like across, and how people drive on them (the fields are explained in ../rules.js)
  // How each country drives: speed limit and the speed a drive starts at, and per lane the desired speed range (km/h),
  // mean spacing (m), share of lorries and, where they are common, of slow vehicles (tricycles, tired old cars).
  road: {
    hwy: { name: '高速公路', width: 3.75, lanes: [-3.75, 0, 3.75], opp: [], mid: null, edges: [-5.625, 5.625], shoulder: 7.6, park: null, rider: null, walk: null, verge: 8.4, minX: -6.7, maxX: 9.0, edge: '护栏' },
    city: { name: '城市道路', width: 3.3, lanes: [-3.3, 0], opp: [-6.6, -9.9], mid: -4.95, edges: [-11.55, 1.65], shoulder: null, park: { x: 2.95, share: 0.6, zone: false }, rider: 1.5, walk: [5.4, 7.6], verge: 4.5, minX: -13.95, maxX: 4.1, edge: '路沿' },
    rural: { name: '乡村公路', width: 3.5, lanes: [0], opp: [-3.5], mid: -1.75, edges: [-5.25, 1.75], shoulder: 3.1, park: null, rider: null, walk: null, verge: 4.3, minX: -7.6, maxX: 5.0, edge: '路外树木' },
  },
  limit: { hwy: 120, city: 60, rural: 70 }, start: { hwy: 100, city: 40, rural: 60 }, hurry: [148, 182], rush: [150, 182],
  hwy: [{ x: -3.75, v: [118, 136], gap: 90, trucks: 0 }, { x: 0, v: [102, 120], gap: 76, trucks: 0.1 }, { x: 3.75, v: [80, 98], gap: 74, trucks: 0.55 }],
  city: [{ x: -3.3, v: [46, 62], gap: 62, trucks: 0 }, { x: 0, v: [36, 54], gap: 70, trucks: 0, bus: 0.07 }, { x: -6.6, v: [40, 55], gap: 75, opp: 1, trucks: 0, bus: 0.07 }, { x: -9.9, v: [36, 50], gap: 70, opp: 1, trucks: 0, bus: 0.07 }],
  rural: [{ x: 0, v: [58, 76], gap: 125, trucks: 0.34 }, { x: -3.5, v: [58, 78], gap: 150, opp: 1, trucks: 0.2 }],
  // Drivers who catch up from behind: how often, how much faster than the player (m/s), and their top speed (km/h).
  passing: {
    hwy: { every: [2.5, 5.5], dv: [6, 12], cap: 185, fast: 0.45, most: 38 },
    city: { every: [6, 14], dv: [2, 7], cap: 88, most: 60 },
    rural: { every: [14, 30], dv: [3, 8], cap: 110, most: 30 },
  },
  // ---- where the roads go: what each is made of (explained in ../road.js)
  plan: {
    hwy: { seed: 11, max: 62, ease: 0.16, kinds: [{ w: 4, r: [900, 1500], t: [14, 34] }, { w: 3, r: [600, 900], t: [18, 42] }, { w: 2, r: [1500, 2000], t: [10, 24] }], gap: [[3, 60, 260], [3, 260, 700], [1, 900, 1500]] },
    rural: { seed: 5, max: 80, ease: 0.3, kinds: [{ w: 4, r: [150, 350], t: [16, 46] }, { w: 4, r: [95, 160], t: [26, 62] }, { w: 2, r: [62, 95], t: [38, 85] }], gap: [[4, 8, 45], [4, 50, 140], [2, 150, 290]] },
    city: { seed: 3, max: 78, town: true, every: 0.52, kinds: [{ w: 5, r: [130, 200], t: [12, 34] }, { w: 3, r: [80, 130], t: [28, 52] }], corners: [9, 27, 44, 61] },
  },
  // How far from x = 0 the view ends at the roadside: walls, hedges, trees, banks [right side, left side].
  walls: { hwy: [17, 33], rural: [8.5, 12], city: [8.4, 18.3] },
  // Streets are open at every junction (one each 240 m), as places/cn/parts/blocks.js builds them: the corner houses begin 15 m from its
  // middle with their fronts at 11.5 and -21.4, the houses closing the side streets stand at 111 and -119. The trees that end the view
  // elsewhere (8.4, 18.3) begin 21 m from it.
  view: { city: (s) => { const d = Math.abs(s - Math.round(s / 240) * 240); return d < 15 ? [111, 119] : d < 21 ? [11.5, 21.4] : null; } },
  corner: { city: 15 }, // metres from the middle of a junction to its corner houses
  // Country roads: the inner side of every bend below this radius is overgrown (places/parts/bend-signs.js plants it), so nobody sees
  // round it. reach: metres by which the bushes go past both ends of the bend; walls there: on a right-hand bend, on a left-hand one.
  hedge: { env: 'rural', below: 180, reach: 14, right: [6.3, 12], left: [8.5, 9.8] },
};
