import sys; sys.path.insert(0,'/home/user/drive-safe/build/ph'); sys.argv=[sys.argv[0]]+sys.argv[1:]
from phlib import *
out,ang=sys.argv[1],float(sys.argv[2]); reset(); S=bpy.context.scene; W=S.world.node_tree.nodes['Background'].inputs; W[0].default_value=(.6,.75,1,1); W[1].default_value=.9; S.render.threads=2
bpy.ops.import_scene.gltf(filepath=OUT+'veh.glb'); pos={'jeepney':(0,0),'trike':(-5.6,-1),'moto':(-3.6,-3.2),'stall':(0,-3.6),'guard':(2.6,-3.4)}
m=bpy.data.materials.new('n'); m.use_nodes=True; i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(OUT+'veh_c.png'); b=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); m.node_tree.links.new(i.outputs[0],b.inputs[0]); b.inputs['Roughness'].default_value=.6
for o in list(bpy.context.selected_objects):
    if o.name in pos: o.location.x+=pos[o.name][0]; o.location.y+=pos[o.name][1]; o.data.materials.clear(); o.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(mat('gnd',0x8a877f))
l=bpy.data.lights.new('s','SUN'); l.energy=3; lo=bpy.data.objects.new('s',l); S.collection.objects.link(lo); lo.rotation_euler=(math.radians(45),0,math.radians(-35))
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.lens=38; T=Vector((-1.8,-.8,.9)); co.location=T+Vector((math.cos(ang)*11,math.sin(ang)*11,1.2)); co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler()
S.render.resolution_x=1100; S.render.resolution_y=560; S.cycles.samples=12; S.render.filepath=out; S.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
