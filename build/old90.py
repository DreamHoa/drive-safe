# Worn early-1990s four-door saloon for site/models/old90.glb.
# Base: "Japanese sedan '86 - Low poly model" by Daniel Zhabotinsky (CC BY 4.0), https://sketchfab.com/3d-models/japanese-sedan-86-low-poly-model-5c17c582ef9549798f694b660feea42a
# Usage: python -I old90.py <base.glb> <work dir>   -> <work>/old90_raw.glb + textures, then newcars.mjs
import bpy, sys, os, math, bmesh, numpy as np
SRC, OUT = sys.argv[-2:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from carlib import *
reset(); bpy.ops.import_scene.gltf(filepath=SRC); k = 4.42 / 169.9; kz = k * 1.05
T = Matrix.Translation((0, -.08, 1.392)) @ Matrix.Diagonal((k * 1.01, k, kz, 1)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')
P = flatten_import(T, key=lambda o: o.name); P = {n.split('_UCB')[0].split('_Bodycolor')[0].split('_GEN')[0].split('_krm')[0].split('_RIM')[0].split('_Num')[0] + ('*' if 'Bodycolor' in n else ''): o for n, o in P.items()}
for n in list(P):
    if any(q in n for q in ('badge', 'Engine', 'Wheel_', 'Numberplate', 'Suspension', 'Steering')): drop(P, n)
mat('paint', (.5, .1, .08), .5, .1); mat('glass', (.03, .035, .035), .06, 0, .86); mat('seat', (.055, .05, .045), .9); mat('plastic', (.045, .045, .046), .68); mat('rubber', (.018, .018, .018), .85); mat('steel', (.42, .43, .44), .45, .8); mat('tyre', (.022, .022, .022), .9); mat('hubcap', (.55, .56, .57), .36, .55); mat('rimdark', (.05, .05, .052), .6); mat('disc', (.2, .15, .12), .7, .5); mat('rust', (.16, .09, .06), .8, .2); mat('gloss', (.02, .02, .02), .3)
for n, o in P.items():
    m = o.data.materials[0].name
    if n.startswith('Bumper'): setmat(o, 'plastic')
    elif 'Bodycolor' in m: setmat(o, 'paint')
    elif 'INTERIOR' in m: setmat(o, 'seat')
    elif 'GLASS' in m: setmat(o, 'glass')
setmat(P['Roof_window'], 'paint'); c = co(P['Roof_window']); c[:, 2] += .004; setco(P['Roof_window'], c)
ex = P['Exhausts']; cut(ex, lambda q: q.x < 0 or q.z < .16 and False); setmat(ex, 'rust')
# upright cabin: the part above the waistline grows a little
for o in P.values(): c = co(o); w = np.clip((c[:, 2] - .93) / .45, 0, 1); c[:, 2] += .022 * w; setco(o, c)

# the number plate holder sat to one side of the bumper: gone, the game hangs its own plate in the middle
def shells(bm):
    bm.verts.ensure_lookup_table(); seen = set(); dead = []
    for v in bm.verts:
        if v in seen: continue
        st, g = [v], []
        while st:
            a = st.pop()
            if a not in seen: seen.add(a); g.append(a); st += [e.other_vert(a) for e in a.link_edges]
        if all(-.53 < a.co.x < -.19 and a.co.y > 2.17 and .35 < a.co.z < .54 for a in g): dead += g
    print('DBG plate holder', len(dead)); bmesh.ops.delete(bm, geom=dead, context='VERTS')
edit(P['Bumper_Front_Inner'], shells); box('duct', (1.0, .02, .16), (0, 1.99, .37), 'rimdark')
gb = bvh([P['bottom']]); hit = lambda x, z: gb.ray_cast(Vector((x, 3, z)), Vector((0, -1, 0)))[0]
print('DBG grille', [(x, z, round(hit(x, z).y, 3)) for x in (0, .2, .35, .4, .45) for z in (.60, .66, .72) if hit(x, z)])
for i in range(7): z = .605 + i * .0185; y0 = hit(0, z).y; w = .385 + .03 * i / 6; box('slat', (2 * w, .016, .0065), (0, y0 + .006, z), 'plastic', .0015, 1)
for x in (-.2, 0, .2): box('slatv', (.006, .010, .125), (x, hit(x, .66).y + .004, .66), 'plastic')
# --- period details
WY = (1.459, -1.056); R = .291  # axles, tyre radius
for s in (-1, 1): box('flap', (.19, .012, .20), (s * .70, WY[1] - .36, .235), 'rubber', .004, 1, rot=(.10, 0, 0))
o = lathe([(0, .0035), (.62, .0022), (.62, .0001)], 6, 'aerial', 'steel'); o.data.transform(Matrix.Translation((-.735, .98, .93)) @ Matrix.Rotation(-.42, 4, 'X') @ Matrix.Rotation(-math.pi / 2, 4, 'Y'))
def steel_wheel(x, y, s):  # pressed-steel wheel behind a plastic trim ring with ten slots
    rim, w = .178, .175; h = w / 2; os = [tyre(x, y, R, w, rim, s, 3, 56)]; q = lambda pts, n, nm, m, d=30: place(lathe(pts, n, nm, m, d), x, y, R, s)
    os.append(q([(h - .012, rim - .002), (h - .004, rim + .004), (h + .001, rim + .002), (h - .001, rim - .007), (h - .016, rim - .012), (h - .05, rim - .02), (-h + .02, rim - .022)], 56, 'rim', 'steel'))
    os.append(q([(h - .034, .1565), (h - .030, .13), (h - .028, .06), (h - .03, 0.001)], 40, 'dish', 'rimdark')); orient(os[-1], (x - s * .3, y, R), (1, 9, 9))
    f = lambda r: h + .001 - .016 * (r / .17) ** 3 - .010 * math.exp(-((r - .075) / .028) ** 2)
    os.append(q([(h - .012, rim - .003), (h - .003, rim - .008), (h - .001, rim - .014), (f(.156), .156), (f(.150), .150), (f(.150) - .018, .149)], 56, 'cap', 'hubcap')); orient(os[-1], (x - s * .3, y, R), (1, 9, 9))
    os.append(q([(f(.108) - .018, .109), (f(.107), .107), (f(.09), .09), (f(.075), .075), (f(.06), .06), (f(.045) + .003, .045), (f(.03) + .007, .03), (f(0) + .008, .0008)], 40, 'cap2', 'hubcap')); orient(os[-1], (x - s * .3, y, R), (1, 9, 9))
    b = blades(10, .100, .158, .185, .175, 0, f, lambda r: f(r) - .018, 'hubcap', bevel=.002, seg=3); os.append(place(b, x, y, R, s)); return os
wheel = join(steel_wheel(.722, WY[0], 1), 'wheel0')

# --- lamps: own meshes that light up at runtime
mat('tail', (.4, .01, .01), .15); mat('head', (1, 1, 1), .1)
def lampmesh(src, name, fn, off=.004):
    o = src.copy(); o.data = src.data.copy(); link(o)
    for x in (-.69, -.50, .50, .69): edit(o, lambda bm: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0)))
    cut(o, lambda q: not fn(q)); setmat(o, name); c = co(o); n = nrm(o); setco(o, c + n * off); return o
tail = join([lampmesh(P['Brakelights_glass'], 'tail', lambda q: True), lampmesh(P['Turnsignals_Rear_glass'], 'tail', lambda q: abs(q.x) > .50 and abs(q.x) < .69)], 'tail')
head = lampmesh(P['Headlights_glass'], 'head', lambda q: True); head.name = 'head'
for n in ('tail', 'head'): c = co(D.objects[n]); print('LAMP', n, c.min(0).round(3), c.max(0).round(3), abs(c[:, 0]).mean().round(3), c.mean(0).round(3))
drop(P, 'Healights', 'Taillights')

# --- textures: everything that is not paint, glass or cabin goes into one atlas
lens = [n for n in P if 'glass' in n.lower() and 'krml' in P[n].data.materials[0].name]
parts = [o for o in D.objects if o.type == 'MESH' and o.name not in ('tail', 'head') and o.data.materials[0].name not in ('paint', 'glass', 'seat')]
paint = join([o for o in D.objects if o.type == 'MESH' and o.data.materials[0].name == 'paint' and o.name not in ('tail', 'head')], 'paint')
def setup(o):
    if not o.data.uv_layers: o.data.uv_layers.new(name='src')
    while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[1])
    o.data.uv_layers[0].name = 'src'
for o in parts: setup(o); o['k'] = 1.0
KS = {'bottom': .75, 'Fenders_Front_inner': .5, 'Exhausts': .5, 'wheel0': 1.5, 'flap': .7}
def islands(os, res):
    for o in os: o.data.uv_layers.new(name='atlas'); o.data.uv_layers['atlas'].active = True; active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    active(*os); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in os:
        u = o.data.uv_layers['atlas'].data; f = next((v for q, v in KS.items() if o.name.startswith(q)), 1.0); low = [p for p in o.data.polygons if p.normal.z < -.75 and p.center.z < .45]; lo = {l for p in low for l in p.loop_indices}
        if any(q in o.name for q in ('glass', 'Glass', 'Bumper_Front_Inner', 'Grill')): f = 1.6
        a = np.empty(len(u) * 2, np.float32); u.foreach_get('uv', a); a *= f; a = a.reshape(-1, 2)
        u.foreach_set('uv', a.ravel())
    active(*os); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.003, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
islands(parts, 1024); atlas = join(parts, 'parts')
setup(paint); islands([paint], 2048)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.world = sc.world or D.worlds.new('w'); sc.world.light_settings.distance = .6
others = [o for o in D.objects if o.type == 'MESH' and o.name in ('tail', 'head')]
for o in others: o.hide_render = True
bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, 0)); gp = bpy.context.object; setmat(gp, 'plastic')
st = [o for o in D.objects if o.type == 'MESH' and o.data.materials[0].name == 'seat']; [decimate(o, .45) for o in st]
def shoot(ob, size, what, samples=1):  # bakes a shader input, or AO / POSITION / NORMAL, and returns it as an array
    img = D.images.new('bk', size, size, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; undo = []
    ob.data.uv_layers['src'].active_render = True; ob.data.uv_layers['atlas'].active = True
    for m in {q for q in ob.data.materials if q}:
        nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n; undo.append((nt, n))
        if what in ('Base Color', 'Roughness', 'Metallic'):
            b = nt.nodes['Principled BSDF'] if 'Principled BSDF' in nt.nodes else next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); e = nt.nodes.new('ShaderNodeEmission'); s = b.inputs[what]; o = next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'); old = o.inputs[0].links[0].from_socket
            if s.links: nt.links.new(s.links[0].from_socket, e.inputs[0])
            else: v = s.default_value; e.inputs[0].default_value = tuple(v) if what == 'Base Color' else (v, v, v, 1)
            nt.links.new(e.outputs[0], o.inputs[0]); undo += [(nt, e), (nt, (old, o.inputs[0]))]
    sc.cycles.samples = samples; sc.render.bake.margin = 0 if what == 'POSITION' else 16; sc.render.bake.use_clear = True; active(ob); kw = dict(normal_space='OBJECT') if what == 'NORMAL' else {}
    bpy.ops.object.bake(type=what if what in ('AO', 'POSITION', 'NORMAL') else 'EMIT', margin=0 if what == 'POSITION' else 16, **kw)
    a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a)
    for nt, n in undo[::-1]: (nt.links.new(*n) if isinstance(n, tuple) else nt.nodes.remove(n))
    D.images.remove(img); return a.reshape(size, size, 4)[..., :3]
def spread(a, mask, n=24):  # grow data into the empty texels between islands
    a = a.copy(); m = mask.copy()
    for _ in range(n):
        s = np.zeros_like(a); c = np.zeros(m.shape, np.float32)
        for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): q = np.roll(m, d, ax); s += np.roll(a, d, ax) * q[..., None]; c += q
        g = ~m & (c > 0); a[g] = s[g] / c[g][:, None]; m |= g
    return a
def noise(p, f, seed=0, octv=4, st=(1, 1, 1)):  # value noise in space, 0..1
    out = np.zeros(p.shape[:-1], np.float32); amp = 1; tot = 0; p = p * np.array(st) * f + seed * 17.13
    for o in range(octv):
        i = np.floor(p).astype(np.int64); t = (p - i).astype(np.float32); t = t * t * (3 - 2 * t); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    h = (i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 2147483647 + seed * 1013; h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff; h = ((h ^ (h >> 16)) & 0xffff).astype(np.float32) / 65535
                    v = v + h * (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
        out += amp * v; tot += amp; amp *= .5; p = p * 2.03 + 5.7
    return out / tot
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def wear(p, n, ao, plastic=False):  # layers of age, returned as colour + coverage (linear light)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; C = np.zeros(p.shape, np.float32); A = np.zeros(x.shape, np.float32)
    def over(col, a):
        nonlocal C, A
        a = np.clip(a, 0, 1).astype(np.float32); C = np.array(col, np.float32) * a[..., None] + C * (1 - a[..., None]); A = a + A * (1 - a)
    big, mid, fine = noise(p, 1.7, 1), noise(p, 9, 2), noise(p, 60, 3, 3); streak = noise(p, 26, 4, 3, (1, 1, .06)); up = ss(.55, .95, n[..., 2])
    if not plastic: over((.50, .49, .47), up * (.05 + .30 * ss(.42, .72, big) * (.6 + .4 * mid)))  # chalky, sun-bleached paint on top
    over((.30, .27, .22), (.07 + .10 * ss(.35, .7, mid)) * (.55 + .45 * up))  # thin film of dust
    over((.045, .038, .03), .17 * ss(.52, .85, streak) * ss(.3, .8, 1 - abs(n[..., 2])) * ss(.45, .62, big + .12))  # rain streaks
    over((.05, .04, .032), .75 * ss(.86, .25, ao) * (.6 + .4 * mid))  # grime in gaps
    tail = ss(-1.95, -2.12, y) * ss(.3, .8, -n[..., 1]); over((.085, .075, .062), tail * (.10 + .34 * ss(1.0, .35, z)) * (.55 + .45 * mid + .3 * (fine - .5)))  # road film on the back
    spray = 0; whl = (np.min([np.hypot(y - wy, z - R) for wy in WY], 0) < R + .004) * (abs(x) > .60) * (abs(x) < .84) * plastic
    for wy in WY: d = np.hypot(y - (wy - .42), (z - .30) * .9); spray = np.maximum(spray, ss(.50, .06, d) * (y < wy))
    low = np.maximum(ss(.62, .20, z + .10 * (mid - .5)), spray * .9); over((.17, .145, .115), low * (.30 + .42 * ss(.35, .65, mid) + .25 * (fine - .5)) * (1 - .62 * whl))  # dried mud from the road
    if not plastic:
        r = np.min([np.hypot(y - wy, z - R - .015) for wy in WY], 0); arch = ss(.385, .335, r) * (abs(x) > .6); sill = ss(.29, .21, z) * (abs(x) > .6); lid = ss(.05, .0, abs(z - .935)) * (y < -2.0) * .5; seam = ss(.55, .2, ao) * (z < .75)
        q = noise(p, 14, 7) * .7 + noise(p, 55, 8, 3) * .3; e = np.maximum.reduce([arch, sill, lid * .8, seam * .55]); q = q * .75 + .25 * noise(p, 150, 11, 2); t = e * .42 + q - .925 + .10 * (big - .5); rust = ss(.0, .06, t); halo = ss(-.08, .04, t) * (e > .05)
        over((.20, .095, .045), halo * .35); over((.095, .036, .016), rust * .95); over((.21, .085, .03), rust * ss(.45, .75, fine) * .7)
        chips = (noise(p, 95, 9, 2) > .83) & (y > 1.75) & (z > .5); over((.10, .07, .05), chips * .8)
    else: over((.17, .17, .168), .35 * ss(.45, .75, big) * (.5 + up))  # plastic gone grey
    return C / np.maximum(A, 1e-4)[..., None], A
def save(a, name, srgb=True):  # a: linear RGB or RGBA in 0..1, bottom row first as Blender keeps it
    q = a.copy(); q[..., :3] = np.where(q[..., :3] <= .0031308, q[..., :3] * 12.92, 1.055 * np.maximum(q[..., :3], 1e-6) ** (1 / 2.4) - .055) if srgb else q[..., :3]
    if q.shape[-1] == 3: q = np.dstack([q, np.ones(q.shape[:2], np.float32)])
    i = D.images.new('out', q.shape[1], q.shape[0], alpha=True); i.colorspace_settings.name = 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(np.clip(q, 0, 1).astype(np.float32).ravel()); i.filepath_raw = f'{OUT}/{name}.png'; i.file_format = 'PNG'; i.save(); D.images.remove(i)
G = D.objects['glass'] if 'glass' in D.objects else None
gl = [o for o in D.objects if o.type == 'MESH' and o.data.materials[0].name == 'glass']
for o in gl: o.hide_render = True
def layers(ob, size):
    p = shoot(ob, size, 'POSITION'); m = np.abs(p).sum(-1) > 1e-6; p = spread(p, m); n = spread(shoot(ob, size, 'NORMAL') * 2 - 1, m); ao = shoot(ob, size, 'AO', 32)[..., 0]; return p, n, ao
SP = 1536; p, n, ao = layers(paint, SP); print('RANGE', p.reshape(-1, 3).min(0), p.reshape(-1, 3).max(0), n.reshape(-1, 3).min(0), float(ao.mean())); C, A = wear(p, n, ao); save(np.dstack([C, A]), 'old90_dirt'); save(np.repeat((.45 + .55 * ao)[..., None], 3, 2), 'old90_ao', False)
SA = 1024; p, n, ao = layers(atlas, SA); base = shoot(atlas, SA, 'Base Color'); ro = shoot(atlas, SA, 'Roughness')[..., 0]; me = shoot(atlas, SA, 'Metallic')[..., 0]
C, A = wear(p, n, ao, True); red = ss(.02, .10, base[..., 0] - 1.6 * base[..., 1]); A = A * (1 - .72 * red); base = np.where(red[..., None] > .3, base * 1.7, base); hl = ((p[..., 1] > 2.0) & (abs(p[..., 2] - .658) < .075) & (abs(abs(p[..., 0]) - .60) < .12) & (red < .3))[..., None]; base = np.where(hl, np.minimum(base * 2.6 + .05, .85), base); hub = ((np.hypot(p[..., 1] - WY[0], p[..., 2] - R) < .18) & (p[..., 0] > .7) & (base[..., 0] > .3))[..., None]; base = np.where(hub, base * 1.25, base); A = A * (1 - .5 * hl[..., 0]) * (1 - .35 * hub[..., 0]); col = base * (.55 + .45 * ao)[..., None] * (1 - A[..., None]) + C * A[..., None]; ro2 = np.clip(ro * (1 - A) + .92 * A, .08, 1); save(col, 'old90_parts'); save(np.dstack([np.ones_like(ro), ro2, me * (1 - A)]), 'old90_mr', False)
D.objects.remove(gp)
# --- the other three wheels share the first one's texture space
w = atlas.copy(); w.data = atlas.data.copy(); link(w); cut(w, lambda q: not (math.hypot(q.y - WY[0], q.z - R) < R + .003 and q.x > .61 and q.x < .84)); 
sel = lambda q: True
import itertools
for s, y in ((-1, WY[0]), (1, WY[1]), (-1, WY[1])):
    o = w.copy(); o.data = w.data.copy(); link(o); o.data.transform(Matrix.Translation((0, y - WY[0], 0)) @ Matrix.Diagonal((s, 1, 1, 1))); (flipn(o) if s < 0 else None); o.name = 'w'
D.objects.remove(w)
for o in D.objects:
    if o.type == 'MESH' and (o.data.materials[0] if o.data.materials else None) and o.name not in ('tail', 'head', 'paint') and o.data.materials[0].name not in ('glass', 'seat'): mat('parts', (1, 1, 1), 1, 1); o.data.materials.clear(); o.data.materials.append(D.materials['parts']); [setattr(q, 'material_index', 0) for q in o.data.polygons]
for o in D.objects:
    if o.type == 'MESH':
        if 'src' in o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers['src'])
        if o.data.materials[0].name in ('glass', 'seat', 'tail', 'head'):
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
by_material(); export(f'{OUT}/old90_raw.glb'); bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/old90_raw.blend')
for o in D.objects:
    if o.type == 'MESH': c = co(o); print('OUT', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), c.min(0).round(2), c.max(0).round(2))
