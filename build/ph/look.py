# Quick look at finished assets: python look.py out.png name[:x:yaw] ...   (sun and sky, baked picture on the low mesh)
from phlib import *
names = sys.argv[2:]; reset(); S = bpy.context.scene; bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .72, 1, 1); X = 0
S.world.node_tree.nodes['Background'].inputs[1].default_value = .9
for n in names:
    bpy.ops.import_scene.gltf(filepath=OUT + n + '.glb'); o = bpy.context.selected_objects[0]; b = [o.matrix_world @ Vector(c) for c in o.bound_box]; x0 = min(v.x for v in b); x1 = max(v.x for v in b); o.location.x += X - x0; X += x1 - x0 + .15
    m = bpy.data.materials.new(n); m.use_nodes = True; i = m.node_tree.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(OUT + n + '_c.png'); b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); m.node_tree.links.new(i.outputs[0], b.inputs[0]); b.inputs['Roughness'].default_value = .85; o.data.materials.clear(); o.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=80, location=(X / 2, 0, 0)); g = mat('gnd', 0x8a877f); bpy.context.object.data.materials.append(g)
l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.2; l.angle = .02; lo = bpy.data.objects.new('s', l); S.collection.objects.link(lo); lo.rotation_euler = (math.radians(50), 0, math.radians(-35))
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); S.collection.objects.link(co); S.camera = co; c.lens = 28 if X < 24 else 20
d = max(9, X * .75); co.location = (X / 2 - d * .35, -d, 2.4 if len(names) < 6 else 6); co.rotation_euler = (Vector((X / 2, 0, 3.6)) - co.location).to_track_quat('-Z', 'Y').to_euler()
S.render.resolution_x = 1400; S.render.resolution_y = 800; S.cycles.samples = 24; S.render.filepath = sys.argv[1]; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
