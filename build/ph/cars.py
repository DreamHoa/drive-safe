# Vehicles that drive on Philippine roads: jeepney, tricycle, scooter, small motorcycle, passenger van.
#   python cars.py <work folder> <name|all>      then carspack.mjs. Needs Blender's Python; tools come from ../carkit.py
# Game axes: x right, y up, z backwards (the front is at -z), metres. People are added by carspack.mjs (folk.json).
import sys, os, json, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.argv, ARGS = sys.argv[:1], sys.argv[1:]
from carkit import *
pi, sin, cos = math.pi, math.sin, math.cos; R = random.Random(4)
def B(s, c, mat, bevel=.008, rx=0, ry=0, rz=0, seg=2): return box(s, c, mat, bevel, seg, R4(ry, 'Y') @ R4(rx, 'X') @ R4(rz, 'Z') if rx or ry or rz else None)
def loft(S, mat, n=28, deg=45, cap=True): # closed skin through rings: (z, middle y, half width, half height, roundness, middle x, lean); roundness 2 = ellipse, 6 = nearly a box
    V = []
    for s in S:
        z, y, a, b, e = s[:5]; cx = s[5] if len(s) > 5 else 0; ln = s[6] if len(s) > 6 else 0
        for i in range(n): t = 2 * pi * (i + .5) / n; c, d = cos(t), sin(t); u = a * math.copysign(abs(c) ** (2 / e), c); w = b * math.copysign(abs(d) ** (2 / e), d); V.append((cx + u, y + w, z + ln * w))
    T = []; k = len(S)
    for j in range(k - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; T += [(a, b, b + n), (a, b + n, a + n)]
    if cap:
        for j in (0, k - 1): V.append(np.mean(V[j * n:j * n + n], 0)); c = len(V) - 1; T += [(c, j * n + i, j * n + (i + 1) % n) for i in range(n)]
        # both ends face outwards after orient()
    return orient(part(V, np.zeros((len(V), 3)), T, mat), np.mean(V, 0)) if cap else smooth(part(V, np.zeros((len(V), 3)), T, mat), deg)
def bent(pts, r, mat, n=8): # pipe through several points
    out = []; pts = [np.array(p, float) for p in pts]
    for a, b in zip(pts, pts[1:]): out.append(tube(a, b, r, mat, n))
    return out
def disc(c, r, d, mat, ax='z', n=24, dome=0, back=False): # round thing facing +z (or -z with back, or +-x)
    q = lathe([(0, r), (d, r), (d + dome * .6, r * .8), (d + dome, .001)] if dome else [(0, r), (d * .8, r), (d, r * .92), (d, .001)], n, mat, 40); q = orient(q, (-.5, 0, 0)); M = {'z': R4(-pi / 2, 'Y'), 'x': np.eye(4), 'y': R4(pi / 2, 'Z')}[ax]
    if back: M = {'z': R4(pi / 2, 'Y'), 'x': R4(pi, 'Y'), 'y': R4(-pi / 2, 'Z')}[ax]
    return xform(q, T4(*c) @ M)
def sheet(f, nu, nv, mat, th=.02, inner=None): # f(u, v) -> point; a skin with thickness, seen from both sides
    a = grid(f, nu, nv, mat); n = a['N'].mean(0); b = dict(a, P=a['P'] - np.float32(n / (np.linalg.norm(n) + 1e-9) * th), N=-a['N'], T=a['T'][:, ::-1], mat=inner or mat); return [a, b]
def face(ps, d): # turn the first skin so that it looks towards d
    a, b = ps
    if (a['N'].mean(0) * d).sum() < 0: a = dict(a, N=-a['N'], T=a['T'][:, ::-1]); b = dict(b, N=-b['N'], T=b['T'][:, ::-1]); s = np.float32(np.array(d) / np.linalg.norm(d) * np.linalg.norm((b['P'] - a['P']).mean(0))); b['P'] = a['P'] - s
    return [a, b]
def tyre(R_, w, rim, mat='tyre', n=40): h = w / 2; return lathe([(h, rim), (h, R_ - .035), (h - .018, R_ - .008), (h - .04, R_), (.012, R_), (.010, R_ - .008), (-.010, R_ - .008), (-.012, R_), (-h + .04, R_), (-h + .018, R_ - .008), (-h, R_ - .035), (-h, rim)][::-1], n, mat, 40)
def out(p, c=(0, 0, 0)): return orient(p, c)
def steelwheel(R_, w, r, cap='chrome', holes=8): # outside at -x: the left front wheel
    ps = [out(tyre(R_, w, r), (0, 0, 0)), out(lathe([(-w / 2 + .005, r), (-w / 2 + .02, r - .02), (w * .1, r - .035), (w * .1, .02)], 36, 'silver', 40), (3, 0, 0)), out(lathe([(-w * .2, r - .03), (-w * .30, r * .72), (-w * .22, r * .5), (-w * .42, r * .36), (-w * .46, r * .12), (-w * .46, .001)], 36, cap, 50), (3, 0, 0)), out(lathe([(w / 2 - .01, r), (w * .2, r * .5), (w * .2, .001)], 24, 'under'), (-3, 0, 0))]
    for i in range(holes): a = 2 * pi * i / holes; ps.append(xform(disc((0, 0, 0), .022, .004, 'under', 'x', 10, back=True), T4(-w * .285, r * .80 * sin(a), r * .80 * cos(a))))
    return ps

# ---- jeepney: long chromed nose, open sides and back, two benches along the sides
def jeepney():
    W, Z0, Z1, SILL, TOP = .88, -1.38, 3.08, 1.16, 1.70; b = []; lamp = dict(tail=[], brake=[], ind=[], head=[])
    fz, rz, r = -2.22, 1.92, .375; wheels = [[-.76, r, fz], [.76, r, fz], [-.76, r, rz], [.76, r, rz]]
    low = lambda z: max(.50, r + math.sqrt(max(0, .47 ** 2 - (z - rz) ** 2))) if abs(z - rz) < .47 else .50
    for s in (-1, 1):
        zz = lambda u: Z0 + (Z1 - Z0) * u
        b += face(sheet(lambda u, v: (s * (W - .012 * (1 - sin(v * pi))), low(zz(u)) + (SILL - low(zz(u))) * v, zz(u)), 90, 5, 'art', .03, 'steel'), (s, 0, 0))
        b.append(join([tube((s * (W + .004), r + .475 * sin(a0), rz + .475 * cos(a0)), (s * (W + .004), r + .475 * sin(a1), rz + .475 * cos(a1)), .014, 'chrome', 6) for a0, a1 in ((.28 + i * .2154, .28 + (i + 1) * .2154) for i in range(12))]))
        b.append(orient(xform(lathe([(0, .46), (.20, .46)], 28, 'under'), T4(s * W - (.2 if s > 0 else 0), r, rz)), (s * W, r, rz))); b.append(B((.02, .5, .95), (s * .55, .62, rz), 'under', 0)) # dark hollow above the wheel
        for y, h, t in ((SILL + .005, .045, .022), (.52, .05, .02), (.93, .014, .012), (.70, .014, .012)):
            for z0, z1 in ([(Z0, Z1)] if y > .9 else [(Z0, rz - .52), (rz + .52, Z1)]): b.append(B((t, h, z1 - z0), (s * (W + .006), y, (z0 + z1) / 2), 'chrome', .004))
        for i in range(8): b.append(disc((s * (W + .004), .82, Z0 + .22 + i * .42 if i < 6 else 2.55 + (i - 6) * .3), .032, .008, 'chrome', 'x', 14, .012, s < 0)); b.append(disc((s * (W + .014), .82, Z0 + .22 + i * .42 if i < 6 else 2.55 + (i - 6) * .3), .017, .006, 'redrefl' if i % 2 else 'amberrefl', 'x', 10, .006, s < 0))
        # roof board with the route painted on it, posts, rolled-up rain curtain, window rail
        b += face(sheet(lambda u, v: (s * W, TOP + .21 * v, -1.52 + (Z1 + .10 + 1.52) * u), 30, 2, 'art', .025, 'ceil'), (s, 0, 0)); b.append(B((.03, .03, Z1 + 1.60), (s * (W + .004), TOP, (Z1 + .08 - 1.52) / 2), 'chrome', .006)); b.append(B((.03, .03, Z1 + 1.60), (s * (W + .004), TOP + .21, (Z1 + .08 - 1.52) / 2), 'chrome', .006))
        for z in (-.48, .42, 1.32, 2.22, Z1 - .02): b.append(B((.03, TOP - SILL, .045), (s * (W - .02), (TOP + SILL) / 2, z), 'chrome', .006))
        b.append(tube((s * (W - .05), TOP - .045, -.42), (s * (W - .05), TOP - .045, Z1 - .06), .036, 'tarp', 10)); [b.append(B((.082, .085, .02), (s * (W - .05), TOP - .045, z), 'trim', .004)) for z in (-.2, .8, 1.8, 2.8)]
        b.append(tube((s * (W - .03), 1.36, -.46), (s * (W - .03), 1.36, Z1 - .04), .011, 'chrome', 8))
        # benches with red vinyl cushions and a padded back below the windows
        b.append(B((.44, .22, 3.45), (s * .62, .65, 1.32), 'steel', .01)); b.append(B((.46, .09, 3.47), (s * .615, .795, 1.32), 'vinyl', .035, seg=3)); b.append(B((.06, .26, 3.45), (s * (W - .075), 1.06, 1.32), 'vinyl', .025))
        [b.append(B((.475, .098, .012), (s * .615, .796, z), 'trim', .003)) for z in np.arange(-.05, 3.0, .43)]
        b.append(tube((s * .30, TOP + .09, -.6), (s * .30, TOP + .09, Z1 - .05), .013, 'chrome', 8)) # rail to hold on to
        # back corners: painted panel, round lamps in chrome bezels, post beside the way in, grab rail
        b += face(sheet(lambda u, v: (s * (.35 + (W - .35) * u), .50 + (SILL - .50) * v, Z1), 6, 6, 'art', .03, 'steel'), (0, 0, 1)); xm = s * (.35 + W) / 2
        b.append(B((.03, TOP - .50, .05), (s * .35, (TOP + .50) / 2, Z1 - .01), 'chrome', .008)); b.append(B((W - .33, .035, .05), (xm, SILL, Z1), 'chrome', .008)); b.append(B((W - .33, .05, .04), (xm, .515, Z1 + .005), 'chrome', .008)); b.append(B((.05, SILL - .48, .05), (s * (W - .015), .83, Z1 - .005), 'chrome', .014))
        for k, y, rr, x in (('tail', 1.005, .060, s * .72), ('ind', .865, .052, s * .72), ('brake', .725, .060, s * .72), ('refl2', 1.005, .035, s * .52)):
            b.append(out(xform(lathe([(0, rr + .02), (.018, rr + .018), (.024, rr + .004), (.012, rr)], 26, 'chrome', 50), T4(x, y, Z1 + .001) @ R4(-pi / 2, 'Y')), (x, y, Z1 - .5)))
            (lamp[k] if k in lamp else b).append(disc((x, y, Z1 + .003), rr, .010, k if k in lamp else 'redrefl', 'z', 26, .016))
        b += [*bent([(s * .39, .80, Z1 + .02), (s * .39, .84, Z1 + .075), (s * .39, 1.56, Z1 + .075), (s * .39, 1.60, Z1 + .02)], .013, 'chrome')]
        b.append(B((.34, .30, .012), (s * .70, .32, Z1 - .30), 'rubber', .003)); b.append(disc((s * .70, .36, Z1 - .292), .035, .004, 'redrefl', 'z', 14))
        # wings: flat top, rolled front edge; step under the doorway
        f = lambda u, v: (s * (.50 + .40 * v), *(lambda t: (.90 - .02 * v + .0 - (max(0, t - .72) / .28) ** 2 * .36 - (max(0, .22 - t) / .22) ** 2 * .34, -1.52 - 1.50 * t))(u)); g = sheet(f, 40, 5, 'art', .025, 'under'); b += face(g, (0, 1, 0))
        lip = lambda u, v: (s * (.90 + .002), f(u, 1)[1] - .085 * v, f(u, 1)[2]); b += face(sheet(lip, 40, 2, 'art', .012, 'under'), (s, 0, 0)); b.append(join([tube(lip(i / 26, 1), lip((i + 1) / 26, 1), .010, 'chrome', 6) for i in range(26)]))
        b.append(B((.34, .035, .80), (s * .74, .50, -1.02), 'chrome', .01)); b.append(B((.10, .34, 1.35), (s * .55, .62, -2.2), 'under', .01))
        # mirror on two arms, horn trumpets, side lamp
        b += [tube((s * .78, 1.20, -1.42), (s * 1.02, 1.42, -1.52), .009, 'chrome', 6), tube((s * .84, 1.62, -1.34), (s * 1.02, 1.56, -1.52), .009, 'chrome', 6)]; b.append(B((.13, .25, .035), (s * 1.02, 1.49, -1.52), 'chrome', .015)); b.append(B((.105, .22, .004), (s * 1.02, 1.49, -1.500), 'refl', .001))
        b.append(out(xform(lathe([(0, .012), (.20, .014), (.27, .03), (.30, .055)], 16, 'chrome', 60), T4(s * .30, 1.24, -2.10) @ R4(pi / 2, 'Y')), (s * .30, 1.24, -2.2))); b.append(disc((s * .73, .95, -2.72), .045, .05, 'chrome', 'z', 16, .02, True)); lamp['ind'].append(disc((s * .73, .95, -2.775), .038, .004, 'ind', 'z', 16, .012, True))
    # floor, roof, ceiling, bulkhead
    b.append(B((1.70, .05, Z1 - Z0), (0, .525, (Z0 + Z1) / 2), 'trim', .005)); b.append(B((1.1, .16, 4.9), (0, .40, .3), 'under', .02)); prof = lambda v: ((v * 2 - 1) * W, TOP + .21 + .155 * (1 - abs(v * 2 - 1) ** 2.6))
    b += face(sheet(lambda u, v: (*prof(v), -1.62 + (Z1 + .14 + 1.62) * u), 26, 18, 'art', .03, 'ceil'), (0, 1, 0)); b.append(B((1.72, .02, Z1 + 1.40), (0, TOP + .165, (Z1 - 1.30) / 2), 'ceil', .004)); b.append(B((1.72, .66, .03), (0, .83, Z0 + .02), 'steel', .005))
    for z, m in ((Z1 + .12, 1), (-1.60, -1)): # boards over the way in and over the windscreen
        b += face(sheet(lambda u, v: (-W + 2 * W * u, TOP + .02 + (prof(u)[1] - .012 - TOP - .02) * v, z), 18, 3, 'art', .03, 'ceil'), (0, 0, m)); b.append(join([tube((*prof(i / 18), z), (*prof((i + 1) / 18), z), .013, 'chrome', 6) for i in range(18)])); b.append(B((1.76, .028, .035), (0, TOP + .015, z), 'chrome', .006))
    b.append(B((1.80, .02, .26), (0, TOP + .02, -1.70), 'art', .006, rx=.18)) # visor
    [lamp['tail'].append(disc((x, TOP + .235, Z1 + .122), .020, .006, 'tail', 'z', 12, .008)) for x in (-.55, 0, .55)]
    # roof rack and ladder
    for x in (-.62, .62): b.append(tube((x, 2.16, -.55), (x, 2.16, 2.75), .013, 'chrome', 8)); [b.append(tube((x, 2.00, z), (x, 2.16, z), .010, 'chrome', 6)) for z in (-.5, .5, 1.6, 2.7)]
    [b.append(tube((-.62, 2.16, z), (.62, 2.16, z), .011, 'chrome', 8)) for z in (-.5, .3, 1.1, 1.9, 2.7)]
    # step and bumper at the back, plate holder, exhaust
    b.append(B((1.00, .035, .30), (0, .37, Z1 + .13), 'chrome', .008)); [b.append(B((1.00, .006, .012), (0, .391, Z1 + .02 + i * .045), 'steel', .001)) for i in range(6)]; [b.append(tube((x, .50, Z1 - .02), (x, .37, Z1 + .20), .014, 'chrome', 8)) for x in (-.46, .46)]
    [b.append(B((.46, .10, .06), (s * .68, .40, Z1 + .16), 'chrome', .02)) for s in (-1, 1)]; [b.append(B((.05, .06, .30), (s * .62, .42, Z1 + .02), 'steel', .005)) for s in (-1, 1)]; b.append(tube((-.40, .30, 1.2), (-.40, .28, Z1 + .10), .032, 'steel', 12)); b.append(B((.46, .165, .012), (0, .275, Z1 + .20), 'trim', .003))
    # nose: bonnet, radiator with upright chrome bars, lamps, bumper
    b.append(loft([(Z0 - .02, .80, .60, .40, 7), (-2.0, .79, .575, .385, 7), (-2.70, .775, .54, .365, 7), (-2.88, .77, .525, .350, 6)], 'art', 40, 40)); b.append(B((1.13, .78, .06), (0, .80, -2.90), 'chrome', .03, seg=3)); b.append(B((.92, .60, .02), (0, .80, -2.925), 'under', .01)); [b.append(B((.022, .60, .022), (-.44 + i * .0628, .80, -2.938), 'chrome', .006)) for i in range(15)]; b.append(B((.96, .025, .03), (0, .80, -2.945), 'chrome', .006))
    b.append(tube((0, 1.17, Z0 - .03), (0, 1.13, -2.86), .010, 'chrome', 8)); [b.append(B((.012, .11, .085), (s * .578, .88, z), 'under', .004)) for s in (-1, 1) for z in np.arange(-2.45, -1.6, .13)]
    [b.append(B((.26, .012, .06), (s * .22, 1.185 + .0, -1.62), 'under', .003)) for s in (-1, 1)]; b.append(out(xform(lathe([(0, .03), (.02, .03), (.05, .012), (.11, .010), (.14, .03), (.17, .001)], 14, 'chrome'), T4(0, 1.13, -2.80) @ R4(pi / 2, 'Z')), (0, 1.2, -2.8)))
    for s in (-1, 1): # little chromed horse on the bonnet: body, neck, head, legs
        x, y, z = s * .24, 1.255, -2.30; b += [ball((x, y, z), (.022, .028, .062), 'chrome', 10), tube((x, y + .012, z - .045), (x, y + .072, z - .080), .013, 'chrome', 6), ball((x, y + .080, z - .096), (.011, .013, .028), 'chrome', 8), *[tube((x + d * .012, y - .012, z + q), (x + d * .012, y - .095, z + q + e), .006, 'chrome', 5) for d in (-1, 1) for q, e in ((-.045, -.022), (.045, .02))], tube((x, y + .01, z + .06), (x, y - .035, z + .105), .007, 'chrome', 5)]
    for s in (-1, 1): b.append(out(xform(lathe([(0, .10), (.05, .118), (.07, .112), (.055, .095)], 30, 'chrome', 50), T4(s * .70, .77 if 0 else 1.0, -2.93) @ R4(pi / 2, 'Y')), (s * .70, 1.0, -2.6))); b.append(ball((s * .70, 1.0, -2.92), (.105, .105, .09), 'chrome', 22)); b.append(tube((s * .60, .86, -2.86), (s * .70, .93, -2.90), .02, 'chrome', 8)); lamp['head'].append(disc((s * .70, 1.0, -2.985), .094, .006, 'head', 'z', 26, .022, True))
    b.append(B((1.74, .15, .09), (0, .50, -3.28), 'chrome', .03, seg=3)); [b.append(B((.07, .10, .36), (s * .45, .50, -3.08), 'steel', .01)) for s in (-1, 1)]; b += bent([(-.52, .56, -3.32), (-.52, .80, -3.31), (.52, .80, -3.31), (.52, .56, -3.32)], .02, 'chrome', 10); [b.append(disc((s * .30, .66, -3.30), .06, .03, 'chrome', 'z', 18, .012, True)) for s in (-1, 1)]; [b.append(disc((s * .30, .66, -3.335), .05, .004, 'amberrefl', 'z', 18, .012, True)) for s in (-1, 1)]
    # windscreen in two flat panes, wipers, dashboard, steering wheel on the left
    ws = lambda x, t: (x, 1.17 + (TOP - 1.17) * t, -1.44 + .10 * t); b.append(grid(lambda u, v: ws(-.80 + 1.60 * u, v), 6, 3, 'glass')); b[-1] = face([b[-1], b[-1]], (0, 0, -1))[0]; b += [tube(ws(x, 0), ws(x, 1), .02, 'chrome', 8) for x in (-.82, 0, .82)] + [tube(ws(-.82, t), ws(.82, t), .018, 'chrome', 8) for t in (0.0, .97)]; [b.append(tube(ws(x, .03), ws(x + .28, .42), .006, 'trim', 5)) for x in (-.62, .16)]
    b.append(B((1.62, .22, .20), (0, 1.08, -1.24), 'trim', .04)); b.append(xform(rim_ring(np.zeros(1)[0], .19, .014, 'trim', 28, 6), T4(-.40, 1.17, -.98) @ R4(-.55 + pi, 'X') @ R4(pi / 2, 'Y'))); b.append(tube((-.40, 1.10, -1.14), (-.40, 1.165, -.99), .02, 'trim', 8)); b.append(B((1.50, .42, .10), (0, 1.04, -.42), 'vinyl', .04, rx=.12)); b.append(B((1.50, .12, .48), (0, .80, -.66), 'vinyl', .04)); [b.append(ball((x, 1.58, -1.32), (.02, .03, .02), 'redrefl', 8)) for x in (-.1, 0, .1)]
    folk = [dict(v=0, pose='jdrive', at=[-.40, .385, -.60], shade=.8)]; seat = [(-1, .30, 1), (-1, .78, 4), (-1, 1.24, 7), (-1, 1.72, 0), (-1, 2.20, 6), (-1, 2.72, 2), (1, .55, 2), (1, 1.05, 5), (1, 1.95, 1), (1, 2.42, 4), (1, 2.84, 7)]
    folk += [dict(v=v, pose='bench%d' % ((i * 2 + (z > 2.6)) % 3), at=[s * .60, .375, z], ry=s * pi / 2, shade=.66) for i, (s, z, v) in enumerate(seat)]
    return dict(body=b, wheel=steelwheel(r, .22, .20), lamp=lamp, wheels=wheels, folk=folk, meta=dict(l=6.74, w=1.78, h=2.08, hire=1, plate=[0, .275, 3.4], plateF=[0, .50, -3.4], tail=[.72, 1.005, 3.10], head=[.70, 1.0, -3.0]), art=[3.45, 1.9, .20, 2.12])
CARS = dict(jeepney=jeepney)
if __name__ == '__main__':
    work, which = ARGS[0], ARGS[1:] or ['all']; bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in (CARS if which == ['all'] else which):
        C = CARS[n](); body, wheel, lamp = C['body'], C['wheel'], {k: v for k, v in C['lamp'].items() if v}; print(n, 'triangles', tri(body), 'wheel', tri(wheel)); at = lambda q, w: xform(q, T4(*w) @ R4(pi if w[0] > 0 else 0, 'Y'))
        full = body + [at(q, w) for w in C['wheels'] for q in wheel] + sum(lamp.values(), []); bake_ao(full, int(os.environ.get('SPP', 40)), .7, ('glass',)); k = len(body)
        for q, w in zip(wheel, full[k:k + len(wheel)]): q['A'] = w['A']
        m = C['meta']; sh = bake_shadow([p for p in full], m['w'], m['l'], f'{work}/{n}_shadow.png'); write(f'{work}/{n}_raw.glb', dict(body=body, wheel=wheel, **lamp)); json.dump(dict(meta=dict(m, wheels=C['wheels']), shadow=sh, folk=C['folk'], art=C.get('art')), open(f'{work}/{n}.json', 'w'))
