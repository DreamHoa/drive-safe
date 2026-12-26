# Shared building parts: windows, shutters, open shops, air conditioners, railings, awnings, roofs.
from phlib import *
def M():
    """the common materials; paint=1 ones are recoloured in the game, so they are near white here"""
    k = {}
    k['paint'] = mat('paint', 0xe4e2dc, 'painted_plaster_wall', 2.5, .55, paint=1, grime=.75, base=.8, blotch=.12, gain=1.35, sat=.2)
    k['paint2'] = mat('paint2', 0xc9c6bf, 'painted_plaster_wall', 2.5, .55, paint=1, grime=.8, base=.7, blotch=.2, gain=1.35, sat=.2)
    k['trim'] = mat('trim', 0xe9e6df, 'painted_plaster_wall', 2, .4, grime=.9, gain=1.3, sat=.2)
    k['conc'] = mat('conc', 0xa9a69f, 'concrete_wall_008', 2.2, .7, grime=1.0, base=.5, gain=1.5, sat=.5)
    k['raw'] = mat('raw', 0x9a968e, 'concrete_floor_worn_001', 2.0, .7, grime=.9, base=.6, gain=1.6, sat=.4)
    k['chb'] = mat('chb', 0xb9b4aa, 'concrete_wall_008', 1.5, .6, grime=.7, base=.8, gain=1.5, sat=.4)
    k['mortar'] = mat('mortar', 0x8c877d, None, base=.5, grime=.5)
    k['steel'] = mat('steel', 0x6d7072, 'rusty_metal_02', 1.4, .35, rust=.35, gain=1.2, sat=.5)
    k['white'] = mat('white', 0xdcdcd6, None, rust=.12, grime=.5)
    k['grille'] = mat('grille', 0x54575a, None, rust=.35)
    k['alu'] = mat('alu', 0xb4b7b8, None, grime=.3)
    k['dark'] = mat('dark', 0x15161a, None)
    k['shut'] = mat('shut', 0xa7adb0, None, rust=.25, grime=.45, base=.6)
    k['shutb'] = mat('shutb', 0x4f7490, None, rust=.35, grime=.4, base=.6)
    k['shutg'] = mat('shutg', 0x4e7a63, None, rust=.3, grime=.4, base=.6)
    k['shutr'] = mat('shutr', 0x8a4238, None, rust=.35, grime=.4, base=.6)
    k['gi'] = mat('gi', 0xb0b4b4, 'worn_corrugated_iron', 1.6, .8, rust=.35, gain=1.3, sat=.6)
    k['gir'] = mat('gir', 0xa09489, 'rusty_corrugated_iron', 1.6, .55, rust=.8, gain=2.6)
    k['gig'] = mat('gig', 0x3f6b57, 'corrugated_iron', 1.6, .5, rust=.4, gain=1.4, sat=.3, grime=.3)
    k['wood'] = mat('wood', 0x9b8670, 'weathered_planks', 1.6, .8, grime=.6, gain=1.7, sat=.7, rot=90)
    k['wall_in'] = mat('wall_in', 0xb7ab96, None, blotch=.2, base=.4)
    k['floor'] = mat('floor', 0x77716a, 'concrete_floor_worn_001', 1.5, .6, gain=1.4)
    k['lamp'] = mat('lamp', 0xfaf8f0, None, glow=(0xfff1d8, 2.4))
    k['tile'] = mat('tile', 0xc9b79c, 'square_tiled_wall', 1.2, .5, grime=.4, base=.5, gain=1.4, sat=.4)
    return k
def glass(i, lit=0, tint=0):
    c = [(.045, .06, .068), (.03, .05, .058), (.06, .07, .072), (.035, .075, .07)][(i + tint) % 4]; k = R.uniform(.7, 1.3); return mat(f'glass{i}_{lit}', tuple(x * k for x in c), None, glow=(R.choice([0xffd9a0, 0xfff0d2, 0xe6f0ff]), lit) if lit else None)
GN = [0]
def pane(): GN[0] += 1; return glass(GN[0], R.choice([0, 0, .5, .8, 1.0]))
def curtain(): return mat('cur%d' % R.randrange(6), [0x9a7f68, 0x7c8794, 0xb8ab95, 0x7f4f4a, 0x5d7567, 0xc8c2b4][R.randrange(6)], None)

def window(A, k, x0, x1, z0, z1, y, kind='slide', grille=0, sill=1, wallm=None):
    """detail drawn into the picture of an opening .16 deep; returns the hole for Asset.wall"""
    p = pane(); D = .16; Y = y + D; w, h = x1 - x0, z1 - z0; fr = k['alu'] if kind != 'steel' else k['white']; f = .045
    for a, b in ((x0, x0 + f), (x1 - f, x1)): A.hbox(a, b, Y - .06, Y, z0, z1, fr)
    for c, d in ((z0, z0 + f), (z1 - f, z1)): A.hbox(x0, x1, Y - .06, Y, c, d, fr)
    n = max(2, round(w / .75))
    if kind == 'jal':
        for i in range(1, n): A.hbox(x0 + w * i / n - .025, x0 + w * i / n + .025, Y - .06, Y, z0, z1, fr)
        m = int(h / .105); g = [mat('jal%d' % q, c, None, grime=.2) for q, c in enumerate([0x8fa3a0, 0x7b8f90, 0xa9b5ae])]
        for i in range(n):
            op = R.random(); gg = R.choice(g)
            for j in range(m):
                z = z0 + (j + .5) * h / m; A.hbox(x0 + w * i / n + .03, x0 + w * (i + 1) / n - .03, Y - (.045 if op > .4 else .06), Y - (.03 if op > .4 else .0), z - (.044 if op > .4 else .012), z + (.044 if op > .4 else .012), gg)
    elif kind == 'steel':
        for i in range(1, n * 2): A.hbox(x0 + w * i / n / 2 - .014, x0 + w * i / n / 2 + .014, Y - .05, Y, z0, z1, fr)
        for j in range(1, 4): A.hbox(x0, x1, Y - .05, Y, z0 + h * j / 4 - .014, z0 + h * j / 4 + .014, fr)
        for q in range(R.randrange(3)): i, j = R.randrange(n * 2), R.randrange(4); A.hbox(x0 + w * i / n / 2, x0 + w * (i + 1) / n / 2, Y - .02, Y - .01, z0 + h * j / 4, z0 + h * (j + 1) / 4, k['wood'] if q else k['white'])
    else:
        for i in range(1, n): A.hbox(x0 + w * i / n - .025, x0 + w * i / n + .025, Y - .06 + .02 * (i % 2), Y, z0, z1, fr)
        A.hbox(x0, x1, Y - .05, Y, z0 + h * .74, z0 + h * .74 + .035, fr)
    if kind != 'jal' and R.random() < .75: c = R.uniform(.25, .7) * w; s = R.random() < .5; A.hbox(x0 if s else x1 - c, x0 + c if s else x1, Y - .015, Y - .005, z0 + R.choice([0, 0, .5]), z1, curtain())
    if grille:
        g = k['grille'] if grille == 1 else k['white']; q = int(w / .13)
        for i in range(q + 1): A.hbox(x0 + w * i / q - .008, x0 + w * i / q + .008, y - .03, y - .014, z0, z1, g)
        for j in range(4): A.hbox(x0, x1, y - .035, y - .012, z0 + h * j / 3 - .01, z0 + h * j / 3 + .01, g)
        if grille == 2:
            for i in range(0, q, 2): A.hbox(x0 + w * i / q, x0 + w * (i + 1) / q, y - .03, y - .014, z0 + h * .45, z0 + h * .45 + .016, g); A.hbox(x0 + w * i / q, x0 + w * (i + 1) / q, y - .03, y - .014, z0 + h * .55, z0 + h * .55 + .016, g)
    if sill: A.box(x0 - .1, x1 + .1, y - .12, y, z0 - .09, z0, k['trim'], 'flrtd', .8)
    return (x0, x1, z0, z1, D, p, wallm)

def aircon(A, k, x, z, y): # box type through the wall, on a steel bracket, with its drip stain
    A.box(x - .32, x + .32, y - .36, y, z, z + .42, k['white'], 'flrtd', 1.3)
    for i in range(9): A.hbox(x - .27, x + .27, y - .37, y - .355, z + .06 + i * .035, z + .072 + i * .035, k['dark'])
    A.hbox(x - .28, x + .28, y - .364, y - .359, z + .05, z + .37, mat('acg', 0x73767a))
def split(A, k, x, z, y): # outdoor unit
    A.box(x - .4, x + .4, y - .42, y - .12, z, z + .55, k['white'], 'flrtd', 1.3); A.hcyl((x - .1, y - .425, z + .28), (x - .1, y - .415, z + .28), .22, k['dark'], 20)
    for i in range(7): A.hcyl((x - .1, y - .432, z + .28), (x - .1, y - .428, z + .28), .22 - i * .03, k['white'] if i % 2 else k['dark'], 20)
    A.box(x - .42, x + .42, y - .4, y, z - .05, z - .01, k['steel'], 'flrd', .8)

def shutter(A, k, x0, x1, z0, z1, y, m, D=.14):
    n = int((z1 - z0) / .085)
    for i in range(n): z = z0 + i * .085; A.hbox(x0, x1, y + D - .034, y + D, z + .012, z + .076, m)
    for i in (x0, x1): A.hbox(i - .04, i + .04, y + D - .06, y + D, z0, z1, k['steel'])
    A.hbox(x0, x1, y + D - .045, y + D, z0, z0 + .09, k['steel']); return (x0, x1, z0, z1, D, m, k['conc'])

def stock(A, k, x0, x1, z0, z1, y, kind='store', D=1.1):
    """an open shop: shelves of goods against a back wall D deep, a strip light, a counter"""
    Y = y + D; n = 0; cols = [0xb8352c, 0xd9a21b, 0x2d6db0, 0x2f8a4c, 0xe0ddd2, 0xc9641f, 0x7a3f8a, 0xd8c9a0, 0x3a3f46, 0xd46a86]
    g = [mat('good%d' % i, c, None) for i, c in enumerate(cols)]; A.hbox(x0, x1, Y - .02, Y - .0, z0, z1, k['wall_in'])
    if kind == 'store':
        z = z0 + .25
        while z < z1 - .45:
            A.hbox(x0, x1, Y - .08, Y, z - .03, z, k['wood']); x = x0 + .05
            while x < x1 - .12: w = R.uniform(.06, .16); c = R.choice(g); r = R.randrange(1, 5); hh = R.uniform(.16, .3); [A.hbox(x + i * w, x + i * w + w * .92, Y - R.uniform(.045, .07), Y, z, z + hh, c) for i in range(r) if x + (i + 1) * w < x1]; x += w * r + R.uniform(0, .05)
            z += R.uniform(.34, .42)
        for i in range(int((x1 - x0) / .16)): # sachets hanging in strips
            if R.random() < .5: x = x0 + i * .16; c = R.choice(g); [A.hbox(x, x + .11, Y - .085, Y - .078, z1 - .2 - j * .13, z1 - .09 - j * .13, c) for j in range(R.randrange(3, 7))]
    elif kind == 'food':
        A.hbox(x0, x1, Y - .05, Y, z0, z0 + 1.2, k['tile']); A.hbox(x0 + .3, x1 - .3, Y - .06, Y, z1 - .75, z1 - .3, mat('menu', 0xd8c060)); [A.hbox(x0 + .4 + i * .42, x0 + .7 + i * .42, Y - .075, Y - .06, z1 - .7, z1 - .36, R.choice(g)) for i in range(int((x1 - x0 - .8) / .42))]
        for i in range(int((x1 - x0) / .8)): A.hbox(x0 + .2 + i * .8, x0 + .75 + i * .8, Y - .08, Y - .02, z0 + .7, z0 + .76, k['white']); A.hbox(x0 + .3 + i * .8, x0 + .62 + i * .8, Y - .08, Y - .02, z0, z0 + .45, g[i % 3])
    elif kind == 'work':
        for i in range(int((x1 - x0) / .35)): A.hcyl((x0 + .2 + i * .35, Y - .08, (zq := z0 + R.choice([.3, .9, 1.5]))), (x0 + .2 + i * .35, Y - .01, zq), R.uniform(.1, .17), k['dark'], 14)
        for i in range(14): x = R.uniform(x0 + .1, x1 - .3); z = R.uniform(z0 + .3, z1 - .4); A.hbox(x, x + R.uniform(.05, .3), Y - .07, Y, z, z + R.uniform(.05, .3), R.choice([k['steel'], g[0], g[2], k['wood'], g[8]]))
    A.hbox(x0 + .2, x1 - .2, Y - .4, Y - .3, z1 - .12, z1 - .08, k['lamp']); lit = mat('shoplit_' + kind, 0xb7ab96, None, glow=(0xffe2b4, .55)); return (x0, x1, z0, z1, D, lit, k['wall_in'])

def rail(A, k, x0, x1, y, z, h=.95, m=None, kind='bar'):
    m = m or k['grille']
    A.box(x0, x1, y - .025, y + .025, z + h - .05, z + h, m, 'fbt', .8)
    if kind == 'bar': # one picture of bars on a thin sheet; the gaps are cut out in the game by the dark-free colour key
        for i in range(int((x1 - x0) / .3) + 1): x = x0 + (x1 - x0) * i / int((x1 - x0) / .3); A.box(x - .012, x + .012, y - .012, y + .012, z, z + h - .05, m, 'flr', .5)
def canopy(A, k, x0, x1, z, out, m, th=.14): A.box(x0, x1, -out, 0, z, z + th, m, 'flrtd', .9)
def awning(A, k, x0, x1, z, out, drop, m, y=0, corr=.076, lip=.16):
    """corrugated sheet on a light frame"""
    n = max(1, round((x1 - x0) / 1.2)); isl = A.island(x1 - x0, math.hypot(out, drop), .9); L = math.hypot(out, drop); a, b, c, d = (x0, y - out, z - drop), (x1, y - out, z - drop), (x1, y, z), (x0, y, z); A.low.append((tuple(map(Vector, (a, b, c, d))), ((0, 0), (x1 - x0, 0), (x1 - x0, L), (0, L)), isl, m, 0))
    A.quad((x0, y, z - .02), (x1, y, z - .02), (x1, y - out, z - drop - .02), (x0, y - out, z - drop - .02), m, .35)
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; A.box(min(x, x1 - .03), min(x, x1 - .03) + .03, y - out + .05, y - out + .09, z - drop - .08, z - drop - .02, k['steel'], 'fd', .5)
def tank(A, k, x, y, z, r=.55, h=1.2):
    st = mat('inox', 0xc3c7c8, None, grime=.25); A.cyl((x, y, z + .5), (x, y, z + .5 + h), r, r, st, 12, 'b', .6); [A.box(x + a * .4 - .03, x + a * .4 + .03, y + b * .4 - .03, y + b * .4 + .03, z, z + .5, k['steel'], 'flr', .4) for a in (-1, 1) for b in (-1, 1)]
def pipe(A, k, x, y, z0, z1, m=None, r=.045): A.box(x - r, x + r, y - 2 * r, y, z0, z1, m or k['trim'], 'flr', .5)
def laundry(A, k, x0, x1, y, z):
    x = x0; A.hbox(x0, x1, y - .004, y + .004, z, z + .01, k['dark'])
    while x < x1 - .3:
        w = R.uniform(.28, .5); h = R.uniform(.4, .75); m = mat('cloth%d' % R.randrange(8), [0xb03a3a, 0xe6e2d8, 0x35598a, 0xd6b23f, 0x567f5b, 0x8a8f97, 0xc77a92, 0x2c2f38][R.randrange(8)], None); s = R.uniform(-.03, .03)
        A.quad((x, y + s, z - h), (x + w, y - s, z - h), (x + w, y, z), (x, y, z), m, .7); A.quad((x + w, y + .005, z - h), (x, y + .005, z - h), (x, y + .005, z), (x + w, y + .005, z), m, .3); x += w + R.uniform(.03, .3)
