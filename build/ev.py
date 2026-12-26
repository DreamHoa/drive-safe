# New-generation electric fastback for site/models/ev.glb.
# Base: "Generic Electric sedan vector" by Antonis_zks (CC BY 4.0), https://sketchfab.com/3d-models/generic-electric-sedan-vector-95f32d0d23bf4db48b1b28843385685f
# Usage: python -I ev.py <base.glb> <work dir>   -> <work>/ev_raw.glb, then newcars.mjs
import bpy, sys, os, math, bmesh, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
SRC, OUT = sys.argv[-2:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from carlib import *
reset(); bpy.ops.import_scene.gltf(filepath=SRC)
k = 4.86 / 8.29; T = Matrix.Translation((0, -.655 * k, 0)) @ Matrix.Scale(.965, 4, (1, 0, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Scale(k, 4)
P = flatten_import(T)  # {source material name: object}, +y forward, +x right, metres
drop(P, 'Material.001', 'Material.002', 'Material.005', 'Material.003', 'Material.004', 'Material.064', 'Material.066', 'Material.063', 'Material.065', 'Material.067', 'Material.068', 'Material.073', 'Material', 'Material.072', 'Material.071', 'Material.069', 'Material.070', 'Material.059', 'Material.060', 'Material.038', 'Material.062')
mat('paint', (.35, .4, .45), .35, .3); mat('glass', (.02, .025, .03), .05, 0, .86); mat('glassd', (.01, .012, .015), .05); mat('gloss', (.012, .012, .014), .12); mat('trim', (.022, .022, .024), .62); mat('tyre', (.02, .02, .021), .88)
mat('rim', (.62, .64, .66), .28, .95); mat('rimdark', (.03, .031, .034), .35, .5); mat('disc', (.36, .36, .37), .38, .9); mat('taillens', (.085, .004, .005), .06); mat('reflect', (.32, .012, .01), .18); mat('lampin', (.75, .77, .8), .2, .8); mat('seat', (.05, .05, .055), .8); mat('lens', (.7, .75, .8), .04, 0, .16)
body = P['Material.018']; setmat(body, 'paint'); weld(body)
for a, b in (('Material.020', 'gloss'), ('Material.019', 'glass'), ('material_0', 'taillens'), ('Material.052', 'glassd'), ('Material.021', 'gloss'), ('Material.022', 'trim'), ('Material.056', 'trim'), ('Material.058', 'gloss'), ('Material.061', 'lens')): setmat(P[a], b); weld(P[a]); orient(P[a])
bpy.data.objects.remove(P.pop('Material.057'))

# --- remove badges, fill the front plate recess and the grille
def surf(ob, box, axis, keep=None, deg=(5, 4), out=.003):  # robust polynomial surface through a region: coord[axis] = f(other two)
    c = co(ob); n = nrm(ob); a, b = [i for i in range(3) if i != axis]; s = np.ones(len(c), bool)
    for i in range(3): s &= (c[:, i] > box[i][0]) & (c[:, i] < box[i][1])
    s &= abs(n[:, axis]) > .35
    if keep is not None: s &= keep(c)
    p = c[s]; m = p.mean(0); A = lambda q: np.stack([(q[:, a] - m[a]) ** i * (q[:, b] - m[b]) ** j for i in range(deg[0] + 1) for j in range(deg[1] + 1) if i + j <= max(deg)], 1); g = np.ones(len(p), bool)
    for _ in range(10):
        f = np.linalg.lstsq(A(p[g]), p[g][:, axis], rcond=None)[0]; r = p[:, axis] - A(p) @ f; g = abs(r) < max(out, 1.6 * np.std(r[g]))
    print('surf', ob.data.materials[0].name, len(p), 'rms mm', round(1000 * float(np.std(r[g])), 2)); return lambda q: A(np.atleast_2d(np.asarray(q, float))) @ f
def hole(ob, cen, rad, axis, f):  # level a badge pocket: close it, push it onto the surrounding surface, merge it into one smooth facet
    a, b = [i for i in range(3) if i != axis]; ins = lambda v, k=1: math.hypot((v.co[a] - cen[a]) / rad[0], (v.co[b] - cen[b]) / rad[1]) < k and abs(v.co[axis] - cen[axis]) < .12
    def g(bm):
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary and all(ins(v) for v in e.verts)], sides=0); vs = [v for v in bm.verts if ins(v)]
        for v, q in zip(vs, f(np.array([v.co[:] for v in vs]))): v.co[axis] = q
        fs = [q for q in bm.faces if all(ins(v) for v in q.verts)]; out = bmesh.ops.dissolve_faces(bm, faces=fs, use_verts=True)['region']; print('DBG cap', len(fs), len(out))
        for q in bmesh.ops.poke(bm, faces=out)['verts']: q.co[axis] = float(f(np.array(q.co[:]))[0])
    edit(ob, g); orient(ob)
def flat(ob, cen, rad, axis, ring=2.6, **kw):
    c = co(ob); a, b = [i for i in range(3) if i != axis]; d = np.hypot((c[:, a] - cen[a]) / rad[0], (c[:, b] - cen[b]) / rad[1]); near = abs(c[:, axis] - cen[axis]) < .12; box = [(-9, 9)] * 3; box[axis] = (cen[axis] - .12, cen[axis] + .12); box[a] = (cen[a] - ring * rad[0], cen[a] + ring * rad[0]); box[b] = (cen[b] - ring * rad[1], cen[b] + ring * rad[1])
    f = surf(ob, box, axis, keep=lambda q: np.hypot((q[:, a] - cen[a]) / rad[0], (q[:, b] - cen[b]) / rad[1]) > 1, deg=(3, 3), **kw); s = (d <= 1) & near
    hole(ob, cen, rad, axis, f)
def patch(ob, cen, rad, tilt):  # same, for a strongly curved place: seen along a tilted axis, rebuilt as rings on a thin-plate surface through the metal around it
    M4 = Matrix.Translation(cen) @ Matrix.Rotation(tilt, 4, 'X'); ob.data.transform(M4.inverted()); e = lambda q: np.hypot(q[..., 0] / rad[0], q[..., 2] / rad[1])
    def g(bm):
        A = np.array([v.co[:] for v in bm.verts]); d = e(A); sel = (d > 1.02) & (d < 1.9) & (abs(A[:, 1]) < .06) & np.array([v.normal.y < -.3 for v in bm.verts]); P0 = np.unique(A[sel].round(4), axis=0); P0 = P0[:: max(1, len(P0) // 400)]
        K = lambda p, q: (lambda r: r * r * np.log(r + 1e-9))(np.hypot(p[:, None, 0] - q[None, :, 0], p[:, None, 2] - q[None, :, 2]) / .05); L = lambda p: np.c_[np.ones(len(p)), p[:, 0], p[:, 2]]; n = len(P0)
        S = np.zeros((n + 3, n + 3)); S[:n, :n] = K(P0, P0) + np.eye(n) * .02; S[:n, n:] = L(P0); S[n:, :n] = L(P0).T; w = np.linalg.solve(S, np.r_[P0[:, 1], 0, 0, 0]); f = lambda p: np.c_[K(p, P0), L(p)] @ w; print('DBG patch', n, 'rms mm', round(float(np.sqrt(np.mean((f(P0) - P0[:, 1]) ** 2)) * 1e3), 2))
        bmesh.ops.delete(bm, geom=[v for v, q, y in zip(bm.verts[:], d, A[:, 1]) if q < 1 and abs(y) < .06], context='VERTS'); E = [q for q in bm.edges if q.is_boundary and all(e(np.array(v.co[:])) < 1.8 and abs(v.co.y) < .06 for v in q.verts)]
        V = list({v for q in E for v in q.verts}); V.sort(key=lambda v: math.atan2(v.co.z, v.co.x)); print('DBG loop', len(E), len(V)); V0 = np.array([v.co[:] for v in V]); prev = V; m = len(V)
        for k in (.85, .68, .5, .32, .15):
            q = V0 * k; q[:, 1] = f(q); new = [bm.verts.new(c) for c in q]
            for i in range(m): bm.faces.new((prev[i], prev[(i + 1) % m], new[(i + 1) % m], new[i])).smooth = True
            prev = new
        c = bm.verts.new((0, float(f(np.zeros((1, 3)))[0]), 0)); [setattr(bm.faces.new((prev[i], prev[(i + 1) % m], c)), 'smooth', True) for i in range(m)]
        bmesh.ops.recalc_face_normals(bm, faces=[])
    edit(ob, g); ob.data.transform(M4); orient(ob)
patch(body, (0, -2.385, .958), (.075, .055), -.6); flat(body, (0, 2.271, .724), (.047, .05), 1)
band = P['Material.021']; c = co(band); f = surf(band, [(-.5, .5), (2.1, 2.5), (.5, .8)], 1, keep=lambda q: abs(q[:, 0]) > .21, deg=(6, 3), out=.002); s = (abs(c[:, 0]) < .215) & (c[:, 1] > 2.2); c[s, 1] = f(c[s]) - .012; setco(band, c); bandf = f
# own mirrors replace the originals
cut(body, lambda q: abs(q.x) > .815 and q.z > .915 and .25 < q.y < .95 and abs(q.x) > .815 + (1.02 - q.z) * .35)

smooth(body, 40); W = {}
bvb = bvh([body]); setmat(body, 'paint'); body.data.materials.append(D.materials['trim'])
for q in body.data.polygons:  # panel gaps are black inside
    c0 = q.center; door = abs(c0.x) > .6 and abs(c0.y) < 1.6; hood = abs(c0.x) < .8 and .7 < c0.y < 2.3 and c0.z > .62
    if door or hood:
        h = bvb.ray_cast(c0 + q.normal * .0003, q.normal, .010)
        if h[0] and h[1].dot(q.normal) < -.3: q.material_index = 1
edit(body, lambda bm: None); bva = bvh([body, P['Material.020'], P['Material.019'], P['material_0'], P['Material.052'], band])
hit = lambda o, d, t=bva: t.ray_cast(Vector(o), Vector(d).normalized())
new = []
def add(ob): new.append(ob); return ob

# --- closed nose panel with a thin lower intake
half = lambda z: float(np.interp(z, [.26, .32, .40, .49], [.455, .53, .588, .53]))
nose = surf(body, [(-.72, .72), (2.1, 2.5), (.2, .58)], 1, deg=(4, 4), out=.012)
add(obj('nosep', *grid(lambda u, v: (lambda z: (lambda x: (x, float(nose((x, 0, z))[0]) - .004, z))((1 - u * 2) * half(z)))(.258 + .232 * v), 48, 14), 'paint'))
def rr(u, v, w, h, r):  # square to rounded rectangle
    x, y = (u * 2 - 1), (v * 2 - 1); X, Y = x * w / 2, y * h / 2; ex = abs(X) - (w / 2 - r)
    if ex > 0: lim = h / 2 - r + math.sqrt(max(0, r * r - ex * ex)); Y = y * min(h / 2, lim)
    return X, Y
def noseq(u, v, w, h, z0, off, r=.03): x, z = rr(1 - u, v, w, h, r); z += z0 + .02 * abs(x) ** 2; return (x, float(nose((x, 0, z))[0]) + off, z)
add(obj('slot', *grid(lambda u, v: noseq(u, v, 1.0, .072, .302, .004, .03), 40, 6), 'gloss'))
for i in range(3): add(obj('slat', *grid(lambda u, v: (lambda p: (p[0], p[1] + .006 * math.sin(math.pi * v), p[2]))(noseq(u, v, .92, .008, .284 + i * .018, .006, .004)), 40, 4), 'trim'))

# --- continuous glass roof between the windscreen and the rear window
def roof(u, v):
    x = (u * 2 - 1) * .545; y = -1.50 + v * 1.62; h = hit((x, y, 3), (0, 0, -1), bvb); z = h[0].z if h[0] else None
    return x, y, z
R0 = {}
nx, ny = 24, 40; zz = np.full((ny + 1, nx + 1), np.nan)
for j in range(ny + 1):
    for i in range(nx + 1): r = roof(i / nx, j / ny); zz[j, i] = r[2] if r[2] else np.nan
rf = surf(body, [(-.56, .56), (-1.42, .05), (1.2, 1.5)], 2, deg=(6, 4), out=.002)
def rp(u, v, off=.0025):
    x, y = rr(u, v, 1.08 - .06 * 0, 1.50, .07); y += -.735; y += .055 * (1 - (x / .54) ** 2) * (1 if v > .5 else 0) * (2 * v - 1); hw = np.interp(y, [-1.5, -1.0, -.3, .1], [.50, .535, .56, .55]); x *= hw / .54
    h = hit((x, y, 3), (0, 0, -1), bvb); z = h[0].z if h[0] and h[1].z > .3 else float(rf((x, y, 0))[0]); return (x, y, max(z, 0) + off)
add(obj('roofglass', *grid(rp, 36, 60), 'glassd'))

# --- rear light bar: a strip that follows the middle of the lamps and the band between them
lens, mid = P['material_0'], P['Material.052']; cl = np.vstack([co(lens), co(mid)]); CY = -1.55; th = np.arctan2(cl[:, 0], -(cl[:, 1] - CY)); bins = np.linspace(-1.42, 1.42, 72); lo, hi = [], []
for t in bins: s = abs(th - t) < .03; lo.append(cl[s, 2].min() if s.any() else np.nan); hi.append(cl[s, 2].max() if s.any() else np.nan)
lo, hi = np.array(lo), np.array(hi); ok = ~np.isnan(lo); lo = np.interp(bins, bins[ok], lo[ok]); hi = np.interp(bins, bins[ok], hi[ok]); ker = np.ones(7) / 7; sm = lambda a: np.convolve(np.pad(a, 3, 'edge'), ker, 'valid'); lo, hi = sm(lo), sm(hi); lo = (lo + lo[::-1]) / 2; hi = (hi + hi[::-1]) / 2
bl = bvh([lens, mid]); tmax = float(np.abs(np.arctan2(co(lens)[:, 0], -(co(lens)[:, 1] - CY))).max()) - .05; print('lens angle', tmax)
def depth(t, z):
    d = Vector((-math.sin(t), math.cos(t), 0)); o = Vector((0, CY, z)) - d * 2; h = bl.ray_cast(o, d)
    if h[0] is None: h = bva.ray_cast(o, d)
    return 2 - h[3]
def strip(a, b, z, hh, off, n, m=4, name='tail', w=5):  # z(t), hh(t): centre height and half height; depth is smoothed along the strip
    ts = np.linspace(a, b, n + 1); vs = np.linspace(-1, 1, m + 1); R = np.array([[depth(t, z(t) + v * hh(t)) for t in ts] for v in vs]); K = np.ones(2 * w + 1) / (2 * w + 1); R = np.array([[r[max(0, i - 3):i + 4].max() for i in range(n + 1)] for r in R]); S = np.array([np.convolve(np.pad(r, w, 'edge'), K, 'valid') for r in R]) + off
    V = [(S[j, i] * math.sin(ts[i]), CY - S[j, i] * math.cos(ts[i]), z(ts[i]) + vs[j] * hh(ts[i])) for j in range(m + 1) for i in range(n + 1)]
    return obj(name, V, grid(lambda u, v: (0, 0, 0), n, m)[1], name)
mat('tail', (.4, .01, .01), .15); mat('head', (1, 1, 1), .1)
L = lambda t: float(np.interp(t, bins, lo)); H = lambda t: float(np.interp(t, bins, hi)); wide = lambda t: float(np.interp(abs(t), [0, .42, .62], [0, 0, 1]))
te = tmax - .17; zc = lambda t: L(t) + (H(t) - L(t)) * (.56 + .06 * wide(t)); tap = lambda t, e, w: min(1, max(.15, (e - abs(t)) / w + .15)); tails = [strip(-te, te, zc, lambda t: (.0125 + .003 * wide(t)) * tap(t, te, .05), .005, 130)]
for s in (-1, 1):  # lower signature line in each lamp
    a, b = .52, tmax - .27; tails.append(strip(a if s > 0 else -b, b if s > 0 else -a, lambda t: L(t) + (H(t) - L(t)) * .24, lambda t: .0055 * min(1, (abs(t) - .52) / .05 + .2) * tap(t, b, .05), .005, 44, 2))
tail = join(tails, 'tail')

# --- front lamps: thin light bar over the black band plus two projector units behind each lens
bf = bvh([band, P['Material.061']]); cb = co(band); front = lambda x, z: (lambda h: h if h[0] else bva.ray_cast(Vector((x, 4, z)), Vector((0, -1, 0))))(bf.ray_cast(Vector((x, 4, z)), Vector((0, -1, 0))))
def fz(x): s = (abs(cb[:, 0] - x) < .02) & (cb[:, 1] > 2.0); q = cb[s, 2]; return q.min(), q.max()
xs = np.linspace(-.56, .56, 57); fb = np.array([fz(x) for x in xs]); fm = np.convolve(np.pad(fb.mean(1) + .012, 4, 'edge'), np.ones(9) / 9, 'valid')
bc = obj('bandc', *grid(lambda u, v: (lambda x: (lambda z: (x, float(bandf((x, 0, z))[0]) + .0025, z))(float(np.interp(x, xs, fb[:, 0])) + .003 + (float(np.interp(x, xs, fb[:, 1])) - .003 - float(np.interp(x, xs, fb[:, 0])) - .003) * v))(.50 - 1.0 * u), 40, 8), 'gloss'); add(bc); bf = bvh([bc])
def fl(u, v, hh=.0085): x = .485 - .97 * u; z = float(np.interp(x, xs, fm)) + (v * 2 - 1) * hh; h = front(x, z); return (x, h[0].y + .004, z)
heads = [obj('head', *grid(fl, 90, 3), 'head')]
lamp = P['Material.061']; ln = co(lamp)
def eye(s, t0, t1, w, v0, hh):
    f = LF[s]
    def q(u, v):
        x = s * (t1 + (t0 - t1) * u); a, b = LB[s][0](x), LB[s][1](x); z = a + (b - a) * v0 + (v * 2 - 1) * hh; return (x, float(f((x, 0, z))[0]) + w, z)
    return q
LB = {}
for s in (-1, 1): X = np.linspace(.60, .87, 12) * s; e = [ln[abs(ln[:, 0] - x) < .03, 2] for x in X]; LB[s] = (np.poly1d(np.polyfit(X, [q.min() for q in e], 3)), np.poly1d(np.polyfit(X, [q.max() for q in e], 3)))
LF = {s: surf(lamp, [(min(0, s), max(0, s)), (1.7, 2.4), (.5, .9)], 1, deg=(4, 3), out=.004) for s in (-1, 1)}
for s in (-1, 1):
    heads.append(obj('head', *grid(eye(s, .60, .85, .004, .72, .0055), 26, 2, flip=s < 0), 'head'))
    for x0 in (.655, .735):
        heads.append(obj('head', *grid(eye(s, x0 - .026, x0 + .026, .005, .38, .015), 6, 3, flip=s < 0), 'head')); add(obj('lampin', *grid(eye(s, x0 - .034, x0 + .034, .003, .38, .021), 6, 3, flip=s < 0), 'lampin'))
head = join(heads, 'head'); setmat(P['Material.061'], 'glassd')

# --- flush door handles over the old pockets
side = {}
for s in (-1, 1):
    for nm, y0, y1, zz0 in (('f', -.11, .115, .800), ('r', -1.115, .115, .872)):
        f = surf(body, [(min(s * .6, s * 1.1), max(s * .6, s * 1.1)), (y0 - .2, y0 + .2), (zz0 - .1, zz0 + .1)], 0, keep=lambda q: (abs(q[:, 2] - zz0) > .03) | (abs(q[:, 1] - y0) > .14), deg=(3, 3), out=.002)
        for w, h, off, m in ((.262, .05, .0012, 'gloss'), (.250, .038, .0042, 'paint')):
            add(obj('handle', *grid(lambda u, v: (lambda p: (float(f((0, y0 + p[0], zz0 + p[1] + .01 * p[0]))[0]) + s * off, y0 + p[0], zz0 + p[1] + .01 * p[0]))(rr(u, v, w, h, .018)), 16, 4, flip=s < 0), m))

ys = [h[0].y for h in (bvb.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0))) for x in (-.23, 0, .23) for z in (.70, .765, .83)) if h[0]]; print('DBG plate', [round(q, 3) for q in ys])
box('plateb', (.47, .02, .148), (0, min(ys) + .008, .762), 'gloss', .003, 1)
# --- rear reflectors, black underside, interior, lining
for s in (-1, 1):
    b2 = bvh([P['Material.056'], P['Material.058'], body])
    def q(u, v): x, z = rr(u, v, .15, .022, .01); x += s * .66; z += .438; h = b2.ray_cast(Vector((x, -4, z)), Vector((0, 1, 0))); return (x, h[0].y - .003, z)
    add(obj('refl', *grid(q, 8, 2, flip=True), 'reflect'))
lining = body.copy(); lining.data = body.data.copy(); bpy.context.collection.objects.link(lining); cut(lining, lambda q: abs(q.x) > .80 and q.z > .92 and q.y > .3 or abs(q.x) < .55 and q.z > .55 and abs(q.y) > 2.1 or abs(q.x) > .6 and (-.3 < q.y < .1 and .72 < q.z < .88 or -1.3 < q.y < -.95 and .8 < q.z < .94)); decimate(lining, .06); smooth(lining, 180); c = co(lining); n = nrm(lining); setco(lining, c - n * .03); flipn(lining); setmat(lining, 'trim'); lining.name = 'lining'; add(lining)
box('floor', (1.40, 2.2, .05), (0, 0, .20), 'trim', .02); box('mid', (1.0, 4.1, .12), (0, 0, .27), 'trim', .04)
for x in (-.36, .36):
    for y in (-.05, -.98):
        seat(x, y, .28, 'seat')
box('shelf', (1.15, .5, .05), (0, -1.62, .93), 'seat', .02); box('dash', (1.3, .32, .2), (0, .78, .86), 'seat', .06); box('dash2', (.42, .02, .2), (0, .58, 1.02), 'glassd', .008)
ring('wheel', .18, .017, (-.36, .42, .92), (math.radians(68), 0, 0), 'gloss')
for s in (-1, 1):  # mirrors
    C = np.array([s * .925, .56, 1.0]); q = lambda a, sc, y: (lambda X, Z: (C[0] + sc * (.108 + .012 * (Z > 0)) * X * (1 - .10 * Z), C[1] + y, C[2] + sc * .066 * Z * (1 - .16 * s * X)))(math.copysign(abs(math.cos(a)) ** .55, math.cos(a)), math.copysign(abs(math.sin(a)) ** .55, math.sin(a)))
    ys = [(0, .93), (-.004, .985), (.01, 1), (.045, .985), (.08, .92), (.112, .78), (.132, .58), (.142, .32), (.145, .02)]; add(orient(obj('mirror', *grid(lambda u, v: q(2 * math.pi * u, *ys[round(v * 8)][::-1]), 28, 8), 'paint', 60), C + [0, .06, 0], (1, 1, 1)))
    add(orient(obj('mglass', *grid(lambda u, v: q(2 * math.pi * u, .94 * (1 - v) + .001, .001), 28, 1), 'glassd', 60), C + [0, .06, 0], (1, 1, 1))); box('marm', (.13, .05, .026), (s * .85, .60, .935), 'gloss', .01, 2, rot=(0, -s * .3, 0))
# --- wheels: 20 inch turbine aero wheels
for y in (1.524, -1.501):
    for s in (-1, 1): aero_wheel(s * .815, y, .372, .245, s)
for o in bpy.data.objects:
    if o.type == 'MESH' and o.data.materials and o.data.materials[0].name in ('glass', 'glassd', 'gloss', 'trim') and o not in new: smooth(o, 45)
finish(OUT, 'ev_raw', body_budget={'paint': 25000}, ao=1024)
