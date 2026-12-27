// Which vehicles exist, how big and how common they are: all of it comes from models/fleet.json (how to change it: 交接/换素材.md).
// No graphics here: the simulation uses this too, in the page and in node.
const url = new URL('../models/fleet.json', import.meta.url);
const text = url.protocol === 'file:' ? (await import('node:fs')).readFileSync(url, 'utf8') : await fetch(url).then((r) => { if (!r.ok) throw new Error('fleet.json'); return r.text(); });
export const FLEET = JSON.parse(text), KINDS = FLEET.kinds, FILES = FLEET.files;

const hex = (c) => (typeof c === 'string' ? parseInt(c.slice(1), 16) : c), spread = (list) => list.flatMap(([c, n]) => Array(Math.max(1, Math.round(n))).fill(hex(c)));
const plain = spread(FLEET.colors), own = {};
export const colorsOf = (kind) => { const c = KINDS[kind]?.colors; return c ? (own[kind] ??= spread(c)) : plain; };
export const sizeOf = (kind) => { const k = KINDS[kind], m = FILES[k.models?.[0].file]; return k.size || (m ? [m.l, m.w] : [4.6, 1.8]); };
export const isBig = (kind) => ['lorry', 'bus'].includes(KINDS[kind]?.class);

// Weight of a kind on a road. A country without numbers of its own drives what China drives; one number counts for all three roads.
const weight = (v, env) => (typeof v === 'number' ? v : v?.[env]) || 0;
const table = (list) => Object.fromEntries(list.filter(([, w]) => w > 0));
export const mix = (cls, env, country) => table(Object.entries(KINDS).filter(([, k]) => k.class === cls).map(([n, k]) => [n, weight(k.share?.[country] ?? k.share?.cn, env)]));
// Who comes up from behind far too fast: only kinds that drive in this country, the most common first
const lives = (k, c) => ['hwy', 'city', 'rural'].some((e) => weight(k.share?.[c] ?? k.share?.cn, e) > 0);
export const hasty = (country) => table(Object.entries(KINDS).filter(([, k]) => k.fast && lives(k, country)).map(([n, k]) => [n, k.fast]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
export const plainList = (country) => Object.entries(KINDS).filter(([, k]) => k.pick && lives(k, country)).flatMap(([n, k]) => Array(k.pick).fill(n));

// The model of one car: always the same for the same number (id). ok(file): has it been loaded? If not, another model of the
// kind, then of the class, then any car.
const turn = (list, id) => { const sum = list.reduce((a, m) => a + (m.share ?? 1), 0); let r = Number.isInteger(sum) ? ((id % sum) + sum) % sum : ((((id * 0.618034) % 1) + 1) % 1) * sum; for (const m of list) if ((r -= m.share ?? 1) < 0) return m; return list[0]; };
export function modelOf(kind, id = 0, ok = () => true) {
  const mine = KINDS[kind]?.models || []; if (mine.length) { const m = turn(mine, id); if (ok(m.file)) return m; }
  const cls = KINDS[kind]?.class, same = (f) => Object.values(KINDS).filter(f).flatMap((k) => k.models || []);
  for (const list of [mine, same((k) => k.class === cls), same((k) => k.class === 'car')]) { const l = list.filter((m) => ok(m.file)); if (l.length) return turn(l, id); }
  return null;
}
// Files to load at the start: what drives in China. Kinds of other countries are loaded with their country.
export const filesFor = (country = 'cn') => [...new Set(Object.values(KINDS).filter((k) => k.share?.[country]).flatMap((k) => (k.models || []).map((m) => m.file)))];
export const bigFile = (file) => Object.keys(KINDS).some((n) => isBig(n) && KINDS[n].models?.some((m) => m.file === file));
export const plateType = (country, m) => { const p = FLEET.plates[country] || FLEET.plates.cn; return m.plateType || (m.hire ? p.hire : m.big ? p.big : m.nev ? p.nev : p.car); };
