# Helpers shared by ev.py and old90.py (Blender Python, no user interface needed).
import bpy, bmesh, math, numpy as np
np.seterr(all='ignore')
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
D = bpy.data
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r=.5, m=0, a=1):
    k = D.materials.get(n) or D.materials.new(n); k.use_nodes = True; b = k.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; b.inputs['Alpha'].default_value = a
    if a < 1: k.surface_render_method = 'BLENDED'
    return k
def link(o): bpy.context.scene.collection.objects.link(o); return o
def co(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def nrm(o): return np.array([v.normal[:] for v in o.data.vertices])
def setco(o, c): o.data.vertices.foreach_set('co', np.asarray(c, float).ravel()); o.data.update()
def setmat(o, n): o.data.materials.clear(); o.data.materials.append(D.materials[n]); return o
def active(*os): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os]; bpy.context.view_layer.objects.active = os[0]
def join(os, name):
    if len(os) > 1: active(*os); bpy.ops.object.join()
    os[0].name = name; return os[0]
def flatten_import(T, key=lambda o: o.data.materials[0].name):
    ms = [o for o in D.objects if o.type == 'MESH']; W = {o: o.matrix_world.copy() for o in ms}; G = {}
    for o in ms:
        o.parent = None; o.data = o.data.copy(); o.data.transform(T @ W[o]); o.matrix_world = Matrix(); G.setdefault(key(o), []).append(o)
        if (T @ W[o]).determinant() < 0: o.data.flip_normals()
    for o in list(D.objects):
        if o.type != 'MESH': D.objects.remove(o)
    return {n: join(v, n) for n, v in G.items()}
def drop(P, *n):
    for k in n:
        if k in P: D.objects.remove(P.pop(k))
def edit(o, fn): bm = bmesh.new(); bm.from_mesh(o.data); fn(bm); bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def weld(o, d=1e-5):
    active(o)
    if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    return edit(o, lambda bm: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d))
def orient(o, cen=(0, 0, .7), sq=(1, 2.2, .7)):  # turn every loose shell so that it faces away from the middle of the car
    def f(bm):
        seen = set(); C = Vector(cen)
        for a in bm.faces:
            if a in seen: continue
            st = [a]; seen.add(a); sh = []; t = 0
            while st:
                q = st.pop(); sh.append(q); d = q.calc_center_median() - C; t += q.calc_area() * q.normal.dot(Vector((d.x / sq[0], d.y / sq[1], d.z / sq[2])))
                for e in q.edges:
                    for r in e.link_faces:
                        if r not in seen: seen.add(r); st.append(r)
            if t < 0: bmesh.ops.reverse_faces(bm, faces=sh)
    return edit(o, f)
def cut(o, fn): return edit(o, lambda bm: bmesh.ops.delete(bm, geom=[f for f in bm.faces if fn(f.calc_center_median())], context='FACES'))  # delete faces by position
def flipn(o): return edit(o, lambda bm: bmesh.ops.reverse_faces(bm, faces=bm.faces))
def smooth(o, deg=40): active(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg)); return o
def decimate(o, r): active(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r; bpy.ops.object.modifier_apply(modifier='d'); return o
def bvh(os):
    V, F = [], []
    for o in os: n = len(V); V += [v.co[:] for v in o.data.vertices]; F += [tuple(i + n for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F)
def grid(f, nu, nv, flip=False):
    V = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; F = []
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; q = (a, a + 1, a + nu + 2, a + nu + 1); F.append(q[::-1] if flip else q)
    return V, F
def obj(name, V, F, m, deg=50, out=None):
    me = D.meshes.new(name); me.from_pydata(V, [], F); me.update(); o = link(D.objects.new(name, me)); setmat(o, m if m in D.materials else name)
    edit(o, lambda bm: bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)); smooth(o, deg); return o
def box(n, s, p, m, bv=0, seg=2, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.name = n; o.data.transform(Matrix.Diagonal((*s, 1)))
    if bv: q = o.modifiers.new('b', 'BEVEL'); q.width = bv; q.segments = seg; bpy.ops.object.modifier_apply(modifier='b')
    o.data.transform(Matrix.Translation(p) @ (Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'))); setmat(o, m); return smooth(o, 40)
def ring(n, R, r, p, rot, m, a=28, b=6):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=a, minor_segments=b); o = bpy.context.object; o.name = n; o.data.transform(Matrix.Translation(p) @ Matrix.Rotation(rot[0], 4, 'X')); setmat(o, m); return smooth(o, 60)
def seat(x, y, z, m):
    box('seat', (.50, .50, .16), (x, y, z + .1), m, .05); box('back', (.48, .13, .60), (x, y - .30, z + .42), m, .05, rot=(-.2 * -1, 0, 0)); box('rest', (.26, .10, .18), (x, y - .40, z + .82), m, .04, rot=(.15, 0, 0))
def lathe(pts, n, name, m, deg=35, closed=False):  # pts: (axial, radius), around x
    V, F = [], []; k = len(pts)
    for i in range(n): a = 2 * math.pi * i / n; V += [(x, r * math.cos(a), r * math.sin(a)) for x, r in pts]
    for i in range(n):
        for j in range(k if closed else k - 1): a, b = i * k + j, i * k + (j + 1) % k; c, d = ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j; F.append((a, b, c, d))
    return obj(name, V, F, m, deg)
def place(o, x, y, z, s): o.data.transform(Matrix.Translation((x, y, z)) @ Matrix.Diagonal((s, 1, 1, 1))); (flipn(o) if s < 0 else None); return o
def tyre(x, y, R, w, rim, s, grooves=3, n=64, name='tyre'):  # outside of the car is +x in local space
    h = w / 2; sw = R - rim; p = [(-h + .025, rim - .004), (-h + .004, rim + sw * .18), (-h - .004, rim + sw * .5), (-h + .004, R - .03), (-h + .018, R - .009)]
    tr = w - .044; gs = [(-tr / 2 + tr * (i + 1) / (grooves + 1)) for i in range(grooves)]; p.append((-h + .032, R - .002))
    for g in gs: p += [(g - .0055, R), (g - .0045, R - .007), (g + .0045, R - .007), (g + .0055, R)]
    p += [(h - .032, R - .002), (h - .018, R - .009), (h - .004, R - .03), (h + .002, R - .045), (h + .0045, rim + sw * .55), (h + .001, rim + sw * .30), (h - .003, rim + sw * .16), (h - .012, rim + .003), (h - .025, rim - .004)]
    return place(flipn(lathe(p, n, name, 'tyre', 32)), x, y, R, s)
def blades(nb, r0, r1, a0, a1, sweep, xf, xb, m, name='rim', bevel=.003, seg=5):  # swept spokes: half angles a0 (hub) and a1 (rim)
    V, F = [], []
    for b in range(nb):
        t = 2 * math.pi * b / nb; o = len(V)
        for i in range(seg + 1):
            u = i / seg; r = r0 + (r1 - r0) * u; c = t + sweep * u ** 1.6; ha = (a0 * (1 - u) + a1 * u); 
            for q, x in ((-1, xb(r)), (-1, xf(r)), (1, xf(r)), (1, xb(r))): V.append((x, r * math.cos(c + q * ha), r * math.sin(c + q * ha)))
        for i in range(seg):
            a = o + i * 4
            for j in range(3): F.append((a + j, a + j + 1, a + j + 5, a + j + 4))
        F.append((o + 3, o + 2, o + 1, o)); e = o + seg * 4; F.append((e, e + 1, e + 2, e + 3))
    ob = obj(name, V, F, m, 30); edit(ob, lambda bm: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)); active(ob); q = ob.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 1; q.angle_limit = .6; bpy.ops.object.modifier_apply(modifier='b'); return smooth(ob, 30)
def disc_brake(x, y, z, r, s, inset=.05):
    place(lathe([(0, .05), (0, r - .001), (-.004, r), (-.022, r), (-.026, r - .001)], 40, 'disc', 'disc'), x - s * inset, y, z, s); o = box('caliper', (.06, .10, .19), (0, 0, 0), 'rimdark', .02); o.data.transform(Matrix.Translation((x - s * (inset + .005), y - .8 * r, z + .2 * r))); return o
def aero_wheel(x, y, R, w, s):
    rim = .262; h = w / 2; tyre(x, y, R, w, rim, s, 4, 72)
    place(lathe([(h - .012, rim - .002), (h - .006, rim + .004), (h - .001, rim + .001), (h - .003, rim - .008), (h - .012, rim - .013), (h - .05, rim - .022), (-h + .02, rim - .03)], 72, 'rim', 'rim', 30), x, y, R, s)
    dish = lambda r: h - .020 - .030 * (1 - (r / rim)) ** 1.5; place(blades(10, .045, rim - .010, .20, .080, .26, dish, lambda r: dish(r) - .022, 'rim', bevel=.0025), x, y, R, s)
    place(blades(10, .075, rim - .012, .20, .19, .26, lambda r: dish(r) - .014, lambda r: dish(r) - .020, 'rimdark', bevel=.001), x, y, R, s)
    place(lathe([(dish(0) + .010, .0005), (dish(0) + .010, .026), (dish(0) + .006, .031), (dish(0) - .004, .034), (dish(.07) - .004, .075), (dish(.07) - .03, .078)], 30, 'hub', 'rimdark', 30), x, y, R, s); disc_brake(x, y, R, .19, s, .03)

# --- finishing: UV and ambient occlusion for the paint, one mesh per material, glTF export
def soften(path, floor=.42, k=7):  # drop thin contact lines (they show as teeth at this resolution), keep the broad shading
    img = D.images.load(path); w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., 0]
    sh = lambda q, d, ax: np.roll(q, d, ax); r = k // 2; m = a
    for ax in (0, 1): m = np.max([sh(m, d, ax) for d in range(-r, r + 1)], 0)
    for ax in (0, 1): m = np.min([sh(m, d, ax) for d in range(-r + 1, r)], 0)
    for ax in (0, 1): m = np.mean([sh(m, d, ax) for d in range(-2, 3)], 0)
    m = floor + (1 - floor) * m; o = np.repeat(m[..., None], 4, 2); o[..., 3] = 1; img.pixels.foreach_set(o.astype(np.float32).ravel()); img.filepath_raw = path; img.file_format = 'PNG'; img.save()
def bake(ob, size, kind='AO', samples=64, margin=24, name='ao'):
    img = D.images.new(name, size, size, alpha=False, float_buffer=False); img.colorspace_settings.name = 'Non-Color'; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.render.bake.margin = margin
    if not sc.world: sc.world = D.worlds.new('w')
    sc.world.light_settings.distance = 1.2
    for m in ob.data.materials: nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'bake'; nt.nodes.active = n
    active(ob); bpy.ops.object.bake(type=kind)
    return img
def unwrap(ob, ang=66, margin=.004):
    me = ob.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap'); active(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang), island_margin=margin, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
def by_material(skip=('tail', 'head')):
    for o in list(D.objects):
        if o.type == 'MESH' and len({p.material_index for p in o.data.polygons}) > 1: active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in D.objects:
        if o.type == 'MESH' and o.data.polygons: n = o.data.materials[o.data.polygons[0].material_index].name; setmat(o, n)
    G = {}
    for o in list(D.objects):
        if o.type == 'MESH' and o.name not in skip: G.setdefault(o.data.materials[0].name, []).append(o)
    return {n: join(v, n) for n, v in G.items()}
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_yup=True, export_apply=False, export_image_format='NONE' if False else 'AUTO')
def finish(out, name, body_budget=None, ao=1024):
    G = by_material(); pa = G['paint']; keep = ('paint',)
    for n, o in G.items():
        if n not in keep:
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    unwrap(pa); bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, 0)); gp = bpy.context.object; mat('ground', (.2, .2, .2)); setmat(gp, 'ground'); hide = [G[n] for n in ('glass',) if n in G]
    for h in hide: h.hide_render = True
    img = bake(pa, ao); img.filepath_raw = f'{out}/{name}_ao.png'; img.file_format = 'PNG'; img.save(); soften(img.filepath_raw); D.objects.remove(gp)
    for m in pa.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['bake'])
    export(f'{out}/{name}.glb'); bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}.blend')
    for o in D.objects:
        if o.type == 'MESH': print('OUT', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
