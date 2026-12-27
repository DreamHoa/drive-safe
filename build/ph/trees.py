# Leaves of the broad trees along Philippine roads: mango (long hanging leaves in rosettes) and rain tree / acacia (fine feathers).
#   python trees.py   -> <PHOUT>/trees.png, 1024 x 1024 = 8 x 8 units: mango (0..4, 4..8) and a looser one (4..8, 4..8); feathers (0..4, 0..4) and (4..8, 0..4)
from plants import *
def rosette(q, x, z, y, r, c, n): # leaves hang around the end of a twig, the ones in front are the brightest
    for i in range(n):
        a = -math.pi / 2 + R.gauss(0, 1.15); k = .72 + .4 * max(0, math.sin(a) + .5); L = r * R.uniform(.75, 1.1); col = tuple(v * k for v in jit(c, .16)); tip = (col[0] * 1.35, col[1] * 1.2, col[2]); blade(q, (x + R.uniform(-.05, .05), 0, z + R.uniform(-.04, .04)), (math.cos(a), 0, math.sin(a)), L, .088 * R.uniform(.85, 1.2), col, R.uniform(.1, .5), 4, y + R.uniform(-.06, .06), tip)
def mango(q, cx, cz, n, rx, rz, loose):
    pts = []
    for i in range(n):
        r = math.sqrt(R.random()) if not loose else R.random() ** .62; a = R.uniform(0, 6.283); w = 1 + .13 * math.sin(3 * a + cx) + .09 * math.sin(7 * a); pts.append((cx + rx * r * w * math.cos(a), cz + .12 + rz * r * w * math.sin(a), R.uniform(-.8, .8)))
    pts.sort(key=lambda p: -p[2])
    for x, z, y in pts:
        f = .62 + .38 * (-y + .8) / 1.6; h = .86 + .22 * (z - cz) / rz; c = (.046, .098, .022) if R.random() < .93 else (.13, .15, .045) if R.random() < .75 else (.15, .09, .045) # old leaves yellow, new flush copper
        rosette(q, x, z, y, .47, tuple(v * f * h for v in c), R.randrange(7, 11))
    for i in range(14): a = R.uniform(.3, 2.9); blade(q, (cx + R.uniform(-.5, .5), 0, cz - 1.2), (math.cos(a), 0, math.sin(a)), R.uniform(1.2, 2.2), .05, (.05, .042, .032), 0, 3, .85)
def feathers(q, cx, cz, n, rx, rz):
    for i in range(n):
        r = math.sqrt(R.random()); a = R.uniform(0, 6.283); x, z, y = cx + rx * r * math.cos(a), cz + rz * r * math.sin(a), R.uniform(-.8, .8); f = .6 + .42 * (-y + .8) / 1.6; d = R.uniform(-.5, 3.64); L = R.uniform(.5, .8); c = jit((.062 * f, .118 * f, .026 * f), .2); D = Vector((math.cos(d), 0, math.sin(d) * .6 - .1)).normalized(); S = Vector((-D.z, 0, D.x))
        for k in range(1, 9): # a compound leaf: rib with pairs of small oval leaflets
            p = Vector((x, 0, z)) + D * L * k / 9; w = .17 * math.sin(math.pi * min(1, .25 + k / 12)); [blade(q, p, D * .35 + S * s, w, .062, jit(c, .12), .1, 2, y + R.uniform(-.03, .03)) for s in (1, -1)]
        blade(q, (x, 0, z), D, L, .014, (.07, .08, .03), 0, 2, y + .02)
    for i in range(18): a = R.uniform(.2, 2.95); blade(q, (cx + R.uniform(-.6, .6), 0, cz - 1.1), (math.cos(a), 0, math.sin(a)), R.uniform(1.1, 2.1), .04, (.055, .046, .036), 0, 3, .85)
def trees():
    reset(); S = bpy.context.scene; S.render.film_transparent = True; m = leafmat('l', 0, 0); q = Mesh(); mango(q, 2, 6, 95, 1.62, 1.52, 0); mango(q, 6, 6, 66, 1.62, 1.45, 1); feathers(q, 2, 2, 150, 1.6, 1.4); feathers(q, 6, 2, 105, 1.65, 1.35)
    q.obj('leaf', m); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 8; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (4, -10, 4); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o; S.render.resolution_x = S.render.resolution_y = 1024; S.cycles.samples = 32; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = OUT + 'trees.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': R.seed(11); trees()
