# Street furniture sharing one picture.   python props.py [names]
from rural import *
def build(A, k):
    yb = mat('yb', 0xd9a21c, None, grime=.5, base=.4, blotch=.1); blk = mat('blk', 0x1c1c1e, None, blotch=.12); pc = mat('polec', 0xaeaaa0, 'concrete_wall_008', 1.6, .6, grime=.55, base=.6, gain=1.5, sat=.4); ins = mat('ins', 0x5f3322); gal = mat('gal', 0x9ba0a1, None, rust=.2, grime=.3); xf = mat('xf', 0x8d9698, None, rust=.35, grime=.5); wire = mat('wire', 0x101113); lampm = mat('lamphead', 0x8c9092); lens = mat('lens', 0xf4f1e4)
    wht = mat('blockw', 0xdddcd4, 'concrete_wall_008', 1.6, .4, grime=.8, base=.7, gain=1.5, sat=.3); ylw = mat('ylw', 0xdca514, None, rust=.2, grime=.35); red = mat('postred', 0xb5402a, None, rust=.25, grime=.3); bar = mat('barrier', 0xb5b1a8, 'concrete_wall_008', 2.4, .6, grime=1.0, base=.8, gain=1.6, sat=.4, top=.82, blotch=.1); brown = mat('brown', 0x7c5a44, None, rust=.25, grime=.5); blue = mat('blue', 0x2c6ea6, None, rust=.2, grime=.45, blotch=.15)
    # ---- power poles
    def pole(H, trans=0, lamp=0, arms=2, coil=1, base=1, r=.17, box=1):
        A.cyl((0, 0, 0), (0, 0, H), r, r * .62, pc, 8, 'b', .8)
        if base:
            for i in range(5): A.himesh.append(('c', (0, 0, .15 + i * .3), (0, 0, .3 + i * .3), r + .012, yb, 24)); A.himesh.append(('c', (0, 0, .3 + i * .3), (0, 0, .45 + i * .3), r + .012, blk, 24))
        for i in range(5): t = R.uniform(0, 6); z = R.uniform(1.6, 2.6); c = mat('bill%d' % i, [0xe8e4d8, 0xd8c04a, 0xdfe6ea, 0xc9564a, 0xe8e4d8][i], None, blotch=.4); A.himesh.append(('c', (0, 0, z), (0, 0, z + R.uniform(.12, .3)), r + .008, c, 24)) if i < 2 else None
        for i in range(arms): # wooden or steel cross-arms with pin insulators, across the street (y)
            z = H - .35 - i * 1.05; w = 1.15 - .25 * i; A.box(-.16, -.06 + .02, -w, w, z, z + .1, gal, 'fblrtd', .8); A.quad((-.1, -w * .75, z), (-.1, 0, z - .55), (-.1, .04, z - .55), (-.1, -w * .75 + .04, z), gal, .5); A.quad((-.1, w * .75, z), (-.1, 0, z - .55), (-.1, -.04, z - .55), (-.1, w * .75 - .04, z), gal, .5)
            for y in (-w + .08, -w * .45, w * .45, w - .08): A.cyl((-.1, y, z + .1), (-.1, y, z + .32), .055, .035, ins, 6, 'b', .8)
        for i in range(4): z = H - 2.9 - i * .22; A.cyl((.12, 0, z), (.26, 0, z), .045, .045, ins, 6, 'b', .6)
        A.box(.10, .14, -.04, .04, H - 3.65, H - 2.8, gal, 'fblrt', .5)
        for i in range(trans):
            a = [(.0, -.55), (.0, .55), (.55, 0)][i]; x, y = a[0], a[1]; z = H - 4.1; A.cyl((x, y, z), (x, y, z + .95), .27, .27, xf, 12, 'ab', 1); A.cyl((x - .1, y - .08, z + .95), (x - .1, y - .08, z + 1.2), .05, .03, ins, 6, 'b', .7); A.cyl((x + .1, y + .08, z + .95), (x + .1, y + .08, z + 1.2), .05, .03, ins, 6, 'b', .7); A.box(min(x, 0) - .03, max(x, 0) + .03, min(y, 0), max(y, 0), z + .7, z + .78, gal, 'fblrtd', .5)
            for j in range(7): t = j * .9; A.himesh.append(('c', (x + .285 * math.cos(t), y + .285 * math.sin(t), z + .12), (x + .285 * math.cos(t), y + .285 * math.sin(t), z + .8), .012, xf, 4))
        if box:
            for z, w, m in ((H * .5 + .3, .26, xf), (H * .5 - .5, .2, wire), (3.0, .22, gal)): s = R.choice([-1, 1]); A.box(r - .02, r + .16, -w / 2, w / 2, z, z + w * 1.7, m, 'fblrtd', .9)
            for i in range(3): A.box(-r - .07, -r + .01, -.02 + i * .04, .01 + i * .04, .4, H * .5 + .2, wire, 'fbl', .4)
        for i in range(coil): # spare telephone cable wound up and left hanging
            y0 = [.42, -.4, .55][i]; z0 = H * .56 + [0, .5, -.6][i]; ra = .32 - .05 * i; n = 12
            for j in range(n):
                a, b = 2 * math.pi * j / n, 2 * math.pi * (j + 1) / n; P = lambda t, q, e: (.12 * e + .02 * i, y0 + math.cos(t) * (ra + q), z0 + math.sin(t) * (ra + q) * 1.15)
                A.quad(P(a, -.045, -.4), P(b, -.045, -.4), P(b, .045, -.4), P(a, .045, -.4), wire, .3); A.quad(P(b, -.045, .4), P(a, -.045, .4), P(a, .045, .4), P(b, .045, .4), wire, .3); A.quad(P(a, .045, -.4), P(b, .045, -.4), P(b, .045, .4), P(a, .045, .4), wire, .3)
        if lamp: # arm out over the road: -y
            z = H * .62 + .6; A.cyl((0, 0, z), (0, -1.0, z + .55), .035, .03, gal, 6, '', .6); A.cyl((0, -1.0, z + .55), (0, -2.0, z + .7), .03, .03, gal, 6, '', .6); A.box(-.14, .14, -2.65, -1.95, z + .64, z + .78, lampm, 'fblrt', .9); A.quad((-.12, -1.98, z + .64), (.12, -1.98, z + .64), (.12, -2.62, z + .64), (-.12, -2.62, z + .64), lens, .9)
    A.begin('poleA'); pole(11.5, 3, 1, 2, 2); A.begin('poleB'); pole(11, 0, 0, 2, 3); A.begin('poleC'); pole(10.5, 0, 1, 1, 0, 0, .15, 0); A.begin('poleT'); pole(10.8, 1, 0, 1, 1, 0, .16, 0)
    A.begin('poleS'); A.cyl((0, 0, 0), (0, 0, 21), .34, .16, gal, 8, 'b', .45)
    for z, w in ((20, 1.5), (17.8, 1.8), (15.6, 1.8)): [A.box(-.07, .07, a, b, z, z + .16, gal, 'fblrtd', .5) for a, b in ((-w, -.1), (.1, w))]; [A.cyl((0, y, z), (0, y, z - .9), .06, .06, ins, 5, '', .5) for y in (-w + .08, w - .08)]
    A.begin('lamp2'); A.box(-.28, .28, -.28, .28, 0, .5, wht, 'fblrt', .7); A.cyl((0, 0, .4), (0, 0, 10.6), .11, .065, gal, 8, '', .6)
    for s in (-1, 1): A.cyl((0, 0, 10.5), (s * 1.9, 0, 10.95), .04, .035, gal, 6, '', .6); a, b = sorted((s * 1.8, s * 2.6)); A.box(a, b, -.15, .15, 10.9, 11.03, lampm, 'fblrt', .8); A.quad((a, .12, 10.9), (b, .12, 10.9), (b, -.12, 10.9), (a, -.12, 10.9), lens, .8)
    # ---- concrete barrier, block, walls and fences: 4 m long along x
    prof = [(-.30, 0), (-.30, .08), (-.17, .33), (-.09, .82), (.09, .82), (.17, .33), (.30, .08), (.30, 0)]
    A.begin('barrier'); L = 4.0; isl = A.island(L, 2.3, 1); u = 0
    for (y0, z0), (y1, z1) in zip(prof[:-1], prof[1:]): d = math.hypot(y1 - y0, z1 - z0); A.low.append(((Vector((-2, y0, z0)), Vector((1.985, y0, z0)), Vector((1.985, y1, z1)), Vector((-2, y1, z1))), ((0, u), (L, u), (L, u + d), (0, u + d)), isl, bar, 0)); u += d
    for X, s in ((-2, 1), (1.985, -1)): A.hi.append(([(X, y, z) for y, z in prof[::s]], blk))
    A.hbox(1.9, 1.99, -.31, .31, 0, .83, mat('joint', 0x4c4a46)); A.hbox(-1.2, -1.0, -.305, .305, .0, .1, blk); A.hbox(.9, 1.1, -.305, .305, .0, .1, blk)
    A.begin('block'); A.box(-.45, .45, -.15, .15, 0, .5, wht, 'fblrt', 1)
    A.begin('wall'); h = 1.75; A.wall(-2, 2, 0, h, 0, k['mortar']); blocks(A, k, -2, 2, 0, h, 0); A.quad((2, .15, 0), (-2, .15, 0), (-2, .15, h), (2, .15, h), k['chb'], .5); A.box(-2, 2, -.02, .17, h, h + .07, k['raw'], 'fbt', .8); A.box(-2, -1.8, -.05, .2, 0, h + .02, k['raw'], 'fblr', .8)
    A.begin('wallp'); h = 1.6; A.wall(-2, 2, 0, h, 0, mat('paint_w', 0xe4e2dc, 'painted_plaster_wall', 2.5, .55, paint=1, grime=1, base=.9, blotch=.15, gain=1.35, sat=.2, top=h)); A.quad((2, .15, 0), (-2, .15, 0), (-2, .15, h), (2, .15, h), k['paint'], .5); A.box(-2, -1.7, -.08, .22, 0, h + .3, k['paint2'], 'fblrt', .8); A.box(-2, 2, -.03, .18, h, h + .08, k['trim'], 'fbt', .8)
    for i in range(9): A.box(-1.6 + i * .42, -1.575 + i * .42, .06, .085, h + .08, h + .62, k['grille'], 'fblr', .5)
    A.box(-1.7, 2, .06, .085, h + .5, h + .53, k['grille'], 'fbt', .5)
    bam = mat('bamboo', 0xa08a5c, None, grime=.6, blotch=.35); A.begin('bamboo')
    for i in range(18): x = -1.95 + i * .225 + R.uniform(-.03, .03); hh = R.uniform(1.0, 1.45); A.cyl((x, 0, 0), (x + R.uniform(-.06, .06), R.uniform(-.04, .04), hh), .028, .024, bam, 4, '', .5)
    for z in (.35, .95): A.box(-2, 2, -.05, -.02, z, z + .05, bam, 'fbt', .6)
    A.begin('gate'); A.wall(-1.6, 1.6, 0, 2.1, 0, k['paint2'], [gate(A, k, -1.6, 1.6, .02, 2.08, 0x9a4630, .02)]); A.quad((1.6, .06, 0), (-1.6, .06, 0), (-1.6, .06, 2.1), (1.6, .06, 2.1), k['steel'], .4); [A.box(x - .18, x + .18, -.2, .2, 0, 2.45, k['paint2'], 'fblrt', .8) for x in (-1.75, 1.75)]
    A.begin('iron') # black and yellow railing along the pavement
    for i in range(13): x = -1.2 + i * .2; A.box(x - .012, x + .012, -.012, .012, .1, 1.05, blk, 'fblr', .5)
    for z, m in ((.12, blk), (1.0, ylw)): A.box(-1.2, 1.2, -.02, .02, z, z + .05, m, 'fbt', .6)
    A.box(-1.24, -1.16, -.04, .04, 0, 1.2, ylw, 'fblrt', .8); [A.box(-.9 + i * .8, -.7 + i * .8, -.016, .016, .5, .7, ylw, 'fb', .7) for i in range(3)]
    # ---- waiting shed, village arch
    A.begin('shed'); pb = mat('shedp', 0x7fb0d0, 'painted_plaster_wall', 2, .4, paint=0, grime=.7, base=.9, blotch=.2, gain=1.35, sat=.2); [A.box(x - .16, x + .16, y - .16, y + .16, 0, 2.5, pb, 'fblr', .7) for x in (-2.2, 2.2) for y in (.2, 2.4)]; A.box(-2.2, 2.2, 2.35, 2.5, 0, 1.0, pb, 'fbt', .7); A.box(-2.1, 2.1, 1.85, 2.35, .38, .46, k['conc'], 'ft', .7); A.box(-2.1, 2.1, 1.95, 2.35, 0, .38, k['raw'], 'f', .5); A.box(-2.5, 2.5, -.1, 2.7, 0, .1, k['raw'], 'flrt', .4)
    A.box(-2.6, 2.6, -.2, 2.8, 2.5, 2.85, mat('fascia', 0xe8e6dc, None, grime=.7), 'fblrd', .6); p = [(-2.8, -.4, 2.8), (2.8, -.4, 2.8), (2.8, 3.0, 2.8), (-2.8, 3.0, 2.8)]; r0, r1 = (-1.2, 1.3, 3.9), (1.2, 1.3, 3.9); g = k['gig']; A.quad(p[0], p[1], r1, r0, g, .55); A.quad(p[2], p[3], r0, r1, g, .4)
    for a, b, c in ((p[1], p[2], r1), (p[3], p[0], r0)): i = A.island(3.4, 2, .4); A.low.append((tuple(map(Vector, (a, b, c))), ((0, 0), (3.4, 0), (1.7, 2)), i, g, 0))
    A.begin('arch'); ac = mat('archp', 0xe9e3d0, 'painted_plaster_wall', 2, .4, grime=.9, base=.8, gain=1.35, sat=.2); ab = mat('archb', 0x2f6cae, None, grime=.6, blotch=.15, base=.5)
    for x in (-3.6, 3.6): A.box(x - .4, x + .4, -.4, .4, 0, .9, ab, 'fblrt', .6); A.box(x - .28, x + .28, -.28, .28, .9, 5.0, ac, 'fblr', .6); A.box(x - .4, x + .4, -.4, .4, 5.0, 5.2, ab, 'fblrtd', .6)
    A.box(-4.4, 4.4, -.2, .2, 5.2, 6.1, ac, 'fblrtd', .6); A.box(-4.6, 4.6, -.3, .3, 6.1, 6.25, ab, 'fblrtd', .6); pts = [(-2.2, 6.25), (2.2, 6.25), (1.3, 6.95), (0, 7.25), (-1.3, 6.95)]
    for y, s in ((-.12, 1), (.12, -1)): i = A.island(4.4, 1.1, .6); q = pts[::s]; A.low.append(([Vector((x, y, z)) for x, z in q], [(x + 2.2, z - 6.25) for x, z in q], i, ac, 0))
    # ---- vendors and clutter
    A.begin('cart'); st = mat('cartp', 0xc9d4d6, None, rust=.15, grime=.3); A.box(-.8, .8, -.35, .35, .55, 1.0, st, 'fblrtd', 1); A.box(-.78, .78, -.02, .33, 1.0, 1.55, mat('cartg', 0x8fa7ad), 'fblrt', .9); [A.hbox(-.7 + i * .24, -.52 + i * .24, -.075, -.02, 1.08, 1.08 + R.uniform(.1, .3), mat('food%d' % (i % 4), [0xb5622c, 0xd9a441, 0x8a3a22, 0xe0cfa0][i % 4])) for i in range(6)]
    for x in (-.55, .55): A.cyl((x, -.38, .28), (x, -.33, .28), .28, .28, blk, 12, 'ab', .8); A.hcyl((x, -.4, .28), (x, -.38, .28), .2, gal, 14)
    A.cyl((.3, .1, 1.0), (.3, .1, 2.35), .02, .02, gal, 5, '', .5); n = 8; cc = (mat('um0', 0xc8322c, None, grime=.2), mat('um1', 0xe6c33a, None, grime=.2), mat('um2', 0x2f63ae, None, grime=.2), mat('um3', 0x3a8a50, None, grime=.2))
    for i in range(n): a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; P = lambda t, r, z: Vector((.3 + r * math.cos(t), .1 + r * math.sin(t), z)); il = A.island(1.0, 1.35, .8); A.low.append(((P(a, 1.3, 1.98), P(b, 1.3, 1.98), P(0, 0, 2.45)), ((0, 0), (1, 0), (.5, 1.35)), il, cc[i % 4], 0)); A.low.append(((P(b, 1.3, 1.97), P(a, 1.3, 1.97), P(0, 0, 2.43)), ((1, 0), (0, 0), (.5, 1.35)), il, None, 0))
    A.begin('junk'); [A.cyl((x, y, 0), (x + .05, y, h), r, r * .7, m, 8, 'b', .8) for x, y, h, r, m in ((-.5, 0, .55, .3, blk), (-.05, .15, .5, .28, mat('sackw', 0xc9c2b0, None, base=.4)), (.4, -.05, .6, .3, blk))]; A.cyl((1.0, 0, 0), (1.0, 0, .85), .28, .28, mat('drumb', 0x2f5f94, None, rust=.45, base=.4), 12, 'b', .9); A.box(-1.2, -.85, -.2, .2, 0, .3, k['wood'], 'fblrt', .8)
    A.begin('pots'); lf = mat('leaf2', 0x46682f, 'grass_path_3', .5, .8, gain=1.8); [(A.box(x - .15, x + .15, -.15, .15, 0, .28, mat('pot2', c, None, base=.3), 'fblr', .8), A.cyl((x, 0, .26), (x, 0, .5 + h), .1, .3, lf, 6, 'b', .7), A.cyl((x, 0, .5 + h), (x, 0, .75 + h), .3, .12, lf, 6, 'b', .7)) for x, h, c in ((-1.1, .1, 0x9a4f35), (-.55, .35, 0xd8d6cc), (0, .05, 0x3a3d40), (.55, .25, 0x9a4f35), (1.1, .15, 0x4d6f8a))]
    # ---- signs carriers
    A.begin('post'); A.cyl((0, 0, 0), (0, 0, 3.0), .035, .035, gal, 6, 'b', .7); A.begin('posty'); A.cyl((0, 0, 0), (0, 0, 3.2), .05, .05, ylw, 6, 'b', .7); A.begin('postr'); A.cyl((0, 0, 0), (0, 0, 3.2), .05, .05, red, 6, 'b', .7)
    A.begin('corner'); A.cyl((0, 0, 0), (0, 0, 3.7), .045, .045, ylw, 6, 'b', .7) # street-name post
    A.begin('signal'); A.cyl((0, 0, 0), (0, 0, 6.3), .12, .09, blk, 8, 'b', .6); [A.himesh.append(('c', (0, 0, i * .3), (0, 0, .15 + i * .3), .135, yb, 20)) for i in range(5)]; A.cyl((0, 0, 5.9), (-6.6, 0, 6.35), .075, .05, blk, 6, 'b', .5)
    for x in (-3.4, -6.1): A.box(x - .75, x + .75, -.12, .1, 5.75 - .0, 6.15, blk, 'fblrtd', .8); [A.hcyl((x - .5 + i * .33, -.16, 5.95), (x - .5 + i * .33, -.12, 5.95), .13, mat('lens%d' % i, [0x3a0c0a, 0x3a2a08, 0x0a3018][i]), 16) for i in range(3)]; A.hbox(x + .42, x + .72, -.14, -.12, 5.82, 6.08, mat('count', 0x220806))
    # ---- billboard on a lattice tower, gantry, footbridge
    lat = mat('lattice', 0xc9c4ae, None, rust=.35, grime=.4); A.begin('billboard'); lx = [-5, -1.7, 1.7, 5]
    def strut(a, b, w=.09): # two crossed strips
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 1, 0)));  s = s.normalized() * w / 2 if s.length > .01 else Vector((w / 2, 0, 0)); t = d.cross(s).normalized() * w / 2
        if not hasattr(A, 'sisl'): A.sisl = A.island(1.5, .12, .6); A.quad((60, 0, 0), (61.5, 0, 0), (61.5, 0, .12), (60, 0, .12), lat, isl=A.sisl, uv=((0, 0), (1.5, 0), (1.5, .12), (0, .12))); A.low.pop(); A.hi.append((((-20, 5, 0), (-18.5, 5, 0), (-18.5, 5, .12), (-20, 5, .12)), lat)); A.low.append((tuple(map(Vector, ((-20, 5, 0), (-18.5, 5, 0), (-18.5, 5, .12), (-20, 5, .12)))), ((0, 0), (1.5, 0), (1.5, .12), (0, .12)), A.sisl, lat, 0)); A.strutref = len(A.low) - 1
        for v in (s, t):
            for sg in (1, -1): A.low.append(((a - v * sg, b - v * sg, b + v * sg, a + v * sg), ((0, 0), (1.5, 0), (1.5, .12), (0, .12)), A.sisl, None, 0))
    for x in lx:
        for y in (0, 1.6): strut((x, y, 0), (x, y, 17), .16)
        for z in range(0, 17, 3): strut((x, 0, z), (x, 1.6, z + 3 if z < 15 else 17)); strut((x, 0, z), (x, 1.6, z))
    for a, b in zip(lx[:-1], lx[1:]):
        for z in range(0, 9, 3): strut((a, 1.6, z), (b, 1.6, z + 3)); strut((b, 0, z), (a, 0, z + 3)); strut((a, 0, z), (b, 0, z)); strut((a, 1.6, z), (b, 1.6, z))
        for z in range(9, 17, 3): strut((a, 1.6, z), (b, 1.6, z + 2.6)); strut((a, 1.6, z), (b, 1.6, z))
    A.box(-6, 6, -.35, -.2, 9.2, 9.3, lat, 'fblrt', .3)
    A.begin('gantry')
    for x in (-9.3, 9.3): A.cyl((x, 0, 0), (x, 0, 7.6), .22, .18, gal, 10, 'b', .4)
    for y in (-.4, .4):
        for z in (6.2, 7.5): strut((-9.3, y, z), (9.3, y, z), .13)
        for i in range(13): x = -9.3 + i * 1.43; strut((x, y, 6.2), (x + 1.43, y, 7.5), .07); strut((x, y, 6.2), (x, y, 7.5), .07)
    for i in range(14): x = -9.3 + i * 1.43; strut((x, -.4, 7.5), (x, .4, 7.5), .07); strut((x, -.4, 6.2), (x, .4, 6.2), .07)
    A.begin('foot'); gd = mat('girder', 0x9a4e34, None, rust=.2, grime=.8, blotch=.15); rl = mat('footrail', 0xd0a42a, None, rust=.25, grime=.4); X0, X1, Z = -11.8, 11.8, 5.5 # across the street, 23.6 m
    A.box(X0, X1, -1.2, 1.2, Z, Z + .75, gd, 'fbd', .45); A.quad((X0, -1.2, Z + .75), (X1, -1.2, Z + .75), (X1, 1.2, Z + .75), (X0, 1.2, Z + .75), k['raw'], .15)
    for i in range(20): A.hbox(X0 + i * 1.24, X0 + i * 1.24 + .08, -1.24, -1.2, Z, Z + .75, gd); A.hbox(X0 + i * 1.24, X0 + i * 1.24 + .08, 1.2, 1.24, Z, Z + .75, gd)
    for s in (-1, 1):
        y = 1.15 * s
        for i in range(17): x = X0 + i * (X1 - X0) / 16; A.box(x - .03, x + .03, y - .03, y + .03, Z + .75, Z + 3.15, rl, 'fblr', .35)
        for z in (1.0, 1.35, 1.7, 1.95): A.box(X0, X1, y - .02, y + .02, Z + z - .025, Z + z + .025, rl, 'fbt', .3)
        x = s * 11.3; A.cyl((x, 0, 0), (x, 0, Z), .36, .36, k['conc'], 12, '', .5); [A.himesh.append(('c', (x, 0, i * .4), (x, 0, .2 + i * .4), .372, yb, 24)) for i in range(4)]; A.box(x - .5, x + .5, -1.2, 1.2, Z - .35, Z, k['conc'], 'fblrd', .4)
        for sd in (-1, 1): # stairs along the pavement
            xa, xb = x + sd * .55 - .0, x + sd * .55; ya, yb2 = 1.2 * s, 9.6 * s
        w = 1.1; top = Z + .75; A.quad(*[(x + a * w / 2, y0, z0) for a, y0, z0 in (((-s, 1.2 * s, top), (-s, 9.8 * s, 0), (s, 9.8 * s, 0), (s, 1.2 * s, top)))][::1], k['conc'], .4)
        q = [(x + a * w / 2, y0, z0) for a, y0, z0 in ((s, 1.2 * s, top - .3), (s, 9.4 * s, 0), (-s, 9.4 * s, 0), (-s, 1.2 * s, top - .3))]; A.quad(*q, k['raw'], .25)
        for a in (-1, 1):
            X = x + a * w / 2
            for e in (1, -1): p = [(X, 1.2 * s, top - .35), (X, 9.8 * s, -.05), (X, 9.8 * s, .3), (X, 1.2 * s, top + .05)]; A.quad(*p[::e], gd, .3)
            for z in (.55, .95): p0, p1 = Vector((X, 1.2 * s, top + z)), Vector((X, 9.8 * s, .1 + z)); [A.quad(p0 + Vector((0, 0, -.025)), p1 + Vector((0, 0, -.025)), p1 + Vector((0, 0, .025)), p0 + Vector((0, 0, .025)), rl, .3) if e else A.quad(p1 + Vector((0, 0, -.025)), p0 + Vector((0, 0, -.025)), p0 + Vector((0, 0, .025)), p1 + Vector((0, 0, .025)), rl, .3) for e in (0, 1)]
            for i in range(6): t = i / 5; A.box(X - .02, X + .02, (1.2 + 8.6 * t) * s - .02, (1.2 + 8.6 * t) * s + .02, top * (1 - t), top * (1 - t) + 1, rl, 'fblr', .3)
    for i in range(20): pass
    rr = k['gig']; A.quad((X0 - .2, -1.6, Z + 3.1), (X1 + .2, -1.6, Z + 3.1), (X1 + .2, 0, Z + 3.45), (X0 - .2, 0, Z + 3.45), rr, .3); A.quad((X1 + .2, 1.6, Z + 3.1), (X0 - .2, 1.6, Z + 3.1), (X0 - .2, 0, Z + 3.45), (X1 + .2, 0, Z + 3.45), rr, .3); A.quad((X1 + .2, -1.6, Z + 3.07), (X0 - .2, -1.6, Z + 3.07), (X0 - .2, 1.6, Z + 3.07), (X1 + .2, 1.6, Z + 3.07), k['steel'], .15)
    A.close()
if __name__ == '__main__':
    reset(); R.seed(11); k = M(); A = Asset('props'); build(A, k); print(len(A.isl), 'islands', len(A.low), 'quads', flush=True); lo = bake(A, 2048, 2048, int(os.environ.get('SPP', 32)), .06, glow=False); bpy.data.objects.remove(lo); obs = A.split(); [print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in obs]; export(obs, 'props')
