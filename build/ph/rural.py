# Houses, stores and roadside structures of the province.  python rural.py r1 r2 ...
from city import *
def gable(A, k, x0, x1, y0, y1, z, rise, m, over=.6, wall=None, k2=.55): # ridge along x
    ym = (y0 + y1) / 2; s = rise / ((y1 - y0) / 2)
    for (a, b, front) in ((y0 - over, ym, 1), (y1 + over, ym, 0)):
        za, zb = z - over * s, z + rise; p = [(x0 - over, a, za), (x1 + over, a, za), (x1 + over, b, zb), (x0 - over, b, zb)]; p = p if front else [p[1], p[0], p[3], p[2]]; A.quad(*p, m, k2 if front else .25); A.quad(*[(u, v, w - .05) for u, v, w in p][::-1], k['wood'], .2)
    if wall:
        for X, f in ((x0, 0), (x1, 1)): t = [(X, y0, z), (X, y1, z), (X, ym, z + rise)]; t = t if f else t[::-1]; i = A.island(y1 - y0, rise, .5); A.low.append((list(map(Vector, t)), [(p[1] - y0, p[2] - z) for p in t], i, wall, 0))
    A.box(x0 - over, x1 + over, y0 - over - .03, y0 - over + .02, z - over * s - .12, z - over * s + .03, k['white'], 'fd', .6)
def sides(A, k, x0, x1, y0, y1, z, m, d=.45):
    A.quad((x0, y1, 0), (x0, y0, 0), (x0, y0, z), (x0, y1, z), m, d); A.quad((x1, y0, 0), (x1, y1, 0), (x1, y1, z), (x1, y0, z), m, d); A.hi.append((((x1, y1, 0), (x0, y1, 0), (x0, y1, z), (x1, y1, z)), m))
def blocks(A, k, x0, x1, z0, z1, y, holes=()): # mortar joints of bare hollow blocks
    ins = lambda x, z: any(h[0] - .01 < x < h[1] + .01 and h[2] - .01 < z < h[3] + .01 for h in holes)
    n = int((z1 - z0) / .2)
    for j in range(n):
        x = x0 + (.2 if j % 2 else 0)
        while x < x1 - .05:
            a, b = x + .008, min(x + .392, x1); z = z0 + j * .2
            if not ins((a + b) / 2, z + .1) and not ins(a, z + .1) and not ins(b, z + .1): A.hbox(a, b, y - R.uniform(.012, .017), y, z + .008, z + .192, k['chb'] if R.random() < .85 else mat('chb2', 0xa39c90, 'concrete_wall_008', 1.5, .6, grime=.7, base=.8, gain=1.5, sat=.4))
            x += .4
def r1(A, k): # unfinished house of bare hollow blocks, sheet roof held down with tyres
    x0, x1 = -4.2, 4.2; h = [window(A, k, -3.4, -1.7, 1.0, 2.2, 0, 'jal', 1), door(A, k, -.9, .05, .1, 2.2, 0x6f7f86), window(A, k, .9, 3.0, 1.0, 2.2, 0, 'steel', 1)]
    A.wall(x0, x1, 0, 2.9, 0, k['mortar'], h); blocks(A, k, x0, x1, 0, 2.9, 0, [(a[0], a[1], a[2], a[3]) for a in h]); sides(A, k, x0, x1, 0, 7, 2.9, k['chb'])
    for c in (x0, -1.3, .45, x1 - .22): A.hbox(c, c + .22, -.03, 0, 0, 2.9, k['raw'])
    A.hbox(x0, x1, -.03, 0, 2.7, 2.9, k['raw']); gable(A, k, x0, x1, 0, 7, 2.95, 1.25, k['gi'], .55, k['chb'])
    awning(A, k, -2.6, 2.4, 2.75, 2.0, .3, k['gir'], 0); [A.cyl((x, -1.9, 0), (x, -1.9, 2.4), .05, .05, k['wood'], 6, '', .6) for x in (-2.5, 2.3)]; [A.cyl((x, y, z), (x, y, z + .2), .3, .3, k['dark'], 10, 'b', .5) for x, y, z in ((-2.4, 1.6, 3.42), (1.3, 2.2, 3.62))]
    A.box(-2.4, -1.0, -1.5, -.9, .4, .46, k['wood'], 'flrt', .7); A.box(-2.3, -2.2, -1.4, -1, 0, .4, k['wood'], 'flr', .4); A.box(-1.2, -1.1, -1.4, -1, 0, .4, k['wood'], 'flr', .4); laundry(A, k, 2.6, 4.6, -1.2, 1.9)
def r2(A, k): # painted bungalow with a porch and a coloured long-span roof
    x0, x1 = -5, 5; H = 3.1; h = [window(A, k, -4.3, -1.9, .95, 2.3, 0, 'slide', 2), door(A, k, -.9, .1, .15, 2.35, 0x6b3d26), window(A, k, .7, 1.7, .95, 2.3, 0, 'jal', 2)]
    A.wall(x0, 2.1, 0, H, 0, base(A, k, 'r2', 9), h); h2 = [window(A, k, 2.6, 4.4, .95, 2.3, -1.6, 'slide', 2)]; A.wall(2.1, x1, 0, H, -1.6, base(A, k, 'r2', 9), h2); A.quad((2.1, 0, 0), (2.1, -1.6, 0), (2.1, -1.6, H), (2.1, 0, H), k['paint'], .7); A.quad((x1, -1.6, 0), (x1, 8, 0), (x1, 8, H), (x1, -1.6, H), k['paint'], .45); A.quad((x0, 8, 0), (x0, 0, 0), (x0, 0, H), (x0, 8, H), k['paint'], .45); A.hi.append((((x1, 8, 0), (x0, 8, 0), (x0, 8, H), (x1, 8, H)), k['paint']))
    rf = mat('roofc', 0xe0e0de, 'corrugated_iron', 1.6, .55, paint=0, grime=.35, gain=1.5, sat=.1); rc = mat('roofred', 0x8d3a2e, 'corrugated_iron', 1.6, .6, grime=.35, rust=.15, gain=1.5, sat=.1, blotch=.12); gable(A, k, x0, x1, -1.6, 8, H, 1.9, rc, .65, k['paint'])
    A.quad((x0, -1.6, .12), (2.1, -1.6, .12), (2.1, 0, .12), (x0, 0, .12), k['tile'], .6); A.quad((x0, -1.6, 0), (2.1, -1.6, 0), (2.1, -1.6, .12), (x0, -1.6, .12), k['raw'], .6); [A.box(x - .12, x + .12, -1.6, -1.36, .12, H, k['trim'], 'fblr', .8) for x in (x0 + .12, -1.6, -.9 + 1.7)]
    A.box(x0, -1.7, -1.6, -1.45, .12, .75, k['paint2'], 'fbt', .8); split(A, k, 3.4, .1, -1.65); [A.box(x, x + .3, -1.95, -1.65, 0, .3, mat('pot', 0x9a4f35), 'flrt', .6) for x in (-4.6, -3.9, -3.2)]
def r3(A, k): # sari-sari store: barred counter window, benches, sheet awning, hung with goods
    x0, x1 = -3, 3; s = stock(A, k, -2.6, .9, 1.05, 2.35, 0, 'store', .55); g = k['white']
    h = [s, door(A, k, 1.6, 2.5, .05, 2.15, 0x3f6d8c)]; A.wall(x0, x1, 0, 2.8, 0, base(A, k, 'r3', 9), h); sides(A, k, x0, x1, 0, 5, 2.8, k['paint'])
    A.box(-2.75, 1.05, -.42, 0, .95, 1.04, k['wood'], 'flrtd'); isl = None
    for i in range(12): x = -2.6 + i * 3.5 / 11; A.box(x - .012, x + .012, -.05, -.03, 1.05, 2.35, k['grille'], 'flr', .5)
    cols = [mat('sach%d' % i, c, None) for i, c in enumerate((0xc33a2c, 0xe0b325, 0x3277bb, 0x3c9956, 0xe8e4da, 0xd06b98))]
    for i in range(14): x = -2.5 + i * .25; m = R.choice(cols); A.quad((x, -.12, 2.38 - R.uniform(.35, .8)), (x + .13, -.12, 2.38 - .5), (x + .13, -.12, 2.38), (x, -.12, 2.38), m, .9)
    A.quad((x0 - .2, -.3, 2.95), (x1 + .2, -.3, 2.95), (x1 + .2, 5.3, 3.75), (x0 - .2, 5.3, 3.75), k['gi'], .4); awning(A, k, x0 - .2, x1 + .1, 2.78, 2.1, .38, k['gir'], 0); [A.cyl((x, -2.0, 0), (x, -2.0, 2.35), .045, .045, k['wood'], 6, '', .6) for x in (x0, 0, x1 - .1)]
    A.box(-2.7, -.6, -1.5, -1.15, .4, .45, k['wood'], 'flrtd', .7); [A.box(x, x + .07, -1.45, -1.2, 0, .4, k['wood'], 'flr', .4) for x in (-2.6, -.75)]; [A.box(1.4 + i * .42, 1.78 + i * .42, -.95, -.55, 0, .29, mat('crate%d' % i, c, None), 'flrt', .8) for i, c in enumerate((0xb02d28, 0xc7a42a, 0x2d6b45))]; A.cyl((-2.65, -.75, 0), (-2.65, -.75, .5), .16, .16, mat('jug', 0x3b78b8), 10, 'b', .8); A.cyl((-2.25, -.8, 0), (-2.25, -.8, .5), .16, .16, mat('jug', 0x3b78b8), 10, 'b', .8)
    SLOT['r3'] = [[-2.8, 1.6, 2.98, 3.8, -.34, 'sari'], [1.2, 2.9, .4, .9, -.02, 'none']]
def r4(A, k): # bahay kubo: woven walls on posts, thatched roof
    saw = mat('sawali', 0xb99a68, None, grime=.5, blotch=.25); sd = mat('sawali2', 0x9a7d50, None, grime=.5); th = mat('nipa', 0x8f7a58, None, grime=.6, blotch=.45); x0, x1, z0, H = -2.7, 2.7, .75, 2.9
    h = [(-1.9, -.5, 1.35, 2.3, .14, k['dark'], k['wood']), (.6, 1.5, z0, 2.55, .14, k['dark'], k['wood'])]; A.wall(x0, x1, z0, H, 0, saw, h)
    for i in range(int((x1 - x0) / .16)):
        for j in range(int((H - z0) / .16)):
            x, z = x0 + i * .16, z0 + j * .16
            if (i + j) % 2 and not any(q[0] - .1 < x + .08 < q[1] + .1 and q[2] - .1 < z + .08 < q[3] + .1 for q in h): A.hbox(x, x + .16, -.012, 0, z + .01, z + .15, sd)
    A.box(-1.95, -.45, -.5, -.44, 1.75, 2.3, sd, 'fbd', .8); sides_z = [((x0, 5, z0), (x0, 0, z0), (x0, 0, H), (x0, 5, H)), ((x1, 0, z0), (x1, 5, z0), (x1, 5, H), (x1, 0, H))]; [A.quad(*q, saw, .5) for q in sides_z]; [A.cyl((x, y, 0), (x, y, z0 + .1), .08, .08, k['wood'], 6, '', .5) for x in (x0 + .1, 0, x1 - .1) for y in (.1, 2.5, 4.9)]
    A.quad((x0, 5, z0), (x1, 5, z0), (x1, 0, z0), (x0, 0, z0), k['dark'], .1)
    for layer in range(1): gable(A, k, x0, x1, 0, 5, H, 2.3, th, .75, saw, 1.0)
    s = 2.3 / 2.5
    for i in range(420): # loose ends of the thatch
        x = R.uniform(x0 - .75, x1 + .75); y = R.uniform(-.75, 2.45); z = H + y * s; m = mat('straw%d' % R.randrange(4), [0xa58f68, 0x77643f, 0xbba67c, 0x5d5038][R.randrange(4)], None); A.himesh.append(('c', (x, y - .02, z + .03), (x + R.uniform(-.03, .03), y - .34, z - .34 * s + .035), .012, m, 4))
    for i in range(4): A.box(.7, 1.4, -.25 - i * .25, 0 - i * .25, .55 - i * .18, .6 - i * .18, k['wood'], 'flrt', .7)
    A.cyl((-2.2, -.6, 0), (-2.2, -.6, .55), .22, .2, mat('drum', 0x2f5f94, None, rust=.4), 10, 'b', .8)
def r5(A, k): # two-storey concrete house with balustrades, half finished at the side
    x0, x1 = -4.6, 4.6; F0, H = 3.2, 6.6; h = [gate(A, k, -4.2, -1.4, .05, 2.5, 0x8a4a2f), window(A, k, -.7, 1.1, .95, 2.3, 0, 'slide', 2), door(A, k, 1.7, 2.7, .1, 2.35, 0x5a3322), window(A, k, 3.2, 4.2, 1.1, 2.3, 0, 'jal', 2), window(A, k, -4.1, -2.2, F0 + .9, F0 + 2.4, 0, 'slide', 0), (-1.5, .1, F0 + .1, F0 + 2.4, .16, pane(), None), window(A, k, 1.4, 3.9, F0 + .9, F0 + 2.4, 0, 'slide', 0)]
    A.wall(x0, x1, 0, H, 0, base(A, k, 'r5', H, 1), h); sides(A, k, x0, x1, 0, 8, H, k['chb'], .5); A.box(x0, 1.0, -1.5, 0, F0 - .2, F0, k['trim'], 'flrtd', .8); [A.cyl((x, -1.3, 0), (x, -1.3, F0 - .2), .14, .14, k['trim'], 10, '', .8) for x in (x0 + .2, -1.2)]
    A.box(x0, 1.0, -1.5, -1.32, F0 + .75, F0 + .85, k['trim'], 'fblrtd', .7)
    for i in range(17): x = x0 + .15 + i * (5.3 / 16); A.cyl((x, -1.41, F0), (x, -1.41, F0 + .75), .075, .05, k['trim'], 5, '', .5)
    A.quad((x0 - .3, -.6, H + .05), (x1 + .3, -.6, H + .05), (x1 + .3, 8.3, H + 1.7), (x0 - .3, 8.3, H + 1.7), k['gig'], .3); A.quad((x1 + .3, -.6, H), (x0 - .3, -.6, H), (x0 - .3, 0, H + .05), (x1 + .3, 0, H + .05), k['trim'], .4); A.box(x0 - .3, x1 + .3, -.64, -.58, H - .12, H + .08, k['white'], 'f', .6); aircon(A, k, 2.0, F0 + .42, 0)
    for i in range(6): A.cyl((x1 - .3 - i * .35, 7.5, H), (x1 - .3 - i * .35, 7.5, H + .9), .012, .012, k['steel'], 4, '', .2)
RB = {'r1': (r1, 1536, 896), 'r2': (r2, 1536, 1024), 'r3': (r3, 1280, 896), 'r4': (r4, 1024, 896), 'r5': (r5, 1536, 1024)}
if __name__ == '__main__':
    B.update(RB)
    for n in sys.argv[1:]:
        reset(); parts.GN[0] = 0; R.seed(sum(map(ord, n)) * 7919); k = M(); A = Asset(n); fn, w, h = B[n]; fn(A, k); lo = bake(A, w, h, int(os.environ.get('SPP', 32))); export([lo], n); json.dump(SLOT.get(n, []), open(OUT + n + '.json', 'w'))
