# Tools shared by the car scripts (evgt.py, suv17.py ...). Run with Blender's Python (pip package bpy).
# A part is a dict of plain arrays in GAME axes: x right, y up, z backwards (forward -z), metres.
#   P vertices, N normals, T triangles, mat material name, name object name
import bpy, bmesh, sys, json, struct, math, numpy as np
from mathutils import Matrix, Vector
D = bpy.data

def argv(): a = sys.argv; return a[a.index('--') + 1:] if '--' in a else a[1:]
def part(P, N, T, mat, name=''): return dict(P=np.asarray(P, np.float32).reshape(-1, 3), N=np.asarray(N, np.float32).reshape(-1, 3), T=np.asarray(T, np.int64).reshape(-1, 3), mat=mat, name=name)

def load(path):  # every mesh of a glTF file, split by material, with the shading normals of the file
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=path); out = []
    for o in [o for o in D.objects if o.type == 'MESH' and len(o.data.polygons)]:
        me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); nv = len(me.vertices); P = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        nl = len(me.loops); lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv); LN = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', LN); LN = LN.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); LN /= np.linalg.norm(LN, axis=1, keepdims=True) + 1e-12
        nt = len(me.loop_triangles); tl = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); mi = np.empty(nt, np.int32); me.loop_triangles.foreach_get('material_index', mi); tl = tl.reshape(-1, 3)
        if np.linalg.det(M[:3, :3]) < 0: tl = tl[:, ::-1]
        g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        for k in np.unique(mi):
            l = tl[mi == k].ravel(); out.append(weld(part(g(P[lv[l]]), g(LN[l]), np.arange(len(l)), me.materials[k].name if len(me.materials) else 'none', o.name)))
    return out

def weld(p, tol=1e-5, ntol=60):
    s = max(1e-9, float(np.ptp(p['P'], 0).max())); k = np.concatenate([np.round(p['P'] / (s * tol)).astype(np.int64), np.round(p['N'] * ntol).astype(np.int64)], 1); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[p['T']]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    q = dict(p); q['P'] = p['P'][i]; q['N'] = p['N'][i]; q['T'] = T; return q
def xform(p, M):  # 4x4
    M = np.asarray(M, float); q = dict(p); q['P'] = (p['P'] @ M[:3, :3].T + M[:3, 3]).astype(np.float32); n = p['N'] @ np.linalg.inv(M[:3, :3]); q['N'] = (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)).astype(np.float32)
    if np.linalg.det(M[:3, :3]) < 0: q['T'] = p['T'][:, ::-1]
    return q
T4 = lambda x, y, z: np.array(Matrix.Translation((x, y, z)))
S4 = lambda x, y=None, z=None: np.diag([x, x if y is None else y, x if z is None else z, 1.])
R4 = lambda a, ax: np.array(Matrix.Rotation(a, 4, ax))
def join(ps, mat=None, name=''):
    n = 0; T = []
    for p in ps: T.append(p['T'] + n); n += len(p['P'])
    return dict(P=np.concatenate([p['P'] for p in ps]), N=np.concatenate([p['N'] for p in ps]), T=np.concatenate(T), mat=mat or ps[0]['mat'], name=name or ps[0]['name'])
def sub(p, mask):  # keep some triangles
    T = p['T'][mask]; u, inv = np.unique(T, return_inverse=True); q = dict(p); q['P'] = p['P'][u]; q['N'] = p['N'][u]; q['T'] = inv.reshape(-1, 3); return q
def cen(p): return p['P'][p['T']].mean(1)
def fnorm(p): a = p['P'][p['T']]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def bb(p): return p['P'].min(0), p['P'].max(0)
def tri(ps): return sum(len(p['T']) for p in (ps if isinstance(ps, list) else [ps]))
def islands(p, tol=1e-4):  # label of the connected piece each triangle belongs to
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    s = float(np.ptp(p['P'], 0).max()); _, inv = np.unique(np.round(p['P'] / (s * tol)).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); t = inv[p['T']]; n = inv.max() + 1; e = np.concatenate([t[:, :2], t[:, 1:]]); return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1][t[:, 0]]
def tobm(p, tol=2e-6):  # position-welded Blender mesh, axes unchanged
    s = float(np.ptp(p['P'], 0).max()); _, i, inv = np.unique(np.round(p['P'] / (s * tol)).astype(np.int64), axis=0, return_index=True, return_inverse=True); T = inv.ravel()[p['T']]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; me = D.meshes.new('t'); me.from_pydata(p['P'][i].tolist(), [], T.tolist()); me.update(); return me
def smooth(p, deg=35): return frommesh(tobm(p), p['mat'], p['name'], deg)  # fresh normals: hard over edges sharper than deg
def frommesh(me, mat, name='', deg=35):
    o = D.objects.new('t', me); bpy.context.scene.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(deg)); me.calc_loop_triangles()
    nv = len(me.vertices); P = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); nl = len(me.loops); lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv); N = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); nt = len(me.loop_triangles); tl = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', tl)
    q = weld(part(P[lv[tl]], N[tl], np.arange(nt * 3), mat, name)); D.objects.remove(o); D.meshes.remove(me); return q

# ---- making shapes (all in game axes)
def grid(f, nu, nv, mat, flip=False, deg=40, name=''):
    V = np.array([f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], np.float32); a = np.array([j * (nu + 1) + i for j in range(nv) for i in range(nu)]); T = np.concatenate([np.stack([a, a + 1, a + nu + 2], 1), np.stack([a, a + nu + 2, a + nu + 1], 1)]); T = T[:, ::-1] if flip else T; return smooth(part(V, V * 0, T, mat, name), deg)
def box(s, c, mat, bevel=0, seg=2, rot=None, name=''):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, affect='EDGES', profile=.5)
    me = D.meshes.new('b'); bm.to_mesh(me); bm.free(); q = frommesh(me, mat, name, 50); return xform(q, T4(*c) @ (rot if rot is not None else np.eye(4)))
def lathe(pts, n, mat, deg=32, name=''):  # pts: (axial x, radius), turned around the x axis; normals on the left of the drawing direction
    k = len(pts); a = 2 * np.pi * np.arange(n) / n; V = np.array([(x, r * math.cos(t), r * math.sin(t)) for t in a for x, r in pts]); T = []
    for i in range(n):
        for j in range(k - 1): p, q = i * k + j, ((i + 1) % n) * k + j; T += [(p, p + 1, q + 1), (p, q + 1, q)]
    return smooth(part(V, V * 0, T, mat, name), deg)
def ball(c, r, mat, seg=20, name=''):  # ellipsoid
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg * 2 // 3, radius=1); me = D.meshes.new('b'); bm.to_mesh(me); bm.free(); return xform(frommesh(me, mat, name, 180), T4(*c) @ S4(*r))
def tube(a, b, r, mat, n=12):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); q = Vector((1, 0, 0)).rotation_difference(Vector(d / L)).to_matrix().to_4x4(); return xform(lathe([(-r * .7, .001), (-r * .5, r * .7), (0, r), (L, r), (L + r * .5, r * .7), (L + r * .7, .001)], n, mat, 60), T4(*a) @ np.array(q))
def driver(x, y, z, lean=.33):  # rough figure behind the wheel, seen only through tinted glass. x, y, z: hip point
    M = T4(x, y, z) @ R4(lean, 'X'); at = lambda q: (M @ np.array([*q, 1]))[:3]; out = [xform(q, M) for q in (ball((0, .30, 0), (.205, .31, .12), 'driver'), ball((0, .49, .005), (.225, .10, .10), 'driver', 18), box((.11, .12, .11), (0, .62, -.01), 'skin', .04))]
    h = at((0, .77, -.07)); out += [ball(h, (.078, .118, .098), 'skin', 18), ball(h + [0, .03, .012], (.086, .112, .104), 'hair', 18)]
    for s in (-1, 1): a = at((s * .21, .48, 0)); e = np.array([a[0] + s * .05, y + .22, a[2] - .22]); b = np.array([x + s * .15, y + .32, a[2] - .47]); out += [tube(a, e, .05, 'driver'), tube(e, b, .038, 'driver')]
    return out
def rim_ring(a, R, r, mat, n=40, m=8): return smooth(part(*(lambda t, u: (np.stack([a * 0 + r * np.sin(u), (R + r * np.cos(u)) * np.cos(t), (R + r * np.cos(u)) * np.sin(t)], 1), np.zeros((n * m, 3)), [(q) for i in range(n) for j in range(m) for q in ((i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m), (i * m + j, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j))]))(np.repeat(np.arange(n) * 2 * np.pi / n, m), np.tile(np.arange(m) * 2 * np.pi / m, n)), mat), 60)
def brake(r=.165): return [lathe([(0, .055), (0, r), (.022, r), (.022, .055)], 48, 'disc', 25), lathe([(-.03, .001), (-.03, .062), (0, .066), (0, .085)], 32, 'steel')]  # on the wheel axle, outside = -x
def caliper(r=.165): return box((.075, .19, .075), (.012, .02, r * .82), 'caliper', .015)
def orient(p, c=(0, 0, 0)):  # make every connected piece face away from c
    n = fnorm(p); d = cen(p) - np.asarray(c); L = islands(p); a = p['P'][p['T']]; ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); T = p['T'].copy()
    for k in np.unique(L):
        m = L == k
        if ((n[m] * d[m]).sum(1) * ar[m]).sum() < 0: T[m] = T[m][:, ::-1]
    return smooth({**p, 'T': T}, 40)

# ---- baking: how much open sky each vertex sees (Cycles, kept per vertex), and the dark patch under the car
def tomesh(p, name='m'):
    me = D.meshes.new(name); g = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1).astype(np.float32); me.vertices.add(len(p['P'])); me.vertices.foreach_set('co', g(p['P']).ravel()); T = p['T']; me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.ravel().astype(np.int32)); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(g(p['N']).tolist()); o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def wipe(): [D.objects.remove(o) for o in list(D.objects)]
def cycles(samples):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
    if not sc.world: sc.world = D.worlds.new('w')
    return sc
def bake_ao(ps, samples=48, dist=.9, skip=('glass', 'cover')):  # adds p['A'] to every part; glass does not shade. All in one mesh: Blender rebuilds the scene for every object it bakes
    wipe(); act = [p for p in ps if not p['mat'].startswith(skip)]; q = join(act); n = len(q['P']); sc = cycles(samples if n < 4e5 else 20); sc.world.light_settings.distance = dist; m = D.materials.new('ao'); m.use_nodes = True
    o = tomesh(q, 'car'); o.data.materials.append(m); a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a
    bpy.ops.mesh.primitive_plane_add(size=14); bpy.context.object.data.materials.append(m); bpy.ops.object.select_all(action='DESELECT'); sc.render.bake.target = 'VERTEX_COLORS'; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    a = np.empty(n * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, 0]
    from scipy.spatial import cKDTree  # even the noise out over close neighbours that face the same way
    f = np.concatenate([q['P'], q['N'] * .03], 1); d, i = cKDTree(f).query(f, k=8, workers=3); w = np.exp(-(d / .012) ** 2); a = (a[i] * w).sum(1) / w.sum(1); k = 0
    for p in ps:
        if p['mat'].startswith(skip): p['A'] = np.ones(len(p['P']), np.float32)
        else: p['A'] = a[k:k + len(p['P'])].astype(np.float32); k += len(p['P'])
    wipe()
def bake_shadow(ps, w, l, path, samples=96, size=(128, 256)):  # darkness on the road under and around the car, as a picture for a (w+1.2) x (l+1.2) plate
    from scipy.ndimage import gaussian_filter; from PIL import Image
    wipe(); sc = cycles(samples); m = D.materials.new('sh'); m.use_nodes = True
    tomesh(join([p for p in ps if not p['mat'].startswith(('glass', 'cover', 'int', 'seat', 'driver', 'skin', 'hair'))]), 'car').data.materials.append(m)
    W, L = w + 1.2, l + 1.2; bpy.ops.mesh.primitive_plane_add(size=1); g = bpy.context.object; g.data.transform(Matrix.Diagonal((W, L, 1, 1))); pm = D.materials.new('pl'); pm.use_nodes = True; img = D.images.new('sh', *size, float_buffer=True); n = pm.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; pm.node_tree.nodes.active = n; g.data.materials.append(pm)
    sc.world.light_settings.distance = 1.6; sc.render.bake.target = 'IMAGE_TEXTURES'; bpy.ops.object.select_all(action='DESELECT'); g.select_set(True); bpy.context.view_layer.objects.active = g; bpy.ops.object.bake(type='AO')
    a = np.empty(size[0] * size[1] * 4, np.float32); img.pixels.foreach_get(a); a = gaussian_filter(1 - a.reshape(size[1], size[0], 4)[..., 0], 1.2); edge = lambda n, k: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / k, 0, 1)
    a = np.clip(a * 1.08 - .03, 0, .93) * np.minimum.outer(edge(size[1], 18), edge(size[0], 12)); Image.fromarray((a * 255).astype(np.uint8)[::-1]).save(path); wipe(); return W, L

# ---- raw file for carpack.mjs: one node per group and material, node name "<group>|<material>"
def write(path, groups):
    J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[{}]); B = bytearray(); mats = {}
    def acc(a, t, ct, mm=False):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes)); B.extend(a.tobytes()); d = dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a), type=t)
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        J['accessors'].append(d); return len(J['accessors']) - 1
    for grp, ps in groups.items():
        G = {}
        for p in ps: G.setdefault(p['mat'], []).append(p)
        for mn, l in G.items():
            q = join(l); A = np.concatenate([p.get('A', np.ones(len(p['P']), np.float32)) for p in l]).astype(np.float32)
            if mn not in mats: mats[mn] = len(J['materials']); J['materials'].append(dict(name=mn))
            at = dict(POSITION=acc(q['P'].astype(np.float32), 'VEC3', 5126, True), NORMAL=acc(q['N'].astype(np.float32), 'VEC3', 5126), _AO=acc(A, 'SCALAR', 5126))
            J['meshes'].append(dict(primitives=[dict(attributes=at, indices=acc(q['T'].astype(np.uint32).ravel(), 'SCALAR', 5125), material=mats[mn])])); J['scenes'][0]['nodes'].append(len(J['nodes'])); J['nodes'].append(dict(mesh=len(J['meshes']) - 1, name=f'{grp}|{mn}')); print(f'  {grp:6} {mn:12} {len(q["T"])}')
    while len(B) % 4: B.append(0)
    J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + bytes(B))

# ---- quick look while working (Cycles). LOOK: colour, metal, roughness, alpha
LOOK = dict(coverl=(.4, .01, .01, 0, .02, .75), coverr=(.25, .01, .015, 0, .02, .45), lampin=(.012, .01, .01, 0, .3, 1), redrefl=(.35, .01, .01, 0, .2, 1), silver=(.5, .5, .52, 1, .35, 1), paint=(.20, .25, .30, .5, .3, 1), glass=(.02, .02, .025, 0, .03, .35), glassd=(.01, .01, .012, 0, .03, .8), cover=(.9, .9, .9, 0, .02, .12), tyre=(.02, .02, .02, 0, .9, 1), rim=(.55, .56, .58, 1, .3, 1), rimdark=(.05, .05, .055, .6, .35, 1), trim=(.02, .02, .022, 0, .6, 1), gloss=(.008, .008, .009, 0, .08, 1), chrome=(.8, .8, .82, 1, .12, 1), tail=(.6, .02, .02, 0, .2, 1), head=(.8, .8, .8, .3, .2, 1), drl=(1, 1, 1, 0, .2, 1), ind=(.9, .4, .05, 0, .2, 1), brake=(.8, .03, .03, 0, .2, 1), seat=(.06, .055, .05, 0, .7, 1), driver=(.05, .07, .1, 0, .9, 1), skin=(.5, .33, .25, 0, .6, 1), hair=(.02, .02, .02, 0, .7, 1), caliper=(.2, .2, .2, .6, .4, 1), disc=(.4, .4, .42, 1, .35, 1), steel=(.25, .25, .26, 1, .5, 1), int=(.03, .03, .032, 0, .8, 1), refl=(.7, .7, .72, 1, .25, 1), under=(.015, .015, .015, 0, .95, 1))
def look(ps, out, cams, W=900, H=520, samples=16, ids=False):  # cams: "x,y,z,lens,tx,ty,tz|..." in game axes
    wipe(); sc = cycles(samples); sc.render.threads = 4; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 12; sc.render.resolution_x = W; sc.render.resolution_y = H; sc.view_settings.view_transform = 'AgX'; ms = {}
    for i, p in enumerate(ps):
        key = i if ids else p['mat']
        if key not in ms:
            m = D.materials.new(str(key)); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; ms[key] = m
            if ids: import colorsys; c = (*colorsys.hsv_to_rgb((i * .618) % 1, .8, .7), 0, .5, 1)
            else: n = p['mat']; c = LOOK.get(n) or LOOK.get(n.rstrip('0123456789')) or next((v for k, v in LOOK.items() if n.startswith(k)), (.8, 0, .8, 0, .5, 1))
            b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Metallic'].default_value = c[3]; b.inputs['Roughness'].default_value = c[4]; b.inputs['Alpha'].default_value = c[5]
            if p['mat'] == 'paint': b.inputs['Coat Weight'].default_value = 1
        o = tomesh(p, f'l{i}'); o.data.materials.append(ms[key])
    w = sc.world; w.use_nodes = True; nt = w.node_tree; [nt.nodes.remove(n) for n in list(nt.nodes)]; N = nt.nodes.new; L = nt.links.new; bg, ow, tc, sp, cr = N('ShaderNodeBackground'), N('ShaderNodeOutputWorld'), N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeValToRGB'); L(tc.outputs['Generated'], sp.inputs[0]); L(sp.outputs[2], cr.inputs[0]); L(cr.outputs[0], bg.inputs[0]); L(bg.outputs[0], ow.inputs[0]); e = cr.color_ramp.elements; e[0].position = 0; e[0].color = (.1, .11, .1, 1); e[1].position = .6; e[1].color = (.35, .6, 1.1, 1); x = e.new(.09); x.color = (.12, .13, .12, 1); x = e.new(.13); x.color = (.95, .97, 1, 1)
    bpy.ops.object.light_add(type='SUN', rotation=(.7, .3, .5)); bpy.context.object.data.energy = 2.5; bpy.ops.mesh.primitive_plane_add(size=80); gm = D.materials.new('g'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.09, .09, .09, 1); bpy.context.object.data.materials.append(gm)
    cd = D.cameras.new('c'); cam = D.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; G = lambda v: Vector((v[0], -v[2], v[1])); fs = []
    for i, c in enumerate(cams.split('|')): v = list(map(float, c.split(','))); cd.lens = v[3]; cam.location = G(v[:3]); cam.rotation_euler = (G(v[4:]) - G(v[:3])).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}_{i}.png'; bpy.ops.render.render(write_still=True); fs.append(f'{out}_{i}.png')
    from PIL import Image; im = [Image.open(f).convert('RGB') for f in fs]; n = 2 if len(im) > 1 else 1; S = Image.new('RGB', (W * n, H * ((len(im) + n - 1) // n))); [S.paste(q, (i % n * W, i // n * H)) for i, q in enumerate(im)]; S.save(out + '.jpg', quality=88); wipe()

# ---- lamps: strips laid on (or just under) an existing surface, found with rays along z. s = +1 tail, -1 nose
def bvh(ps):
    from mathutils.bvhtree import BVHTree; q = join(ps); return BVHTree.FromPolygons(q['P'].tolist(), q['T'].tolist())
def ribbon(tree, xs, y, h, off, mat, s=1, rows=1, name=''):  # y, h: functions of x (or numbers); off: metres inwards (minus = proud of the surface)
    f = lambda v, x: v(x) if callable(v) else v; pts = []; ok = []
    for x in xs:
        r = []
        for j in range(rows + 1):
            yy = f(y, x) + f(h, x) * (j / rows - .5); hit = tree.ray_cast(Vector((x, yy, s * 4)), Vector((0, 0, -s)))
            if hit[0] is None: r = None; break
            n = hit[1] * (1 if hit[1].z * s > 0 else -1); r.append(np.array(hit[0]) - np.array(n) * off)
        if r is not None: pts.append(r); ok.append(x)
    P = np.array(pts); n, m = P.shape[:2]; T = []
    for i in range(n - 1):
        if ok[i + 1] - ok[i] > 2.2 * abs(xs[1] - xs[0]): continue
        for j in range(m - 1): a = i * m + j; b = a + m; T += [(a, b, b + 1), (a, b + 1, a + 1)]
    q = part(P.reshape(-1, 3), np.zeros((n * m, 3)), T, mat, name)
    if (fnorm(q)[:, 2] * s).sum() < 0: q['T'] = q['T'][:, ::-1]
    return smooth(q, 60)
def both(p): return [p, xform(p, S4(-1, 1, 1))]
def inset(p, d, mat):  # copy pushed inwards along its normals
    q = dict(p); q['P'] = p['P'] - p['N'] * d; q['mat'] = mat; return q
def outer(p, c, ax=(1, .35, 1)): return sub(p, ((cen(p) - np.asarray(c)) * np.asarray(ax) * fnorm(p)).sum(1) > 0)  # only the skin facing away from c
def pn(p, k=3):  # curved PN triangles: rounds a coarse mesh off along its own shading normals, k x k small triangles for each
    P, N = p['P'][p['T']].astype(float), p['N'][p['T']].astype(float); w = lambda i, j: ((P[:, j] - P[:, i]) * N[:, i]).sum(1)[:, None]; b = lambda i, j: (2 * P[:, i] + P[:, j] - w(i, j) * N[:, i]) / 3
    b210, b120, b021, b012, b102, b201 = b(0, 1), b(1, 0), b(1, 2), b(2, 1), b(2, 0), b(0, 2); E = (b210 + b120 + b021 + b012 + b102 + b201) / 6; V = P.mean(1); c = E + (E - V) / 2
    n110, n011, n101 = [(lambda v: v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-9))(N[:, i] + N[:, j] - (2 * ((P[:, j] - P[:, i]) * (N[:, i] + N[:, j])).sum(1) / (((P[:, j] - P[:, i]) ** 2).sum(1) + 1e-12))[:, None] * (P[:, j] - P[:, i])) for i, j in ((0, 1), (1, 2), (2, 0))]
    ij = [(i, j) for i in range(k + 1) for j in range(k + 1 - i)]; ix = {q: n for n, q in enumerate(ij)}; Pp, Nn = [], []
    for i, j in ij:
        u, v = i / k, j / k; w_ = 1 - u - v  # u -> corner 1, v -> corner 2
        Pp.append(P[:, 0] * w_ ** 3 + P[:, 1] * u ** 3 + P[:, 2] * v ** 3 + 3 * (b210 * w_ * w_ * u + b120 * w_ * u * u + b201 * w_ * w_ * v + b021 * u * u * v + b102 * w_ * v * v + b012 * u * v * v) + 6 * c * u * v * w_); Nn.append(N[:, 0] * w_ * w_ + N[:, 1] * u * u + N[:, 2] * v * v + n110 * w_ * u + n011 * u * v + n101 * w_ * v)
    Pp, Nn = np.stack(Pp, 1), np.stack(Nn, 1); Nn /= np.linalg.norm(Nn, axis=2, keepdims=True) + 1e-9; m = len(ij); t = []
    for i in range(k):
        for j in range(k - i):
            t.append((ix[i, j], ix[i + 1, j], ix[i, j + 1]))
            if i + j < k - 1: t.append((ix[i + 1, j], ix[i + 1, j + 1], ix[i, j + 1]))
    T = (np.arange(len(P))[:, None, None] * m + np.array(t)[None]).reshape(-1, 3); return weld(part(Pp.reshape(-1, 3), Nn.reshape(-1, 3), T, p['mat'], p['name']), 2e-6, 100)
