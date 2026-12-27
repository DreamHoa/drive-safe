# Seven street fronts for the Manila street.  python city.py c1 c2 ...
from parts import *
import parts
SLOT = {} # where the game may hang shop signs: [x0, x1, z0, z1, y, kind]
def shell(A, k, W, D, H, side='paint', top=1): # party walls, back and roof
    m = k[side]; A.quad((-W / 2, D, 0), (-W / 2, 0, 0), (-W / 2, 0, H), (-W / 2, D, H), m, .42); A.quad((W / 2, 0, 0), (W / 2, D, 0), (W / 2, D, H), (W / 2, 0, H), m, .42)
    A.hi.append((((W / 2, D, 0), (-W / 2, D, 0), (-W / 2, D, H), (W / 2, D, H)), m))
    if top: A.quad((-W / 2, 0, H - .9), (W / 2, 0, H - .9), (W / 2, D, H - .9), (-W / 2, D, H - .9), k['raw'], .12)
def c1(A, k): # three storeys of the seventies: concrete sunshades, jalousies, two shutters and a store
    W, F0, F, n = 9.6, 3.9, 3.05, 2; H = F0 + F * n + .95; h = []; x = -W / 2
    h += [stock(A, k, x + .3, x + 3.15, .15, 2.95, 0, 'store'), shutter(A, k, x + 3.5, x + 6.25, .1, 2.95, 0, k['shut']), shutter(A, k, x + 6.6, x + 8.2, .1, 2.95, 0, k['shutb']), (x + 8.45, x + 9.3, .12, 2.4, .12, mat('door1', 0x6a4a36, None, base=.5, grime=.3), None)]
    A.box(x + .35, x + 3.1, -.12, .1, .15, 1.0, k['tile'], 'ftlr'); A.box(x + 8.3, x + 9.45, -.35, .0, 0, .13, k['conc'], 'flrt')
    for f in range(n):
        z = F0 + f * F
        for i, (a, b) in enumerate(((.45, 2.85), (3.6, 6.0), (6.75, 9.15))): h.append(window(A, k, x + a, x + b, z + .95, z + 2.35, 0, 'jal' if (i + f) % 3 else 'slide', 1 if f == 0 or i == 1 else 0)); 
    A.wall(-W / 2, W / 2, 0, H, 0, mat('paint_c1', 0xe4e2dc, 'painted_plaster_wall', 2.5, .55, paint=1, grime=.8, base=.8, blotch=.1, gain=1.35, sat=.2, top=H), h)
    canopy(A, k, -W / 2, W / 2, 3.12, 1.35, k['conc'])
    for f in range(n):
        z = F0 + f * F; A.box(-W / 2, W / 2, -.55, 0, z + 2.5, z + 2.6, k['trim'], 'flrtd', .8)
        for q in (3.2, 6.4): A.box(x + q - .07, x + q + .07, -.5, 0, z - .1, z + 2.5, k['paint2'], 'flr', .8)
    aircon(A, k, x + 1.0, F0 + .4, 0); aircon(A, k, x + 4.9, F0 + F + .4, 0); aircon(A, k, x + 8.0, F0 + .38, 0); split(A, k, x + 7.4, 2.45 + .85 + .1, -.35)
    pipe(A, k, x + 6.32, 0, 3.3, H - .5); pipe(A, k, x + 9.45, 0, 0, H - .5, k['steel'])
    shell(A, k, W, 8, H); A.box(-W / 2 - .05, W / 2 + .05, -.12, .18, H - .1, H + .02, k['trim'], 'fbt', .6); tank(A, k, -2.6, 3, H - .9); A.box(1.2, 4.2, 3.2, 6.2, H - .9, H + 1.6, k['paint2'], 'flrt', .4); laundry(A, k, -1.8, 1.1, 1.2, H + .75)
    SLOT['c1'] = [[x + .2, x + 5.4, 3.95, 4.75, -.62, 'big'], [x + 5.9, x + 8.6, 3.3, 3.85, -1.2, 'small'], [x + 3.4, x + 3.45, 4.9, 7.4, -.6, 'blade']]
def base(A, k, n, H, seed_paint=1, W=None): return mat('paint_' + n, 0xe4e2dc, 'painted_plaster_wall', 2.5, .55, paint=seed_paint, grime=.8, base=.8, blotch=.12, gain=1.35, sat=.2, top=H)
def door(A, k, a, b, z0, z1, c=0x5d4334, y=0, D=.12):
    m = mat('door%x' % c, c, None, base=.5, grime=.3); w = b - a
    for i in range(2):
        for q, (u, v) in enumerate(((.12, .45), (.55, .9))): A.hbox(a + w * (.12 + i * .42), a + w * (.46 + i * .42), y + D - .02, y + D, z0 + (z1 - z0) * u, z0 + (z1 - z0) * v, m)
    A.hcyl((b - .1, y + D - .05, z0 + 1), (b - .1, y + D, z0 + 1), .03, k['alu']); return (a, b, z0, z1, D, m, k['trim'])
def gate(A, k, a, b, z0, z1, c, D=.1): # sheet-steel double gate with bars on top
    m = mat('gate%x' % c, c, None, rust=.45, base=.6, grime=.4); n = int((b - a) / .12)
    for i in range(n + 1): x = a + (b - a) * i / n; A.hbox(x - .012, x + .012, D - .05, D, z0, z1, m)
    for z in (z0 + .05, z0 + .9, z0 + 1.5, z1 - .1): A.hbox(a, b, D - .055, D, z, z + .05, m)
    A.hbox((a + b) / 2 - .02, (a + b) / 2 + .02, D - .06, D, z0, z1, k['dark']); return (a, b, z0, z1, D, m, k['trim'])
def c2(A, k): # four-storey walk-up flats: balconies with steel railings, washing, a gate at street level
    W, F0, F, n = 8.4, 3.3, 2.95, 3; H = F0 + F * n + .9; x = -W / 2; h = [gate(A, k, x + .3, x + 3.1, .05, 2.7, 0x3c5a49), stock(A, k, x + 3.6, x + 5.9, .9, 2.55, 0, 'store', .8), door(A, k, x + 6.6, x + 7.5, .1, 2.3)]
    A.box(x + 3.5, x + 6.0, -.25, 0, .82, .92, k['tile'], 'flrtd'); wm = base(A, k, 'c2', H)
    for f in range(n):
        z = F0 + f * F; h += [(x + .5, x + 1.5, z + .1, z + 2.25, .16, mat('door5', 0x73604c, None, grime=.3), None), window(A, k, x + 1.8, x + 3.6, z + .9, z + 2.25, 0, 'jal' if f % 2 else 'slide', 2), window(A, k, x + 4.9, x + 7.6, z + .9, z + 2.25, 0, ['slide', 'jal', 'steel'][f], 1 if f < 2 else 0)]
        A.box(x + .2, x + 4.1, -1.15, 0, z - .1, z + .05, k['trim'], 'flrtd', .8)
        if f == 1: A.box(x + .2, x + 4.1, -1.15, -1.07, z + .05, z + .95, k['paint2'], 'fblrt', .8)
        else: rail(A, k, x + .2, x + 4.1, -1.1, z + .05, .95, k['white'] if f else k['grille']); A.box(x + .2, x + .24, -1.1, 0, z + .95, z + 1.0, k['grille'], 'lrt', .4); A.box(x + 4.06, x + 4.1, -1.1, 0, z + .95, z + 1.0, k['grille'], 'lrt', .4)
        if f != 1: laundry(A, k, x + .5, x + 3.7, -.75, z + 2.2)
        for i in range(3): px = x + .5 + i * 1.3; A.box(px, px + .24, -1.0, -.78, z + .05, z + .27, mat('pot', 0x9a4f35, None, base=.3), 'flrt', .6); A.box(px - .06, px + .3, -1.05, -.72, z + .27, z + .52 + .2 * (i % 2), mat('leaf', 0x3d5c2c, None, blotch=.1), 'flrt', .6)
        aircon(A, k, x + 5.6 + f * .5, z + .42, 0)
    A.wall(x, x + W, 0, H, 0, wm, h); canopy(A, k, x + 3.3, x + 8.2, 2.75, .9, k['conc'], .1); shell(A, k, W, 8, H, 'paint'); pipe(A, k, x + 4.45, 0, 0, H - .4); pipe(A, k, x + 8.2, 0, 3, H - .4, k['steel']); tank(A, k, -1, 3.5, H - .9); tank(A, k, .6, 3.8, H - .9, .5, 1.0); A.box(1.6, 3.9, 4, 7, H - .9, H + 1.7, k['raw'], 'flrt', .4); laundry(A, k, -3.6, -1.9, 1, H + .8)
    SLOT['c2'] = [[x + 3.6, x + 6.1, 2.86, 3.45, -.92, 'small']]
def c3(A, k): # old two-storey house, wooden upper floor under a rusty iron roof, small shops below
    W, F0 = 9.0, 3.5; H = 6.6; x = -W / 2; pl = mat('plank', 0xb9a78c, 'weathered_planks', 1.5, .9, paint=1, grime=.8, gain=2.0, sat=.35, blotch=.25, rot=90, top=H + .3)
    h = [stock(A, k, x + .3, x + 3.2, .12, 2.6, 0, 'food', 1.4), shutter(A, k, x + 3.6, x + 5.9, .08, 2.6, 0, k['shutg']), stock(A, k, x + 6.3, x + 8.7, .95, 2.5, 0, 'store', .7)]; A.wall(x, x + W, 0, F0, 0, base(A, k, 'c3', 9), h)
    A.box(x + 6.2, x + 8.8, -.3, 0, .86, .95, k['wood'], 'flrtd'); h2 = [window(A, k, x + a, x + b, F0 + .95, F0 + 2.3, -.55, 'steel', 0, 1) for a, b in ((.5, 3.0), (3.4, 5.7), (6.1, 8.5))]
    for a, b in ((.5, 3.0), (3.4, 5.7), (6.1, 8.5)): # capiz-like sliding panes and ventilation slats
        for i in range(int((b - a) / .1)): A.hbox(x + a + i * .1, x + a + i * .1 + .05, -.585, -.55, F0 + .3, F0 + .72, k['wood'])
    A.wall(x, x + W, F0 - .05, H, -.55, pl, h2); A.quad((x, 0, F0 - .05), (x + W, 0, F0 - .05), (x + W, -.55, F0 - .05), (x, -.55, F0 - .05), k['wood'], .5)
    for s, m in ((0, pl), (1, pl)):
        X = x + s * W; a, b, c, d = ((X, 8, F0), (X, -.55, F0), (X, -.55, H), (X, 8, H)) if not s else ((X, -.55, F0), (X, 8, F0), (X, 8, H), (X, -.55, H)); A.quad(a, b, c, d, pl, .4); a, b, c, d = ((X, 8, 0), (X, 0, 0), (X, 0, F0), (X, 8, F0)) if not s else ((X, 0, 0), (X, 8, 0), (X, 8, F0), (X, 0, F0)); A.quad(a, b, c, d, k['paint'], .4)
        T = [(X, -.55, H), (X, 8, H), (X, 3.7, H + 2.2)]; T = T if s else T[::-1]; i = A.island(8.6, 2.2, .35); A.low.append((T, [(p[1] + .55, p[2] - H) for p in T], i, pl, 0))
    for (y0, z0, y1, z1) in ((-1.35, H - .32, 3.7, H + 2.25), (8.6, H - .3, 3.7, H + 2.25)):
        L = math.hypot(y1 - y0, z1 - z0); p = ((x - .4, y0, z0), (x + W + .4, y0, z0), (x + W + .4, y1, z1), (x - .4, y1, z1)); p = p if y0 < 0 else (p[1], p[0], p[3], p[2]); A.quad(*p, k['gir'], .7 if y0 < 0 else .2); q = [(a, b, c - .06) for a, b, c in p][::-1]; A.quad(*q, k['wood'], .3)
    A.box(x - .4, x + W + .4, -1.38, -1.33, H - .5, H - .3, k['wood'], 'fblr', .8); awning(A, k, x + .1, x + 5.95, 3.1, 1.7, .55, k['gi'], 0); awning(A, k, x + 6.1, x + W, 3.0, 1.3, .35, mat('tarpb', 0x2a5d9a, None, blotch=.25, grime=.2), 0)
    aircon(A, k, x + 4.5, F0 + .3, -.55); SLOT['c3'] = [[x + 3.3, x + 6.1, 2.75, 3.4, -.6, 'none'], [x + .6, x + 4.8, 3.2, 3.95, -.72, 'big'], [x + 6.3, x + 8.6, 3.05, 3.6, -.72, 'small']]
def c4(A, k): # arcade building: upper floors carried on columns over the pavement
    W, F0, F, n = 12.0, 4.2, 3.1, 3; H = F0 + F * n + 1; x = -W / 2; wm = base(A, k, 'c4', H); In = 2.6
    h = [stock(A, k, x + .5, x + 3.6, .1, 3.0, In, 'food', 1.6), shutter(A, k, x + 4.3, x + 7.7, .08, 3.0, In, k['shut']), stock(A, k, x + 8.4, x + 11.5, .1, 3.0, In, 'store')]; A.wall(x, x + W, 0, F0, In, k['tile'], h)
    A.quad((x, In, F0 - .5), (x + W, In, F0 - .5), (x + W, 0, F0 - .5), (x, 0, F0 - .5), k['conc'], .5); A.quad((x, 0, .02), (x + W, 0, .02), (x + W, In, .02), (x, In, .02), k['floor'], .5)
    for i in range(4): c = x + .3 + i * (W - .6) / 3; A.box(c - .28, c + .28, 0, .56, 0, F0 - .5, k['paint2'], 'fblr', .9)
    h = []
    for f in range(n):
        z = F0 + f * F
        for i in range(4): h.append(window(A, k, x + .7 + i * 2.8, x + 2.9 + i * 2.8, z + .75, z + 2.4, 0, ['slide', 'steel', 'jal', 'slide'][(i * 2 + f) % 4], 1 if (i + f) % 3 == 0 else 0))
        for i in range(5): c = x + .4 + i * 2.8; A.box(c - .1, c + .1, -.35, 0, z, z + F, k['trim'], 'flr', .7)
        A.box(x, x + W, -.4, 0, z - .12, z + .12, k['trim'], 'flrtd', .8)
        for i in range(4):
            if (i * 3 + f) % 4 < 2: aircon(A, k, x + 1.3 + i * 2.8, z + .24, 0)
    A.wall(x, x + W, F0 - .5, H, 0, wm, h); shell(A, k, W, 9, H, 'paint2'); A.box(x, x + W, -.42, .1, H - .3, H + .05, k['trim'], 'fblrt', .6); pipe(A, k, x + 5.95, 0, F0, H - .4); tank(A, k, -4, 4, H - .9); tank(A, k, -2.7, 4, H - .9); A.box(1, 5, 4.5, 8, H - .9, H + 1.8, k['raw'], 'flrt', .4)
    SLOT['c4'] = [[x + .3, x + 5.9, F0 - .45, F0 + .55, -.46, 'big'], [x + 6.5, x + 11.6, F0 - .45, F0 + .55, -.46, 'big'], [x + 3.2, x + 3.25, F0 + 1, F0 + 5.6, -.4, 'blade']]
def freezer(A, k, x, y, c): # chest freezer: white tub on feet, coloured band with stripes, sliding glass lids
    w, wm, cm, g = 1.55, mat('frz', 0xe9ebea, None, grime=.35, base=.4), mat('frz%x' % c, c, None, grime=.2), mat('frzg', 0x31414c, None); A.box(x, x + w, y, y + .6, .06, .84, wm, 'flrt', .9); A.hbox(x + .02, x + w - .02, y - .012, y, .30, .66, cm); A.hbox(x + .02, x + w - .02, y - .016, y, .60, .63, wm); A.hbox(x + .02, x + w - .02, y - .016, y, .34, .36, wm)
    for i in range(6): A.hcyl((x + .22 + i * .22, y - .02, .48), (x + .22 + i * .22, y, .48), .065, [mat('yelf', 0xe7bd2f, None), wm][i % 2], 18)
    A.hbox(x + .03, x + w - .03, y + .05, y + .55, .84, .85, g); A.hbox(x + w / 2 - .02, x + w / 2 + .02, y + .04, y + .56, .84, .865, k['alu']); A.hbox(x, x + w, y - .02, y + .02, .80, .85, k['alu']); A.hbox(x + w - .34, x + w - .06, y - .01, y, .10, .24, k['dark'])
def crates(A, k, x, y): # drink cases, four high, bottles showing between the slats
    for i in range(4):
        n = [4, 4, 3, 2][i]; x0 = x + (4 - n) * .12; A.box(x0, x0 + n * .46, y, y + .32, .02 + i * .29, .30 + i * .29, mat('crb%d' % (i % 3), [0xb02a24, 0xd9a51f, 0x2a6a3c][i % 3], None, grime=.35), 'flrt', .9)
        for j in range(n):
            a = x0 + j * .46; A.hbox(a + .005, a + .02, y - .012, y, .02 + i * .29, .30 + i * .29, k['dark']); [A.hbox(a + .05 + q * .095, a + .115 + q * .095, y - .010, y, .10 + i * .29, .25 + i * .29, mat('btl%d' % (q % 2), [0x3a2417, 0x23402a][q % 2], None)) for q in range(4)]; A.hbox(a + .03, a + .43, y - .014, y, .055 + i * .29, .085 + i * .29, mat('crw', 0xe6e2d6, None))
def sacks(A, k, x, y): # rice in open sacks on a low bench, price cards stuck in
    A.box(x, x + 2.0, y, y + .42, .02, .30, k['wood'], 'flrt', .8)
    for i in range(4):
        a = x + .04 + i * .49; A.box(a, a + .44, y + .02, y + .40, .30, .80, mat('sack%d' % (i % 2), [0xd9d2bd, 0xc9d0cf][i % 2], None, grime=.3, base=.2), 'flrt', .9); A.hbox(a + .05, a + .39, y + .07, y + .36, .80, .83, mat('rice%d' % (i % 3), [0xf0ead8, 0xe2d6b4, 0xb98d62][i % 3], None)); A.hbox(a + .13, a + .31, y + .19, y + .21, .82, .98, mat('crw', 0xe6e2d6, None)); A.hbox(a + .08, a + .36, y + .005, y + .02, .46, .62, mat('sk%d' % i, [0xa8322a, 0x2c5f9c, 0x2f7a48, 0xa8322a][i], None))
def c5(A, k): # newer two-storey shop with a glass front and a broad sign band
    W, H = 11.0, 8.6; x = -W / 2; pan = mat('panel', 0xdfe0de, None, paint=1, grime=.35, base=.3, blotch=.05)
    h = []
    for i in range(4): a = x + .4 + i * 2.6; h.append((*stock(A, k, a, a + 2.4, .35, 3.0, 0, 'store', 1.5)[:6], k['alu']) if i != 2 else shutter(A, k, a, a + 2.4, .12, 3.0, 0, k['shut'])); A.hbox(a, a + 2.4, .0, .03, 2.95, 3.0, k['alu'])
    for i in range(5): A.box(x + .3 + i * 2.6 - .06, x + .3 + i * 2.6 + .06, -.03, .03, .1, 3.1, k['alu'], 'flr', .6)
    freezer(A, k, x + .55, -.62, 0xb8322c); crates(A, k, x + 3.15, -.42); freezer(A, k, x + 5.75, -.62, 0x2f6fb0); sacks(A, k, x + 8.35, -.5)
    h += [(x + .6 + i * 2.55, x + 2.6 + i * 2.55, 5.5, 7.3, .1, pane(), None) for i in range(4)]
    for i in range(1, 9): A.hbox(x + i * W / 9 - .01, x + i * W / 9 + .01, -.004, .01, 3.3, H, k['dark'])
    for z in (5.0, 7.7): A.hbox(x, x + W, -.004, .01, z, z + .02, k['dark'])
    for i in range(4): A.hbox(x + 1.58 + i * 2.55, x + 1.62 + i * 2.55, .02, .1, 5.5, 7.3, k['alu'])
    A.wall(x, x + W, 0, H, 0, pan, h); A.box(x - .05, x + W + .05, -.45, 0, 3.35, 4.75, mat('band', 0xe6e6e2, None, paint=1, grime=.3), 'flrtd', .8); shell(A, k, W, 9, H, 'paint'); A.box(x - .05, x + W + .05, -.1, .15, H - .05, H + .06, k['alu'], 'fbt', .5)
    [split(A, k, x + 2 + i * 1.3, 4.85, -.05) for i in range(3)]; A.box(-1, 1.6, 4, 6, H - .9, H + .8, k['gi'], 'flrt', .4); SLOT['c5'] = [[x + .3, x + W - .3, 3.45, 4.65, -.47, 'big']]
def c6(A, k): # hardware store and warehouse clad in long-span sheet
    W, H = 12.4, 7.6; x = -W / 2; sh = mat('sheet', 0xd6d8d6, 'corrugated_iron', 1.5, .75, paint=1, rust=.28, grime=.6, gain=1.9, sat=.2, top=H, rot=0); h = [stock(A, k, x + .4, x + 4.4, .06, 3.3, 0, 'work', 1.8), shutter(A, k, x + 4.9, x + 8.4, .06, 3.3, 0, k['shutr']), shutter(A, k, x + 8.9, x + 12.0, .06, 3.3, 0, k['shut'])]
    A.wall(x, x + W, 0, 3.7, 0, base(A, k, 'c6', 9), h); h2 = [window(A, k, x + a, x + a + 2, 5.0, 6.1, -.1, 'steel', 0, 0) for a in (1, 5.2, 9.4)]; A.wall(x, x + W, 3.6, H, -.1, sh, h2)
    for i in range(int(W / .1)): A.hbox(x + i * .1, x + i * .1 + .05, -.112, -.1, 3.6, H, sh) if not any(x + a - .02 < x + i * .1 + .03 < x + a + 2.02 for a in (1, 5.2, 9.4)) else None
    for i in range(3): a = x + 1 + i * 4.2; A.box(a - .1, a + 2.1, -.22, -.1, 6.1, 6.18, k['trim'], 'flrtd', .6)
    for i in range(6): A.box(x + 2.9 + i * .16, x + 2.98 + i * .16, -.5, -.42, 0.05, 2.6, k['steel'] if i % 2 else k['gi'], 'flr', .5) # pipes for sale leaning at the door
    for i in range(4): A.box(x + .5 + i * .42, x + .86 + i * .42, -.75, -.25, 0, .32 + .3 * (i % 2), mat('sack%d' % (i % 2), [0xc7bfae, 0x9aa7b0][i % 2], None, base=.3), 'flrt', .8)
    for s in (0, 1): X = x + s * W; p = ((X, 9, 0), (X, 0, 0), (X, 0, H), (X, 9, H)); A.quad(*(p if not s else (p[1], p[0], p[3], p[2])), sh, .35)
    A.quad((x - .1, -.3, H - .02), (x + W + .1, -.3, H - .02), (x + W + .1, 9, H + 1.3), (x - .1, 9, H + 1.3), k['gir'], .22); A.box(x - .1, x + W + .1, -.32, -.1, H - .16, H, k['steel'], 'flrd', .6); awning(A, k, x + .2, x + W - .2, 3.65, 1.6, .45, k['gig'], -.1)
    SLOT['c6'] = [[x + 3.3, x + 9.2, 3.78, 4.78, -.16, 'big']]
def c7(A, k): # low lean-to shops against the blank side wall of a taller block
    W = 10.0; x = -W / 2; H2 = 11.5; A.quad((x, 4.2, 0), (x + W, 4.2, 0), (x + W, 4.2, H2), (x, 4.2, H2), base(A, k, 'c7', H2, 0), .5)
    for s in (0, 1): X = x + s * W; p = ((X, 9, 0), (X, 4.2, 0), (X, 4.2, H2), (X, 9, H2)); A.quad(*(p if not s else (p[1], p[0], p[3], p[2])), k['raw'], .3)
    A.quad((x, 4.2, H2 - .01), (x + W, 4.2, H2 - .01), (x + W, 9, H2 - .01), (x, 9, H2 - .01), k['raw'], .1)
    h = [stock(A, k, x + .2, x + 3.5, .05, 2.4, 0, 'work', 1.8), stock(A, k, x + 3.9, x + 6.3, .95, 2.3, 0, 'store', .6), stock(A, k, x + 6.7, x + 9.7, .05, 2.4, 0, 'food', 1.6)]; A.wall(x, x + W, 0, 2.75, 0, k['paint'], h); A.box(x + 3.8, x + 6.4, -.3, 0, .85, .95, k['wood'], 'flrtd')
    A.quad((x, 0, 2.75), (x + W, 0, 2.75), (x + W, 4.2, 3.6), (x, 4.2, 3.6), k['gir'], .4); awning(A, k, x, x + 3.7, 2.75, 1.9, .3, k['gir'], 0); awning(A, k, x + 3.75, x + 6.5, 2.7, 1.5, .4, mat('tarpr', 0x9c3a30, None, blotch=.3, grime=.2), 0); awning(A, k, x + 6.6, x + W, 2.72, 2.1, .35, mat('tarpb', 0x2a5d9a, None, blotch=.25, grime=.2), 0)
    for i in range(5): A.cyl((x + .5 + (i % 3) * .7, -.7 - .05 * i, .0 + .2 * (i // 3)), (x + .5 + (i % 3) * .7, -.7 - .05 * i, .2 + .2 * (i // 3)), .32, .32, k['dark'], 12, 'b', .8)
    for i in range(2): a = x + 7 + i * 1.4; A.box(a, a + 1.1, -1.3, -.8, .68, .74, mat('table', 0xb8c2c0, None), 'flrtd', .8); A.box(a + .1, a + .18, -1.25, -1.17, 0, .68, k['steel'], 'flr', .4); A.box(a + .9, a + .98, -1.25, -1.17, 0, .68, k['steel'], 'flr', .4); A.box(a + .3, a + .62, -1.75, -1.45, 0, .44, mat('stool%d' % i, [0xb83a34, 0x2f73b4][i], None), 'flrt', .8)
    A.box(x + W - 2, x + W - 1.7, 3.95, 4.2, 3.6, H2 - 1, k['steel'], 'flr', .3); SLOT['c7'] = [[x + .5, x + 3.4, 2.75, 3.4, -.5, 'small'], [x + 3.9, x + 6.3, 2.75, 3.35, -.45, 'small'], [x + 6.8, x + 9.8, 2.75, 3.45, -.45, 'small'], [x + 1.2, x + 8.8, 5.6, 9.8, 4.12, 'mural']]
B = {'c1': (c1, 1536, 1152), 'c2': (c2, 1536, 1024), 'c3': (c3, 1536, 1024), 'c4': (c4, 2048, 1152), 'c5': (c5, 1536, 1024), 'c6': (c6, 1536, 1024), 'c7': (c7, 1536, 1024)}
if __name__ == '__main__':
    for n in sys.argv[1:]:
        reset(); parts.GN[0] = 0; R.seed(hash_ := sum(map(ord, n)) * 7919); k = M(); A = Asset(n); fn, w, h = B[n]; fn(A, k); lo = bake(A, w, h, int(os.environ.get('SPP', 32))); export([lo], n); json.dump(SLOT.get(n, []), open(OUT + n + '.json', 'w'))
