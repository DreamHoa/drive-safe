# Three tall blocks for the skyline, seen from 60 m and more.   python sky.py
from city import *
def tower(A, W, D, n, wallc, kind, crown):
    F = 3.1; H = n * F + 6; wm = mat('tw%x' % wallc, wallc, None, grime=.35, blotch=.08, top=H); gl = [mat('tg%d' % i, c, None, glow=(R.choice([0xffd9a0, 0xfff0d2]), lit) if lit else None) for i, (c, lit) in enumerate((((.05, .07, .08), 0), ((.09, .12, .13), 0), ((.04, .06, .07), .9), ((.2, .2, .19), 0), ((.07, .10, .12), .6)))]; sl = mat('tslab', 0xd9d6cc, None, grime=.5); ac = mat('tac', 0xb9bab6); dk = mat('tdark', 0x24262a)
    faces = [((-W / 2, 0), (1, 0), W), ((W / 2, 0), (0, 1), D)] # front and right; the other two reuse the pictures
    for fi, (o, d, L) in enumerate(faces):
        P = lambda u, out, z: (o[0] + d[0] * u + d[1] * out, o[1] + d[1] * u - d[0] * out, z); isl = A.island(L, H, 1); a, b, c, e = P(0, 0, 0), P(L, 0, 0), P(L, 0, H), P(0, 0, H); A.low.append((tuple(map(Vector, (a, b, c, e))), ((0, 0), (L, 0), (L, H), (0, H)), isl, wm, 0))
        a2 = [Vector((-q[0], D - q[1], q[2])) for q in (a, b, c, e)]; A.low.append((tuple(a2), ((0, 0), (L, 0), (L, H), (0, H)), isl, 'copy', 0)); A.hi.append((a2, wm))
        def hb(u0, u1, o0, o1, z0, z1, m): p, q = P(u0, o0, z0), P(u1, o1, z1); A.hbox(min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), max(p[1], q[1]), z0, z1, m)
        bays = round(L / 3.4); bw = L / bays
        for f in range(n):
            z = 6 + f * F
            for i in range(bays):
                u = i * bw; g = R.choice(gl); bal = kind == 'bal' and i % 3 != 1
                if kind == 'glass': hb(u + .06, u + bw - .06, .02, .05, z + .5, z + F - .05, g); hb(u, u + bw, .02, .12, z + F - .1, z + F + .3, sl if f % 6 == 5 else dk)
                elif bal: hb(u + .3, u + bw - .3, .02, .04, z + .1, z + 2.4, g); hb(u + .1, u + bw - .1, .02, .85, z - .1, z + .08, sl); hb(u + .1, u + bw - .1, .78, .85, z + .08, z + 1.0, sl if i % 2 else gl[1]); hb(u + .5, u + 1.2, .3, .7, z + .08, z + .6, ac) if R.random() < .5 else None
                else: hb(u + .7, u + bw - .7, .02, .05, z + .9, z + 2.3, g); hb(u + .6, u + bw - .6, .02, .4, z + .3, z + .42, sl); hb(u + .8, u + 1.5, .05, .4, z + .42, z + .8, ac) if R.random() < .6 else None
        for i in range(0, bays + 1, 3): hb(max(0, i * bw - .25), min(L, i * bw + .25), .02, .5 if kind != 'glass' else .15, 6, H, sl)
        for f in range(1, 3): hb(0, L, .02, .6, f * 3 - .3, f * 3, sl); [hb(i * bw + .3, (i + 1) * bw - .3, .01, .04, (f - 1) * 3 + .3, f * 3 - .4, gl[1]) for i in range(bays)]
    A.quad((-W / 2, 0, H), (W / 2, 0, H), (W / 2, D, H), (-W / 2, D, H), sl, .1); A.box(-W * .25, W * .25, D * .25, D * .75, H, H + crown, wm, 'fblrt', .5); A.box(-W / 2, W / 2, 0, .3, H, H + 1.2, sl, 'fbt', .3); A.box(-W / 2, W / 2, D - .3, D, H, H + 1.2, sl, 'fbt', .3)
if __name__ == '__main__':
    reset(); R.seed(21); A = Asset('sky'); A.ox = 0
    for n, a in (('t1', (22, 18, 26, 0xd8cdb8, 'bal', 6)), ('t2', (18, 18, 34, 0xc4ccd0, 'glass', 9)), ('t3', (30, 14, 17, 0xd3b7a4, 'win', 4))): A.begin(n); tower(A, *a); A.close()
    lo = bake(A, 1536, 1536, int(os.environ.get('SPP', 32)), 1.0); bpy.data.objects.remove(lo); export(A.split(), 'sky')
