cd /home/user/drive-safe/build/ph; python3 - <<'E'
f='cars.py'; s=open(f).read()
new = r'''
# ---- two wheels
def spoked(R_, w, n=18): # wire wheel, the same from both sides
    b = [out(tyre(R_, w, R_ - .075, n=36), (0, 0, 0)), smooth(lathe([(-w * .34, R_ - .072), (-w * .34, R_ - .084), (0, R_ - .092), (w * .34, R_ - .084), (w * .34, R_ - .072)], 36, 'chrome'), 40)]; b[1] = dict(b[1], T=np.concatenate([b[1]['T'], b[1]['T'][:, ::-1]])); b.append(out(lathe([(-.055, .001), (-.055, .02), (-.03, .042), (.03, .042), (.055, .02), (.055, .001)], 16, 'steel'), (0, 0, 0)))
    for i in range(n): a = 2 * pi * i / n; c = a + (.35 if i % 2 else -.35); s = -1 if i % 4 < 2 else 1; b.append(tube((s * .034, .036 * sin(c), .036 * cos(c)), (0, (R_ - .088) * sin(a), (R_ - .088) * cos(a)), .0028, 'chrome', 4))
    return b
def mag(R_, w, n=5): # cast wheel with thin arms
    b = [out(tyre(R_, w, R_ - .062, n=36), (0, 0, 0))]; q = lathe([(-w * .32, R_ - .058), (-w * .32, R_ - .078), (w * .32, R_ - .078), (w * .32, R_ - .058)], 36, 'black', 40); b += [q, dict(q, T=q['T'][:, ::-1])]; b.append(out(lathe([(-.045, .001), (-.045, .035), (.045, .035), (.045, .001)], 16, 'black'), (0, 0, 0))); b.append(out(lathe([(-.050, .055), (-.050, .095), (-.046, .095), (-.046, .055)], 28, 'chrome'), (0, 0, 0)))
    for i in range(n): a = 2 * pi * i / n; b += [tube((0, .03 * sin(a), .03 * cos(a)), (0, (R_ - .075) * sin(a + e), (R_ - .075) * cos(a + e)), .010, 'black', 6) for e in (-.14, .14)]
    return b
def arc(cz, cy, r, w, a0, a1, mat, th=.006, n=24): return face(sheet(lambda u, v: ((v - .5) * w, cy + (r - .35 * w * (2 * v - 1) ** 2 * .5) * sin(a0 + (a1 - a0) * u), cz + (r - .35 * w * (2 * v - 1) ** 2 * .5) * cos(a0 + (a1 - a0) * u)), n, 6, mat, th, 'under'), (0, 1, 0))
def mirror2(x, y, z, x0, y0, z0): # little oval mirror on a stalk, its glass looks back
    return [tube((x0, y0, z0), (x, y - .04, z), .005, 'trim', 6), ball((x, y, z - .006), (.055, .035, .016), 'trim', 14), disc((x, y, z + .004), .032, .002, 'refl', 'z', 16)]
def shiftx(p, dx): return dict(p, P=p['P'] + np.float32([dx, 0, 0]))
def scooter(box_=0, two=0):
    r = .285; b = []; lamp = dict(tail=[], brake=[], ind=[], head=[]); F, Z = -.68, .60
    b.append(loft([(-.10, .50, .07, .08, 3), (0, .55, .125, .13, 3), (.12, .60, .160, .155, 3.4), (.36, .64, .172, .15, 3.4), (.62, .69, .150, .12, 3.2), (.80, .735, .115, .085, 3), (.91, .765, .065, .045, 2.6)], 'paint', 36))
    b.append(loft([(-.06, .735, .06, .025, 3), (.02, .755, .115, .04, 3.4), (.16, .765, .145, .050, 4), (.36, .765, .150, .050, 4), (.46, .795, .148, .055, 4), (.66, .815, .125, .045, 4), (.80, .822, .075, .025, 3)], 'seatb', 36))
    for s in (-1, 1): b.append(loft([(-.02, .47, .012, .05, 3, s * .13), (.2, .50, .02, .06, 3, s * .165), (.52, .56, .018, .05, 3, s * .168), (.78, .64, .008, .03, 3, s * .13)], 'trim', 14))
    b.append(B((.30, .055, .40), (0, .325, -.24), 'trim', .02)); b.append(loft([(-.46, .46, .10, .16, 4), (-.30, .39, .11, .09, 4), (-.08, .42, .11, .11, 4), (.02, .50, .10, .12, 4)], 'trim', 24)); [b.append(B((.012, .05, .44), (s * .155, .33, -.24), 'paint', .005)) for s in (-1, 1)]
    sh = lambda u, v: ((2 * u - 1) * (.10 + .125 * sin(pi * min(1, .25 + v * .8)) ** .8), .29 + .66 * v, -.585 + .17 * abs(2 * u - 1) ** 2 + .13 * v); b += face(sheet(sh, 16, 16, 'paint', .02, 'trim'), (0, 0, -1)); b.append(loft([(-.70, .80, .03, .06, 2.4), (-.655, .80, .10, .12, 2.6), (-.58, .78, .15, .19, 2.8), (-.48, .77, .16, .20, 3), (-.42, .78, .13, .16, 3)], 'paint', 30))
    [lamp['head'].append(B((.10, .035, .02), (s * .062, .795 + .0, -.684), 'head', .008, ry=-s * .55, rz=s * .35)) for s in (-1, 1)]; b.append(B((.10, .05, .02), (0, .72, -.665), 'black', .008))
    b.append(loft([(-.52, .985, .05, .03, 2.4), (-.46, 1.005, .13, .055, 2.6), (-.38, 1.01, .14, .06, 2.8), (-.31, 1.005, .10, .045, 2.8)], 'paint', 28)); b.append(B((.14, .05, .01), (0, 1.035, -.315), 'black', .004, rx=-.5))
    for s in (-1, 1): b += [tube((s * .10, 1.00, -.37), (s * .34, 1.015, -.30), .011, 'trim', 8), tube((s * .235, 1.012, -.33), (s * .345, 1.016, -.298), .018, 'rubber', 10), tube((s * .20, 1.02, -.37), (s * .33, 1.02, -.345), .005, 'steel', 5)]; b += mirror2(s * .33, 1.235, -.37, s * .16, 1.02, -.37); b.append(tube((s * .062, .82, -.50), (s * .062, r, F), .017, 'steel', 10)); lamp['ind'].append(B((.055, .03, .012), (s * .115, .86, -.635), 'ind', .005, ry=-s * .7)); lamp['ind'].append(B((.05, .035, .015), (s * .095, .735, .885), 'ind', .006, ry=s * .6))
    b += arc(F, r, r + .028, .125, .15, 2.75, 'paint'); lamp['tail'].append(B((.12, .022, .012), (0, .772, .912), 'tail', .005)); lamp['brake'].append(B((.10, .030, .014), (0, .742, .908), 'brake', .006)); b.append(B((.155, .07, .03), (0, .748, .888), 'black', .012))
    b.append(B((.15, .38, .02), (0, .52, .955), 'trim', .008, rx=-.30)); b += arc(Z, r, r + .022, .12, .35, 1.9, 'trim'); b.append(B((.22, .012, .012), (0, .60, .985), 'steel', .002))
    b.append(B((.13, .17, .50), (-.10, .31, .36), 'engine', .05, seg=3)); b.append(out(xform(lathe([(0, .085), (.02, .08), (.03, .03), (.03, .001)], 22, 'trim'), T4(-.165, .30, .22) @ R4(pi, 'Y')), (0, .3, .22))); b += [tube((.10, .26, .10), (.13, .27, .34), .018, 'steel', 8), tube((.145, .31, .34), (.16, .385, .80), .050, 'trim', 16), tube((.160, .386, .80), (.161, .39, .835), .030, 'chrome', 12)]; b.append(B((.012, .085, .30), (.20, .36, .58), 'chrome', .004, rx=-.16)); b.append(tube((-.13, r, Z), (-.11, .62, .50), .022, 'redrefl' if 0 else 'steel', 10)); b.append(tube((-.10, .22, .10), (-.24, .04, .02), .008, 'steel', 6)) # the stand is folded in life; short enough not to notice
    b.pop(); folk = [dict(v=1 if not box_ else 7, pose='scoot', at=[0, .335, .20], helmet='helmB' if not box_ else 'helmA')]
    if box_: b += [B((.44, .42, .42), (0, 1.10, .84), 'box', .03, seg=3), B((.45, .03, .43), (0, 1.27, .84), 'black', .008), B((.30, .10, .004), (0, 1.12, 1.053), 'white', .002), B((.22, .02, .40), (0, .875, .80), 'steel', .005)]; [b.append(tube((s * .09, .80, .62 + q), (s * .09, .88, .66 + q), .008, 'steel', 6)) for s in (-1, 1) for q in (0, .24)]
    if two: folk = [dict(v=3, pose='scoot', at=[0, .335, .14], helmet='helmC'), dict(v=4, pose='pillion', at=[0, .375, .53], helmet='helmA')]
    return dict(body=b, wheel=mag(r, .10), lamp=lamp, wheels=[[0, r, F], [0, r, Z], [0, r, Z]], folk=folk, meta=dict(l=1.92, w=.70, h=1.6, bike=1, plate=[0, .52, .98], plateF=[0, .7, -.9], tail=[.03, .75, .93], head=[.05, .80, -.70]))
def bike(b, lamp, r, F, Z): # small workhorse motorcycle: tank, long flat seat, chrome mudguards, upright engine
    b.append(loft([(-.36, .80, .05, .05, 2.6), (-.31, .82, .10, .095, 2.8), (-.18, .84, .135, .115, 3), (-.02, .82, .125, .10, 3), (.10, .78, .08, .055, 3)], 'paint', 30)); b.append(out(xform(lathe([(0, .035), (.018, .033), (.02, .001)], 16, 'chrome'), T4(0, .945, -.17) @ R4(pi / 2, 'Z')), (0, .8, -.17)))
    b.append(loft([(.04, .80, .08, .035, 3.4), (.12, .81, .125, .05, 4), (.45, .815, .14, .052, 4.4), (.80, .83, .13, .045, 4), (.90, .835, .09, .03, 3)], 'seatb', 30)); b.append(B((.275, .012, .74), (0, .785, .48), 'chrome', .004))
    for s in (-1, 1):
        b.append(loft([(-.02, .60, .02, .09, 3.4, s * .115), (.14, .60, .028, .115, 3.6, s * .125), (.32, .62, .015, .08, 3.4, s * .115)], 'paint', 16)); b += [tube((s * .13, r, Z), (s * .125, .72, .52), .024, 'chrome', 10), tube((s * .125, .42, .55), (s * .125, .62, .53), .034, 'steel', 10), tube((s * .075, .96, -.44), (s * .075, r, F), .019, 'chrome', 10), tube((s * .075, .52, -.60), (s * .075, r, F), .028, 'steel', 10), tube((s * .06, .74, .02), (s * .06, .30, .28), .014, 'trim', 8), tube((s * .09, .36, .12), (s * .09, r, Z), .016, 'trim', 8)]
        b += bent([(0, 1.0, -.41), (s * .10, 1.02, -.41), (s * .22, 1.10, -.38), (s * .36, 1.08, -.27)], .011, 'chrome', 8); b += [tube((s * .26, 1.10, -.345), (s * .37, 1.08, -.265), .018, 'rubber', 10), tube((s * .20, 1.115, -.42), (s * .34, 1.10, -.33), .005, 'steel', 5)]; b += mirror2(s * .33, 1.31, -.36, s * .22, 1.11, -.37); b.append(tube((s * .06, .27, .10), (s * .22, .27, .10), .012, 'rubber', 8)); b.append(tube((s * .10, .33, .42), (s * .21, .33, .44), .012, 'rubber', 8))
        b.append(tube((s * .09, .93, -.50), (s * .16, .93, -.50), .006, 'trim', 5)); lamp['ind'].append(ball((s * .175, .93, -.50), (.024, .024, .028), 'ind', 12)); b.append(tube((s * .07, .73, .90), (s * .14, .73, .92), .006, 'trim', 5)); lamp['ind'].append(ball((s * .155, .73, .925), (.024, .024, .028), 'ind', 12))
    b.append(tube((0, .90, -.40), (0, .55, -.28), .024, 'trim', 8)); b.append(tube((0, .55, -.28), (0, .28, -.10), .018, 'trim', 8)); b.append(B((.22, .20, .30), (0, .34, .02), 'engine', .05, seg=3)); [b.append(B((.17, .010, .15), (0, .47 + i * .022, -.05), 'engine', .003, rx=.18)) for i in range(8)]; b.append(B((.10, .06, .11), (0, .66, -.07), 'engine', .02)); b += bent([(.05, .52, -.13), (.09, .44, -.26), (.12, .24, -.20), (.13, .22, .10)], .018, 'chrome', 10); b += [tube((.135, .235, .10), (.155, .32, .86), .038, 'chrome', 16)]
    b.append(out(xform(lathe([(0, .02), (.03, .07), (.09, .092), (.115, .092), (.12, .085)], 26, 'chrome', 50), T4(0, .93, -.49) @ R4(pi / 2, 'Y')), (0, .93, -.4))); lamp['head'].append(disc((0, .93, -.606), .083, .005, 'head', 'z', 26, .018, True)); [b.append(disc((s * .05, 1.035, -.455), .035, .02, 'black', 'y', 16)) for s in (-1, 1)]
    b += arc(F, r, r + .03, .11, .25, 2.6, 'chrome'); b += arc(Z, r, r + .04, .13, .15, 2.1, 'chrome'); b.append(B((.10, .065, .05), (0, .70, .955), 'trim', .012)); lamp['tail'].append(B((.085, .022, .02), (0, .717, .982), 'tail', .006)); lamp['brake'].append(B((.085, .028, .02), (0, .690, .982), 'brake', .006)); b.append(B((.16, .16, .008), (0, .56, .99), 'trim', .003, rx=-.15))
def moto2():
    r = .295; F, Z = -.66, .60; b = []; lamp = dict(tail=[], brake=[], ind=[], head=[]); bike(b, lamp, r, F, Z); [b.append(tube((s * .10, .86, .72), (s * .10, .89, 1.0), .007, 'chrome', 6)) for s in (-1, 1)]; [b.append(tube((-.10, .885, z), (.10, .885, z), .006, 'chrome', 6)) for z in (.78, .88, .98)]
    return dict(body=b, wheel=spoked(r, .085), lamp=lamp, wheels=[[0, r, F], [0, r, Z], [0, r, Z]], folk=[dict(v=0, pose='bike', at=[0, .345, .20], helmet='helmC')], meta=dict(l=1.95, w=.75, h=1.6, bike=1, plate=[0, .56, 1.0], plateF=[0, .7, -.9], tail=[.03, .70, 1.0], head=[.03, .93, -.62]))

# ---- tricycle: that motorcycle with a roofed cabin on its right, the roof reaches over the rider
def trike():
    r = .295; F, Z, X0 = -.72, .56, -.46; a = []; lamp = dict(tail=[], brake=[], ind=[], head=[]); bike(a, lamp, r, F - 0, Z); b = [shiftx(p, X0) for p in a]; lamp = {k: [shiftx(p, X0) for p in v] for k, v in lamp.items()}
    L, Rr, z0, z1, T0 = -.17, .74, -.92, .92, 1.60 # cabin: left, right, nose, back, roof
    nose = lambda y: z0 + .55 * max(0, (y - .78) / .82) ** 1.0 * .75 + .30 * max(0, (.55 - y) / .3) ** 1.6; b += face(sheet(lambda u, v: (L + (Rr - L) * u, .28 + .52 * v, nose(.28 + .52 * v) + .05 * abs(2 * u - 1) ** 3), 12, 14, 'art', .02, 'steel'), (0, 0, -1))
    for s, x in ((-1, L), (1, Rr)):
        low = lambda z: .28 if abs(z - .30) > .36 or s < 0 else .28 + math.sqrt(.36 ** 2 - (z - .30) ** 2) * .95
        zf = lambda u, y: nose(y) + .05 + (z1 - nose(y) - .05) * u
        b += face(sheet(lambda u, v: (x, low(zf(u, .3)) + (.80 - low(zf(u, .3)) - (.34 * sin(pi * min(1, max(0, (u - .18) / .30))) ** .5 if s > 0 and .18 < u < .48 else 0)) * v, zf(u, .3 + .5 * v)), 70, 5, 'art', .02, 'steel'), (s, 0, 0)); b.append(tube((x, .80, z0 + .06), (x, .80, z0 + .32), .012, 'chrome', 8)); b.append(tube((x, .80, -.02), (x, .80, z1), .012, 'chrome', 8)); b.append(B((.014, .035, z1 - z0 - .2), (x + s * .006, .32, .08), 'chrome', .004))
        for zz, zt in ((z0 + .06, z0 + .46), (.0, .0), (z1 - .01, z1 - .01)): b.append(tube((x, .80, zz), (x, T0, zt), .013, 'chrome', 8))
        b.append(tube((x, 1.20, .0), (x, 1.20, z1), .009, 'chrome', 6))
    # back wall: painted, with a small clouded window, name board, reflectors, flap
    b += face(sheet(lambda u, v: (L + (Rr - L) * u, .28 + .72 * v, z1), 8, 8, 'art', .02, 'steel'), (0, 0, 1)); b += face(sheet(lambda u, v: (L + (Rr - L) * u, 1.40 + .20 * v, z1), 8, 3, 'art', .02, 'steel'), (0, 0, 1)); [b.append(B((.10, .42, .02), (x, 1.20, z1 - .008), 'art', .003)) for x in (L + .05, Rr - .05)]; b.append(B((Rr - L - .18, .41, .006), ((L + Rr) / 2, 1.20, z1 - .012), 'glass', 0)); [b.append(B((Rr - L + .02, .025, .03), ((L + Rr) / 2, y, z1 + .004), 'chrome', .005)) for y in (1.0, 1.40, .29)]
    for x in (L + .09, Rr - .09): b.append(out(xform(lathe([(0, .058), (.014, .056), (.02, .044), (.01, .04)], 22, 'chrome', 50), T4(x, .44, z1 + .001) @ R4(-pi / 2, 'Y')), (x, .44, z1 - .4)))
    lamp['tail'].append(disc((Rr - .09, .44, z1 + .003), .042, .008, 'tail', 'z', 20, .012)); lamp['brake'].append(disc((L + .09, .44, z1 + .003), .042, .008, 'brake', 'z', 20, .012)); b.append(B((.30, .16, .010), (.50, .20, z1 - .06), 'rubber', .003)); b.append(disc((.50, .21, z1 - .052), .03, .004, 'redrefl', 'z', 12))
    # windscreen of the cabin, lamps, bumper pipe
    ws = lambda u, v: (L + .02 + (Rr - L - .04) * u, .82 + (T0 - .84) * v, nose(.82 + (T0 - .84) * v) + .04); b.append(face([grid(ws, 4, 6, 'glass')] * 2, (0, 0, -1))[0]); b += [tube(ws(u, 0), ws(u, 1), .012, 'chrome', 8) for u in (0, 1)] + [tube(ws(0, v), ws(1, v), .012, 'chrome', 8) for v in (0, 1)]; [b.append(disc((x, .62, z0 - .005 + .02), .055, .03, 'chrome', 'z', 18, .02, True)) for x in (L + .16, Rr - .16)]; b += bent([(L + .05, .36, z0 + .12), (L + .05, .36, z0 - .06), (Rr - .05, .36, z0 - .06), (Rr - .05, .36, z0 + .12)], .016, 'chrome', 8)
    # roof over everything, fringe, floor, seat, frame to the machine, third wheel's axle
    rf = lambda u, v: (-.80 + 1.60 * u, T0 + .02 + .085 * (1 - abs(2 * u - 1) ** 2.4) - .03 * max(0, .15 - v) / .15, -.60 + 1.62 * v); b += face(sheet(rf, 24, 14, 'art', .025, 'ceil'), (0, 1, 0)); b += [tube(rf(u, 0), rf(u, 1), .014, 'chrome', 8) for u in (0, 1)] + [join([tube(rf(i / 14, v), rf((i + 1) / 14, v), .014, 'chrome', 6) for i in range(14)]) for v in (0, 1)]; [b.append(tube((-.78, .80 if z > 0 else 1.05, z * .9), (-.78, T0, z), .012, 'chrome', 8)) for z in (-.52, .86)]; [b.append(tube((-.78, y, .77), (L, y, .77), .012, 'chrome', 8)) for y in (.74,)]; b.append(tube((-.78, 1.05, -.468), (L, 1.0, -.468), .011, 'chrome', 8))
    b.append(B((Rr - L, .03, 1.6), ((L + Rr) / 2, .30, .08), 'trim', .004)); b.append(B((Rr - L - .06, .10, .44), ((L + Rr) / 2, .62, .62), 'vinyl', .035)); b.append(B((Rr - L - .06, .26, .42), ((L + Rr) / 2, .44, .62), 'steel', .01)); b.append(B((Rr - L - .06, .40, .08), ((L + Rr) / 2, .84, .85), 'vinyl', .03, rx=-.08)); [b.append(tube((-.40, .36, z), (L + .02, .34, z), .018, 'trim', 8)) for z in (-.20, .36)]; b.append(tube((L, .295, .30), (Rr + .02, .295, .30), .016, 'steel', 8))
    folk = [dict(v=2, pose='tbike', at=[X0, .345, .16]), dict(v=5, pose='tseat', at=[.10, .175, .60], shade=.7), dict(v=0, pose='tseat', at=[.50, .175, .60], shade=.7)]
    return dict(body=b, wheel=spoked(r, .085), lamp=lamp, wheels=[[X0, r, F + 0], [X0, r, Z], [Rr - .06, r, .30]], folk=folk, meta=dict(l=2.12, w=1.60, h=1.70, hire=1, bike=2, plate=[.285, .60, 1.0], plateF=[0, .5, -1], tail=[.65, .44, .95], head=[X0, .93, -.62]), art=[1.15, 1.70, .25, 1.75])

# ---- passenger van with a high roof, blind black windows, short nose
def uvan():
    b = []; lamp = dict(tail=[], brake=[], ind=[], head=[]); H, E, N, r = 2.10, 2.62, -2.64, .335; F, Z = -1.72, 1.42; c01 = lambda v: min(1, max(0, v)); sm = lambda v: c01(v) ** 2 * (3 - 2 * c01(v))
    top = lambda z: .74 + .30 * c01((z - N) / .26) ** .6 if z < N + .26 else 1.04 + (H - 1.04 - .05) * c01((z - N - .26) / .98) ** .86 + .05 * sm((z - N - 1.0) / .7); wid = lambda z: .945 - .16 * c01((N + .55 - z) / .55) ** 2 - .02 * c01((z - 1.6) / 1.0) ** 2
    side = lambda z, y: wid(z) * (1 - .105 * c01((y - 1.08) / 1.0) ** 1.5 - .035 * c01((.62 - y) / .3) ** 2)
    def ring(z, n=14, inset=0):
        t = top(z) - inset; rr = min(.24, (t - .5) * .5); P = []
        for i in range(n): y = .30 + (t - rr - .30) * i / (n - 1); P.append((side(z, y) - inset, y))
        x0 = side(z, t - rr) - inset; m = 14
        for i in range(1, m + 1): a = pi / 2 * i / m; P.append((x0 * (1 - (1 - cos(a)) * (rr * 1.15 / x0)) if i < m * .55 else x0 * (cos(a) ** .55) * (1 - 0) if 0 else (x0 - rr * 1.15) + rr * 1.15 * cos(a), t - rr + rr * sin(a) * .86 + 0))
        xe, ye = P[-1]; P += [(xe * (1 - i / 7), ye + rr * .14 * (1 - (1 - i / 7) ** 2)) for i in range(1, 8)]
        return [(-x, y) for x, y in P] + [(x, y) for x, y in P[::-1][1:]]
    zs = sorted({*np.linspace(N, N + 1.6, 40), *np.linspace(N + 1.6, E - .10, 26)}); rings = [[(x, y, z) for x, y in ring(z)] for z in zs]; k = len(rings[0])
    for i in range(1, 7): a = pi / 2 * i / 6; q = .085; rings.append([(x, y, E - .10 + q * sin(a)) for x, y in ring(E - .10, inset=q * (1 - cos(a)))])
    V = [p for q in rings for p in q]; T = [t for j in range(len(rings) - 1) for i in range(k - 1) for t in ((j * k + i, j * k + i + 1, (j + 1) * k + i + 1), (j * k + i, (j + 1) * k + i + 1, (j + 1) * k + i))]
    for j in (0, len(rings) - 1): V.append(tuple(np.mean(rings[j], 0))); T += [(len(V) - 1, j * k + i, j * k + (i + 1) % k) for i in range(k)]
    sh = part(V, np.zeros((len(V), 3)), T, 'paint'); sh = smooth(sh, 40); d = cen(sh) - np.array((0, 1.0, 0)); sh = sh if (fnorm(sh) * d).sum(1).mean() > 0 else dict(sh, T=sh['T'][:, ::-1], N=-sh['N'])
    for z in (F, Z): c = cen(sh); sh = sub(sh, ~((np.hypot(c[:, 2] - z, c[:, 1] - r) < .40) & (abs(c[:, 0]) > .55))) # wheel openings
    b.append(sh); E1 = E - .015
    pz = lambda z, y, s, o=.004: (s * (side(z, y) + o), y, z)
    for s in (-1, 1):
        for z in (F, Z): b.append(orient(xform(lathe([(0, .43), (.26, .43)], 32, 'under'), T4(s * .93 - (.26 if s > 0 else 0), r, z)), (s * .93, r, z))); b.append(join([tube((s * (side(z, r + .42 * sin(a)) + .002), r + .415 * sin(a), z + .415 * cos(a)), (s * (side(z, r + .42 * sin(a + .165)) + .002), r + .415 * sin(a + .165), z + .415 * cos(a + .165)), .016, 'paint', 6) for a in np.arange(.05, 3.05, .165)])); b.append(orient(B((.02, .8, .86), (s * .62, .5, z), 'under', 0), (s * .62, .5, z)))
        for za, zb, zc in ((-1.30, -.62, 1), (-.54, .42, 0), (.50, 1.42, 0), (1.50, 2.36, 0)): b += [face([grid(lambda u, v: pz(za + (zb - za) * u + (.36 * v * (1 - u) if zc else 0), 1.13 + .62 * v, s), 12, 8, 'glassd')] * 2, (s, 0, 0))[0]]
        b.append(face([grid(lambda u, v: pz(-1.36 + 3.80 * u + (.38 * v * (1 - u)), 1.105 + .67 * v, s, .0015), 40, 8, 'black')] * 2, (s, 0, 0))[0])
        for z in (-1.42, -.58, .46): b.append(face([grid(lambda u, v: pz(z - .004 + .008 * u + (.0 if z > -1 else 0), .42 + (.68 if z < -1 else 1.36) * v, s, .002), 1, 24, 'under')] * 2, (s, 0, 0))[0])
        b.append(face([grid(lambda u, v: pz(-1.25 + 3.55 * u if 0 else -1.28 + 2.25 * u, .50 + .085 * v, s, .010), 24, 3, 'trim')] * 2, (s, 0, 0))[0]); [b.append(B((.03, .03, .15), (s * (side(z, 1.0) + .015), 1.0, z), 'paint', .012)) for z in (-.70, -.40)]
        b.append(tube((s * .90, 1.12, -1.56), (s * 1.03, 1.14, -1.60), .02, 'trim', 8)); b.append(B((.10, .27, .20), (s * 1.06, 1.24, -1.60), 'trim', .045, seg=3)); b.append(B((.075, .22, .006), (s * 1.06, 1.24, -1.497), 'refl', .002)); b.append(B((.10, .24, .012), (s * .70, .28, Z + .48), 'rubber', .003))
        # tall tail lamps wrapped round the corner
        lp = lambda u, v: (s * (.93 - .125 * u - .02), .98 + .50 * v, E1 - .060 * (1 - u) ** 2.2 + .012); b.append(face([grid(lp, 10, 14, 'redrefl')] * 2, (0, 0, 1))[0])
        for k_, y, h in (('tail', 1.38, .10), ('brake', 1.24, .14), ('ind', 1.08, .10)): lamp[k_].append(face([grid(lambda u, v: (s * (.885 - .070 * u), y - h / 2 + h * v, E1 + .019 - .040 * (1 - u) ** 2.5), 6, 6, k_)] * 2, (0, 0, 1))[0])
        hd = lambda u, v: (s * (.50 + .30 * u), .80 + .16 * v + .05 * u, N + .035 + .20 * u ** 1.8 + .10 * v - .02); b.append(face([grid(lambda u, v: np.array(hd(u, v)) + (0, 0, .008), 10, 6, 'lampin')] * 2, (0, 0, -1))[0]); lamp['head'].append(face([grid(lambda u, v: hd(.1 + .5 * u, .2 + .6 * v), 8, 5, 'head')] * 2, (0, 0, -1))[0]); lamp['ind'].append(face([grid(lambda u, v: hd(.72 + .2 * u, .2 + .6 * v), 5, 5, 'ind')] * 2, (0, 0, -1))[0])
    # back: big window, shut lines, handle, wiper, bumper, high lamp
    b.append(B((1.50, .66, .006), (0, 1.55, E1 + .001), 'black', .0)); b.append(B((1.46, .60, .004), (0, 1.55, E1 + .005), 'glassd', 0)); [b.append(B((w_, h_, .004), (x, y, E1 + .0005), 'under', 0)) for w_, h_, x, y in ((.008, 1.42, -.80, 1.24), (.008, 1.42, .80, 1.24), (1.6, .008, 0, .54), (1.6, .008, 0, 1.95))]
    b.append(B((.62, .05, .035), (0, 1.02, E1 + .012), 'chrome', .015)); b.append(B((.50, .19, .008), (0, .84, E1 + .002), 'trim', .004)); b.append(tube((.02, 1.27, E1 + .025), (.44, 1.34, E1 + .022), .008, 'trim', 6)); b.append(B((1.50, .04, .16), (0, 2.03, E1 + .02), 'paint', .018)); lamp['brake'].append(B((.30, .018, .008), (0, 1.995, E1 + .092), 'brake', .003))
    b.append(loft([(E1 - .20, .43, .93, .125, 7), (E1 + .02, .43, .915, .13, 7), (E1 + .075, .43, .87, .11, 6), (E1 + .09, .43, .80, .08, 5)], 'paint', 44)); b.append(B((1.30, .05, .02), (0, .535, E1 + .070), 'trim', .008)); [b.append(B((.16, .035, .01), (s * .66, .40, E1 + .088), 'redrefl', .004)) for s in (-1, 1)]
    # front: windscreen, black grille, bumper
    wsz = lambda y: N + .26 + .98 * ((y - 1.04) / (H - 1.09)) ** (1 / .86); wf = lambda u, v: (lambda y: ((2 * u - 1) * (side(wsz(y), y) - .10 - .02 * v), y + .012, wsz(y) - .012 + .10 * abs(2 * u - 1) ** 3))(1.09 + .80 * v); b.append(face([grid(wf, 14, 14, 'glassd')] * 2, (0, 0, -1))[0])
    b.append(loft([(N - .02, .47, .72, .13, 5), (N + .02, .47, .82, .17, 6), (N + .30, .46, .93, .16, 7)], 'paint', 40)); b.append(B((1.0, .10, .03), (0, .77, N - .0), 'black', .01)); b.append(B((1.02, .015, .03), (0, .79, N - .012), 'chrome', .004)); b.append(B((.96, .14, .03), (0, .43, N - .022), 'black', .02)); b.append(B((1.6, .10, 4.6), (0, .32, 0), 'under', .02))
    return dict(body=b, wheel=steelwheel(r, .20, .20, 'silver', 10), lamp=lamp, wheels=[[-.80, r, F], [.80, r, F], [-.80, r, Z], [.80, r, Z]], folk=[], meta=dict(l=5.32, w=1.93, h=2.10, hire=1, plate=[0, .84, 2.7], plateF=[0, .52, -2.7], tail=[.85, 1.24, 2.62], head=[.60, .88, -2.55]))
CARS = dict(jeepney=jeepney, scoot=scooter, courier=lambda: scooter(1), pair=lambda: scooter(0, 1), moto2=moto2, trike=trike, uvan=uvan)
'''
i=s.index("CARS = dict(jeepney=jeepney)"); s=s[:i]+new.lstrip('\n')+s[i+len("CARS = dict(jeepney=jeepney)\n"):]
open(f,'w').write(s)
import json
p=json.load(open('poses.json'))
p['scoot']={"at":[0,.335,.17],"k":.93,"who":["m1","m4"],"hands":[[-.29,1.045,-.28],[.29,1.045,-.28]],"feet":[[-.10,.42,-.22],[.10,.42,-.25]],"elbow":[1.0,-.8,.3]}
p['pillion']={"at":[0,.375,.53],"k":.93,"who":["f1"],"hands":[[-.15,.93,.22],[.15,.93,.22]],"feet":[[-.17,.38,.36],[.17,.38,.36]],"knee":.7,"elbow":[1.0,-.8,.3]}
p['bike']={"at":[0,.345,.20],"k":.93,"who":["m1"],"hands":[[-.31,1.115,-.26],[.31,1.115,-.26]],"feet":[[-.19,.36,.13],[.19,.36,.13]],"knee":.6,"elbow":[1.0,-.8,.3]}
p['tbike']=dict(p['bike'],at=[-.46,.345,.16],hands=[[-.77,1.115,-.32],[-.15,1.115,-.32]],feet=[[-.65,.36,.09],[-.27,.36,.09]])
p['tseat']={"at":[0,.175,.60],"k":.93,"who":["m1","f1"],"hands":[[-.08,.82,.30],[.09,.82,.31]],"feet":[[-.10,.41,.14],[.10,.41,.17]],"elbow":[.6,-1,.6],"look":.15}
json.dump(p,open('poses.json','w'),indent=1)
E
P=/tmp/claude-0/s/030704002320/scratchpad/ph; . $P/env.sh; node folk.cjs $P/v; for n in scoot courier pair moto2 trike uvan; do SPP=24 nice $PY -B cars.py $P/v $n 2>&1 | grep -E "triangles|Error|error|line "; done