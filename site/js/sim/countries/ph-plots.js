// What stands beside the two narrow Philippine roads, as plain data without graphics: places/ph/rural.js builds it, road.js asks it how
// far to each side the view is open. Tiles of 240 m, A and B in turn; tile A is centred on s = 0, 480, ...
// The provincial road, forwards from the near end of a tile to its far end; the number is the length of the plot in metres.
export const PLOTS = {
  A: { 1: 'two14 sari8 mango12 house15 term13 wall16 sari8 nipa12 shade13 house14 wall12 two14 grove14 house15 sari8 nipa12 mango14 house15 wall11', '-1': 'grove12 house15 sari8 wall16 two14 shade12 nipa12 house14 sari8 mango12 wall14 house15 grove12 two14 house15 sari8 nipa12 wall14 shade13' },
  B: { 1: 'house15 mango14 nipa12 wall14 shade12 open62 grove16 sari8 house15 mango12 two14 grove14 wall14 nipa12 shade16', '-1': 'grove14 nipa12 mango13 open46 shade12 house15 sari8 wall14 grove16 house15 mango12 open30 shade13 nipa12 grove18' } };
export const plots = (s) => { let at = 0; return s.split(' ').map((q) => { const [, kind, w] = /([a-z]+)(\d+)/.exec(q), r = { kind, a: at, b: at + +w }; at = r.b; return r; }); };
export const LAID = {}; for (const id in PLOTS) { LAID[id] = {}; for (const s of [1, -1]) { const l = plots(PLOTS[id][s]), k = 240 / l[l.length - 1].b; LAID[id][s] = l.map((e) => ({ kind: e.kind, a: e.a * k, b: e.b * k })); } } // stretched to fill the tile exactly
// Metres from the middle of the lane on that side to the first thing one cannot see past.
const DEEP = { sari: 5.4, house: 4.4, two: 4.35, nipa: 5.4, wall: 4.2, term: 5.4, mango: 5, shade: 4.8, grove: 4.4, open: 30 };
export function wallsPH(env, s) { // -> [to the right of x = 0, to the left], or nothing: use the general value
  const i = Math.round(s / 240), at = s - i * 240 + 120, id = i % 2 ? 'B' : 'A';
  if (env === 'rural') { const d = (side) => DEEP[LAID[id][side].find((e) => at <= e.b + 1e-6)?.kind] ?? 5; return [d(1), d(-1) + 3.05]; }
  if (env === 'city') return Math.abs(at - 120) < 5.6 ? [118, 121] : [5, 6.2]; // open only where the side street comes in; places/ph/city.js: corner houses begin 5.8 m from its middle, those along it stand back 5.6 m
}
