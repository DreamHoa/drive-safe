# Small modelling kit for the Philippine set. An asset is a list of quads that are kept (LOW) plus fine detail
# (HIGH) that only exists while the picture of it is baked onto the low ones.
# Units are metres: x along the street, -y towards the street, z up.
#   python phlib-based script:  PHTEX=<folder with the Poly Haven 1k jpgs>  PHOUT=<folder for raw output>
import bpy, bmesh, math, random, os, sys, json
import numpy as np
from mathutils import Vector, Matrix
TEX = os.environ.get('PHTEX', '/tmp/ph/tex') + '/'; OUT = os.environ.get('PHOUT', '/tmp/ph/out') + '/'; os.makedirs(OUT, exist_ok=True)
R = random.Random(1)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2; s.view_settings.view_transform = 'Standard'
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('PHTHREADS', '3'))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree; bg = n.nodes.get('Background') or n.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
    o = n.nodes.get('World Output') or n.nodes.new('ShaderNodeOutputWorld'); n.links.new(bg.outputs[0], o.inputs[0]); MATS.clear()
MATS = {}

def srgb(h):
    if isinstance(h, (tuple, list)): return tuple(h)
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(((h >> k) & 255) / 255) for k in (16, 8, 0))

def mat(name, color=0xffffff, tex=None, scale=2.0, mix=1.0, paint=0, glow=None, grime=0.0, rust=0.0, base=0.0, blotch=0.0, tint=None, gain=1.0, sat=1.0, rot=0, alpha=None, streak=1.0, top=None):
    """color multiplies tex. grime: black mildew running down below ledges, base: splashed dirt near the ground,
    rust: orange patches, blotch: faded paint. paint=1: may be recoloured per building in the game."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfDiffuse'); L.new(b.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord'); co = N.new('ShaderNodeRGB'); co.outputs[0].default_value = (*srgb(color), 1); cur = co.outputs[0]
    def mixn(a, bb, f, mode='MIX'):
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = mode
        for s, v in ((q.inputs[0], f), (q.inputs[6], a), (q.inputs[7], bb)):
            if hasattr(v, 'links'): L.new(v, s)
            else: s.default_value = v
        return q.outputs[2]
    def noise(sc, detail=4, w=(1, 1, 1), rough=.6):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = w; L.new(tc.outputs['Object'], mp.inputs[0]); q = N.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; L.new(mp.outputs[0], q.inputs['Vector']); return q.outputs[0]
    def ramp(v, a, bb):
        q = N.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; L.new(v, q.inputs[0]); q.inputs[1].default_value = a; q.inputs[2].default_value = bb; return q.outputs[0]
    def mul(a, bb, op='MULTIPLY'):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, bb)):
            if hasattr(v, 'links'): L.new(v, q.inputs[i])
            else: q.inputs[i].default_value = v
        return q.outputs[0]
    if tex:
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale,) * 3; mp.inputs['Rotation'].default_value = (0, 0, 0) if not rot else (0, math.radians(rot), 0); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(TEX + tex + '_d.jpg', check_existing=True); i.projection = 'BOX'; i.projection_blend = .15
        L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], i.inputs[0]); px = i.outputs[0]
        hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = gain; L.new(px, hs.inputs['Color']); cur = mixn(cur, hs.outputs[0], mix, 'MULTIPLY')
    if blotch: cur = mixn(cur, (.62, .60, .56, 1), mul(ramp(noise(.9, 6), .48, .72), blotch))
    if rust: cur = mixn(cur, (.17, .062, .022, 1), mul(ramp(noise(1.3, 8, (1, 1, .55)), .62 - .3 * rust, .74 - .2 * rust), .85)); cur = mixn(cur, (.36, .15, .05, 1), mul(ramp(noise(4, 6), .5, .8), .5 * rust))
    if grime:
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 1.6; ao.samples = 6; up = N.new('ShaderNodeCombineXYZ'); up.inputs[2].default_value = 1.0; up.inputs[1].default_value = -.55; L.new(up.outputs[0], ao.inputs['Normal'])
        st = noise(2.6, 5, (1.6, 1.6, .16), .7); under = mul(1.0, ao.outputs['AO'], 'SUBTRACT'); a = mul(ramp(st, .40, .66), mul(mul(under, .9), .16 * streak, 'ADD')); q = mul(mul(mul(a, ramp(noise(.45, 3), .36, .62)), 1.45 * grime), .8, 'MINIMUM'); cur = mixn(cur, (.028, .030, .026, 1), q)
        cur = mixn(cur, (.10, .095, .075, 1), mul(ramp(noise(.8, 7), .52, .8), .35 * grime))
        if top is not None: # mildew creeping down from the upper edge of a wall
            sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); h = ramp(sp.outputs[2], top - 1.7, top + .15); cur = mixn(cur, (.03, .032, .028, 1), mul(mul(h, ramp(noise(2.1, 6, (1.4, 1.4, .22), .7), .40, .68)), min(.85, .8 * grime + .2)))
    if base:
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); h = ramp(mul(sp.outputs[2], mul(noise(2.2, 5), .9), 'SUBTRACT'), .45, -.55); cur = mixn(cur, (.075, .065, .05, 1), mul(h, base))
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .25; ao.samples = 4; cur = mixn(cur, mixn(cur, (.42, .40, .37, 1), 1.0, 'MULTIPLY'), mul(1.0, ao.outputs['AO'], 'SUBTRACT')) # dirt collects in corners
    L.new(cur, b.inputs[0]); m['paint'] = paint; m['glow'] = list(srgb(glow[0])) + [glow[1]] if glow else [0, 0, 0, 0]; MATS[name] = m; return m

class Asset:
    def __init__(s, name): s.name = name; s.groups = []; s.ox = 0; s.isl = []; s.low = []; s.hi = []; s.himesh = []
    def begin(s, name): # several things sharing one picture: each stands 14 m from the next while baking
        s.close(); s.groups.append([name, len(s.low), None, 0]); s.mark = (len(s.low), len(s.hi), len(s.himesh))
    def close(s):
        if not s.groups or s.groups[-1][2] is not None: return
        g = s.groups[-1]; g[2] = len(s.low); g[3] = s.ox; O = Vector((s.ox, 0, 0)); a, b, c = s.mark
        for i in range(a, len(s.low)): t = s.low[i]; s.low[i] = ([Vector(p) + O for p in t[0]], *t[1:])
        for i in range(b, len(s.hi)): t = s.hi[i]; s.hi[i] = ([Vector(p) + O for p in t[0]], t[1])
        for i in range(c, len(s.himesh)):
            h = s.himesh[i]; s.himesh[i] = ('b', h[1] + s.ox, h[2] + s.ox, *h[3:]) if h[0] == 'b' else ('c', Vector(h[1]) + O, Vector(h[2]) + O, *h[3:])
        s.ox += 14 if max(abs(p[0] - s.ox) for t in s.low[a:] for p in t[0]) < 6.5 else 50
    # ---- low polygons; every island is a flat rectangle of w by h metres in the picture
    def island(s, w, h, d=1.0): s.isl.append([max(w, 1e-3), max(h, 1e-3), d]); return len(s.isl) - 1
    def poly(s, pts, uv, isl, m, smooth=0): s.low.append((pts, uv, isl, m, smooth))
    def quad(s, a, b, c, d, m, k=1.0, isl=None, uv=None, hi=True):
        a, b, c, d = map(Vector, (a, b, c, d)); w = (b - a).length; h = (d - a).length
        if isl is None: isl = s.island(w, h, k); uv = ((0, 0), (w, 0), (w, h), (0, h))
        s.low.append(((a, b, c, d), uv, isl, m if hi else None, 0)); return isl
    def box(s, x0, x1, y0, y1, z0, z1, m, faces='fblrtd', k=1.0, hi=True, only=None):
        """faces: front(-y) back left(-x) right top down. Drawn and baked."""
        P = {'f': ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), 'b': ((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)), 'l': ((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)), 'r': ((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)), 't': ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), 'd': ((x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0))}
        for f in faces: s.quad(*P[f], m, k * {'f': 1, 'l': .75, 'r': .75, 'b': .4, 't': .5, 'd': .4}[f], hi=hi)
        if hi: # the baked shape is always closed, or light would leak in
            for f in 'fblrtd':
                if f not in faces: s.hi.append((P[f], m))
    def cyl(s, a, b, r0, r1, m, n=10, caps='', k=1.0, hin=None):
        a, b = Vector(a), Vector(b); ax = (b - a); L = ax.length; q = Vector((0, 0, 1)).rotation_difference(ax.normalized()); C = 2 * math.pi * max(r0, r1); isl = s.island(C, L, k); P = lambda t, r, o: o + q @ Vector((math.cos(t) * r, math.sin(t) * r, 0))
        for i in range(n):
            t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; s.low.append(((P(t0, r0, a), P(t1, r0, a), P(t1, r1, b), P(t0, r1, b)), ((C * i / n, 0), (C * (i + 1) / n, 0), (C * (i + 1) / n, L), (C * i / n, L)), isl, m, 1))
        for c, o, r, sg in (('a', a, r0, -1), ('b', b, r1, 1)):
            pts = [P(sg * 2 * math.pi * i / n, r, o) for i in range(n)]
            if c in caps: i2 = s.island(2 * r, 2 * r, k * .6); s.low.append((pts, [(r + r * math.cos(2 * math.pi * i / n), r + r * math.sin(2 * math.pi * i / n)) for i in range(n)], i2, m, 0))
            else: s.hi.append((pts, m))
    # ---- a flat front with openings: holes = [(x0, x1, z0, z1, depth, material of the back, reveal material)]
    def wall(s, x0, x1, z0, z1, y, m, holes=(), k=1.0, isl=None):
        xs = sorted({x0, x1, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]}); isl = s.island(x1 - x0, z1 - z0, k); U = lambda x, z: (x - x0, z - z0)
        inside = lambda x, z: any(h[0] < x < h[1] and h[2] < z < h[3] for h in holes)
        rows = []
        for j in range(len(zs) - 1): # runs of wall per row, joined downwards where they line up
            run = None; row = []
            for i in range(len(xs) - 1):
                if inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2): run = None; continue
                if run: run[1] = xs[i + 1]
                else: run = [xs[i], xs[i + 1], zs[j], zs[j + 1]]; row.append(run)
            for r in row:
                p = next((q for q in rows if q[0] == r[0] and q[1] == r[1] and q[3] == r[2]), None)
                if p: p[3] = r[3]
                else: rows.append(r)
        for a, b, c, d in rows: s.low.append((((a, y, c), (b, y, c), (b, y, d), (a, y, d)), (U(a, c), U(b, c), U(b, d), U(a, d)), isl, m, 0))
        for h in holes:
            a, b, c, d, dep, back, rev = h[:7]; Y = y + dep; s.low.append((((a, Y, c), (b, Y, c), (b, Y, d), (a, Y, d)), (U(a, c), U(b, c), U(b, d), U(a, d)), isl, back, 0)); rev = rev or m; kk = k * (.5 if dep < .5 else .4)
            s.quad((a, y, c), (a, Y, c), (a, Y, d), (a, y, d), rev, kk); s.quad((b, Y, c), (b, y, c), (b, y, d), (b, Y, d), rev, kk); s.quad((a, Y, d), (b, Y, d), (b, y, d), (a, y, d), rev, kk * .8); s.quad((a, y, c), (b, y, c), (b, Y, c), (a, Y, c), rev, kk * .8)
        return isl
    # ---- fine detail, only for the picture
    def hbox(s, x0, x1, y0, y1, z0, z1, m): s.himesh.append(('b', x0, x1, y0, y1, z0, z1, m))
    def hcyl(s, a, b, r, m, n=8): s.himesh.append(('c', a, b, r, m, n))
    # ---- packing: shelves, tallest first; the longer side lies down
    def pack(s, W, H, pad=3):
        def attempt(px):
            it = [];
            for i, (w, h, d) in enumerate(s.isl): a, b = w * d * px, h * d * px; a = max(a, 2.0); b = max(b, 2.0); rot = b > a and b > H * .9 or (b > a * 1.6 and b < W * .98 and a < 60); it.append((i, b if rot else a, a if rot else b, rot))
            it.sort(key=lambda t: -t[2]); sk = [(0, 0, W)]; pos = {}
            for i, a, b, rot in it: # skyline, lowest place that fits
                a2, b2 = a + 2 * pad, b + 2 * pad; best = None
                for q in range(len(sk)):
                    x = sk[q][0]
                    if x + a2 > W: break
                    y = 0; need = a2; r = q
                    while need > 0 and r < len(sk): y = max(y, sk[r][1]); need -= (sk[r][0] + sk[r][2] - max(x, sk[r][0])); r += 1
                    if y + b2 <= H and (best is None or y < best[1]): best = (x, y)
                if best is None: return None
                x, y = best; pos[i] = (x + pad, y + pad, a, b, rot); new = []
                for (sx, sy, sw) in sk:
                    if sx + sw <= x or sx >= x + a2: new.append((sx, sy, sw)); continue
                    if sx < x: new.append((sx, sy, x - sx))
                    if sx + sw > x + a2: new.append((x + a2, sy, sx + sw - x - a2))
                new.append((x, y + b2, a2)); new.sort(); sk = new
            return pos
        lo, hi = 5.0, 400.0
        for _ in range(16):
            mid = (lo + hi) / 2
            if attempt(mid): lo = mid
            else: hi = mid
        s.px = lo; s.pos = attempt(lo); s.W, s.H = W, H
    def uv(s, isl, u, v):
        w, h, d = s.isl[isl]; x, y, a, b, rot = s.pos[isl]; u, v = u / w, v / h
        return ((x + (v if rot else u) * a) / s.W, (y + ((1 - u) if rot else v) * b) / s.H)
    # ---- to Blender
    def lowmesh(s, name, low, off=0):
        lm = bpy.data.meshes.new(name); V = []; F = []; UV = []; SM = []
        for pts, uv, isl, m, sm in low: F.append(range(len(V), len(V) + len(pts))); V += [(p[0] - off, p[1], p[2]) for p in pts]; UV += [s.uv(isl, *q) for q in uv]; SM.append(sm)
        lm.from_pydata(V, [], F); u = lm.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array(UV, np.float32).ravel()); lm.polygons.foreach_set('use_smooth', SM); lo = bpy.data.objects.new(name, lm); bpy.context.scene.collection.objects.link(lo)
        bm = bmesh.new(); bm.from_mesh(lm); bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if any(f.smooth for f in v.link_faces)], dist=1e-5); bm.to_mesh(lm); bm.free(); return lo # smooth cylinders need shared corners
    def split(s): # (separate objects, for export)
        return [s.lowmesh(n, s.low[a:b], off) for n, a, b, off in s.groups]
    def meshes(s):
        s.close(); lo = s.lowmesh(s.name, [q for q in s.low if q[3] != 'copy']) # 'copy': shows a picture that another face paints
        hm = bpy.data.meshes.new(s.name + '_h'); V = []; F = []; MI = []; ms = []; idx = lambda m: ms.index(m) if m in ms else (ms.append(m), len(ms) - 1)[1]
        def addp(pts, m): F.append(range(len(V), len(V) + len(pts))); V.extend(tuple(p) for p in pts); MI.append(idx(m))
        for pts, uv, isl, m, sm in s.low:
            if m and m != 'copy': addp(pts, m)
        for pts, m in s.hi: addp(pts, m)
        for h in s.himesh:
            if h[0] == 'b':
                _, x0, x1, y0, y1, z0, z1, m = h; c = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
                for f in ((0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6), (4, 5, 7, 6), (2, 3, 1, 0)): addp([c[i] for i in f], m)
            else:
                _, a, b, r, m, n = h; a, b = Vector(a), Vector(b); q = Vector((0, 0, 1)).rotation_difference((b - a).normalized()); P = lambda i, o: o + q @ Vector((math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r, 0))
                for i in range(n): addp([P(i, a), P(i + 1, a), P(i + 1, b), P(i, b)], m)
                addp([P(i, b) for i in range(n)], m); addp([P(-i, a) for i in range(n)], m)
        hm.from_pydata(V, [], F)
        for m in ms: hm.materials.append(m)
        hm.polygons.foreach_set('material_index', MI); ho = bpy.data.objects.new(s.name + '_h', hm); bpy.context.scene.collection.objects.link(ho); return lo, ho

def bake(A, W, H, samples=32, extrude=.10, extra=(), glow=True):
    """pictures: <name>_c.png colour with corner shading, <name>_m.png where paint may be recoloured, <name>_e.png light at night"""
    S = bpy.context.scene; A.pack(W, H); lo, ho = A.meshes(); print(A.name, 'triangles', sum(len(p.vertices) - 2 for p in lo.data.polygons), 'px/m %.0f' % A.px, flush=True)
    bm = bpy.data.materials.new('bake'); bm.use_nodes = True; n = bm.node_tree.nodes.new('ShaderNodeTexImage'); bm.node_tree.nodes.active = n; lo.data.materials.append(bm); srcs = [ho, *extra]
    def go(img, typ, spp):
        n.image = img; S.cycles.samples = spp; bpy.ops.object.select_all(action='DESELECT')
        for o in srcs: o.select_set(True)
        lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.context.view_layer.update()
        bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=extrude, max_ray_distance=extrude * 2 + .35, margin=6, margin_type='EXTEND', use_clear=True)
    img = bpy.data.images.new(A.name + '_c', W, H, alpha=False); go(img, 'COMBINED', samples); img.filepath_raw = OUT + A.name + '_c.png'; img.file_format = 'PNG'; img.save()
    # swap every material for a plain glowing one
    allm = {m for o in srcs for m in o.data.materials if m}; keep = {}
    def emit(f):
        for m in allm:
            t = m.node_tree; out = next(q for q in t.nodes if q.type == 'OUTPUT_MATERIAL'); keep.setdefault(m, out.inputs[0].links[0].from_socket); e = t.nodes.new('ShaderNodeEmission'); c = f(m); e.inputs[0].default_value = (*c, 1); t.links.new(e.outputs[0], out.inputs[0])
    emit(lambda m: (float(m.get('paint', 0)),) * 3); im = bpy.data.images.new(A.name + '_m', W, H, alpha=False); im.colorspace_settings.name = 'Non-Color'; go(im, 'EMIT', 2); im.filepath_raw = OUT + A.name + '_m.png'; im.file_format = 'PNG'; im.save()
    if glow and any(sum(m.get('glow', [0])) for m in allm):
        emit(lambda m: [c * m.get('glow', [0, 0, 0, 0])[3] for c in m.get('glow', [0, 0, 0, 0])[:3]]); im = bpy.data.images.new(A.name + '_e', W // 2, H // 2, alpha=False); go(im, 'EMIT', 4); im.filepath_raw = OUT + A.name + '_e.png'; im.file_format = 'PNG'; im.save()
    for m in allm: t = m.node_tree; out = next(q for q in t.nodes if q.type == 'OUTPUT_MATERIAL'); t.links.new(keep[m], out.inputs[0])
    json.dump([list(A.pos[i][:4]) for i in A.pos], open(OUT + A.name + '_r.json', 'w')); bpy.data.objects.remove(ho); lo.data.materials.clear(); return lo

def export(objs, name):
    """plain geometry; pictures travel separately"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=OUT + name + '.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_apply=True, export_animations=False, export_normals=True, export_texcoords=True, export_attributes=False)
