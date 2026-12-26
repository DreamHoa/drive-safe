# Leaf pictures and simple plants: coconut palm, banana, bamboo, young rice.   python plants.py [leaves|geo]
from phlib import *
def leafmat(name, a, b): # colour runs from the base to the tip, with a paler rib
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); d = N.new('ShaderNodeBsdfDiffuse'); c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; L.new(c.outputs[0], d.inputs[0]); L.new(d.outputs[0], o.inputs[0]); return m
class Mesh:
    def __init__(s): s.v, s.f, s.c = [], [], []
    def quad(s, pts, col): n = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(n, n + len(pts)))); s.c += [(*col, 1)] * len(pts)
    def obj(s, name, m): me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.array(s.c, np.float32).ravel()); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def jit(c, k=.12): f = R.uniform(1 - k, 1 + k); return tuple(max(0, q * f * R.uniform(.95, 1.05)) for q in c)
def blade(M_, p, d, L, w, col, bend=0, n=4, z=0, tip=None): # tapered strip in the picture plane (x, z)
    q = Vector(p); d = Vector(d).normalized(); pts = []
    for i in range(n + 1): t = i / n; s = Vector((-d.z, 0, d.x)); W = w * (1 - t ** 2.2) * (.55 + .45 * min(1, t * 4)); pts.append((q + s * W / 2, q - s * W / 2)); q = q + d * L / n; d = (d + Vector((0, 0, -bend / n))).normalized()
    for i in range(n): c = col if tip is None else tuple(a * (1 - i / n) + b * i / n for a, b in zip(col, tip)); a, b = pts[i]; c2, d2 = pts[i + 1]; o = Vector((0, z, 0)); M_.quad((a + o, b + o, d2 + o, c2 + o), c)
def leaves():
    reset(); S = bpy.context.scene; S.render.film_transparent = True; m = leafmat('l', 0, 0)
    # atlas 1024 x 1024 px = 8 x 8 units. rows: 0-1.6 coconut frond, 1.6-3.2 banana leaf, 3.2-5.2 bamboo spray + rice, 5.2-8 broad leaf clump, dry frond
    q = Mesh(); g = (.058, .118, .026); y = .85 # coconut frond lying along x, 0..8: narrow leaflets with air between them
    for i in range(74):
        t = i / 73; x = .55 + t * 7.0; L = (.80 * math.sin(math.pi * min(1, .20 + t * .80)) ** .55 * (1 - .45 * t ** 3) + .10) * R.uniform(.9, 1.08)
        for s in (1, -1): a = 1.0 - .42 * t + R.uniform(-.13, .13); c = jit(g if t < .95 or R.random() < .5 else (.2, .18, .05), .2); L2 = min(L, .80 / math.sin(a)); blade(q, (x + R.uniform(-.03, .03), 0, y), (math.cos(a), 0, s * math.sin(a)), L2, .058, c, R.uniform(-.1, .1), 4, R.uniform(-.03, .03), (c[0] * 1.6, c[1] * 1.3, c[2]))
    blade(q, (0, 0, y), (1, 0, 0), 7.7, .10, (.16, .17, .05), 0, 6, -.06)
    y = 2.45 # banana leaf with wind tears
    for s in (1, -1):
        t = 0
        while t < 1:
            w = R.uniform(.012, .06); x = .7 + t * 7; H = .66 * math.sin(math.pi * min(.985, .07 + t * .93)) ** .45; c = jit((.10, .19, .038), .16); sl = .28 * (1 if t < .8 else .6); d = R.uniform(-.02, .05); H2 = .66 * math.sin(math.pi * min(.985, .07 + min(1, t + w) * .93)) ** .45; br = R.random() < .12
            q.quad(((x, 0, y + s * .01), (x + w * 7 - .012, 0, y + s * .01), (x + w * 7 + sl + d - .03, R.uniform(-.02, .02), y + s * H2 * (.98 if not br else .8)), (x + sl + d, 0, y + s * H)), c); 
            if br: q.quad(((x + sl * .8, -.03, y + s * H * .84), (x + w * 7 + sl * .8, -.03, y + s * H2 * .84), (x + w * 7 + sl + d, -.03, y + s * H2), (x + sl + d, -.03, y + s * H)), (.23, .16, .06))
            t += w
    blade(q, (0, 0, y), (1, 0, 0), 7.8, .10, (.27, .33, .12), 0, 6, -.05)
    for k in range(5): # bamboo sprays, x 0..4, z 3.3..5.2
        x0, z0 = .3, 3.5 + k * .33; d = Vector((1, 0, R.uniform(-.05, .12)))
        for i in range(24): t = i / 23; p = Vector((x0 + t * 3.0, 0, z0 + t * d.z * 3 - .25 * t * t)); a = R.uniform(-.75, .25) + (.5 if i % 2 else -.35); blade(q, p, (math.cos(a), 0, math.sin(a)), R.uniform(.38, .72), .10, jit((.10, .165, .04), .25), .25, 3, R.uniform(-.1, .1))
        blade(q, (x0 - .3, 0, z0), (1, 0, d.z), 3.4, .035, (.16, .17, .06), .08, 5, .02)
    for i in range(120): x = R.uniform(4.45, 7.65); blade(q, (x, 0, 3.25), (R.uniform(-.28, .28), 0, 1), R.uniform(1.1, 1.85), .055, jit((.135, .245, .035), .22), R.uniform(0, .5), 4, R.uniform(-.1, .1), (.26, .34, .06)) # rice / tall grass
    # a clump of glossy leaves (mango, gumamela, santol): x 0..4, z 5.3..8
    for i in range(230): r = 1.28 * math.sqrt(R.random()); a = R.uniform(0, 6.283); x, z = 2 + 1.35 * r * math.cos(a), 6.65 + .92 * r * math.sin(a); b = R.uniform(-2.6, -.5) if R.random() < .7 else R.uniform(0, 6.3); c = jit((.055, .105, .024), .35) if R.random() < .9 else jit((.17, .15, .05)); blade(q, (x, 0, z), (math.cos(b), 0, math.sin(b)), R.uniform(.38, .62), .17, c, .1, 4, R.uniform(-.35, .35) - .0)
    # dry hanging frond: x 4.2..7.9, z 5.4..6.6; bougainvillea clump z 6.7..8
    for i in range(60): t = i / 59; x = 4.4 + t * 3.2; [blade(q, (x, 0, 6.0), (math.cos(1.0), 0, s * math.sin(1.0)), .5 * math.sin(math.pi * min(1, .2 + t * .8)) + .05, .06, jit((.25, .17, .085), .25), .1, 3) for s in (1, -1)]
    blade(q, (4.2, 0, 6.0), (1, 0, 0), 3.5, .08, (.22, .15, .08), 0, 4)
    for i in range(190): r = math.sqrt(R.random()); a = R.uniform(0, 6.283); x, z = 6.05 + 1.65 * r * math.cos(a), 7.3 + .52 * r * math.sin(a); b = R.uniform(0, 6.3); f = R.random() < .55; blade(q, (x, 0, z), (math.cos(b), 0, math.sin(b)), R.uniform(.13, .22), .15, jit((.62, .05, .22), .2) if f else jit((.07, .13, .03), .3), 0, 3, R.uniform(-.2, .2) - (.1 if f else 0))
    q.obj('leaf', m); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 8; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (4, -10, 4); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o; S.render.resolution_x = S.render.resolution_y = 1024; S.cycles.samples = 32; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = OUT + 'leaves.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': R.seed(4); leaves()
