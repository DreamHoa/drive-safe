# Cars from the two models by razor24 (CC BY, all parts named alike): coarse meshes are rounded off, badges, plates and
# fuel-car parts go, lamps are sorted into tail, brake, indicator, head and daytime light.   suvs.py -- <source.glb> <work dir> <evsuv|csuv> [look]
import sys, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
src, work, name, *opt = argv(); EV = name == 'evsuv'; LEN = 5.05 if EV else 4.48
ps = load(src); mn = np.min([bb(p)[0] for p in ps], 0); mx = np.max([bb(p)[1] for p in ps], 0); c = (mn + mx) / 2; c[1] = mn[1]; s = LEN / (mx - mn)[2]; ps = [xform(p, R4(math.pi, 'Y') @ S4(s) @ T4(*-c)) for p in ps]
MAT = dict(varnish='paint', glass='glass', black_plastic='trim', chrome='chrome', metal='silver', metal_dark='disc', wheel_rubber='tyre', brakes='caliper', sits_leather='seat', interior='int', panel='int', front_lamps='head', brakelights_red='redin', back_blinkers='ind', blinker_lamps='ind', rearlights_white='refl', mirror_left='refl', mirror_right='refl')
# boxes (x0, x1, y0, y1, z0, z1) of pieces to leave out, x counted without sign: badges, plates
CUT = [('chrome|black_pl', (0, .18, .77, .92, -2.53, -2.37)), ('chrome', (0, .13, 1.0, 1.1, 2.4, 2.5)), ('black_pl', (0, .27, .82, .95, 2.38, 2.45)), ('metal|chrome|black_pl', (.5, .8, .3, .45, 2.1, 2.46)), ('metal|black_pl', (0, .56, .46, .97, -2.54, -2.3)), ('chrome|metal', (.55, .67, 1.62, 1.75, -.2, 1.7))] if EV else \
      [('chrome|black_pl', (0, .1, .74, .86, -2.25, -2.1)), ('chrome', (0, .08, 1.05, 1.15, 2.2, 2.25)), ('varnish', (0, .1, 1.04, 1.16, 2.2, 2.23)), ('black_pl', (0, .27, .38, .51, -2.25, -2.15)), ('black_pl', (0, .27, .67, .8, 2.15, 2.25))]
inb = lambda a, b, k: a[0] * 0 + max(abs(a[0]), abs(b[0])) <= k[1] and (min(abs(a[0]), abs(b[0])) >= k[0] or a[0] * b[0] < 0) and a[1] >= k[2] and b[1] <= k[3] and a[2] >= k[4] and b[2] <= k[5]
body, wheel, lamp, ax = [], [], dict(tail=[], brake=[], ind=[], head=[], drl=[]), {}
for p in ps:
    m = re.match(r'.*_([FB][LR])_wheel', p['name'])
    if m and 'rubber' in p['mat']: a, b = bb(p); ax[m[1]] = [float((a[0] + b[0]) / 2), float((a[1] + b[1]) / 2), float((a[2] + b[2]) / 2)]
wheels = [ax[k] for k in ('FL', 'FR', 'BL', 'BR')]; assert wheels[0][0] < 0
for p in ps:
    n, o, mat = p['name'], p['mat'], MAT[p['mat']]
    if '_wheel_' in n and 'driving' not in n:
        if '_FL_' in n and mat != 'caliper': wheel.append(dict(xform(pn(p, 2), T4(*[-v for v in wheels[0]])), mat={'trim': 'rimdark', 'silver': 'rim'}.get(mat, mat)))
        elif mat == 'caliper': body.append(dict(p, mat=mat))
        continue
    L = islands(p); keep = []
    for k in np.unique(L):
        q = sub(p, L == k); a, b = bb(q); cz = (a[2] + b[2]) / 2; x = (abs(a[0]) + abs(b[0])) / 2; side = a[0] * b[0] > 0
        if any(re.search(r, o) and inb(a, b, bx) for r, bx in CUT) and not tri(q) == 148: continue
        g, t = 'body', mat
        if EV and tri(q) == 148 and mat == 'trim': q = sub(q, cen(q)[:, 1] < .60)
        if mat == 'redin':
            if b[1] < .75: t = 'redrefl'                     # reflectors in the bumper
            elif not side: g = 'brake'                         # third brake lamp
            elif EV: g = 'tail'
            elif tri(q) == 20: g = 'brake'                     # the row of small diodes
            else: g, t = 'body', 'coverl'
        elif mat == 'ind' and 'mirror' in n: continue
        elif mat == 'ind': g = 'ind'
        elif mat == 'head': g = 'drl' if (EV and b[1] < .905) or (not EV and x > .72 and b[1] < .62) else 'head'
        elif mat == 'glass':
            if 'light' in n or side and b[1] < .8: t = 'coverr' if cz > 0 and EV else 'cover'
            elif 'mirror' in n or side and b[1] < 1.3 and cz < -.4 and b[1] - a[1] < .1: t = 'refl'
            elif not side and b[2] - a[2] < .1 and b[1] - a[1] < .05: t = 'coverr' if EV else 'coverl'
            elif cz > .3: t = 'glassd'
        elif EV and mat == 'chrome' and 'exterior' in n: t = 'gloss'      # new cars wear black, not chrome
        elif EV and mat == 'silver' and cz < -2.2 and not side: t = 'trim'
        q = pn(q, 3 if t in ('paint', 'glass', 'glassd') or tri(q) < 2000 and g == 'body' else 2)
        (body if g == 'body' else lamp[g]).append(dict(q, mat=t if g == 'body' else g))
sk = [p for p in body if p['mat'] == 'paint']; full = bvh([p for p in body if p['mat'] in ('paint', 'trim', 'silver', 'gloss', 'chrome')])
if EV:
    # nose closed with one smooth panel, light line across; tail lamps joined by a light bar
    def hit(x, y): h = t[0].ray_cast(Vector((x, y, -4)), Vector((0, 0, 1))); return h[0].z if h[0] is not None and h[0].z < -2.15 else None
    t = [bvh(sk)]; Y = np.arange(.575, 1.02, .008); R = []
    for y in Y:
        if hit(0, y) is not None: break
        x = next((x for x in np.arange(0, .75, .003) if hit(x, y) is not None), None)
        if x: R.append((y, x + .004, hit(x + .006, y) or hit(x, y)))
    R = np.array(R); print('opening', R[0], R[-1]); k = np.ones(9) / 9; Rp = np.pad(R, ((4, 4), (0, 0)), 'edge'); R = np.stack([np.convolve(Rp[:, i], k, 'valid') for i in range(3)], 1); R[:, 1] += .004
    zt, zb = (hit(0, R[-1][0] + .02) or -2.47) + .004, -2.522; Q = [(xe * u, y, (zb + (zt - zb) * v ** 1.5) * (1 - abs(u) ** 2.4) + (ze + .004) * abs(u) ** 2.4) for (y, xe, ze), v in zip(R, np.linspace(0, 1, len(R))) for u in np.linspace(-1, 1, 41)]
    m = 41; T = [q for i in range(len(R) - 1) for j in range(m - 1) for a_ in [i * m + j] for q in ((a_, a_ + m, a_ + m + 1), (a_, a_ + m + 1, a_ + 1))]; q = part(np.array(Q), np.zeros((len(Q), 3)), T, 'paint', 'nose')
    if fnorm(q)[:, 2].sum() > 0: q['T'] = q['T'][:, ::-1]
    body.append(smooth(q, 60)); t = bvh([body[-1]] + sk); xs = np.linspace(-.50, .50, 70); yl = R[-1][0] - .035
    body.append(ribbon(t, xs, yl, .030, -.002, 'gloss', -1)); lamp['drl'].append(ribbon(t, xs, yl, .010, -.005, 'drl', -1))
    t = bvh(sk + [p for p in body if p['mat'] == 'coverr']); xs = np.linspace(-.455, .455, 70); body.append(ribbon(t, xs, 1.05, .085, -.004, 'gloss')); body.append(ribbon(t, xs, 1.05, .078, -.010, 'coverr')); lamp['tail'].append(ribbon(t, xs, 1.052, .014, -.007, 'tail'))
    lamp['brake'] += [dict(p, mat='brake', P=p['P'] + p['N'] * .0015) for p in lamp['tail'][:-1] if bb(p)[1][1] > 1.06 and bb(p)[0][1] > 1.03]
else: lamp['tail'] += [ribbon(bvh([p for p in body if p['mat'] in ('coverl', 'paint') and bb(p)[1][2] > 1.7]), s_ * np.linspace(.37, .83, 40), lambda x: 1.148 + .02 * (abs(x) - .37), .012, .012, 'tail') for s_ in (1, -1)]
wb = wheels[2][2]; hy = .46 if EV else .43
body += [q for q in driver(-.40, .62 if EV else .58, .0 if EV else .02, .22)] + [box((1.5, .03, LEN - 1.1), (0, .285, 0), 'under')]
sheet = body + [xform(q, T4(*w) @ R4(math.pi if w[0] > 0 else 0, 'Y')) for w in wheels for q in wheel] + sum(lamp.values(), [])
if 'look' in opt: look(sheet, f'{work}/look_{name}', '1.9,1.4,6.8,70,.1,.85,2|0,1.25,9.5,85,0,.8,0|-2.6,1.2,-5.4,55,0,.7,-1.2|-7.4,1.1,.2,48,0,.75,0', 1000, 600, 10); sys.exit()
bake_ao(sheet); k = len(body)
for q, w in zip(wheel, sheet[k + 2 * len(wheel):k + 3 * len(wheel)]): q['A'] = w['A']
W, H = (1.97, 1.74) if EV else (1.85, 1.65); sh = bake_shadow(sheet, W, LEN, f'{work}/{name}_shadow.png'); write(f'{work}/{name}_raw.glb', dict(body=body, wheel=wheel, **lamp))
json.dump(dict(meta=dict(l=LEN, w=W, h=H, **(dict(nev=1, drlTail=1) if EV else {}), wheels=[[round(v, 3) for v in w] for w in wheels], plate=[0, .88 if EV else .735, 2.4], plateF=[0, .50 if EV else .445, -2.5], tail=[.65, 1.05, 2.3] if EV else [.62, 1.1, 2.1], head=[.72, .92, -2.2] if EV else [.68, .9, -1.9]), shadow=sh,
    hi={'paint': 30000, 'glass': 1500, 'glassd': 2000, 'cover': 1200, 'coverr': 2000, 'coverl': 2000, 'trim': 14000, 'chrome': 4000, 'silver': 6000, 'gloss': 2500, 'int': 5000, 'seat': 5000, 'w:rimdark': 3000, 'w:rim': 1600, 'w:tyre': 1100, 'w:disc': 400, '*': 1200},
    mid={'paint': 7000, 'glass': 400, 'glassd': 400, 'cover': 200, 'coverr': 400, 'coverl': 400, 'trim': 2600, 'chrome': 700, 'silver': 900, 'gloss': 500, 'int': 600, 'seat': 600, 'w:rimdark': 350, 'w:rim': 300, 'w:tyre': 260, '*': 200},
    lo={'paint': 1200, 'glass': 100, 'glassd': 100, 'coverr': 80, 'coverl': 80, 'trim': 360, 'chrome': 60, 'silver': 100, 'gloss': 60, 'under': 12, 'int': 60, 'seat': 60, 'w:rim': 40, 'w:rimdark': 40, 'w:tyre': 60}, lamps=dict(tail=900, brake=900, ind=500, head=600, drl=600)), open(f'{work}/{name}.json', 'w'))
