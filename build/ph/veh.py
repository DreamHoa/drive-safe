# Parked vehicles that belong to a Philippine street: jeepney, tricycle with its side cabin, small motorcycle.
# They only stand beside the road (yards, terminals, pavements). Front is +x, the right-hand side faces -y.   python veh.py
from rural import *
def wheel(A, x, y, r, w, blk, hub, n=14, side=(1, 1)):
    A.cyl((x, y - w / 2, r), (x, y + w / 2, r), r, r, blk, n, 'ab', .8)
    for s in (-1, 1): Y = y + s * w / 2; A.hcyl((x, Y - .012, r), (x, Y + .012, r), r * .62, hub, 20); A.hcyl((x, Y - .03, r), (x, Y + .03, r), r * .2, blk, 10); [A.hcyl((x + math.cos(a) * r * .42, Y - .016, r + math.sin(a) * r * .42), (x + math.cos(a) * r * .42, Y + .016, r + math.sin(a) * r * .42), r * .09, blk, 8) for a in [i * 1.0472 for i in range(6)]]
def two(A, a, b, c, d, m, k=1, off=.02): # a sheet seen from both sides
    A.quad(a, b, c, d, m, k); a, b, c, d = map(Vector, (a, b, c, d)); n = (b - a).cross(d - a).normalized() * off; A.quad(b - n, a - n, d - n, c - n, m, k * .4)
def jeepney(A, m):
    ch, pt, wh, blk, dk, red, yel, blu, glas, hub = (m[k] for k in 'ch pt wh blk dk red yel blu glas hub'.split()); W = .92
    for x in (2.12, -1.95): [wheel(A, x, s * .76, .37, .24, blk, hub) for s in (-1, 1)]
    # nose: tall chromed grille, long bonnet, separate wings with a flat top
    A.box(1.45, 2.72, -.56, .56, .60, 1.16, ch, 'flrb', 1); A.quad((1.45, -.56, 1.16), (2.72, -.56, 1.16), (2.72, 0, 1.24), (1.45, 0, 1.24), pt, .8); A.quad((2.72, .56, 1.16), (1.45, .56, 1.16), (1.45, 0, 1.24), (2.72, 0, 1.24), pt, .8); A.quad((2.72, -.56, 1.16), (2.72, .56, 1.16), (2.72, 0, 1.24), (2.72, 0, 1.241), ch, .5)
    for i in range(11): A.hbox(2.72, 2.755, -.36 + i * .072 - .014, -.36 + i * .072 + .014, .68, 1.12, ch if i % 2 else wh)
    A.hbox(2.715, 2.73, -.40, .40, .66, 1.13, dk); [A.hcyl((2.72, y, .98), (2.745, y, .98), .10, ch, 18) for y in (-.47, .47)]; [A.hcyl((2.745, y, .98), (2.755, y, .98), .078, wh, 18) for y in (-.47, .47)]; [A.hcyl((2.72, y, .76), (2.76, y, .76), .05, yel, 12) for y in (-.47, .47)]
    for i in range(7): A.hbox(1.65 + i * .14, 1.72 + i * .14, -.575, -.55, .82, 1.0, dk); A.hbox(1.65 + i * .14, 1.72 + i * .14, .55, .575, .82, 1.0, dk)
    for s in (-1, 1):
        y0, y1 = sorted((s * .56, s * .98)); A.box(1.62, 2.66, y0, y1, .82, .90, pt, 'fblrtd', .8); A.box(1.30, 1.62, y0, y1, .46, .54, ch, 'fbltrd', .6); p = [(1.62, s * .98, .46), (1.62, s * .98, .54), (1.72, s * .98, .90), (1.72, s * .98, .82)]; A.quad((1.60, y0, .5), (1.60, y1, .5), (1.72, y1, .9), (1.72, y0, .9), pt, .5) if 0 else None
        A.quad(*[(2.66, y0, .82), (2.66, y1, .82), (2.82, y1, .60), (2.82, y0, .60)][::-1], pt, .8); A.quad((2.82, y0, .60), (2.82, y1, .60), (2.66, y1, .82), (2.66, y0, .82), pt, .3)
    A.box(2.80, 2.93, -.98, .98, .42, .60, ch, 'fblrtd', 1); [A.hbox(2.93, 2.945, -.9 + i * .6, -.4 + i * .6, .45, .57, (red, yel, blu)[i]) for i in range(3)]; A.hbox(2.93, 2.95, -.22, .22, .44, .58, wh)
    # windscreen and visor
    A.quad((1.42, -.84, 1.18), (1.42, .84, 1.18), (1.22, .84, 1.86), (1.22, -.84, 1.86), glas, 1)
    for y in (-.84, 0, .82): A.himesh.append(('c', (1.43, y + .01, 1.18), (1.23, y + .01, 1.86), .025, ch, 6))
    A.himesh.append(('c', (1.43, -.84, 1.19), (1.43, .84, 1.19), .03, ch, 6)); A.hbox(1.30, 1.36, -.3, .3, 1.60, 1.72, yel); A.box(1.12, 1.62, -.90, .90, 1.86, 1.90, pt, 'fblrtd', .7); A.box(1.18, 1.30, -.80, .80, 1.90, 2.12, yel, 'flrtb', 1); [A.hbox(1.30, 1.31, -.68 + i * .2, -.56 + i * .2, 1.95, 2.07, red) for i in range(7)]
    # side panels with painted stripes, open windows between posts, rolled-up rain sheets
    X0, X1 = -3.15, 1.42
    for s in (-1, 1):
        y = s * W; q = [(X0, y, .50), (X1 if s < 0 else X1, y, .50), (X1, y, 1.28), (X0, y, 1.28)]; q = q if s < 0 else [q[1], q[0], q[3], q[2]]; A.quad(*q, pt, 1.1); A.quad(*[(a, b - s * .03, c) for a, b, c in q][::-1], ch, .3)
        def hb(x0, x1, z0, z1, mm, t=.012): a, b = sorted((y, y + s * t)); A.hbox(x0, x1, a, b, z0, z1, mm)
        hb(X0, X1, .50, .60, ch, .02); hb(X0, X1, 1.20, 1.28, ch, .025); hb(X0, X1, .70, .75, yel); hb(X0, X1, .75, .80, red); hb(X0 + .3, 1.0, .80, .83, wh)
        for i in range(24): a = X0 + .35 + i * .14; hb(a, a + .07, .95 + .06 * math.sin(i * .8), 1.0 + .06 * math.sin(i * .8), (blu, wh)[i % 2])
        for i in range(9): hb(X0 + .25 + i * .5, X0 + .31 + i * .5, 1.09, 1.15, ch, .02)
        q = [(X0, y, 1.86), (1.22, y, 1.86), (1.22, y, 2.10), (X0, y, 2.10)]; q = q if s < 0 else [q[1], q[0], q[3], q[2]]; A.quad(*q, pt, 1); A.quad(*[(a, b - s * .03, c) for a, b, c in q][::-1], ch, .3); hb(X0, 1.22, 1.86, 1.90, ch, .025); hb(X0, 1.22, 2.05, 2.10, red, .02); [hb(X0 + .3 + i * .52, X0 + .6 + i * .52, 1.93, 2.03, (wh, yel)[i % 2]) for i in range(8)]
        for x in (X0 + .05, -2.2, -1.3, -.4, .45): a, b = sorted((y, y - s * .04)); A.box(x - .025, x + .025, a, b, 1.28, 1.86, ch, 'fblr', .5)
        a, b = sorted((y + s * .0, y - s * .07)); A.box(X0 + .1, .45, a, b, 1.76, 1.86, m['tarp'], 'fbd', .5); A.box(X0 + .1, .5, *sorted((s * .55, s * .60)), 1.0, 1.36, red, 'fbt', .3) # seat backs
    A.quad((X0, -W, 2.10), (1.22, -W, 2.10), (1.22, -.45, 2.22), (X0, -.45, 2.22), pt, .35); A.quad((1.22, W, 2.10), (X0, W, 2.10), (X0, .45, 2.22), (1.22, .45, 2.22), pt, .35); A.quad((X0, -.45, 2.22), (1.22, -.45, 2.22), (1.22, .45, 2.22), (X0, .45, 2.22), pt, .3); A.quad((X0, W, 1.90), (1.22, W, 1.90), (1.22, -W, 1.90), (X0, -W, 1.90), m['ceil'], .25)
    A.low.append((tuple(map(Vector, ((1.22, -W, 2.10), (1.22, W, 2.10), (1.22, .45, 2.22), (1.22, -.45, 2.22)))), ((0, 0), (1.84, 0), (1.37, .12), (.47, .12)), A.island(1.84, .12, .6), pt, 0)); A.low.append((tuple(map(Vector, ((X0, W, 2.10), (X0, -W, 2.10), (X0, -.45, 2.22), (X0, .45, 2.22)))), ((0, 0), (1.84, 0), (1.37, .12), (.47, .12)), A.island(1.84, .12, .6), pt, 0))
    # open back with a step and hand rails; floor
    for y0, y1 in ((-W, -.36), (.36, W)): A.quad((X0, y1, .50), (X0, y0, .50), (X0, y0, 1.28), (X0, y1, 1.28), pt, 1); A.hcyl((X0 - .02, (y0 + y1) / 2, .72), (X0, (y0 + y1) / 2, .72), .07, red, 14); A.hcyl((X0 - .02, (y0 + y1) / 2, .92), (X0, (y0 + y1) / 2, .92), .05, yel, 14); A.quad((X0 + .03, y0, .50), (X0 + .03, y1, .50), (X0 + .03, y1, 1.28), (X0 + .03, y0, 1.28), ch, .3)
    A.quad((X0, W, 1.86), (X0, -W, 1.86), (X0, -W, 2.10), (X0, W, 2.10), pt, 1); A.hbox(X0 - .02, X0, -.6, .6, 1.92, 2.05, wh); A.box(X0 - .28, X0, -.45, .45, .36, .41, ch, 'flbtr', .6); A.quad((X0, -W, .5), (1.42, -W, .5), (1.42, W, .5), (X0, W, .5), dk, .2); A.quad((X0, W, .49), (1.42, W, .49), (1.42, -W, .49), (X0, -W, .49), dk, .1); A.box(1.40, 1.46, -.9, .9, .5, 1.18, pt, 'lr', .5)
    for y in (-.38, .38): A.cyl((X0, y, 1.28), (X0, y, 1.86), .018, .018, ch, 5, '', .5)
    for y in (-.6, .6): A.box(-2.7, .6, y - .015, y + .015, 2.30, 2.33, ch, 'fbt', .4); [A.box(x - .015, x + .015, y - .015, y + .015, 2.17, 2.31, ch, 'fblr', .3) for x in (-2.7, -1.05, .6)]
    A.cyl((2.35, -.0, 1.22), (2.35, 0, 1.42), .02, .035, ch, 6, 'b', .6); [A.cyl((1.75, s * .62, 1.18), (1.80, s * 1.02, 1.62), .012, .012, ch, 4, '', .4) for s in (-1, 1)]; [A.box(1.74, 1.80, *sorted((s * .94, s * 1.08)), 1.58, 1.84, ch, 'fblrt', .7) for s in (-1, 1)]
def bike(A, m, oy=0, tri=0):
    pt, blk, dk, ch, red, wh = (m[k] for k in 'pt blk dk ch red wh'.split()); Y = lambda *a: sorted(oy + q for q in a)
    for x in (.63, -.62): A.cyl((x, oy - .045, .29), (x, oy + .045, .29), .29, .29, blk, 14, 'ab', .8); [A.hcyl((x, oy + s * .045 - .004, .29), (x, oy + s * .045 + .004, .29), .2, dk, 18) for s in (-1, 1)]; [A.himesh.append(('c', (x, oy + s * .052, .29), (x + math.cos(t) * .2, oy + s * .052, .29 + math.sin(t) * .2), .012, ch, 4)) for s in (-1, 1) for t in [i * 1.256 for i in range(5)]]
    for s in (-1, 1): # flat side shapes of an underbone machine, 24 cm apart
        y = oy + s * .10; sh = [((-.30, .42), (.28, .36), (.30, .58), (-.34, .66), pt), ((-.86, .60), (-.30, .52), (-.26, .74), (-.80, .78), pt), ((.24, .36), (.46, .52), (.52, .98), (.36, .92), pt), ((-.22, .24), (.18, .24), (.20, .42), (-.22, .46), dk)]
        for a, b, c, d, mm in sh: q = [(p[0], y if mm is pt else oy + s * .08, p[1]) for p in (a, b, c, d)]; A.quad(*(q if s < 0 else q[::-1]), mm, 1)
        A.himesh.append(('c', (-.2, y + s * .005, .55), (.26, y + s * .005, .47), .018, wh, 4))
        A.cyl((.44, oy + s * .055, .86), (.63, oy + s * .055, .29), .022, .022, ch, 5, '', .5)
    A.quad((.46, oy - .13, .50), (.46, oy + .13, .50), (.52, oy + .10, .98), (.52, oy - .10, .98), pt, .9); A.quad((.24, oy + .13, .38), (.24, oy - .13, .38), (.36, oy - .10, .94), (.36, oy + .10, .94), dk, .5) # leg shield
    A.quad((.28, oy - .1, .58), (.28, oy + .1, .58), (-.28, oy + .1, .70), (-.28, oy - .1, .70), pt, .6); A.box(-.80, -.12, *Y(-.13, .13), .74, .84, blk, 'fblrtd', .9); A.quad((-.86, oy + .1, .56), (-.86, oy - .1, .56), (-.80, oy - .1, .80), (-.80, oy + .1, .80), pt, .8); A.hbox(-.88, -.84, *Y(-.06, .06), .66, .74, red); A.box(-1.02, -.84, *Y(-.07, .07), .44, .60, wh, 'fblr', .6)
    A.box(.40, .60, *Y(-.09, .09), .94, 1.10, pt, 'fblrtd', .9); A.hcyl((.60, oy, 1.02), (.615, oy, 1.02), .06, wh, 14); A.box(.40, .44, *Y(-.33, .33), 1.04, 1.075, blk, 'fblrt', .6); [A.cyl((.42, oy + s * .22, 1.07), (.38, oy + s * .30, 1.28), .008, .008, ch, 4, '', .3) for s in (-1, 1)]; [A.box(.36, .38, *Y(s * .25, s * .36), 1.24, 1.32, blk, 'fblrt', .5) for s in (-1, 1)]
    A.quad((.92, oy - .06, .44), (.92, oy + .06, .44), (.62, oy + .06, .62), (.62, oy - .06, .62), pt, .6); A.quad((.62, oy - .06, .62), (.62, oy + .06, .62), (.36, oy + .06, .50), (.36, oy - .06, .50), pt, .4); A.cyl((.05, oy - .15, .26), (-.80, oy - .17, .36), .025, .05, ch, 6, 'ab', .7)
    if not tri: A.cyl((-.1, oy + .10, .25), (-.2, oy + .26, .0), .012, .012, ch, 4, '', .4)
def tricycle(A, m):
    pt, blk, dk, ch, red, wh, yel, glas = (m[k] for k in 'pt blk dk ch red wh yel glas'.split()); bike(A, m, .55, 1); y0, y1 = -.78, .22 # cabin beside the machine, roof over both
    wheel(A, -.35, -.70, .25, .10, blk, ch, 12)
    body = [(-1.0, .32), (.62, .32), (.95, .62), (.95, .82), (-1.0, .82)]
    for y, s in ((y0, -1), (y1, 1)):
        i = A.island(1.95, .5, 1.1); q = [(p[0], y, p[1]) for p in body]; uv = [(p[0] + 1.0, p[1] - .32) for p in body]; A.low.append((list(map(Vector, q if s < 0 else q[::-1])), uv if s < 0 else uv[::-1], i, pt, 0)); i = A.island(1.95, .5, .4); q = [(a, b - s * .025, c) for a, b, c in q]; A.low.append((list(map(Vector, q[::-1] if s < 0 else q)), uv[::-1] if s < 0 else uv, i, ch, 0))
        for z, t, mm in ((.78, .05, ch), (.66, .03, yel), (.61, .03, red)): A.hbox(-1.0, .93, *sorted((y, y + s * .012)), z, z + t, mm)
        [A.hbox(-.8 + k * .3, -.66 + k * .3, *sorted((y, y + s * .015)), .44, .55, (wh, yel, red)[k % 3]) for k in range(5)]
        for x in (-.97, -.05, .60): A.cyl((x, y - s * .02, .82), (x - (.0 if x < .5 else .12), y - s * .02, 1.60), .016, .016, ch, 5, '', .5)
    A.quad((.95, y0, .62), (.95, y1, .62), (.95, y1, .82), (.95, y0, .82), pt, 1); A.quad((.62, y0, .32), (.62, y1, .32), (.95, y1, .62), (.95, y0, .62), pt, 1); A.hcyl((.95, -.28, .72), (.97, -.28, .72), .07, wh, 14); A.quad((.90, y0, .82), (.90, y1, .82), (.52, y1, 1.58), (.52, y0, 1.58), glas, 1); A.quad((.88, y1, .82), (.88, y0, .82), (.50, y0, 1.58), (.50, y1, 1.58), glas, .4); A.himesh.append(('c', (.91, y0, .83), (.91, y1, .83), .03, ch, 6)); [A.himesh.append(('c', (.91, y, .83), (.53, y, 1.58), .022, ch, 6)) for y in (y0 + .02, -.28, y1 - .02)]
    A.quad((-1.0, y1, .32), (-1.0, y0, .32), (-1.0, y0, 1.60), (-1.0, y1, 1.60), pt, 1.1); A.hbox(-1.015, -1.0, y0 + .15, y1 - .15, 1.12, 1.45, dk); [A.hcyl((-1.02, y, .5), (-1.0, y, .5), .05, red, 12) for y in (y0 + .12, y1 - .12)]; A.hbox(-1.012, -1.0, y0 + .1, y1 - .1, .75, .95, yel); A.hbox(-1.018, -1.0, y0 + .2, y1 - .2, .79, .91, wh); A.quad((-.97, y0, .32), (-.97, y1, .32), (-.97, y1, 1.60), (-.97, y0, 1.60), ch, .3)
    A.box(-.95, -.45, y0 + .04, y1 - .04, .36, .72, red, 'rt', .5); A.box(-.95, -.85, y0 + .04, y1 - .04, .72, 1.12, red, 'rt', .5); A.quad((-1, y1, .315), (.62, y1, .315), (.62, y0, .315), (-1, y0, .315), dk, .2); A.quad((-1, y0, .33), (.62, y0, .33), (.62, y1, .33), (-1, y1, .33), dk, .2)
    A.box(-1.08, .98, y0 - .06, .92, 1.60, 1.68, pt, 'fblrtd', .8); A.hbox(-1.085, .985, y0 - .068, .928, 1.61, 1.63, ch); [A.hbox(.98, .99, -.6 + i * .2, -.48 + i * .2, 1.615, 1.665, (wh, yel)[i % 2]) for i in range(7)]; [A.cyl((x, .86, .5 if x < 0 else .9), (x, .88, 1.6), .014, .014, ch, 5, '', .4) for x in (-.92, .5)]; A.cyl((-.3, .22, .36), (-.3, .5, .36), .02, .02, ch, 4, '', .3)
def stall(A, m): # pavement stall under a tarpaulin: fruit on a sloping table
    k = {n: mat('sf%d' % i, c, None, grime=.15) for i, (n, c) in enumerate((('mango', 0xe3a21f), ('ban', 0xe0c43a), ('water', 0x2f6b34), ('pap', 0xd97a2b), ('lanz', 0xcdb878), ('tom', 0xb8322a)))}; wd = mat('swood', 0x8d7658, 'weathered_planks', 1.6, .8, grime=.6, gain=1.7, sat=.7, rot=90); tb = mat('trapal', 0xe6e6e4, None, paint=1, grime=.55, blotch=.25)
    for x in (-1.25, 1.25): A.cyl((x, -.95, 0), (x, -.95, 2.05), .022, .022, m['ch'], 5, '', .4); A.cyl((x, .75, 0), (x, .75, 2.35), .022, .022, m['ch'], 5, '', .4)
    n = 5 # the sheet sags between its ties
    for i in range(n):
        a, b = -1.5 + 3.0 * i / n, -1.5 + 3.0 * (i + 1) / n; f = lambda x, y: (2.08 if y < 0 else 2.42) - .10 * (1 - (x / 1.5) ** 2) - (.10 if abs(y) < .3 else 0)
        for y0, y1 in ((-1.25, -.1), (-.1, .95)): q = [(a, y0, f(a, y0)), (b, y0, f(b, y0)), (b, y1, f(b, y1)), (a, y1, f(a, y1))]; A.quad(*q, tb, .6); A.quad(*[(x, y, z - .015) for x, y, z in q[::-1]], tb, .35)
        A.quad((a, -1.25, f(a, -1) - .22 - .03 * (i % 2)), (b, -1.25, f(b, -1) - .2), (b, -1.25, f(b, -1)), (a, -1.25, f(a, -1)), tb, .7)
    A.quad((-1.2, -.85, .72), (1.2, -.85, .72), (1.2, .05, 1.0), (-1.2, .05, 1.0), wd, 1); A.quad((-1.2, -.85, .0), (1.2, -.85, .0), (1.2, -.85, .72), (-1.2, -.85, .72), m['tarp'], .7); A.quad((1.2, -.85, 0), (1.2, .05, 0), (1.2, .05, 1.0), (1.2, -.85, .72), m['tarp'], .5); A.quad((-1.2, .05, 0), (-1.2, -.85, 0), (-1.2, -.85, .72), (-1.2, .05, 1.0), m['tarp'], .5); A.quad((1.2, .05, 0), (-1.2, .05, 0), (-1.2, .05, 1.0), (1.2, .05, 1.0), wd, .4)
    for i, n in enumerate(k):
        for a in range(5):
            for b in range(9): x = -1.1 + i * .375 + a * .068 + R.uniform(-.01, .01); y = -.80 + b * .092; z = .735 + (y + .85) * .311; r = .036; A.himesh.append(('c', (x, y, z), (x + .004, y - .01, z + .035), r, k[n], 8))
        A.hbox(-1.13 + i * .375 + .08, -1.13 + i * .375 + .24, -.875, -.86, .56, .70, m['wh'])
    A.box(.2, .7, .35, .75, 0, .42, m['red'], 'fblrt', .6); A.box(-1.0, -.55, .3, .7, 0, .3, m['blu'], 'fblrt', .6)
def guard(A, m): # orange plastic road barrier filled with water
    o = mat('orange', 0xd9551c, None, grime=.4, blotch=.15); A.box(-.75, .75, -.22, .22, 0, .30, o, 'fblr', .9); A.box(-.75, .75, -.10, .10, .55, .95, o, 'fblrt', .9)
    for s in (-1, 1): q = [(-.75, s * .22, .30), (.75, s * .22, .30), (.75, s * .10, .55), (-.75, s * .10, .55)]; A.quad(*(q if s < 0 else q[::-1]), o, .9); a, b = sorted((s * .10, s * .115)); A.hbox(-.55, .55, a, b, .66, .84, m['wh'])
def build(A):
    m = {'ch': mat('chrome', 0xb9bdbf, None, rust=.1, grime=.35), 'pt': mat('bodyp', 0xe6e6e4, None, paint=1, grime=.3, blotch=.06), 'wh': mat('vw', 0xe9e8e2, None, grime=.2), 'blk': mat('tyre', 0x1b1b1c, None, base=.35), 'dk': mat('vdark', 0x17181a), 'red': mat('vred', 0xa8241f, None, grime=.2), 'yel': mat('vyel', 0xdfae24, None, grime=.2), 'blu': mat('vblu', 0x2457a4, None, grime=.2), 'glas': mat('vglass', (.02, .026, .03)), 'hub': mat('vhub', 0x9a9d9e, None, rust=.2, grime=.4), 'tarp': mat('vtarp', 0x55708c, None, grime=.5), 'ceil': mat('vceil', 0x8a8a84)}
    A.begin('jeepney'); jeepney(A, m); A.begin('trike'); tricycle(A, m); A.begin('moto'); bike(A, m); A.begin('stall'); stall(A, m); A.begin('guard'); guard(A, m); A.close()
if __name__ == '__main__':
    reset(); R.seed(5); A = Asset('veh'); build(A); lo = bake(A, 2048, 1024, int(os.environ.get('SPP', 32)), .06, glow=False); bpy.data.objects.remove(lo); obs = A.split(); [print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in obs]; export(obs, 'veh')
